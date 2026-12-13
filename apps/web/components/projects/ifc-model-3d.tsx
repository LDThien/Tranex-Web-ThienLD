"use client"

import { useCallback } from "react"
import { preload } from "react-dom"
import type * as THREE_NS from "three"

import { createPlanMarks, type PlanMarkPrefix } from "@/components/projects/ifc-plan-marks"
import { createWalker } from "@/components/projects/ifc-walk"
import {
  MINIMAP,
  minimapFits,
  type Mount,
  ModelViewer,
  type Selected,
  type ViewerApi,
  type WalkState,
} from "@/components/projects/model-viewer"
import { type Layer, modelText } from "@/lib/house-model"
import type { IfcScene } from "@/lib/ifc/load-ifc"
import { finishFor, GRASS } from "@/lib/ifc/palette"
import type { Locale } from "@/lib/i18n/types"

type Three = typeof THREE_NS
type OrbitControlsCtor =
  typeof import("three/examples/jsm/controls/OrbitControls.js").OrbitControls
type RoomEnvironmentCtor =
  typeof import("three/examples/jsm/environments/RoomEnvironment.js").RoomEnvironment
type CSS2D = typeof import("three/examples/jsm/renderers/CSS2DRenderer.js")

/** Letters of the plan marks: door, window, column, beam. */
const MARK_PREFIX: Record<Locale, PlanMarkPrefix> = {
  vi: { door: "Đ", window: "S", column: "C", beam: "D" },
  ja: { door: "D", window: "W", column: "C", beam: "G" },
}

/** Sub-path the site is served from (GitHub Pages), "" at a domain root. */
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? ""

/**
 * 3D viewer for a real BIM model: loads an IFC file, sorts its components
 * into Kết cấu / Kiến trúc / MEP layers and shows each one's properties on
 * click. Same controls as the generated house model.
 */
export function IfcModel3D({
  locale,
  src,
  hideStoreys,
  name,
}: {
  locale: Locale
  /** Path of the .ifc file under /public, e.g. "/models/nha-vuon.ifc". */
  src: string
  /** Storey names to leave out, e.g. ["MÓNG"]. */
  hideStoreys?: string[]
  /** Project name, for the accessible label. */
  name: string
}) {
  const txt = modelText(locale, name)
  const hide = (hideStoreys ?? []).join("\n")
  // <link rel="preload"> in the page head: the model downloads with the
  // page instead of after three.js has loaded (same request as fetch() below)
  preload(BASE_PATH + src, { as: "fetch", crossOrigin: "anonymous" })
  const mount = useCallback<Mount>(
    async (host, onSelect, onProgress, onWalk) => {
      // a baked model (scripts/ifc-bake.mjs) needs no IFC parser
      const raw = /\.ifc$/i.test(src)
      // start the download alongside the code it needs
      const response = fetch(BASE_PATH + src)
      const [THREE, { OrbitControls }, { RoomEnvironment }, css2d] = await Promise.all([
        import("three"),
        import("three/examples/jsm/controls/OrbitControls.js"),
        import("three/examples/jsm/environments/RoomEnvironment.js"),
        import("three/examples/jsm/renderers/CSS2DRenderer.js"),
      ])
      const res = await response
      if (!res.ok) throw new Error(`IFC ${src}: HTTP ${res.status}`)
      // download = most of the bar; parsing a raw IFC takes the second half
      const bytes = await readAll(res, (f) => onProgress(f * (raw ? 0.5 : 0.95)))
      const ifc = raw
        ? await (
            await import("@/lib/ifc/load-ifc")
          ).loadIfc(THREE, bytes, {
            locale,
            wasmPath: `${BASE_PATH}/wasm/`,
            onProgress: (done, total) => onProgress(0.5 + (0.5 * done) / total),
            hideStoreys: hide ? hide.split("\n") : undefined,
          })
        : await (await import("@/lib/ifc/load-baked")).loadBakedIfc(THREE, bytes, { locale })
      try {
        const { dispose, api } = mountIfcScene(
          THREE,
          OrbitControls,
          RoomEnvironment,
          host,
          ifc,
          onSelect,
          onWalk,
          { css2d, prefix: MARK_PREFIX[locale] }
        )
        return { dispose, api, counts: ifc.counts, storeys: ifc.storeys }
      } catch (err) {
        ifc.dispose()
        throw err
      }
    },
    [locale, src, hide]
  )
  return <ModelViewer txt={txt} mount={mount} errorText={txt.loadError} />
}

