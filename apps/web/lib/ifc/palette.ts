/**
 * "Realistic" colours for IFC elements, chosen from their material names
 * (Vietnamese and English, as Revit exports them) and, failing that, from
 * the element type. Used by the walk mode and the "Màu vật liệu" toggle.
 */

export type Finish = {
  key: string
  color: string
  roughness: number
  metalness: number
  /** Set for see-through finishes (glass). */
  opacity?: number
}

const F = (
  key: string,
  color: string,
  roughness: number,
  metalness = 0,
  opacity?: number
): Finish => ({ key, color, roughness, metalness, opacity })

const GLASS = F("glass", "#a8c9da", 0.05, 0.1, 0.32)
const FROSTED = F("frosted", "#eef1f2", 0.35)
const PAINT_WHITE = F("paint-white", "#f4f3ef", 0.55)
const IRON = F("iron", "#2c2d2f", 0.55, 0.6)
const WOOD = F("wood", "#8a5a36", 0.6)
const LIGHT_WOOD = F("light-wood", "#c49a6c", 0.6)
const TILE = F("tile", "#d9ccb8", 0.45)
const STONE = F("stone", "#9e978a", 0.9)
const GYPSUM = F("gypsum", "#f3f1ec", 0.95)
const PLASTER = F("plaster", "#ece7dd", 0.92)
const ROOF = F("roof", "#3a3f45", 0.5, 0.35)
const CHROME = F("chrome", "#d6d9dc", 0.16, 0.95)
const ALUMINIUM = F("aluminium", "#bfc4c9", 0.35, 0.8)
const STEEL = F("steel", "#50565c", 0.45, 0.7)
const SANITARY = F("sanitary", "#f7f7f4", 0.18)
const FABRIC = F("fabric", "#d2c9bb", 1)
const SOIL = F("soil", "#7c6448", 1)
const BRICK = F("brick", "#b3664b", 0.9)
const CONCRETE = F("concrete", "#c3c0b9", 0.85)

/**
 * First match wins, so for layered elements the finish beats the core:
 * a plastered brick wall reads as plaster, a tiled slab as tile.
 */
const RULES: [RegExp, Finish][] = [
  [/opaque|frosted|mờ/, FROSTED],
  [/kính|kinh|glass|glazed|glazing/, GLASS],
  [/white alu|pure white|ral 9010|trắng/, PAINT_WHITE],
  [/gỗ|wood|walnut|oak|timber|veneer|teak|plywood/, WOOD],
  [/ceramic|gạch ốp|gạch lát|granite|tile|\d{3,4}x\d{3,4}/, TILE],
  [/đá|stone|marble/, STONE],
  [/thạch cao|gypsum|ceiling/, GYPSUM],
  [/vữa|plaster|sơn|paint/, PLASTER],
  [/tôn|roof|mái/, ROOF],
  [/inox|chrome|stainless|polished/, CHROME],
  [/nhôm|alu/, ALUMINIUM],
  [/gang|cast iron|wrought/, IRON],
  [/thép|steel|astm|iron|metal/, STEEL],
  [/porcelain|vitreous|china|sứ|plastic/, SANITARY],
  [/fabric|cover|vải|textile|cushion|mattress/, FABRIC],
  [/đất|soil|earth/, SOIL],
  [/gạch|brick/, BRICK],
  [/btct|bê tông|be tong|concrete|beton|cement/, CONCRETE],
]

/** When no material name matches. */
const BY_TYPE: Record<string, Finish> = {
  IFCDOOR: WOOD,
  IFCWINDOW: ALUMINIUM,
  IFCSLAB: CONCRETE,
  IFCWALL: PLASTER,
  IFCWALLSTANDARDCASE: PLASTER,
  IFCCOLUMN: CONCRETE,
  IFCBEAM: CONCRETE,
  IFCFOOTING: CONCRETE,
  IFCSTAIR: CONCRETE,
  IFCSTAIRFLIGHT: CONCRETE,
  IFCRAMP: CONCRETE,
  IFCRAILING: STEEL,
  IFCMEMBER: STEEL,
  IFCPLATE: GLASS,
  IFCCOVERING: GYPSUM,
  IFCROOF: ROOF,
  IFCFURNISHINGELEMENT: LIGHT_WOOD,
  IFCFURNITURE: LIGHT_WOOD,
  IFCFLOWTERMINAL: SANITARY,
  IFCSANITARYTERMINAL: SANITARY,
}

/**
 * Finish for one mesh of an element. `transparent` is whether the IFC style
 * of that mesh is see-through (glass panes of windows and doors). Returns
 * undefined to keep the colour from the IFC file.
 */
export function finishFor(
  type: string,
  materials: string[],
  transparent: boolean
): Finish | undefined {
  if (transparent) return GLASS
  let best: { i: number; f: Finish } | undefined
  for (const raw of materials) {
    const name = raw.normalize("NFC").toLowerCase()
    RULES.forEach(([re, f], i) => {
      // an opaque mesh is the frame, not the pane
      if (f === GLASS) return
      if ((!best || i < best.i) && re.test(name)) best = { i, f }
    })
  }
  const f = best?.f ?? BY_TYPE[type]
  // Masonry and concrete are rendered and painted in a finished house:
  // show the finish, not the core.
  if (f === BRICK || f === CONCRETE) {
    if (type.startsWith("IFCSTAIR")) return STONE
    if (f === BRICK || type === "IFCBEAM" || type === "IFCCOLUMN") return PLASTER
  }
  return f
}

/** Ground around the building in the realistic look. */
export const GRASS = "#5f8f3e"
