import { parseSrt } from "@remotion/captions";
import type { Caption } from "@remotion/captions";

// One word with its own time range, cut out of an SRT cue.
export type TimedWord = {
  text: string;
  startSec: number;
  endSec: number;
  cue: number; // index of the SRT cue this word came from
};

const cleanSrt = (input: string): string => input.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");

// Parses SRT text into cues. Returns an empty list for empty or broken input.
export const parseCues = (srtText: string): Caption[] => {
  if (!srtText.trim()) return [];
  try {
    return parseSrt({ input: cleanSrt(srtText) }).captions;
  } catch {
    return [];
  }
};

// Letters, digits and combining marks only, so punctuation does not stretch a word.
const weight = (w: string): number =>
  Math.max(1, Array.from(w.replace(/[^\p{L}\p{N}\p{M}]/gu, "")).length);

// The SRT only has cue timing (up to 4 words per cue), so word timing inside a cue is
// spread by word length. The error is small because cues are short.
export const wordsFromCues = (cues: Caption[]): TimedWord[] => {
  const out: TimedWord[] = [];
  cues.forEach((cue, ci) => {
    const tokens = cue.text.split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return;
    const start = cue.startMs / 1000;
    const end = Math.max(cue.endMs / 1000, start + 0.05);
    const total = tokens.reduce((sum, t) => sum + weight(t), 0);
    let acc = 0;
    for (const tok of tokens) {
      const w = weight(tok);
      out.push({
        text: tok,
        startSec: start + (acc / total) * (end - start),
        endSec: start + ((acc + w) / total) * (end - start),
        cue: ci,
      });
      acc += w;
    }
  });
  return out;
};