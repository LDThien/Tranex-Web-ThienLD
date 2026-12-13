/**
 * Projects with a real BIM model; the project page then shows that model
 * instead of the generated one.
 *
 * Keep the exported .ifc in apps/web/models/ (not served) and bake it into
 * a compact file the browser loads in a fraction of the time:
 *   node scripts/ifc-summary.mjs models/<file>.ifc        (check it)
 *   node scripts/ifc-bake.mjs models/<file>.ifc public/models/<file>.model.bin
 * A plain .ifc under public/ also works (read in the browser with web-ifc,
 * much slower).
 */
export type IfcModel = {
  /** Path under /public: a baked .model.bin, or an .ifc. */
  src: string
  /** Storeys left out of the view (by IFC storey name), e.g. foundations. */
  hideStoreys?: string[]
}

const IFC_MODELS: Partial<Record<string, IfcModel>> = {
  // Revit 2023 export (IFC2X3) of the timber-clad garden house
  "nha-vuon-op-go-thao-dien": { src: "/models/moon-house.model.bin" },
}

export function getProjectIfc(projectId: string): IfcModel | undefined {
  return IFC_MODELS[projectId]
}
