/**
 * IFC → three.js loader.
 *
 * Reads an IFC file (IFC2x3 / IFC4) with web-ifc, builds three.js meshes and
 * sorts every product into one of the viewer's three layers:
 *   - struct (Kết cấu):       beams, columns, slabs, footings, piles, load-bearing walls…
 *   - arch   (Kiến trúc):     walls, doors, windows, roofs, stairs, railings, coverings…
 *   - mep    (MEP – Kỹ thuật): pipes, ducts, cables, fittings, terminals, equipment…
 *
 * Works in the browser and in Node (see scripts/ifc-summary.mjs). Keep this
 * file free of runtime imports other than web-ifc and of non-erasable
 * TypeScript syntax (enums, namespaces) so Node can run it directly.
 */
import type * as THREE_NS from "three"
import type { IfcAPI } from "web-ifc"

import type { Info, Layer } from "@/lib/house-model"
import type { Locale } from "@/lib/i18n/types"

type Three = typeof THREE_NS

/* ------------------------------------------------------------------ */
/* Classification                                                      */
/* ------------------------------------------------------------------ */

/** Never drawn: abstract volumes, voids and annotations. */
const SKIP = new Set([
  "IFCSPACE",
  "IFCOPENINGELEMENT",
  "IFCOPENINGSTANDARDCASE",
  "IFCVOIDINGFEATURE",
  "IFCVIRTUALELEMENT",
  "IFCANNOTATION",
  "IFCGRID",
  "IFCSITE",
  "IFCSPATIALZONE",
])

const STRUCT = new Set([
  "IFCBEAM",
  "IFCBEAMSTANDARDCASE",
  "IFCCOLUMN",
  "IFCCOLUMNSTANDARDCASE",
  "IFCSLAB",
  "IFCSLABSTANDARDCASE",
  "IFCSLABELEMENTEDCASE",
  "IFCFOOTING",
  "IFCPILE",
  "IFCCAISSONFOUNDATION",
  "IFCDEEPFOUNDATION",
  "IFCMEMBER",
  "IFCMEMBERSTANDARDCASE",
  "IFCPLATE",
  "IFCPLATESTANDARDCASE",
  "IFCREINFORCINGBAR",
  "IFCREINFORCINGMESH",
  "IFCTENDON",
  "IFCTENDONANCHOR",
  "IFCTENDONCONDUIT",
  "IFCBEARING",
  "IFCMECHANICALFASTENER",
  "IFCFASTENER",
  "IFCDISCRETEACCESSORY",
  "IFCSTRUCTURALCURVEMEMBER",
  "IFCSTRUCTURALSURFACEMEMBER",
])

const MEP = new Set([
  "IFCPIPESEGMENT",
  "IFCPIPEFITTING",
  "IFCDUCTSEGMENT",
  "IFCDUCTFITTING",
  "IFCDUCTSILENCER",
  "IFCCABLESEGMENT",
  "IFCCABLEFITTING",
  "IFCCABLECARRIERSEGMENT",
  "IFCCABLECARRIERFITTING",
  "IFCCONDUITSEGMENT",
  "IFCSANITARYTERMINAL",
  "IFCAIRTERMINAL",
  "IFCAIRTERMINALBOX",
  "IFCWASTETERMINAL",
  "IFCSTACKTERMINAL",
  "IFCFIRESUPPRESSIONTERMINAL",
  "IFCLIGHTFIXTURE",
  "IFCLAMP",
  "IFCOUTLET",
  "IFCSWITCHINGDEVICE",
  "IFCJUNCTIONBOX",
  "IFCELECTRICAPPLIANCE",
  "IFCELECTRICDISTRIBUTIONBOARD",
  "IFCELECTRICFLOWSTORAGEDEVICE",
  "IFCELECTRICGENERATOR",
  "IFCELECTRICMOTOR",
  "IFCELECTRICTIMECONTROL",
  "IFCPROTECTIVEDEVICE",
  "IFCPROTECTIVEDEVICETRIPPINGUNIT",
  "IFCTRANSFORMER",
  "IFCMOTORCONNECTION",
  "IFCCOMMUNICATIONSAPPLIANCE",
  "IFCAUDIOVISUALAPPLIANCE",
  "IFCMEDICALDEVICE",
  "IFCSOLARDEVICE",
  "IFCVALVE",
  "IFCDAMPER",
  "IFCFLOWMETER",
  "IFCFLOWINSTRUMENT",
  "IFCPUMP",
  "IFCFAN",
  "IFCCOMPRESSOR",
  "IFCTANK",
  "IFCBOILER",
  "IFCCHILLER",
  "IFCBURNER",
  "IFCCOIL",
  "IFCCONDENSER",
  "IFCCOOLINGTOWER",
  "IFCCOOLEDBEAM",
  "IFCENGINE",
  "IFCEVAPORATIVECOOLER",
  "IFCEVAPORATOR",
  "IFCHEATEXCHANGER",
  "IFCHUMIDIFIER",
  "IFCSPACEHEATER",
  "IFCTUBEBUNDLE",
  "IFCUNITARYEQUIPMENT",
  "IFCAIRTOAIRHEATRECOVERY",
  "IFCFILTER",
  "IFCINTERCEPTOR",
  "IFCSENSOR",
  "IFCACTUATOR",
  "IFCALARM",
  "IFCCONTROLLER",
  "IFCUNITARYCONTROLELEMENT",
])

