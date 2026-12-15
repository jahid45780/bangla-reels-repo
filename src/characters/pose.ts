import { noise01 } from "../lib/random";
import { lineAt, speakersAt, type Timeline } from "../lib/timeline";
import type { CharacterDef, Emotion, MouthShape } from "../types";

// ---------------------------------------------------------------------------
// Face look per emotion
// ---------------------------------------------------------------------------
export type FaceLook = {
  eyeOpen: number; // 1 normal, above 1 wide, below 1 droopy
  squint: number; // 0 open, about 0.9 happy closed eyes
  browLift: number; // pixels, positive raises both brows
  browTilt: number; // degrees, positive angry (inner ends down), negative sad
  browAsym: number; // extra lift of the left brow only
  smile: number; // -1 frown to 1 big smile
  lookX: number;
  lookY: number;
  mouthOverride: MouthShape | null; // used only while the character is not speaking
  tears: boolean;
  sweat: boolean;
  blush: number;
  anger: boolean;
};

const L = (o: Partial<FaceLook>): FaceLook => ({
  eyeOpen: 1,
  squint: 0,
  browLift: 0,
  browTilt: 0,
  browAsym: 0,
  smile: 0.15,
  lookX: 0,
  lookY: 0,
  mouthOverride: null,
  tears: false,
  sweat: false,
  blush: 0,
  anger: false,
  ...o,
});

export const LOOKS: Record<Emotion, FaceLook> = {
  neutral: L({}),
  happy: L({ browLift: 3, smile: 0.85, squint: 0.15, blush: 0.25 }),
  sad: L({ browTilt: -14, smile: -0.7, squint: 0.2, eyeOpen: 0.9 }),
  angry: L({ browTilt: 17, browLift: -4, smile: -0.6, squint: 0.3, blush: 0.5, anger: true }),
  shocked: L({ browLift: 13, eyeOpen: 1.3, smile: 0, mouthOverride: "E" }),
  cry: L({ browTilt: -15, squint: 0.45, smile: -0.9, tears: true, mouthOverride: "C" }),
  laugh: L({ browLift: 4, squint: 0.9, smile: 1, mouthOverride: "D", blush: 0.3 }),
  scared: L({ browTilt: -11, browLift: 9, eyeOpen: 1.2, smile: -0.4, sweat: true, mouthOverride: "B" }),
  sleepy: L({ squint: 0.7, browLift: -2, smile: 0, eyeOpen: 0.8 }),
  sneaky: L({ squint: 0.4, browTilt: 8, browAsym: 6, smile: 0.6 }),
};

// Listeners show the same emotion, a little weaker than the speaker.
const scaleLook = (l: FaceLook, k: number): FaceLook => ({
  ...l,
  eyeOpen: 1 + (l.eyeOpen - 1) * k,
  squint: l.squint * k,
  browLift: l.browLift * k,
  browTilt: l.browTilt * k,
  browAsym: l.browAsym * k,
  smile: l.smile * k,
  blush: l.blush * k,
});

// ---------------------------------------------------------------------------
// Arm gestures. u = upper arm angle, f = forearm angle, in degrees.
// 0 hangs straight down, 90 points sideways away from the body, 180 points up,
// above 180 swings back towards the body. The left arm mirrors the right arm.
// ---------------------------------------------------------------------------
export type ArmPose = { u: number; f: number };
type Gesture = { r: ArmPose; l: ArmPose };

const G = {
  rest: { r: { u: 6, f: 10 }, l: { u: 6, f: 10 } },
  rest2: { r: { u: 10, f: 22 }, l: { u: 8, f: 14 } },
  talkA: { r: { u: 38, f: 125 }, l: { u: 6, f: 12 } },
  talkB: { r: { u: 50, f: 140 }, l: { u: 30, f: 110 } },
  talkC: { r: { u: 25, f: 95 }, l: { u: 25, f: 95 } },
  point: { r: { u: 75, f: 82 }, l: { u: 6, f: 12 } },
  shock: { r: { u: 42, f: 178 }, l: { u: 42, f: 178 } },
  fist: { r: { u: 30, f: 160 }, l: { u: 8, f: 16 } },
  shrug: { r: { u: 28, f: 100 }, l: { u: 28, f: 100 } },
  cover: { r: { u: 108, f: 272 }, l: { u: 108, f: 272 } },
} satisfies Record<string, Gesture>;

const SLOT = 0.9; // seconds per gesture slot
const BLEND = 0.3; // seconds to move from one gesture to the next

const smooth = (x: number): number => x * x * (3 - 2 * x);
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

