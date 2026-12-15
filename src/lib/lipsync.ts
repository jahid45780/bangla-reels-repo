import type { MouthCue, MouthShape } from "../types";
import { noise01 } from "./random";
import type { TimedWord } from "./srt-words";

// Two Rhubarb shapes and a mix factor from 0 to 1. Sprites cross-fade between them.
export type MouthBlend = { from: MouthShape; to: MouthShape; mix: number };

export const CLOSED: MouthBlend = { from: "X", to: "X", mix: 0 };

// How open each Rhubarb shape is (0 closed, 1 wide). Used by simple mouth drawings.
// A closed (P B M), B slightly open, C open, D wide, E rounded, F pucker (oo),
// G teeth on lip (f v), H tongue up (l), X idle.
export const MOUTH_OPEN: Record<MouthShape, number> = {
  A: 0,
  B: 0.25,
  C: 0.5,
  D: 0.95,
  E: 0.45,
  F: 0.3,
  G: 0.2,
  H: 0.55,
  X: 0,
};

const BLEND_SEC = 0.07; // time to blend into a new shape

const smooth = (x: number) => x * x * (3 - 2 * x);

// Mouth shape from Rhubarb cues at time t (seconds). Binary search, then a short blend.
export const mouthAt = (cues: MouthCue[], t: number): MouthBlend => {
  if (cues.length === 0) return CLOSED;
  let lo = 0;
  let hi = cues.length - 1;
  let idx = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (cues[mid].start <= t) {
      idx = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  if (idx < 0) return CLOSED;
  const cur = cues[idx];
  if (idx === cues.length - 1 && t >= cur.end) return CLOSED;
  if (idx > 0) {
    const since = t - cur.start;
    const prev = cues[idx - 1].value;
    if (since < BLEND_SEC && prev !== cur.value) {
      return { from: prev, to: cur.value, mix: smooth(Math.max(0, since) / BLEND_SEC) };
    }
  }
  return { from: cur.value, to: cur.value, mix: 0 };
};

const FLAP: MouthShape[] = ["C", "D", "B", "E", "C", "D", "F", "B"];

// Fallback when there is no mouth.json: the mouth opens only while a word is spoken
// and changes shape about every 110 ms. Seeded, so every render chunk is identical.
export const flapMouth = (words: TimedWord[], t: number, key: string): MouthBlend => {
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (w.startSec > t) break;
    if (t >= w.startSec && t < w.endSec) {
      const step = Math.floor((t - w.startSec) / 0.11);
      const shape = FLAP[Math.floor(noise01(key, i * 31 + step) * FLAP.length)];
      return { from: shape, to: shape, mix: 0 };
    }
  }
  return CLOSED;
};

export const mouthOpenness = (b: MouthBlend): number =>
  MOUTH_OPEN[b.from] + (MOUTH_OPEN[b.to] - MOUTH_OPEN[b.from]) * b.mix;