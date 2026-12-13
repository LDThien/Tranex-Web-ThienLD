import type * as THREE_NS from "three"

import type { IfcElement, IfcScene } from "@/lib/ifc/load-ifc"

type Three = typeof THREE_NS
type CSS2DObjectCtor =
  typeof import("three/examples/jsm/renderers/CSS2DRenderer.js").CSS2DObject

/** Letters for the generated marks, e.g. vi { door: "Đ", window: "S" }. */
export type PlanMarkPrefix = {
  door: string
  window: string
  column: string
  beam: string
}

export type PlanMarks = {
  /** Lines and labels; drawn on layer 2 (plan cameras only). */
  group: THREE_NS.Group
  /** Rebuilds the marks for one storey cut at `cutY` (world Y). */
  show: (storey: number, cutY: number) => void
  /** Size labels only once zoomed in, so the plan does not get crowded. */
  setZoom: (zoom: number) => void
  dispose: () => void
}

/** "Trụ BTCT_220x220mm" → "220×220"; undefined for small or unsized parts. */
const sizeOf = (el: IfcElement) => {
  const m = /(\d{2,4})\s*[xX×]\s*(\d{2,4})/.exec(el.objectType || el.name)
  if (!m || Number(m[1]) < 100 || Number(m[2]) < 100) return undefined
  return `${m[1]}×${m[2]}`
}

const SLIDING = /trượt|truot|sliding|slide/i
const SIDE_FIX = /fix cạnh|fix canh|side ?light/i
const ZOOM_SIZES = 1.6

/**
 * Drafting symbols for the floor plan, like a BIM plan view: door swings
 * (leaf + quarter arc) or sliding panels, overhead beams dashed, door and
 * window marks, column and beam sizes.
 */
