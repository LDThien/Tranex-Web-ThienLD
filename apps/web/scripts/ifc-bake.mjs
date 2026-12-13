#!/usr/bin/env node
/**
 * Đọc sẵn một file IFC thành file mô hình gọn cho web (hình học nhị phân +
 * thông tin cấu kiện), để trình duyệt không phải tải web-ifc và phân tích
 * file IFC mỗi lần mở trang.
 *
 *   node scripts/ifc-bake.mjs models/moon-house.ifc public/models/moon-house.model.bin [--hide=MÓNG,...]
 *
 * Định dạng (nén gzip): "TBIM" | u32 phiên bản | u32 độ dài JSON | JSON |
 * đệm tới bội số 4 | với mỗi hình học: vị trí float32 ×3, pháp tuyến int8 ×3
 * (đệm 4), chỉ số uint16/uint32 (đệm 4). Đọc bằng lib/ifc/load-baked.ts.
 * Cần Node 23.6+ (chạy trực tiếp file .ts).
 */
import { readFileSync, statSync, writeFileSync } from "node:fs"
import { gzipSync } from "node:zlib"

import * as THREE from "three"

import { loadIfc } from "../lib/ifc/load-ifc.ts"

const VERSION = 1
const args = process.argv.slice(2)
const [input, output] = args.filter((a) => !a.startsWith("--"))
const hideArg = args.find((a) => a.startsWith("--hide="))
const hideStoreys = hideArg ? hideArg.slice(7).split(",").filter(Boolean) : undefined
if (!input || !output) {
  console.error("Cách dùng: node scripts/ifc-bake.mjs <vào.ifc> <ra.model.bin> [--hide=TẦNG,...]")
  process.exit(1)
}

const t0 = performance.now()
const data = new Uint8Array(readFileSync(input))
// one pass per language: the info cards are worded per locale
const vi = await loadIfc(THREE, data, { locale: "vi", hideStoreys })
const ja = await loadIfc(THREE, data, { locale: "ja", hideStoreys })

const round = (n, d = 6) => Math.round(n * 10 ** d) / 10 ** d

const geoIndex = new Map()
const geometries = []
const matIndex = new Map()
const materials = []
const chunks = []
let size = 0
const push = (bytes) => {
  chunks.push(bytes)
  size += bytes.byteLength
  const pad = (4 - (size % 4)) % 4
  if (pad) {
    chunks.push(new Uint8Array(pad))
    size += pad
  }
}

const geometryId = (g) => {
  let i = geoIndex.get(g)
  if (i !== undefined) return i
  i = geometries.length
  geoIndex.set(g, i)
  const pos = g.attributes.position.array
  const nor = g.attributes.normal.array
  const idx = g.index.array
  const v = pos.length / 3
  const wide = v > 65535
  const n8 = new Int8Array(nor.length)
  for (let k = 0; k < nor.length; k++) n8[k] = Math.round(Math.max(-1, Math.min(1, nor[k])) * 127)
  push(new Uint8Array(new Float32Array(pos).buffer))
  push(new Uint8Array(n8.buffer))
  push(new Uint8Array((wide ? new Uint32Array(idx) : new Uint16Array(idx)).buffer))
  geometries.push({ v, i: idx.length, wide })
  return i
}

const materialId = (m) => {
  let i = matIndex.get(m)
  if (i !== undefined) return i
  i = materials.length
  matIndex.set(m, i)
  const c = m.color.getRGB({ r: 0, g: 0, b: 0 }, THREE.SRGBColorSpace)
  materials.push([c.r, c.g, c.b, m.transparent ? m.opacity : 1].map((n) => round(n, 4)))
  return i
}

const elements = []
for (const el of vi.elements.values()) {
  const other = ja.elements.get(el.id)
  elements.push({
    id: el.id,
    type: el.type,
    layer: el.layer,
    name: el.name,
    objectType: el.objectType,
    storey: el.storey,
    materials: el.materials,
    meshes: el.meshes.map((m) => ({
      g: geometryId(m.geometry),
      m: materialId(m.material),
      x: m.matrix.elements.map((n) => round(n)),
      n: m.userData.materials,
    })),
    opening: el.opening && {
      x: el.opening.matrix.elements.map((n) => round(n)),
      w: round(el.opening.width, 4),
      op: el.opening.operation,
    },
    info: {
      vi: await vi.getInfo(el.id),
      ja: other ? await ja.getInfo(el.id) : await vi.getInfo(el.id),
    },
  })
}

const json = new TextEncoder().encode(
  JSON.stringify({
    version: VERSION,
    counts: vi.counts,
    storeys: vi.storeys,
    box: [vi.box.min.toArray(), vi.box.max.toArray()],
    materials,
    geometries,
    elements,
  })
)
const head = new Uint8Array(12)
head.set(new TextEncoder().encode("TBIM"), 0)
new DataView(head.buffer).setUint32(4, VERSION, true)
new DataView(head.buffer).setUint32(8, json.byteLength, true)
const jsonPad = (4 - ((12 + json.byteLength) % 4)) % 4
const out = Buffer.concat([head, json, new Uint8Array(jsonPad), ...chunks])
writeFileSync(output, gzipSync(out, { level: 9 }))
vi.dispose()
ja.dispose()

const mb = (n) => (n / 1024 / 1024).toFixed(2)
console.log(
  `${input} (${mb(statSync(input).size)} MB) → ${output} (${mb(statSync(output).size)} MB nén, ` +
    `${mb(out.byteLength)} MB gốc): ${elements.length} cấu kiện, ${geometries.length} hình học, ` +
    `${((performance.now() - t0) / 1000).toFixed(1)}s`
)
