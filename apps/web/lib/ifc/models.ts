/**
 * Projects with a real BIM model. Put the exported .ifc file in
 * apps/web/public/models/ and map the project id to its path here; the
 * project page then shows that model instead of the generated one.
 *
 * Check a file first with:  node scripts/ifc-summary.mjs public/models/<file>.ifc
 */
const IFC_MODELS: Partial<Record<string, string>> = {
  // "nha-vuon-op-go-thao-dien": "/models/nha-vuon-op-go-thao-dien.ifc",
}

export function getProjectIfc(projectId: string): string | undefined {
  return IFC_MODELS[projectId]
}