/** Parts aggregated into these (curtain-wall plates/mullions, stair flights,
 * railing members…) take the parent's layer instead of their own type's. */
const PARENT_DECIDES = new Set([
  "IFCCURTAINWALL",
  "IFCROOF",
  "IFCSTAIR",
  "IFCRAMP",
  "IFCRAILING",
  "IFCWALL",
  "IFCWALLSTANDARDCASE",
  "IFCWALLELEMENTEDCASE",
])

/** Layer for an IFC entity name (upper case, e.g. "IFCWALL"). */
export function classifyIfc(type: string, loadBearing = false): Layer {
  if (MEP.has(type) || /^IFC(FLOW|DISTRIBUTION|ENERGYCONVERSION)/.test(type))
    return "mep"
  if (/(TERMINAL|FITTING)$/.test(type)) return "mep"
  if (STRUCT.has(type)) return "struct"
  if (type.startsWith("IFCWALL") && loadBearing) return "struct"
  return "arch"
}

const TYPE_LABELS: Record<string, [vi: string, ja: string]> = {
  IFCWALL: ["Tường", "壁"],
  IFCWALLSTANDARDCASE: ["Tường", "壁"],
  IFCWALLELEMENTEDCASE: ["Tường", "壁"],
  IFCCURTAINWALL: ["Vách kính", "カーテンウォール"],
  IFCDOOR: ["Cửa đi", "ドア"],
  IFCWINDOW: ["Cửa sổ", "窓"],
  IFCROOF: ["Mái", "屋根"],
  IFCSTAIR: ["Cầu thang", "階段"],
  IFCSTAIRFLIGHT: ["Vế thang", "階段（段部）"],
  IFCRAMP: ["Đường dốc", "スロープ"],
  IFCRAMPFLIGHT: ["Đường dốc", "スロープ"],
  IFCRAILING: ["Lan can", "手すり"],
  IFCCOVERING: ["Lớp hoàn thiện", "仕上げ"],
  IFCCHIMNEY: ["Ống khói", "煙突"],
  IFCSHADINGDEVICE: ["Lam che nắng", "日除け"],
  IFCFURNISHINGELEMENT: ["Nội thất", "家具"],
  IFCFURNITURE: ["Nội thất", "家具"],
  IFCBUILDINGELEMENTPROXY: ["Cấu kiện khác", "その他部材"],
  IFCBEAM: ["Dầm", "梁"],
  IFCBEAMSTANDARDCASE: ["Dầm", "梁"],
  IFCCOLUMN: ["Cột", "柱"],
  IFCCOLUMNSTANDARDCASE: ["Cột", "柱"],
  IFCSLAB: ["Sàn", "床スラブ"],
  IFCSLABSTANDARDCASE: ["Sàn", "床スラブ"],
  IFCFOOTING: ["Móng", "基礎"],
  IFCPILE: ["Cọc", "杭"],
  IFCMEMBER: ["Thanh kết cấu", "部材"],
  IFCPLATE: ["Tấm", "プレート"],
  IFCREINFORCINGBAR: ["Cốt thép", "鉄筋"],
  IFCREINFORCINGMESH: ["Lưới thép", "溶接金網"],
  IFCPIPESEGMENT: ["Ống", "配管"],
  IFCPIPEFITTING: ["Phụ kiện ống", "配管継手"],
  IFCDUCTSEGMENT: ["Ống gió", "ダクト"],
  IFCDUCTFITTING: ["Phụ kiện ống gió", "ダクト継手"],
  IFCCABLESEGMENT: ["Cáp điện", "ケーブル"],
  IFCCABLECARRIERSEGMENT: ["Máng cáp", "ケーブルラック"],
  IFCCABLECARRIERFITTING: ["Phụ kiện máng cáp", "ケーブルラック継手"],
  IFCSANITARYTERMINAL: ["Thiết bị vệ sinh", "衛生器具"],
  IFCAIRTERMINAL: ["Miệng gió", "吹出口"],
  IFCLIGHTFIXTURE: ["Đèn", "照明器具"],
  IFCOUTLET: ["Ổ cắm", "コンセント"],
  IFCSWITCHINGDEVICE: ["Công tắc", "スイッチ"],
  IFCELECTRICDISTRIBUTIONBOARD: ["Tủ điện", "分電盤"],
  IFCVALVE: ["Van", "バルブ"],
  IFCPUMP: ["Máy bơm", "ポンプ"],
  IFCFAN: ["Quạt", "ファン"],
  IFCTANK: ["Bồn chứa", "タンク"],
  IFCUNITARYEQUIPMENT: ["Thiết bị điều hòa", "空調機"],
  IFCFIRESUPPRESSIONTERMINAL: ["Đầu phun chữa cháy", "スプリンクラー"],
  IFCFLOWSEGMENT: ["Đường ống", "配管"],
  IFCFLOWFITTING: ["Phụ kiện", "継手"],
  IFCFLOWTERMINAL: ["Thiết bị đầu cuối", "末端機器"],
}

