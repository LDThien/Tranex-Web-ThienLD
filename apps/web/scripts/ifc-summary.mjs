#!/usr/bin/env node
/**
 * Đọc một file IFC và in tóm tắt theo 3 lớp Kết cấu / Kiến trúc / MEP – Kỹ thuật,
 * dùng đúng bộ đọc mà trang web dùng (lib/ifc/load-ifc.ts).
 *
 *   node scripts/ifc-summary.mjs path/to/model.ifc [vi|ja] [--all] [--hide=MÓNG,...]
 *
 * --all  in thông tin (tên, kích thước, vật liệu, tầng) của mọi cấu kiện,
 *        mặc định chỉ in 3 cấu kiện đầu tiên của mỗi lớp.
 * --hide bỏ qua các tầng (theo tên tầng trong IFC), giống hideStoreys trên web.
 * Cần Node 23.6+ (chạy trực tiếp file .ts).
 */
import { readFileSync, statSync } from "node:fs"
import { basename } from "node:path"

import * as THREE from "three"

import { loadIfc } from "../lib/ifc/load-ifc.ts"

const args = process.argv.slice(2)
const file = args.find((a) => !a.startsWith("--") && !/^(vi|ja)$/.test(a))
const locale = args.includes("ja") ? "ja" : "vi"
const all = args.includes("--all")
const hideArg = args.find((a) => a.startsWith("--hide="))
const hideStoreys = hideArg ? hideArg.slice(7).split(",").filter(Boolean) : undefined
if (!file) {
  console.error("Cách dùng: node scripts/ifc-summary.mjs <file.ifc> [vi|ja] [--all] [--hide=TẦNG,...]")
  process.exit(1)
}

const LAYER_NAME = {
  struct: locale === "ja" ? "構造" : "Kết cấu",
  arch: locale === "ja" ? "意匠（建築）" : "Kiến trúc",
  mep: locale === "ja" ? "設備（MEP）" : "MEP – Kỹ thuật",
}

const t0 = performance.now()
const scene = await loadIfc(THREE, new Uint8Array(readFileSync(file)), { locale, hideStoreys })
const secs = ((performance.now() - t0) / 1000).toFixed(1)

const mb = (statSync(file).size / 1024 / 1024).toFixed(1)
console.log(`\n${basename(file)} — ${mb} MB, đọc trong ${secs}s`)
const s = scene.box.getSize(new THREE.Vector3())
console.log(
  `Kích thước tổng: ${s.x.toFixed(2)} × ${s.z.toFixed(2)} m, cao ${s.y.toFixed(2)} m`
)

for (const layer of ["struct", "arch", "mep"]) {
  const els = [...scene.elements.values()].filter((e) => e.layer === layer)
  console.log(`\n■ ${LAYER_NAME[layer]}: ${els.length} cấu kiện`)
  const byType = new Map()
  for (const e of els) byType.set(e.type, (byType.get(e.type) ?? 0) + 1)
  for (const [type, n] of [...byType].sort((a, b) => b[1] - a[1]))
    console.log(`    ${type.padEnd(32)} ${n}`)
  for (const e of all ? els : els.slice(0, 3)) {
    const info = await scene.getInfo(e.id)
    console.log(
      `    · #${e.id} ${info.name} | ${info.spec} | ${info.size} | ${info.material}` +
        (info.location ? ` | ${info.location}` : "")
    )
  }
}

scene.dispose()
