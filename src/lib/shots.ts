import type { SceneBeat, ScriptLine } from "../types";

// Camera behaviour for one scene.
//   wide  : almost still, very slow drift
//   push  : slow push in (emotional or tense beats)
//   punch : fast zoom that settles, with a short shake (comedy beats, shocks)
//   shake : steady small shake (anger, chaos)
export type Shot = "wide" | "push" | "punch" | "shake";

export const shotFor = (line: ScriptLine, beat?: SceneBeat): Shot => {
  const cam = (beat?.camera ?? "").toLowerCase();
  if (/shake|rumble/.test(cam)) return "shake";
  if (/whip|fast|quick|sudden|snap|smash|punch|crash/.test(cam)) return "punch";
  if (/slow|push|close|zoom in|creep|dolly/.test(cam)) return "push";

  switch (line.emotion) {
    case "shocked":
    case "scared":
    case "laugh":
      return "punch";
    case "angry":
      return "shake";
    case "sad":
    case "cry":
    case "sleepy":
    case "sneaky":
      return "push";
    default:
      return "wide";
  }
};