/** Human label for an IFC entity name, e.g. "IFCWALL" → "Tường". */
export function ifcTypeLabel(type: string, locale: Locale): string {
  const l = TYPE_LABELS[type]
  if (l) return locale === "ja" ? l[1] : l[0]
  // Fallback: "IFCFLOWCONTROLLER" → "IfcFlowController"-ish readable form
  return "Ifc" + type.slice(3).charAt(0) + type.slice(4).toLowerCase()
}

/* ------------------------------------------------------------------ */
/* Loader                                                              */
/* ------------------------------------------------------------------ */

export type IfcElement = {
  id: number
  type: string
  layer: Layer
  meshes: THREE_NS.Mesh[]
}

/** A storey that has drawn elements; elevation is world Y in metres. */
export type IfcStorey = { name: string; elevation: number }

export type IfcScene = {
  /** Holds one group per layer (`groups`). */
  root: THREE_NS.Group
  groups: Record<Layer, THREE_NS.Group>
  /** Every drawn product, by IFC expressID. */
  elements: Map<number, IfcElement>
  counts: Record<Layer, number>
  /** Storeys with visible elements, lowest first (for floor plans). */
  storeys: IfcStorey[]
  /** World-space bounds of the whole model (metres, Y up). */
  box: THREE_NS.Box3
  /** Name, size, material, type and storey of a product. */
  getInfo: (id: number) => Promise<Info>
  /** Frees the IFC model and all GPU resources. */
  dispose: () => void
}

export type LoadIfcOptions = {
  locale: Locale
  /** Folder serving web-ifc.wasm, with trailing slash (browser only). */
  wasmPath?: string
  onProgress?: (done: number, total: number) => void
  /** Storey names whose elements are left out, e.g. ["MÓNG"] for foundations. */
  hideStoreys?: string[]
}

type Ref = { value: number } | null | undefined
const refId = (r: Ref) => (r && typeof r.value === "number" ? r.value : 0)
const str = (v: unknown) =>
  v && typeof v === "object" && "value" in v && typeof v.value === "string"
    ? v.value.trim()
    : ""

