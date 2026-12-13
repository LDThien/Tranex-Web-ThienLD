/**
 * Projects with a real BIM model. Put the exported .ifc file in
 * apps/web/public/models/ and map the project id to its path here; the
 * project page then shows that model instead of the generated one.
 *
 * Check a file first with:  node scripts/ifc-summary.mjs public/models/<file>.ifc
 */
export type IfcModel = {
  /** Path under /public. */
  src: string
  /** Storeys left out of the view (by IFC storey name), e.g. foundations. */
  hideStoreys?: string[]
}

const IFC_MODELS: Partial<Record<string, IfcModel>> = {
  // Revit 2023 export (IFC2X3) of the timber-clad garden house
  "nha-vuon-op-go-thao-dien": { src: "/models/moon-house.ifc", hideStoreys: ["MÓNG"] },
}

export function getProjectIfc(projectId: string): IfcModel | undefined {
  return IFC_MODELS[projectId]
}
