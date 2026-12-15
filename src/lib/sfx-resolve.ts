import type { ResolvedSfxCue, SfxCue } from "../types";
import type { Timeline } from "./timeline";

// Turns "line 5 plus 0.1 s" cues into absolute seconds on the real audio timeline.
export const resolveSfx = (cues: SfxCue[], tl: Timeline, totalSec: number): ResolvedSfxCue[] => {
  const out: ResolvedSfxCue[] = [];
  for (const c of cues) {
    let at: number | null = null;
    if (typeof c.atSec === "number") {
      at = c.atSec;
    } else if (typeof c.line === "number") {
      const l = tl.lines[c.line - 1];
      if (l) at = (c.anchor === "end" ? l.t1 : l.t0) + (c.offsetSec ?? 0);
    }
    if (at === null) {
      console.warn(`[sfx] cue ${c.id} has no usable time (atSec or line), skipped`);
      continue;
    }
    at = Math.min(Math.max(0, at), Math.max(0, totalSec - 0.05));
    out.push({ id: c.id, atSec: at, file: c.file, volume: c.volume, note: c.note });
  }
  return out.sort((a, b) => a.atSec - b.atSec);
};