export function createPlanMarks(
  THREE: Three,
  CSS2DObject: CSS2DObjectCtor,
  ifc: IfcScene,
  prefix: PlanMarkPrefix
): PlanMarks {
  const group = new THREE.Group()
  group.name = "plan-marks"
  group.visible = false
  const ink = new THREE.LineBasicMaterial({ color: "#1d2327" })
  const thin = new THREE.LineBasicMaterial({ color: "#4a545b" })
  const dashed = new THREE.LineDashedMaterial({
    color: "#39424a",
    dashSize: 0.2,
    gapSize: 0.12,
  })
  let geos: THREE_NS.BufferGeometry[] = []
  let sizeLabels: THREE_NS.Object3D[] = []
  /** Size label positions so far; side-by-side columns get one label. */
  let placed: THREE_NS.Vector3[] = []
  const sizeLabel = (text: string, at: THREE_NS.Vector3) => {
    if (placed.some((p) => p.distanceTo(at) < 1.1)) return
    placed.push(at)
    sizeLabels.push(addLabel(text, at, false))
  }
  let sizesOn = false

  const all = [...ifc.elements.values()]
  const boxOf = (el: IfcElement) => {
    const b = new THREE.Box3()
    for (const m of el.meshes) b.expandByObject(m)
    return b
  }

  // Generated marks, numbered by storey then west → east: Đ1, Đ2… / S1…
  const marks = new Map<number, string>()
  for (const [type, p] of [
    ["IFCDOOR", prefix.door],
    ["IFCWINDOW", prefix.window],
  ] as const) {
    all
      .filter((e) => e.type === type)
      .map((e) => ({ e, c: boxOf(e).getCenter(new THREE.Vector3()) }))
      .sort((a, b) => a.e.storey - b.e.storey || a.c.x - b.c.x || a.c.z - b.c.z)
      .forEach(({ e }, i) => marks.set(e.id, `${p}${i + 1}`))
  }

  const addLine = (pts: THREE_NS.Vector3[], mat: THREE_NS.LineBasicMaterial, loop = false) => {
    const g = new THREE.BufferGeometry().setFromPoints(loop ? [...pts, pts[0]!] : pts)
    geos.push(g)
    const l = new THREE.Line(g, mat)
    if (mat instanceof THREE.LineDashedMaterial) l.computeLineDistances()
    l.layers.set(2)
    l.raycast = () => {}
    group.add(l)
  }

  const addLabel = (text: string, at: THREE_NS.Vector3, boxed: boolean) => {
    const div = document.createElement("div")
    div.textContent = text
    Object.assign(div.style, {
      font: `${boxed ? 700 : 600} ${boxed ? 10 : 9}px/1.1 ui-sans-serif, system-ui, sans-serif`,
      color: boxed ? "#1d2327" : "#2f383e",
      whiteSpace: "nowrap",
      pointerEvents: "none",
      ...(boxed
        ? {
            background: "rgba(255,255,255,0.92)",
            border: "1px solid #1d2327",
            borderRadius: "2px",
            padding: "1px 3px",
          }
        : { textShadow: "0 0 2px #fff, 0 0 2px #fff, 0 0 3px #fff" }),
    })
    const o = new CSS2DObject(div)
    o.position.copy(at)
    o.layers.set(2)
    group.add(o)
    return o
  }

  const clear = () => {
    for (const o of [...group.children]) {
      group.remove(o)
      if (o instanceof CSS2DObject) o.element.remove()
    }
    for (const g of geos) g.dispose()
    geos = []
    sizeLabels = []
    placed = []
  }

  /** Door symbol in the door's own frame (x width, y opening side). */
  const door = (el: IfcElement, y: number) => {
    const o = el.opening
    if (!o) return
    const inv = o.matrix.clone().invert()
    // the door's extent in its own frame, from its geometry
    const local = new THREE.Box3()
    for (const m of el.meshes) {
      const g = m.geometry
      if (!g.boundingBox) g.computeBoundingBox()
      local.union(g.boundingBox!.clone().applyMatrix4(m.matrixWorld).applyMatrix4(inv))
    }
    if (local.isEmpty()) return
    const x0 = local.min.x
    const x1 = local.max.x
    const yIn = local.min.y
    const yOut = local.max.y
    const w = x1 - x0
    if (w < 0.3) return
    const P = (x: number, yy: number) => {
      const v = new THREE.Vector3(x, yy, 0).applyMatrix4(o.matrix)
      v.y = y
      return v
    }
    const name = `${el.name} ${el.objectType}`
    if (SLIDING.test(name) || /SLIDING/.test(o.operation)) {
      // two staggered panels in the middle of the wall
      const mid = (yIn + yOut) / 2
      const t = 0.035
      const panel = (a: number, b: number, off: number) =>
        addLine([P(a, mid + off - t), P(b, mid + off - t), P(b, mid + off + t), P(a, mid + off + t)], ink, true)
      panel(x0, x0 + w * 0.55, t)
      panel(x1 - w * 0.55, x1, -t)
    } else {
      const swing = (hinge: number, dir: 1 | -1, leaf: number) => {
        // open leaf, perpendicular to the wall, then the arc it sweeps
        addLine([P(hinge, yOut), P(hinge, yOut + leaf)], ink)
        const arc: THREE_NS.Vector3[] = []
        for (let i = 0; i <= 24; i++) {
          const a = (i / 24) * (Math.PI / 2)
          arc.push(P(hinge + dir * leaf * Math.cos(a), yOut + leaf * Math.sin(a)))
        }
        addLine(arc, thin)
      }
      const leaf = SIDE_FIX.test(name) ? w * 0.75 : w
      if (o.operation.startsWith("DOUBLE")) {
        swing(x0, 1, w / 2)
        swing(x1, -1, w / 2)
      } else if (o.operation.endsWith("RIGHT")) swing(x1, -1, leaf)
      else swing(x0, 1, leaf)
    }
  }

  const show = (storey: number, cutY: number) => {
    clear()
    const y = cutY - 0.02
    const next =
      ifc.storeys.find((s) => s.elevation > cutY + 0.1)?.elevation ?? Infinity
    for (const el of all) {
      const b = boxOf(el)
      if (b.isEmpty()) continue
      const c = b.getCenter(new THREE.Vector3())
      if (el.type === "IFCDOOR" || el.type === "IFCWINDOW") {
        if (el.storey !== storey) continue
        if (el.type === "IFCDOOR") door(el, y)
        const mark = marks.get(el.id)
        if (!mark) continue
        // tag beside the opening, on the side a door does not swing to
        const at = c.clone().setY(y)
        if (el.opening) {
          const away = new THREE.Vector3(0, -1, 0)
            .transformDirection(el.opening.matrix)
            .setY(0)
            .normalize()
          at.addScaledVector(away, 0.55)
        }
        addLabel(mark, at, true)
      } else if (el.type.startsWith("IFCCOLUMN")) {
        // columns cut by the plan
        if (!(b.min.y < cutY && b.max.y > cutY)) continue
        const size = sizeOf(el)
        if (!size) continue
        sizeLabel(`${prefix.column} ${size}`, new THREE.Vector3(b.max.x + 0.35, y, b.max.z + 0.2))
      } else if (el.type.startsWith("IFCBEAM")) {
        // beams overhead, up to the next floor: dashed outline
        if (b.min.y < cutY - 0.05 || b.max.y > next + 0.05) continue
        const dx = b.max.x - b.min.x
        const dz = b.max.z - b.min.z
        if (Math.min(dx, dz) > 0.6) continue // sloped or skewed: no box
        addLine(
          [
            new THREE.Vector3(b.min.x, y, b.min.z),
            new THREE.Vector3(b.max.x, y, b.min.z),
            new THREE.Vector3(b.max.x, y, b.max.z),
            new THREE.Vector3(b.min.x, y, b.max.z),
          ],
          dashed,
          true
        )
        const size = sizeOf(el)
        if (size && Math.max(dx, dz) > 1.2)
          sizeLabel(`${prefix.beam} ${size}`, c.clone().setY(y))
      }
    }
    for (const l of sizeLabels) l.visible = sizesOn
  }

  const setZoom = (zoom: number) => {
    const on = zoom >= ZOOM_SIZES
    if (on === sizesOn) return
    sizesOn = on
    for (const l of sizeLabels) l.visible = on
  }

  const dispose = () => {
    clear()
    ink.dispose()
    thin.dispose()
    dashed.dispose()
    group.removeFromParent()
  }

  return { group, show, setZoom, dispose }
}
