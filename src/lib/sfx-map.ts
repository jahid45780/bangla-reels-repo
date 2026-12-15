import type { BackgroundKind, SceneBeat, SfxCue } from "../types";

// Turns the "SFX: ..." notes of the storyboard into editable sound effect cues,
// and tells the rest of the project which sound files exist by name.

const REMOTE = "https://remotion.media";

type Rule = {
  test: RegExp;
  slug: string;
  file: string;
  volume: number;
  anchor: "start" | "end";
  offsetSec: number;
};

const rule = (
  test: RegExp,
  slug: string,
  file: string,
  volume = 0.6,
  anchor: "start" | "end" = "start",
  offsetSec = 0.1,
): Rule => ({ test, slug, file, volume, anchor, offsetSec });

// First match wins. Files without https are local files in public/sfx.
export const SFX_RULES: Rule[] = [
  rule(/angelic/, "angelic-sparkle", "sparkle-angelic.wav", 0.5),
  rule(/sparkle/, "sparkle", "sparkle.wav", 0.5),
  rule(/power[- ]?(down|off)/, "power-down", "power-down.wav", 0.7),
  rule(/mosquito/, "mosquito-buzz", "mosquito-buzz.wav", 0.45),
  rule(/slap/, "slap", "slap.wav", 0.65),
  rule(/dramatic sting/, "dramatic-sting", "dramatic-sting.wav", 0.65),
  rule(/comic fail/, "comic-fail", "comic-fail.wav", 0.65, "end", -0.35),
  rule(/(comic|laugh) sting/, "comic-sting", "comic-sting.wav", 0.65, "end", -0.35),
  rule(/game start/, "game-start", "game-start.wav", 0.5),
  rule(/game alert/, "game-alert", "game-alert.wav", 0.5),
  rule(/door creak/, "door-creak", "door-creak.wav", 0.55),
  rule(/heartbeat/, "heartbeat", "heartbeat.wav", 0.5),
  rule(/gasp/, "gasp", "gasp.wav", 0.55),
  rule(/nervous laugh/, "nervous-laugh", "nervous-laugh.wav", 0.5),
  rule(/snore/, "snore", "snore.wav", 0.5),
  rule(/alarm/, "alarm", "alarm.wav", 0.55),
  rule(/standoff/, "western-standoff", "western-standoff.wav", 0.5),
  rule(/record scratch/, "record-scratch", `${REMOTE}/record-scratch.wav`, 0.6, "start", 0.2),
  rule(/horn/, "car-horn", "car-horn.wav", 0.5),
  rule(/\bmic\b/, "mic-tap", "mic-tap.wav", 0.5),
  rule(/crowd/, "crowd-rush", "crowd-rush.wav", 0.55),
  rule(/wobble/, "wobble", "wobble.wav", 0.5),
  rule(/beep/, "warning-beep", "warning-beep.wav", 0.5),
  rule(/birds/, "birds", "birds.wav", 0.4),
  rule(/laughter/, "laughter-crowd", "laughter-crowd.wav", 0.5, "end", -0.6),
  rule(/whoosh/, "whoosh", `${REMOTE}/whoosh.wav`, 0.45),
  rule(/impact/, "impact", "impact.wav", 0.65),
  rule(/running feet|footsteps/, "running-feet", "running-feet.wav", 0.5),
];

// Camera notes that deserve a whoosh when the storyboard names no sound.
const WHOOSH_CAMERA = /whip|fast zoom|quick cut|fast pull|sudden zoom|fast exit/i;

export const buildSfxCues = (storyId: string, scenes: SceneBeat[]): SfxCue[] => {
  const cues: SfxCue[] = [];
  for (const scene of scenes) {
    const text = (scene.sfx ?? "").toLowerCase();
    let handled = false;

    if (text) {
      if (/comedic pause/.test(text)) {
        handled = true; // silence on purpose
      } else {
        const r = SFX_RULES.find((x) => x.test.test(text));
        if (r) {
          cues.push({
            id: `${storyId}-s${scene.index}-${r.slug}`,
            line: scene.index,
            anchor: r.anchor,
            offsetSec: r.offsetSec,
            file: r.file,
            volume: r.volume * (/louder/.test(text) ? 1.3 : 1),
            note: scene.sfx ?? undefined,
          });
          handled = true;
        }
      }
    }

    if (!handled && WHOOSH_CAMERA.test(scene.camera)) {
      cues.push({
        id: `${storyId}-s${scene.index}-whoosh`,
        line: scene.index,
        anchor: "start",
        offsetSec: 0,
        file: `${REMOTE}/whoosh.wav`,
        volume: 0.35,
        note: scene.camera,
      });
    }
  }
  return cues;
};

export const isRemote = (file: string) => /^https?:\/\//i.test(file);

// Ambience loop for every background: public/ambience/<kind>.mp3
export const ambienceFile = (kind: BackgroundKind) => `${kind}.mp3`;