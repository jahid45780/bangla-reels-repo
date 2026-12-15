import type { CharacterDef } from "../types";

export type FacialHair = "none" | "mustache" | "stubble" | "beard";

// Body proportions and flags worked out from a character definition.
export type Build = {
  height: number; // overall figure scale, 1 = adult man
  headK: number; // extra head scale (teens have a slightly bigger head)
  faceW: number; // face width multiplier
  jaw: number; // 0 narrow chin, 1 square jaw
  shoulderW: number; // half shoulder width in drawing units
  hipW: number; // half hip width
  female: boolean;
  child: boolean;
  elder: boolean;
  covered: boolean; // head covered by a sari pallu or scarf
  facial: FacialHair;
  wrinkles: number; // 0 to 1
  stoop: number; // forward lean in degrees
};

export const buildFor = (def: CharacterDef): Build => {
  const female = def.gender === "female";
  const age = def.ageYears;
  const child = age <= 12;
  const teen = age > 12 && age <= 17;
  const look = def.look.toLowerCase();

  let height = child ? 0.6 : age <= 15 ? 0.88 : teen ? 0.93 : 1;
  if (female) height *= 0.95;

  const facial: FacialHair =
    def.accessory === "mustache"
      ? "mustache"
      : /beard/.test(look)
        ? "beard"
        : /stubble/.test(look)
          ? "stubble"
          : "none";

  return {
    height,
    headK: child ? 1.35 : teen ? 1.07 : 1,
    faceW: female ? 0.94 : child ? 1.05 : 1,
    jaw: female ? 0.2 : child ? 0.1 : teen ? 0.45 : 0.7,
    shoulderW: (female ? 66 : 78) - (teen ? 6 : 0),
    hipW: female ? 62 : 58,
    female,
    child,
    elder: age >= 50,
    covered: def.hairStyle === "covered" || (female && def.outfit.kind === "sari" && age >= 35),
    facial,
    wrinkles: age >= 55 ? 1 : age >= 45 ? 0.6 : age >= 35 ? 0.25 : 0,
    stoop: age >= 50 ? 2.5 : 0,
  };
};