/** Response body as bytes, reporting download progress (0–1) when known. */
async function readAll(res: Response, onProgress: (f: number) => void) {
  const total = Number(res.headers.get("content-length")) || 0
  if (!res.body || !total) return new Uint8Array(await res.arrayBuffer())
  const reader = res.body.getReader()
  const chunks: Uint8Array[] = []
  let got = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    got += value.length
    // content-length is the compressed size when the host gzips
    onProgress(Math.min(got / total, 1))
  }
  const out = new Uint8Array(got)
  let at = 0
  for (const c of chunks) {
    out.set(c, at)
    at += c.length
  }
  return out
}

/* ------------------------------------------------------------------ */
/* three.js scene                                                      */
/* ------------------------------------------------------------------ */

function mountIfcScene(
  THREE: Three,
  OrbitControls: OrbitControlsCtor,
  RoomEnvironment: RoomEnvironmentCtor,
  host: HTMLElement,
  ifc: IfcScene,
  onSelect: (s: Selected) => void,
  onWalk: (w: WalkState) => void,
  marks: { css2d: CSS2D; prefix: PlanMarkPrefix }
): { dispose: () => void; api: ViewerApi } {
  const { root, groups, elements, box } = ifc
  const center = box.getCenter(new THREE.Vector3())
  const size = box.getSize(new THREE.Vector3())
  const radius = Math.max(size.length() / 2, 3)

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  host.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(
    38,
    1,
    radius / 200,
    radius * 40
  )
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.08
  controls.minDistance = radius * 0.05
  controls.maxDistance = radius * 8
  controls.maxPolarAngle = Math.PI * 0.62

  // Floor plan: orthographic camera looking straight down, north up, panned
  // and zoomed only. The model is cut 1.2 m above the storey floor.
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.05, size.y + radius * 4)
  ortho.up.set(0, 0, -1)
  const planControls = new OrbitControls(ortho, renderer.domElement)
  planControls.enabled = false
  planControls.enableRotate = false
  planControls.screenSpacePanning = true
  planControls.enableDamping = true
  planControls.dampingFactor = 0.12
  planControls.minZoom = 0.4
  planControls.maxZoom = 25
  planControls.mouseButtons = {
    LEFT: THREE.MOUSE.PAN,
    MIDDLE: THREE.MOUSE.DOLLY,
    RIGHT: THREE.MOUSE.PAN,
  }
  planControls.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_PAN }
  const CUT_HEIGHT = 1.2
  const paper = new THREE.Color("#f7f7f4")
  const cutPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0)
  // orbit = 3D model, plan = floor plan, place = walk mode picking where to
  // stand on the plan, walk = first-person view
  let mode: "orbit" | "plan" | "place" | "walk" = "orbit"
  const planLike = () => mode === "plan" || mode === "place"
  let cam: THREE_NS.Camera = camera
  // Layer 1: walk-mode position marker, layer 2: drawing edges. Only the
  // plan cameras see them.
  ortho.layers.enable(2)
  const miniCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.05, size.y + radius * 4)
  miniCam.up.set(0, 0, -1)
  miniCam.layers.enable(1)
  miniCam.layers.enable(2)
  const miniCut = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0)

  // Lighting
  const hemi = new THREE.HemisphereLight("#eaf3ff", "#6f7d5c", 1.1)
  scene.add(hemi)
  const sun = new THREE.DirectionalLight("#fff6e8", 2.2)
  sun.position.copy(center).add(new THREE.Vector3(0.6, 1.4, 0.8).multiplyScalar(radius * 1.6))
  sun.target.position.copy(center)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, {
    left: -radius * 1.2,
    right: radius * 1.2,
    top: radius * 1.2,
    bottom: -radius * 1.2,
    near: radius * 0.1,
    far: radius * 5,
  })
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.02
  scene.add(sun, sun.target)

  // Ground just below the model
  const groundMat = new THREE.MeshStandardMaterial({
    color: "#c4d3b4",
    roughness: 1,
  })
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 6, 64),
    groundMat
  )
  ground.rotation.x = -Math.PI / 2
  ground.position.set(center.x, box.min.y - 0.02, center.z)
  // Finished ground level: the lowest storey above the foundations. The 3D
  // view keeps the lawn under the footings so they show; walking puts it
  // back at grade, with the foundations buried.
  const grade = Math.max(
    ifc.storeys.find((s) => !s.foundation)?.elevation ?? box.min.y,
    box.min.y
  )
  const setGround = (atGrade: boolean) => {
    ground.position.y = (atGrade ? grade : box.min.y) - 0.02
    ground.updateMatrixWorld()
  }
  ground.receiveShadow = true
  scene.add(ground)

  scene.add(root)

  // Earth fill modelled around the foundations: see-through in 3D so the
  // footings show, left out of floor plans where it would be cut solid.
  const soilMat = new THREE.MeshStandardMaterial({
    color: "#8b6e50",
    roughness: 1,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  const soil: THREE_NS.Mesh[] = []
  const pickables: THREE_NS.Mesh[] = []
  for (const el of elements.values()) {
    const isSoil = finishFor(el.type, el.materials, false)?.key === "soil"
    for (const mesh of el.meshes) {
      if (isSoil) {
        mesh.material = soilMat
        mesh.castShadow = false
        mesh.userData.real = soilMat
        soil.push(mesh)
      }
      mesh.userData.base = mesh.material
      mesh.userData.layer = el.layer
      pickables.push(mesh)
    }
  }
  const showSoil = (on: boolean) => {
    for (const m of soil) m.visible = on
  }

  const shown = (o: THREE_NS.Object3D | null) => {
    for (let p = o; p; p = p.parent) if (!p.visible) return false
    return true
  }

  /* ---------- plan cut: section fill ---------- */
  // With the model clipped, looking into a cut wall or column shows its
  // inside (back) faces; painting those dark reads as the poché of a plan.
  const cutFill = { value: 0 }
  const patched = new Set<THREE_NS.Material>()
  const patchCut = (m: THREE_NS.MeshStandardMaterial) => {
    if (patched.has(m) || m.transparent) return
    patched.add(m)
    m.onBeforeCompile = (shader) => {
      shader.uniforms.planCut = cutFill
      shader.fragmentShader =
        "uniform float planCut;\n" +
        shader.fragmentShader.replace(
          "#include <dithering_fragment>",
          "#include <dithering_fragment>\n\tif (planCut > 0.5) gl_FragColor.rgb = gl_FrontFacing ? mix(gl_FragColor.rgb, vec3(1.0), 0.18) : vec3(0.17, 0.18, 0.19);"
        )
    }
    m.customProgramCacheKey = () => "ifc-plan-cut"
    m.needsUpdate = true
  }
  for (const mesh of pickables) patchCut(mesh.userData.base)

  /* ---------- realistic look (walk mode) ---------- */
  // Each mesh also gets a PBR material chosen from its IFC material names
  // (wood, glass, plaster, tile, chrome…), shared between meshes with the
  // same finish, plus image-based lighting so metal and glass reflect.
  const realCache = new Map<string, THREE_NS.MeshStandardMaterial>()
  for (const el of elements.values()) {
    for (const mesh of el.meshes) {
      if (mesh.userData.real) continue // soil
      const base = mesh.userData.base as THREE_NS.MeshStandardMaterial
      const f = finishFor(el.type, mesh.userData.materials ?? el.materials, base.transparent)
      if (!f) {
        mesh.userData.real = base
        continue
      }
      let m = realCache.get(f.key)
      if (!m) {
        const glass = f.opacity !== undefined
        m = new THREE.MeshStandardMaterial({
          color: f.color,
          roughness: f.roughness,
          metalness: f.metalness,
          transparent: glass,
          opacity: f.opacity ?? 1,
          depthWrite: !glass,
          side: THREE.DoubleSide,
        })
        patchCut(m)
        realCache.set(f.key, m)
      }
      mesh.userData.real = m
    }
  }
  const pmrem = new THREE.PMREMGenerator(renderer)
  const roomEnv = new RoomEnvironment()
  const envMap = pmrem.fromScene(roomEnv, 0.04).texture
  roomEnv.dispose()
  pmrem.dispose()
  // The realistic materials are the look in every mode.
  for (const mesh of pickables) {
    mesh.userData.base = mesh.userData.real
    mesh.material = mesh.userData.real
    mesh.castShadow = !(mesh.material as THREE_NS.Material).transparent
  }
  scene.environment = envMap
  scene.environmentIntensity = 0.5
  hemi.intensity = 0.55
  groundMat.color.set(GRASS)
  const sky = new THREE.Color("#d6e6f2")
  /** Background of the main view in the current mode. */
  const backdrop = () => (planLike() ? paper : mode === "walk" ? sky : null)

  // Drawing edges for the plan, built the first time it is shown.
  const edgeMat = new THREE.LineBasicMaterial({ color: "#2a2f33" })
  const edgeGeos = new Map<THREE_NS.BufferGeometry, THREE_NS.EdgesGeometry>()
  let edgesBuilt = false
  const buildEdges = () => {
    if (edgesBuilt) return
    edgesBuilt = true
    {
      for (const mesh of pickables) {
        let g = edgeGeos.get(mesh.geometry)
        if (!g) {
          g = new THREE.EdgesGeometry(mesh.geometry, 30)
          edgeGeos.set(mesh.geometry, g)
        }
        const line = new THREE.LineSegments(g, edgeMat)
        line.matrixAutoUpdate = false
        line.matrix.copy(mesh.matrix)
        line.raycast = () => {}
        line.layers.set(2)
        mesh.parent?.add(line)
      }
      root.updateMatrixWorld(true)
    }
  }

  /* ---------- plan drafting symbols ---------- */
  const planMarks = createPlanMarks(THREE, marks.css2d.CSS2DObject, ifc, marks.prefix)
  scene.add(planMarks.group)
  const labels = new marks.css2d.CSS2DRenderer()
  Object.assign(labels.domElement.style, {
    position: "absolute",
    inset: "0",
    // the renderer z-sorts labels: keep that inside, under the viewer UI
    zIndex: "0",
    overflow: "hidden",
    pointerEvents: "none",
    display: "none",
  })
  labels.domElement.setAttribute("aria-hidden", "true")
  host.appendChild(labels.domElement)
  const showMarks = (on: boolean) => {
    planMarks.group.visible = on
    labels.domElement.style.display = on ? "" : "none"
  }

  /* ---------- walk mode ---------- */
  const NOT_BLOCKING = new Set(["IFCDOOR"]) // doors are walked through
  const walker = createWalker(THREE, renderer.domElement, {
    obstacles: pickables.filter(
      (m) => !NOT_BLOCKING.has(elements.get(m.userData.ifcId as number)?.type ?? "")
    ),
    isShown: (o) => shown(o),
    far: radius * 20,
  })
  let walkStorey = 0
  // position marker for the minimap: dot + heading wedge, flat on the floor
  const markerMat = new THREE.MeshBasicMaterial({ color: "#e5484d", depthTest: false })
  const dotGeo = new THREE.CircleGeometry(0.34, 24).rotateX(-Math.PI / 2)
  const wedgeGeo = new THREE.ShapeGeometry(
    new THREE.Shape([
      new THREE.Vector2(0, 1.1),
      new THREE.Vector2(0.36, 0.15),
      new THREE.Vector2(-0.36, 0.15),
    ])
  ).rotateX(-Math.PI / 2)
  const marker = new THREE.Group()
  for (const g of [dotGeo, wedgeGeo]) {
    const m = new THREE.Mesh(g, markerMat)
    m.layers.set(1)
    m.renderOrder = 999
    marker.add(m)
  }
  marker.visible = false
  scene.add(marker)

  /* ---------- materials: x-ray + highlight ---------- */
  let xrayOn = false
  const xrayCache = new Map<THREE_NS.Material, THREE_NS.MeshStandardMaterial>()
  const xrayOf = (m: THREE_NS.Material) => {
    let x = xrayCache.get(m)
    if (!x) {
      x = (m as THREE_NS.MeshStandardMaterial).clone()
      x.transparent = true
      x.opacity = Math.min(x.opacity, 0.15)
      x.depthWrite = false
      xrayCache.set(m, x)
    }
    return x
  }
  // Architecture becomes see-through so structure and MEP show inside.
  // (3D view only: plans and walking always show the walls)
  const restingMat = (mesh: THREE_NS.Mesh) => {
    const base = mesh.userData.base as THREE_NS.Material
    return xrayOn && mode === "orbit" && mesh.userData.layer === "arch"
      ? xrayOf(base)
      : base
  }
  /** Re-applies resting materials after a mode change. */
  const refreshMaterials = () => {
    const id = selectedId
    select(null)
    for (const mesh of pickables) {
      mesh.material = restingMat(mesh)
      // x-ray clones are transparent too
      mesh.castShadow = !(mesh.material as THREE_NS.Material).transparent
    }
    if (id !== null) select(id)
  }
  const hlCache = new Map<THREE_NS.Material, THREE_NS.MeshStandardMaterial>()
  const highlight = (m: THREE_NS.Material) => {
    let h = hlCache.get(m)
    if (!h) {
      h = (m as THREE_NS.MeshStandardMaterial).clone()
      h.emissive = new THREE.Color("#ffb020")
      h.emissiveIntensity = 0.55
      if (h.transparent) h.opacity = Math.max(h.opacity, 0.55)
      hlCache.set(m, h)
    }
    return h
  }

  /* ---------- selection ---------- */
  let selectedId: number | null = null
  let request = 0
  const select = (id: number | null) => {
    if (selectedId !== null)
      for (const mesh of elements.get(selectedId)?.meshes ?? [])
        mesh.material = restingMat(mesh)
    selectedId = id
    const token = ++request
    if (id === null) return onSelect(null)
    const el = elements.get(id)
    if (!el) return onSelect(null)
    for (const mesh of el.meshes) mesh.material = highlight(restingMat(mesh))
    ifc
      .getInfo(id)
      .then((info) => {
        if (token === request) onSelect({ info, layer: el.layer })
      })
      .catch(() => {})
  }

  /* ---------- picking ---------- */
  const ray = new THREE.Raycaster()
  const ndc = new THREE.Vector2()
  const pick = (e: PointerEvent) => {
    const r = renderer.domElement.getBoundingClientRect()
    return pickAt(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      -((e.clientY - r.top) / r.height) * 2 + 1
    )
  }
  /** Component at a point of the view in NDC (0, 0 = centre). */
  const pickAt = (x: number, y: number) => {
    ndc.set(x, y)
    ray.setFromCamera(ndc, cam)
    const hits = ray
      .intersectObjects(pickables, false)
      // in a floor plan, whatever lies above the cut is not drawn
      .filter(
        (h) => shown(h.object) && (!planLike() || h.point.y <= cutPlane.constant)
      )
    // In x-ray mode see-through architecture should not block what is behind.
    const hit =
      (xrayOn && hits.find((h) => h.object.userData.layer !== "arch")) ||
      hits[0]
    const mesh = hit?.object as THREE_NS.Mesh | undefined
    // Structural components show no info card: clicking one just clears
    // the selection.
    if (mesh?.userData.layer === "struct") return undefined
    return mesh
  }

  /** Walk mode, placing: stand where the plan was clicked (on a floor). */
  const DOWN = new THREE.Vector3(0, -1, 0)
  const place = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    ndc.set(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      -((e.clientY - r.top) / r.height) * 2 + 1
    )
    ray.setFromCamera(ndc, ortho)
    const hit = ray
      .intersectObjects(pickables, false)
      .find((h) => shown(h.object) && h.point.y <= cutPlane.constant)
    if (!hit) return
    // a back face means the click landed inside a cut wall or column
    if (hit.face) {
      const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld)
      if (n.dot(ray.ray.direction) > 0) return
    }
    const s = ifc.storeys[walkStorey]
    if (!s) return
    ray.set(new THREE.Vector3(hit.point.x, s.elevation + 1, hit.point.z), DOWN)
    ray.far = 2.5
    const floor = ray.intersectObjects(pickables, false).find((h) => shown(h.object))
    ray.far = Infinity
    // nothing under it, or the top of furniture rather than the floor
    if (!floor || floor.point.y > s.elevation + 0.35) return
    startWalk(new THREE.Vector3(hit.point.x, floor.point.y, hit.point.z))
  }

  // Walk mode, mouse: a click captures the pointer, then moving the mouse
  // looks around (left = left, up = up) and a click picks what the centre
  // cross is on. Esc (browser) releases it.
  const isLocked = () => document.pointerLockElement === canvas
  const lock = () => {
    try {
      const p = canvas.requestPointerLock() as unknown
      if (p instanceof Promise) p.catch(() => {})
    } catch {
      /* not supported: dragging still looks around */
    }
  }
  const unlock = () => {
    if (isLocked()) document.exitPointerLock()
  }

  let down: { x: number; y: number } | null = null
  let last = { x: 0, y: 0 }
  const onDown = (e: PointerEvent) => {
    down = { x: e.clientX, y: e.clientY }
    last = { x: e.clientX, y: e.clientY }
    if (mode === "walk") {
      canvas.focus({ preventScroll: true })
      canvas.setPointerCapture(e.pointerId)
    }
  }
  const onUp = (e: PointerEvent) => {
    if (
      down &&
      Math.hypot(e.clientX - down.x, e.clientY - down.y) < 5 &&
      e.button === 0
    ) {
      if (mode === "place") place(e)
      else if (mode === "walk" && e.pointerType === "mouse") {
        if (!isLocked()) lock()
        else {
          const id = (pickAt(0, 0)?.userData.ifcId as number | undefined) ?? null
          select(id === selectedId ? null : id)
        }
      } else {
        const id = (pick(e)?.userData.ifcId as number | undefined) ?? null
        select(id === selectedId ? null : id)
      }
    }
    down = null
  }
  let hoverQueued = false
  const onMove = (e: PointerEvent) => {
    if (mode === "walk" && isLocked()) {
      walker.look(e.movementX, e.movementY)
      return
    }
    if (mode === "walk" && e.buttons && down) {
      walker.look(e.clientX - last.x, e.clientY - last.y)
      last = { x: e.clientX, y: e.clientY }
      return
    }
    if (e.buttons || hoverQueued) return
    hoverQueued = true
    requestAnimationFrame(() => {
      hoverQueued = false
      renderer.domElement.style.cursor =
        mode === "place" ? "crosshair" : pick(e) ? "pointer" : "grab"
    })
  }
  const canvas = renderer.domElement
  // Walk mode zoom on the wheel (the orbit / plan controls are off then)
  const onWheel = (e: WheelEvent) => {
    if (mode !== "walk") return
    e.preventDefault()
    walker.zoom(e.deltaY)
  }
  canvas.addEventListener("wheel", onWheel, { passive: false })
  // focusable, so the walk keys reach it
  canvas.tabIndex = 0
  canvas.style.outline = "none"
  canvas.addEventListener("pointerdown", onDown)
  canvas.addEventListener("pointerup", onUp)
  canvas.addEventListener("pointermove", onMove)

  /* ---------- size + loop ---------- */
  const resize = () => {
    const w = host.clientWidth
    const h = host.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    labels.setSize(w, h)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    walker.camera.aspect = w / h
    walker.camera.updateProjectionMatrix()
    // keep the plan scale, follow the viewer shape
    const halfH = (ortho.top - ortho.bottom) / 2 || 1
    ortho.left = -halfH * (w / h)
    ortho.right = halfH * (w / h)
    ortho.updateProjectionMatrix()
  }
  resize()

  // Three-quarter view from the front-right, pulled back on portrait screens.
  const homeView = () => {
    const a = camera.aspect || 1.6
    const dist = radius * 4 * Math.min(2.2, Math.max(1, 1.6 / a))
    const dir = new THREE.Vector3(0.62, 0.5, 0.78).normalize()
    // On wide viewers aim a little right of the model so it sits left of
    // the control panel.
    const right = new THREE.Vector3(0, 1, 0).cross(dir).normalize()
    const target = center
      .clone()
      .add(right.multiplyScalar(a < 1.2 ? 0 : radius * 0.45))
    camera.position.copy(target).add(dir.multiplyScalar(dist))
    controls.target.copy(target)
    controls.update()
  }
  homeView()

  const showPlan = (elevation: number, next: "plan" | "place", storey: number) => {
    buildEdges()
    if (!planLike()) planHome()
    mode = next
    cam = ortho
    controls.enabled = false
    planControls.enabled = true
    cutPlane.constant = elevation + CUT_HEIGHT
    planMarks.show(storey, cutPlane.constant)
    showMarks(true)
    renderer.clippingPlanes = [cutPlane]
    cutFill.value = 1
    // the lawn around the house, except on plans below ground
    ground.visible = elevation >= grade - 0.3
    setGround(true)
    // even light, no sun patches through the windows
    refreshMaterials()
    showSoil(false)
    sun.castShadow = false
    scene.background = paper
  }

  const startWalk = (at: THREE_NS.Vector3) => {
    mode = "walk"
    showMarks(false)
    cam = walker.camera
    controls.enabled = false
    planControls.enabled = false
    renderer.clippingPlanes = []
    cutFill.value = 0
    ground.visible = true
    setGround(at.y >= grade - 0.3)
    showSoil(true)
    refreshMaterials()
    // sunlight through the windows, shade under the roof
    sun.castShadow = true
    scene.background = backdrop()
    walker.place(at)
    walker.enabled = true
    trackStorey()
    onWalk({ state: "walk", storey: walkStorey })
    canvas.focus({ preventScroll: true })
  }

  // Whole footprint in view; on wide viewers centred in the gap between the
  // storey list (left, ~16% of the width) and the control panel (right, ~28%).
  const planHome = () => {
    const a = camera.aspect || 1.6
    const [l, r] = a < 1.2 ? [0, 1] : [0.16, 0.72]
    const usable = r - l
    const halfH = Math.max(size.z / 2, size.x / 2 / (a * usable)) * 1.08
    Object.assign(ortho, { left: -halfH * a, right: halfH * a, top: halfH, bottom: -halfH, zoom: 1 })
    ortho.updateProjectionMatrix()
    const target = center.clone()
    // world width is 2·halfH·a; move the view so the model centre lands at (l+r)/2
    target.x -= (l + r - 1) * halfH * a
    target.y = box.min.y
    ortho.position.set(target.x, box.max.y + radius, target.z)
    planControls.target.copy(target)
    ortho.lookAt(target)
    planControls.update()
  }
  const ro = new ResizeObserver(resize)
  ro.observe(host)

  /** Small plan around the walker, drawn into the minimap frame. */
  const renderMinimap = () => {
    const w = host.clientWidth
    const h = host.clientHeight
    if (!minimapFits(w)) return
    const M = MINIMAP
    const half = 8 // metres either side
    Object.assign(miniCam, {
      left: -half,
      right: half,
      top: (half * M.height) / M.width,
      bottom: (-half * M.height) / M.width,
    })
    miniCam.updateProjectionMatrix()
    const f = walker.feet
    const cutY = miniCut.constant
    miniCam.position.set(f.x, cutY + 2, f.z)
    miniCam.lookAt(f.x, cutY - 10, f.z)
    marker.position.set(f.x, cutY - 0.05, f.z)
    marker.rotation.y = walker.yaw()
    marker.visible = true
    renderer.clippingPlanes = [miniCut]
    showSoil(false)
    cutFill.value = 1
    scene.background = paper
    ground.visible = false
    renderer.setScissorTest(true)
    renderer.setScissor(M.left, M.bottom, M.width, M.height)
    renderer.setViewport(M.left, M.bottom, M.width, M.height)
    renderer.render(scene, miniCam)
    renderer.setScissorTest(false)
    renderer.setViewport(0, 0, w, h)
    renderer.clippingPlanes = []
    cutFill.value = 0
    scene.background = backdrop()
    ground.visible = true
    showSoil(true)
    marker.visible = false
  }

  /** Storey the walker is on (follows stairs); keeps the UI in step. */
  const trackStorey = () => {
    let i = 0
    ifc.storeys.forEach((s, j) => {
      if (s.elevation <= walker.feet.y + 0.3) i = j
    })
    if (i !== walkStorey) {
      walkStorey = i
      onWalk({ state: "walk", storey: i })
    }
    miniCut.constant = (ifc.storeys[walkStorey]?.elevation ?? walker.feet.y) + CUT_HEIGHT
  }

  let raf = 0
  let running = false
  let lastTime = performance.now()
  const tick = () => {
    raf = requestAnimationFrame(tick)
    const now = performance.now()
    const dt = Math.min((now - lastTime) / 1000, 0.05)
    lastTime = now
    if (mode === "walk") {
      if (walker.step(dt)) trackStorey()
    } else (planLike() ? planControls : controls).update()
    renderer.render(scene, cam)
    if (planLike()) {
      planMarks.setZoom(ortho.zoom)
      labels.render(scene, ortho)
    }
    if (mode === "walk") renderMinimap()
  }
  const start = () => {
    if (!running) {
      running = true
      tick()
    }
  }
  const stop = () => {
    running = false
    cancelAnimationFrame(raf)
  }
  // Only render while the viewer is on screen.
  const io = new IntersectionObserver(([entry]) =>
    entry?.isIntersecting ? start() : stop()
  )
  io.observe(host)
  renderer.render(scene, camera)

  const api: ViewerApi = {
    setLayer(layer: Layer, on: boolean) {
      groups[layer].visible = on
      if (!on && selectedId !== null && elements.get(selectedId)?.layer === layer)
        select(null)
    },
    setXray(on) {
      const id = selectedId
      select(null)
      xrayOn = on
      for (const mesh of pickables) {
        if (mesh.userData.layer !== "arch") continue
        mesh.material = restingMat(mesh)
        mesh.castShadow = !on && !(mesh.userData.base as THREE_NS.Material).transparent
      }
      if (id !== null) select(id)
    },
    reset() {
      if (mode === "walk") api.setWalk?.(walkStorey)
      else if (planLike()) planHome()
      else homeView()
    },
    setView(storey) {
      const s = storey === null ? undefined : ifc.storeys[storey]
      unlock()
      walker.enabled = false
      walker.setStick(0, 0)
      if (!s || storey === null) {
        mode = "orbit"
        showMarks(false)
        cam = camera
        controls.enabled = true
        planControls.enabled = false
        renderer.clippingPlanes = []
        cutFill.value = 0
        ground.visible = true
        setGround(false)
        showSoil(true)
        refreshMaterials()
        sun.castShadow = true
        scene.background = null
        return
      }
      showPlan(s.elevation, "plan", storey)
    },
    setWalk(storey) {
      const s = ifc.storeys[storey]
      if (!s) return
      select(null)
      unlock()
      walker.enabled = false
      walker.setStick(0, 0)
      walkStorey = storey
      showPlan(s.elevation, "place", storey)
      onWalk({ state: "place", storey })
    },
    setStick(x, y) {
      walker.setStick(x, y)
    },
    zoom(dir) {
      walker.zoom(dir > 0 ? -250 : 250)
    },
    clear() {
      select(null)
    },
  }

  const dispose = () => {
    stop()
    io.disconnect()
    ro.disconnect()
    canvas.removeEventListener("pointerdown", onDown)
    canvas.removeEventListener("pointerup", onUp)
    canvas.removeEventListener("pointermove", onMove)
    controls.dispose()
    planControls.dispose()
    planMarks.dispose()
    labels.domElement.remove()
    unlock()
    canvas.removeEventListener("wheel", onWheel)
    walker.dispose()
    dotGeo.dispose()
    wedgeGeo.dispose()
    markerMat.dispose()
    for (const g of edgeGeos.values()) g.dispose()
    edgeMat.dispose()
    for (const m of xrayCache.values()) m.dispose()
    for (const m of hlCache.values()) m.dispose()
    for (const m of realCache.values()) m.dispose()
    envMap.dispose()
    soilMat.dispose()
    ground.geometry.dispose()
    groundMat.dispose()
    ifc.dispose()
    renderer.dispose()
    canvas.remove()
  }

  return { dispose, api }
}
