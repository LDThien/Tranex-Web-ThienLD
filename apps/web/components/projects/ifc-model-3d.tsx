"use client"

import { useCallback } from "react"
import type * as THREE_NS from "three"

import {
  type Mount,
  ModelViewer,
  type Selected,
  type ViewerApi,
} from "@/components/projects/model-viewer"
import { type Layer, modelText } from "@/lib/house-model"
import type { IfcScene } from "@/lib/ifc/load-ifc"
import type { Locale } from "@/lib/i18n/types"

type Three = typeof THREE_NS
type OrbitControlsCtor =
  typeof import("three/examples/jsm/controls/OrbitControls.js").OrbitControls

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
  name,
}: {
  locale: Locale
  /** Path of the .ifc file under /public, e.g. "/models/nha-vuon.ifc". */
  src: string
  /** Project name, for the accessible label. */
  name: string
}) {
  const txt = modelText(locale, name)
  const mount = useCallback<Mount>(
    async (host, onSelect, onProgress) => {
      const [THREE, { OrbitControls }, { loadIfc }] = await Promise.all([
        import("three"),
        import("three/examples/jsm/controls/OrbitControls.js"),
        import("@/lib/ifc/load-ifc"),
      ])
      const res = await fetch(BASE_PATH + src)
      if (!res.ok) throw new Error(`IFC ${src}: HTTP ${res.status}`)
      // download = first half of the bar, parsing = second half
      const bytes = await readAll(res, (f) => onProgress(f * 0.5))
      const ifc = await loadIfc(THREE, bytes, {
        locale,
        wasmPath: `${BASE_PATH}/wasm/`,
        onProgress: (done, total) => onProgress(0.5 + (0.5 * done) / total),
      })
      try {
        const { dispose, api } = mountIfcScene(
          THREE,
          OrbitControls,
          host,
          ifc,
          onSelect
        )
        return { dispose, api, counts: ifc.counts }
      } catch (err) {
        ifc.dispose()
        throw err
      }
    },
    [locale, src]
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
  host: HTMLElement,
  ifc: IfcScene,
  onSelect: (s: Selected) => void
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

  // Lighting
  scene.add(new THREE.HemisphereLight("#eaf3ff", "#6f7d5c", 1.1))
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
  ground.receiveShadow = true
  scene.add(ground)

  scene.add(root)

  const pickables: THREE_NS.Mesh[] = []
  for (const el of elements.values()) {
    for (const mesh of el.meshes) {
      mesh.userData.base = mesh.material
      mesh.userData.layer = el.layer
      pickables.push(mesh)
    }
  }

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
  const restingMat = (mesh: THREE_NS.Mesh) => {
    const base = mesh.userData.base as THREE_NS.Material
    return xrayOn && mesh.userData.layer === "arch" ? xrayOf(base) : base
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
  const shown = (o: THREE_NS.Object3D | null) => {
    for (let p = o; p; p = p.parent) if (!p.visible) return false
    return true
  }
  const pick = (e: PointerEvent) => {
    const r = renderer.domElement.getBoundingClientRect()
    ndc.set(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      -((e.clientY - r.top) / r.height) * 2 + 1
    )
    ray.setFromCamera(ndc, camera)
    const hits = ray
      .intersectObjects(pickables, false)
      .filter((h) => shown(h.object))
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

  let down: { x: number; y: number } | null = null
  const onDown = (e: PointerEvent) => (down = { x: e.clientX, y: e.clientY })
  const onUp = (e: PointerEvent) => {
    if (
      down &&
      Math.hypot(e.clientX - down.x, e.clientY - down.y) < 5 &&
      e.button === 0
    ) {
      const id = (pick(e)?.userData.ifcId as number | undefined) ?? null
      select(id === selectedId ? null : id)
    }
    down = null
  }
  let hoverQueued = false
  const onMove = (e: PointerEvent) => {
    if (e.buttons || hoverQueued) return
    hoverQueued = true
    requestAnimationFrame(() => {
      hoverQueued = false
      renderer.domElement.style.cursor = pick(e) ? "pointer" : "grab"
    })
  }
  const canvas = renderer.domElement
  canvas.addEventListener("pointerdown", onDown)
  canvas.addEventListener("pointerup", onUp)
  canvas.addEventListener("pointermove", onMove)

  /* ---------- size + loop ---------- */
  const resize = () => {
    const w = host.clientWidth
    const h = host.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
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
  const ro = new ResizeObserver(resize)
  ro.observe(host)

  let raf = 0
  let running = false
  const tick = () => {
    raf = requestAnimationFrame(tick)
    controls.update()
    renderer.render(scene, camera)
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
      homeView()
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
    for (const m of xrayCache.values()) m.dispose()
    for (const m of hlCache.values()) m.dispose()
    ground.geometry.dispose()
    groundMat.dispose()
    ifc.dispose()
    renderer.dispose()
    canvas.remove()
  }

  return { dispose, api }
}
