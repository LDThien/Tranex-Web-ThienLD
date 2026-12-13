/**
 * Loads a model pre-read from IFC by scripts/ifc-bake.mjs: plain geometry
 * buffers plus the element data the viewer needs, so the browser skips
 * web-ifc (1.7 MB of wasm) and parsing the IFC text. Builds the same
 * IfcScene as loadIfc().
 *
 * Like load-ifc.ts, keep this file free of runtime imports so Node can run it.
 */
import type * as THREE_NS from "three"

import type { Info, Layer } from "@/lib/house-model"
import type { IfcElement, IfcScene, IfcStorey } from "@/lib/ifc/load-ifc"
import type { Locale } from "@/lib/i18n/types"

type Three = typeof THREE_NS

type BakedElement = {
  id: number
  type: string
  layer: Layer
  name: string
  objectType: string
  storey: number
  materials: string[]
  meshes: { g: number; m: number; x: number[]; n: string[] }[]
  opening?: { x: number[]; w: number; op: string }
  info: Record<Locale, Info>
}

type Baked = {
  version: number
  counts: Record<Layer, number>
  storeys: IfcStorey[]
  box: [number[], number[]]
  materials: [number, number, number, number][]
  geometries: { v: number; i: number; wide: boolean }[]
  elements: BakedElement[]
}

const MAGIC = "TBIM"

/** True when the bytes look like a baked model (gzipped or not). */
const isGzip = (b: Uint8Array) => b[0] === 0x1f && b[1] === 0x8b

async function gunzip(data: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream("gzip"))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

export async function loadBakedIfc(
  THREE: Three,
  input: Uint8Array,
  { locale }: { locale: Locale }
): Promise<IfcScene> {
  // the host may already have undone the gzip (Content-Encoding)
  const data = isGzip(input) ? await gunzip(input) : input
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
  if (new TextDecoder().decode(data.subarray(0, 4)) !== MAGIC)
    throw new Error("Not a baked IFC model")
  const jsonLength = view.getUint32(8, true)
  const meta = JSON.parse(
    new TextDecoder().decode(data.subarray(12, 12 + jsonLength))
  ) as Baked
  let at = 12 + jsonLength
  const align = () => {
    at += (4 - (at % 4)) % 4
  }
  align()

  // Slices are copied so each attribute owns an aligned buffer.
  const take = <T>(Ctor: { new (b: ArrayBuffer): T; BYTES_PER_ELEMENT: number }, n: number) => {
    const bytes = n * Ctor.BYTES_PER_ELEMENT
    const out = new Ctor(data.slice(at, at + bytes).buffer)
    at += bytes
    align()
    return out
  }
  const geometries = meta.geometries.map(({ v, i, wide }) => {
    const pos = take(Float32Array, v * 3)
    const nor = take(Int8Array, v * 3)
    const idx = wide ? take(Uint32Array, i) : take(Uint16Array, i)
    const g = new THREE.BufferGeometry()
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3))
    g.setAttribute("normal", new THREE.BufferAttribute(nor, 3, true))
    g.setIndex(new THREE.BufferAttribute(idx, 1))
    return g
  })

  // Same look as loadIfc() for the IFC style colours.
  const materials = meta.materials.map(([r, g, b, a]) => {
    const transparent = a < 0.99
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace),
      roughness: 0.8,
      metalness: 0,
      transparent,
      opacity: transparent ? a : 1,
      depthWrite: !transparent,
      side: THREE.DoubleSide,
    })
  })

  const root = new THREE.Group()
  root.name = "ifc"
  const groups = {} as Record<Layer, THREE_NS.Group>
  for (const l of ["arch", "struct", "mep"] as const) {
    groups[l] = new THREE.Group()
    groups[l].name = l
    root.add(groups[l])
  }

  const elements = new Map<number, IfcElement>()
  const info = new Map<number, Info>()
  for (const e of meta.elements) {
    const el: IfcElement = {
      id: e.id,
      type: e.type,
      layer: e.layer,
      meshes: [],
      materials: e.materials,
      name: e.name,
      objectType: e.objectType,
      storey: e.storey,
      opening: e.opening && {
        matrix: new THREE.Matrix4().fromArray(e.opening.x),
        width: e.opening.w,
        operation: e.opening.op,
      },
    }
    for (const m of e.meshes) {
      const mat = materials[m.m]!
      const mesh = new THREE.Mesh(geometries[m.g], mat)
      mesh.matrixAutoUpdate = false
      mesh.matrix.fromArray(m.x)
      mesh.userData.ifcId = e.id
      mesh.userData.materials = m.n
      mesh.castShadow = !mat.transparent
      mesh.receiveShadow = true
      groups[e.layer].add(mesh)
      el.meshes.push(mesh)
    }
    elements.set(e.id, el)
    info.set(e.id, e.info[locale] ?? e.info.vi)
  }
  root.updateMatrixWorld(true)

  const [min, max] = meta.box
  return {
    root,
    groups,
    elements,
    counts: meta.counts,
    storeys: meta.storeys,
    box: new THREE.Box3(
      new THREE.Vector3().fromArray(min!),
      new THREE.Vector3().fromArray(max!)
    ),
    getInfo: async (id) =>
      info.get(id) ?? { name: "—", size: "—", material: "—", spec: "—" },
    dispose: () => {
      for (const g of geometries) g.dispose()
      for (const m of materials) m.dispose()
      root.removeFromParent()
    },
  }
}