export async function loadIfc(
  THREE: Three,
  data: Uint8Array,
  { locale, wasmPath, onProgress, hideStoreys }: LoadIfcOptions
): Promise<IfcScene> {
  const WebIFC = await import("web-ifc")
  const api: IfcAPI = new WebIFC.IfcAPI()
  if (wasmPath) api.SetWasmPath(wasmPath, true)
  // Single-threaded: the multi-threaded build needs cross-origin isolation
  // headers that static hosts such as GitHub Pages cannot send.
  await api.Init(undefined, true)
  api.SetLogLevel(WebIFC.LogLevel.LOG_LEVEL_OFF)
  const modelID = api.OpenModel(data, { COORDINATE_TO_ORIGIN: true })

  const line = (id: number) => api.GetLine(modelID, id, false)
  const idsOf = (type: number) => {
    const v = api.GetLineIDsWithType(modelID, type, true)
    const out: number[] = []
    for (let i = 0; i < v.size(); i++) out.push(v.get(i))
    return out
  }
  const typeName = (id: number) =>
    api.GetNameFromTypeCode(api.GetLineType(modelID, id)).toUpperCase()

  // --- Relations: aggregation parents, storeys, load-bearing walls -------
  const parentOf = new Map<number, number>()
  for (const rid of idsOf(WebIFC.IFCRELAGGREGATES)) {
    const rel = line(rid)
    const parent = refId(rel.RelatingObject)
    for (const c of rel.RelatedObjects ?? []) parentOf.set(refId(c), parent)
  }

  const containerOf = new Map<number, number>()
  for (const rid of idsOf(WebIFC.IFCRELCONTAINEDINSPATIALSTRUCTURE)) {
    const rel = line(rid)
    const s = refId(rel.RelatingStructure)
    for (const e of rel.RelatedElements ?? []) containerOf.set(refId(e), s)
  }
  const spaceName = new Map<number, string>()
  const storeyOf = (id: number): string => {
    let cur = id
    for (let guard = 0; guard < 16 && cur; guard++) {
      const s = containerOf.get(cur)
      if (s) {
        if (!spaceName.has(s)) {
          const l = line(s)
          spaceName.set(s, str(l.LongName) || str(l.Name))
        }
        return spaceName.get(s)!
      }
      cur = parentOf.get(cur) ?? 0
    }
    return ""
  }

  const loadBearing = new Set<number>()
  for (const rid of idsOf(WebIFC.IFCRELDEFINESBYPROPERTIES)) {
    const rel = line(rid)
    const pset = line(refId(rel.RelatingPropertyDefinition))
    if (!pset || !/^Pset_(Wall|Slab|Beam|Column)Common$/.test(str(pset.Name)))
      continue
    const yes = (pset.HasProperties ?? []).some((p: Ref) => {
      const prop = line(refId(p))
      const v = prop?.NominalValue?.value
      return (
        str(prop?.Name) === "LoadBearing" &&
        (v === true || v === "T" || v === ".T." || v === "TRUE")
      )
    })
    if (yes) for (const o of rel.RelatedObjects ?? []) loadBearing.add(refId(o))
  }

  // element → material definitions (IfcMaterial, layer sets, profile sets…)
  const materialsOf = new Map<number, number[]>()
  for (const rid of idsOf(WebIFC.IFCRELASSOCIATESMATERIAL)) {
    const rel = line(rid)
    const m = refId(rel.RelatingMaterial)
    if (!m) continue
    for (const o of rel.RelatedObjects ?? []) {
      const id = refId(o)
      materialsOf.set(id, [...(materialsOf.get(id) ?? []), m])
    }
  }
  // occurrences without their own material inherit their type's
  const typeOf = new Map<number, number>()
  for (const rid of idsOf(WebIFC.IFCRELDEFINESBYTYPE)) {
    const rel = line(rid)
    const t = refId(rel.RelatingType)
    for (const o of rel.RelatedObjects ?? []) typeOf.set(refId(o), t)
  }

  // Spatial container walked up to its IfcBuildingStorey (elements may sit
  // in a space, or be parts aggregated into a contained element).
  const storeyIds = new Set(idsOf(WebIFC.IFCBUILDINGSTOREY))
  const storeyIdOf = (id: number): number => {
    let cur = id
    for (let guard = 0; guard < 16 && cur; guard++) {
      let s = containerOf.get(cur)
      if (s) {
        for (let up = 0; up < 8 && s && !storeyIds.has(s); up++)
          s = parentOf.get(s) ?? 0
        return s && storeyIds.has(s) ? s : 0
      }
      cur = parentOf.get(cur) ?? 0
    }
    return 0
  }

  // Project length unit → metres (storey elevations are stored in it).
  const lengthScale = (): number => {
    const prefix: Record<string, number> = { MILLI: 1e-3, CENTI: 1e-2, DECI: 0.1, KILO: 1e3 }
    for (const pid of idsOf(WebIFC.IFCPROJECT)) {
      const units = line(refId(line(pid).UnitsInContext))
      for (const u of units?.Units ?? []) {
        const unit = line(refId(u))
        if (unit?.UnitType?.value !== "LENGTHUNIT") continue
        if (unit.ConversionFactor) {
          const v = line(refId(unit.ConversionFactor))?.ValueComponent?.value
          return typeof v === "number" ? v : 1
        }
        return prefix[String(unit.Prefix?.value ?? "")] ?? 1
      }
    }
    return 1
  }

  const hidden = new Set((hideStoreys ?? []).map((s) => s.trim().toUpperCase()))
  const isHidden = (id: number) =>
    hidden.size > 0 && hidden.has(storeyOf(id).toUpperCase())

  const layerOf = (id: number, type: string): Layer => {
    const parent = parentOf.get(id)
    if (parent) {
      const pType = typeName(parent)
      if (PARENT_DECIDES.has(pType))
        return classifyIfc(pType, loadBearing.has(parent))
    }
    return classifyIfc(type, loadBearing.has(id))
  }

  // --- Geometry -----------------------------------------------------------
  const root = new THREE.Group()
  root.name = "ifc"
  const groups = {} as Record<Layer, THREE_NS.Group>
  for (const l of ["arch", "struct", "mep"] as const) {
    groups[l] = new THREE.Group()
    groups[l].name = l
    root.add(groups[l])
  }

  const geometries = new Map<number, THREE_NS.BufferGeometry>()
  const materials = new Map<string, THREE_NS.MeshStandardMaterial>()
  const elements = new Map<number, IfcElement>()

  const geometry = (gid: number) => {
    let g = geometries.get(gid)
    if (g) return g
    const raw = api.GetGeometry(modelID, gid)
    // interleaved [x, y, z, nx, ny, nz] — views into wasm memory, so copy
    const v = api.GetVertexArray(raw.GetVertexData(), raw.GetVertexDataSize())
    const idx = api.GetIndexArray(raw.GetIndexData(), raw.GetIndexDataSize())
    const n = v.length / 6
    const pos = new Float32Array(n * 3)
    const nor = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      pos.set(v.subarray(i * 6, i * 6 + 3), i * 3)
      nor.set(v.subarray(i * 6 + 3, i * 6 + 6), i * 3)
    }
    g = new THREE.BufferGeometry()
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3))
    g.setAttribute("normal", new THREE.BufferAttribute(nor, 3))
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1))
    raw.delete()
    geometries.set(gid, g)
    return g
  }

  const material = (c: { x: number; y: number; z: number; w: number }) => {
    const key = [c.x, c.y, c.z, c.w].map((n) => n.toFixed(3)).join()
    let m = materials.get(key)
    if (m) return m
    const transparent = c.w < 0.99
    m = new THREE.MeshStandardMaterial({
      color: new THREE.Color().setRGB(c.x, c.y, c.z, THREE.SRGBColorSpace),
      roughness: 0.8,
      metalness: 0,
      transparent,
      opacity: transparent ? Math.max(c.w, 0.15) : 1,
      depthWrite: !transparent,
      // IFC exporters are not consistent about triangle winding
      side: THREE.DoubleSide,
    })
    materials.set(key, m)
    return m
  }

  api.StreamAllMeshes(modelID, (flat, index, total) => {
    const id = flat.expressID
    const type = typeName(id)
    if (!SKIP.has(type) && !isHidden(id)) {
      const layer = layerOf(id, type)
      let el = elements.get(id)
      if (!el) {
        el = { id, type, layer, meshes: [] }
        elements.set(id, el)
      }
      const placed = flat.geometries
      for (let i = 0; i < placed.size(); i++) {
        const pg = placed.get(i)
        if (pg.geomType) continue // curves / points: nothing to fill
        const mat = material(pg.color)
        const mesh = new THREE.Mesh(geometry(pg.geometryExpressID), mat)
        mesh.matrixAutoUpdate = false
        mesh.matrix.fromArray(pg.flatTransformation)
        mesh.userData.ifcId = id
        mesh.castShadow = !mat.transparent
        mesh.receiveShadow = true
        groups[layer].add(mesh)
        el.meshes.push(mesh)
      }
      if (!el.meshes.length) elements.delete(id)
    }
    onProgress?.(index + 1, total)
  })

  root.updateMatrixWorld(true)

  // Storeys that ended up with elements, at their elevation in metres.
  // COORDINATE_TO_ORIGIN only recentres the plan here: checked against door
  // sills, the unit-scaled Elevation already matches world Y.
  const perStorey = new Map<number, number>()
  for (const id of elements.keys()) {
    const s = storeyIdOf(id)
    if (s) perStorey.set(s, (perStorey.get(s) ?? 0) + 1)
  }
  const scale = lengthScale()
  const storeys: IfcStorey[] = [...perStorey.keys()]
    .map((s) => {
      const l = line(s)
      const elev = typeof l.Elevation?.value === "number" ? l.Elevation.value : 0
      return { name: str(l.LongName) || str(l.Name), elevation: elev * scale }
    })
    .sort((a, b) => a.elevation - b.elevation)
  const box = new THREE.Box3().setFromObject(root)
  const counts = { arch: 0, struct: 0, mep: 0 }
  for (const el of elements.values()) counts[el.layer]++

  // --- Info ---------------------------------------------------------------
  const fmt = (n: number) =>
    n.toLocaleString(locale === "ja" ? "ja-JP" : "vi-VN", {
      maximumFractionDigits: 2,
    })

  /** Names of every IfcMaterial reachable from the element's (or its
   * type's) material definition — covers plain materials, layer sets,
   * profile sets, constituent sets and material lists. */
  const materialNames = (id: number) => {
    const names = new Set<string>()
    const seen = new Set<number>()
    const visit = (mid: number, depth: number) => {
      if (!mid || seen.has(mid) || depth > 6) return
      seen.add(mid)
      let l: Record<string, unknown>
      try {
        l = line(mid)
      } catch {
        return // broken reference in the file
      }
      if (l.type === WebIFC.IFCMATERIAL) {
        if (str(l.Name)) names.add(str(l.Name))
        return
      }
      for (const v of Object.values(l)) {
        for (const r of Array.isArray(v) ? v : [v]) {
          // references are { type: 5, value: expressID }
          if (r && typeof r === "object" && r.type === 5) visit(refId(r), depth + 1)
        }
      }
    }
    const own = materialsOf.get(id) ?? []
    const viaType = materialsOf.get(typeOf.get(id) ?? 0) ?? []
    for (const m of own.length ? own : viaType) visit(m, 0)
    return [...names]
  }

  const getInfo = async (id: number): Promise<Info> => {
    const el = elements.get(id)
    const l = line(id)
    const label = ifcTypeLabel(el?.type ?? typeName(id), locale)
    const b = new THREE.Box3()
    for (const m of el?.meshes ?? []) b.expandByObject(m)
    const s = b.getSize(new THREE.Vector3())
    const mats = materialNames(id)
    return {
      name: str(l?.Name) || label,
      // plan width × depth × height (Y is up)
      size: b.isEmpty() ? "—" : `${fmt(s.x)} × ${fmt(s.z)} × ${fmt(s.y)} m`,
      material: mats.length ? mats.join(", ") : "—",
      spec: [label, str(l?.ObjectType)].filter(Boolean).join(" · "),
      location: storeyOf(id) || undefined,
    }
  }

  const dispose = () => {
    for (const g of geometries.values()) g.dispose()
    for (const m of materials.values()) m.dispose()
    root.removeFromParent()
    api.CloseModel(modelID)
  }

  return { root, groups, elements, counts, storeys, box, getInfo, dispose }
}
