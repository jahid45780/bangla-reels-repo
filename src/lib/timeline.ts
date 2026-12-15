import type { ScriptLine, StoryScript } from "../types";
import { parseCues, wordsFromCues, type TimedWord } from "./srt-words";

// A script line placed on the real audio timeline.
export type AlignedLine = ScriptLine & {
  t0: number; // first spoken word starts
  t1: number; // last spoken word ends
  sceneStart: number; // scene switches in the middle of the pause before the line
  sceneEnd: number;
  quoteT0: number | null; // when the character's own words start (null for pure narration)
  quoteT1: number | null;
  firstWord: number; // index range in timeline.words, end exclusive
  endWord: number;
};

export type Timeline = {
  lines: AlignedLine[];
  words: TimedWord[];
  totalSec: number;
  aligned: boolean; // false means the SRT was missing, script timestamps were scaled instead
};

// Minimum pause that counts as a line break between two words.
const MIN_LINE_GAP = 0.15;

// Moves an estimated line boundary to the biggest pause within two words of it.
const snap = (words: TimedWord[], estimate: number): number => {
  let best = estimate;
  let bestScore = -Infinity;
  let bestGap = 0;
  for (let k = Math.max(1, estimate - 2); k <= Math.min(words.length - 1, estimate + 2); k++) {
    const gap = words[k].startSec - words[k - 1].endSec;
    const score = gap - 0.01 * Math.abs(k - estimate);
    if (score > bestScore) {
      bestScore = score;
      best = k;
      bestGap = gap;
    }
  }
  return bestGap >= MIN_LINE_GAP ? best : estimate;
};

// Index of the first SRT word of every line. Word counts from the script give the
// estimate, real pauses fix the small differences.
const lineStarts = (lines: ScriptLine[], words: TimedWord[]): number[] => {
  const n = words.length;
  const weights = lines.map((l) => Math.max(1, l.wordCount));
  const total = weights.reduce((a, b) => a + b, 0);
  const starts = [0];
  let cum = 0;
  for (let i = 1; i < lines.length; i++) {
    cum += weights[i - 1];
    const estimate = Math.min(Math.max(1, Math.round((cum * n) / total)), n - 1);
    let idx = snap(words, estimate);
    const min = starts[i - 1] + 1;
    const max = n - (lines.length - i); // keep one word for every remaining line
    idx = Math.max(min, Math.min(idx, max));
    starts.push(idx);
  }
  return starts;
};

type Base = { t0: number; t1: number; first: number; end: number };

export const buildTimeline = (script: StoryScript, srtText: string, totalSec: number): Timeline => {
  const lines = script.lines;
  const words = wordsFromCues(parseCues(srtText));
  const aligned = lines.length > 0 && words.length >= lines.length;
  const base: Base[] = [];

  if (aligned) {
    const starts = lineStarts(lines, words);
    lines.forEach((_, i) => {
      const first = starts[i];
      const end = i + 1 < lines.length ? starts[i + 1] : words.length;
      base.push({ t0: words[first].startSec, t1: words[end - 1].endSec, first, end });
    });
  } else {
    // No usable SRT: scale the script timestamps to the audio length.
    const scriptEnd = Math.max(1, lines.length ? lines[lines.length - 1].endSec : 1);
    const k = Math.max(0.1, totalSec) / scriptEnd;
    lines.forEach((l) => base.push({ t0: l.startSec * k, t1: l.endSec * k, first: 0, end: 0 }));
  }

  // Scenes switch in the middle of the pause between two lines.
  const sceneStarts = lines.map((_, i) => (i === 0 ? 0 : (base[i - 1].t1 + base[i].t0) / 2));
  for (let i = 1; i < sceneStarts.length; i++) {
    sceneStarts[i] = Math.max(sceneStarts[i], sceneStarts[i - 1] + 0.05);
  }

  const quoteWindow = (l: ScriptLine, b: Base): [number | null, number | null] => {
    if (l.quoteStartWord === null || l.quoteEndWord === null || l.speakerIds.length === 0) {
      return [null, null];
    }
    const w = Math.max(1, l.wordCount);
    const m = b.end - b.first;
    if (!aligned || m <= 0) {
      const span = b.t1 - b.t0;
      return [b.t0 + (l.quoteStartWord / w) * span, b.t0 + (l.quoteEndWord / w) * span];
    }
    const a = Math.min(b.end - 1, b.first + Math.floor((l.quoteStartWord * m) / w));
    const z = Math.max(a + 1, Math.min(b.end, b.first + Math.ceil((l.quoteEndWord * m) / w)));
    return [words[a].startSec, words[z - 1].endSec];
  };

  const out: AlignedLine[] = lines.map((l, i) => {
    const b = base[i];
    const [quoteT0, quoteT1] = quoteWindow(l, b);
    return {
      ...l,
      t0: b.t0,
      t1: Math.max(b.t1, b.t0 + 0.05),
      sceneStart: sceneStarts[i],
      sceneEnd: i + 1 < lines.length ? sceneStarts[i + 1] : Math.max(totalSec, sceneStarts[i] + 0.05),
      quoteT0,
      quoteT1,
      firstWord: b.first,
      endWord: b.end,
    };
  });

  return { lines: out, words, totalSec, aligned };
};

// The line whose scene is on screen at time t.
export const lineAt = (tl: Timeline, t: number): AlignedLine => {
  for (let i = tl.lines.length - 1; i >= 0; i--) {
    if (t >= tl.lines[i].sceneStart) return tl.lines[i];
  }
  return tl.lines[0];
};

// Ids of the characters whose own words are being spoken at time t.
// Narration (off-screen narrator) never appears here, so no mouth moves for it.
export const speakersAt = (tl: Timeline, t: number): string[] => {
  const ids: string[] = [];
  for (const l of tl.lines) {
    if (l.quoteT0 === null || l.quoteT1 === null) continue;
    if (t >= l.quoteT0 - 0.04 && t <= l.quoteT1 + 0.12) {
      for (const id of l.speakerIds) if (!ids.includes(id)) ids.push(id);
    }
  }
  return ids;
};