const pickGesture = (
  def: CharacterDef,
  tl: Timeline,
  slotTime: number,
  slot: number,
  seed: string,
): Gesture => {
  const line = lineAt(tl, slotTime);
  const speaking = speakersAt(tl, slotTime).includes(def.id);
  const em = line.emotion;
  const n = noise01(`${seed}:g`, slot);

  if (em === "shocked" || em === "scared") return G.shock; // everyone reacts
  if (em === "cry") return G.cover;
  if (speaking) {
    if (em === "angry") return n < 0.5 ? G.fist : G.point;
    if (em === "laugh") return G.shrug;
    const set = [G.talkA, G.talkB, G.talkC, G.shrug, G.point, G.talkA];
    return set[Math.floor(n * set.length) % set.length];
  }
  if (em === "laugh") return G.shrug;
  return n < 0.5 ? G.rest : G.rest2;
};

// ---------------------------------------------------------------------------
// Blinking: one blink in every 3.1 second slot, at a seeded moment.
// ---------------------------------------------------------------------------
const blinkAmount = (seed: string, t: number): number => {
  const period = 3.1;
  const k = Math.floor(t / period);
  const start = k * period + 0.5 + 2.0 * noise01(`${seed}:b`, k);
  const d = t - start;
  const dur = 0.16;
  if (d < 0 || d > dur) return 0;
  return Math.sin((d / dur) * Math.PI);
};

// ---------------------------------------------------------------------------
// Full pose of one character at time t (seconds). Pure function of its inputs,
// so every render chunk gives the same result.
// ---------------------------------------------------------------------------
export type Pose = {
  speaking: boolean;
  emotion: Emotion;
  rArm: ArmPose;
  lArm: ArmPose;
  bobY: number; // body up and down, pixels
  swayX: number; // body side to side, pixels
  headTilt: number; // degrees
  headDrop: number; // pixels the head sinks (sad, sleepy)
  squash: number; // vertical scale, comic bounce
  look: FaceLook;
};

export const poseFor = (def: CharacterDef, tl: Timeline, t: number, seed: string): Pose => {
  const line = lineAt(tl, t);
  const speaking = speakersAt(tl, t).includes(def.id);
  const em = line.emotion;
  const phase = noise01(`${seed}:ph`, 0) * Math.PI * 2;

  // Arms: blend between the gesture of this slot and the previous slot.
  const slot = Math.floor(t / SLOT);
  const into = t - slot * SLOT;
  const cur = pickGesture(def, tl, (slot + 0.5) * SLOT, slot, seed);
  const prev = pickGesture(def, tl, (slot - 0.5) * SLOT, slot - 1, seed);
  const k = smooth(Math.min(1, into / BLEND));
  const wob = speaking ? Math.sin(t * 7 + phase) * 5 : 0;
  const rArm: ArmPose = { u: lerp(prev.r.u, cur.r.u, k), f: lerp(prev.r.f, cur.r.f, k) + wob };
  const lArm: ArmPose = { u: lerp(prev.l.u, cur.l.u, k), f: lerp(prev.l.f, cur.l.f, k) - wob * 0.6 };

  // Body: breathing and sway, plus comic reactions.
  let bobY = Math.sin((t * Math.PI * 2) / 3.6 + phase) * 3;
  const swayX = Math.sin((t * Math.PI * 2) / 5.2 + phase * 1.3) * 4;
  let headTilt = Math.sin(t * 1.3 + phase) * 1.5;
  let headDrop = 0;
  let squash = 1;

  if (speaking) {
    headTilt += Math.sin(t * 3.1 + phase) * 2;
    headDrop += Math.sin(t * 5.3 + phase) * 2.2;
  }
  if (em === "shocked" || em === "scared") {
    const x = Math.max(0, 1 - (t - line.sceneStart) / 0.25);
    bobY -= 16 * x * x;
  }
  if (em === "laugh") {
    bobY += Math.sin(t * 15) * 5;
    squash = 1 + Math.sin(t * 15) * 0.012;
  }
  if (em === "sad" || em === "cry") headDrop += 6;
  if (em === "sleepy") {
    headDrop += 8 + Math.sin(t * 0.9 + phase) * 5;
    headTilt += Math.sin(t * 0.6 + phase) * 4;
  }

  // Face: emotion look, blink and a small eye dart (steady when speaking).
  const base = scaleLook(LOOKS[em], speaking ? 1 : 0.7);
  const dartStep = Math.floor(t / 1.3);
  const dart = speaking ? 0.3 : 1;
  const look: FaceLook = {
    ...base,
    eyeOpen: base.eyeOpen * (1 - blinkAmount(seed, t)),
    lookX: (noise01(`${seed}:lx`, dartStep) - 0.5) * 7 * dart,
    lookY: (noise01(`${seed}:ly`, dartStep) - 0.5) * 3 * dart,
  };

  return { speaking, emotion: em, rArm, lArm, bobY, swayX, headTilt, headDrop, squash, look };
};