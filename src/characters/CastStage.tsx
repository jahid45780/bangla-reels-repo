import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { CLOSED } from "../lib/lipsync";
import type { StageState } from "../lib/stage";
import type { Timeline } from "../lib/timeline";
import type { CharacterDef } from "../types";
import { buildFor } from "./build";
import { Character } from "./Character";

type Props = {
  characters: CharacterDef[];
  stage: StageState;
  timeline: Timeline;
  seed: string;
};

const smooth = (x: number): number => x * x * (3 - 2 * x);
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;

const tokensOf = (s: string): string[] =>
  s
    .normalize("NFC")
    .replace(/[\u200c\u200d]/g, "")
    .split(/[\s,.;:!?\u0964\u2026"'()\u2013\u2014-]+/)
    .filter(Boolean);

// Position of the first word that names this character (last word of the Bangla name).
const mentionAt = (def: CharacterDef, toks: string[]): number => {
  const words = tokensOf(def.nameBn);
  const key = words[words.length - 1] ?? def.nameBn;
  return toks.findIndex((tk) => (key.length >= 3 ? tk.startsWith(key) : tk === key));
};

// Who the camera is on during a line: the speaker, else the first character named, else
// whoever was in focus before.
const focusOf = (tl: Timeline, cast: CharacterDef[], lineIdx: number): string => {
  for (let i = Math.min(lineIdx, tl.lines.length - 1); i >= 0; i--) {
    const l = tl.lines[i];
    const speaker = l.speakerIds.find((id) => cast.some((c) => c.id === id));
    if (speaker) return speaker;
    const toks = tokensOf(l.spokenText);
    let best: { id: string; at: number } | null = null;
    for (const c of cast) {
      const at = mentionAt(c, toks);
      if (at >= 0 && (best === null || at < best.at)) best = { id: c.id, at };
    }
    if (best) return best.id;
  }
  return cast[0].id;
};

export const CastStage: React.FC<Props> = ({ characters, stage, timeline, seed }) => {
  const { width, height } = useVideoConfig();
  const cast = characters.filter((c) => c.role !== "voice-only" && c.role !== "offscreen");
  if (cast.length === 0 || timeline.lines.length === 0) return null;

  const portrait = height >= width;
  const lineIdx = Math.max(0, stage.lineIndex - 1);
  const line = timeline.lines[Math.min(lineIdx, timeline.lines.length - 1)];
  const focusNow = focusOf(timeline, cast, lineIdx);
  const focusPrev = focusOf(timeline, cast, Math.max(0, lineIdx - 1));
  const slide = smooth(Math.min(1, Math.max(0, (stage.timeSec - line.sceneStart) / 0.45)));

  const baseScale = portrait ? (height * 0.585) / 990 : (height * 0.82) / 990;
  const groundY = portrait ? height * 0.9 : height * 0.94;

  // Portrait: the speaker stands in the middle, the others wait at the edges of the frame.
  // Landscape: everybody stands in a row.
  const xFor = (id: string, focus: string): number => {
    const idx = cast.findIndex((c) => c.id === id);
    if (!portrait) return (width * (idx + 1)) / (cast.length + 1);
    if (id === focus) return width * 0.5;
    const others = cast.filter((c) => c.id !== focus);
    const k = others.findIndex((c) => c.id === id);
    const left = k % 2 === 0;
    const row = Math.floor(k / 2);
    return left ? -width * 0.03 - row * 60 : width * 1.03 + row * 60;
  };

  const items = cast.map((c) => {
    const x = lerp(xFor(c.id, focusPrev), xFor(c.id, focusNow), slide);
    const isFocus = c.id === focusNow;
    const s = baseScale * buildFor(c).height * (isFocus && portrait ? 1.04 : 1);
    // Characters far from the middle relax their arms, so no hands wave in from the edge.
    const calm = portrait ? Math.min(1, Math.abs(x - width / 2) / (width * 0.3)) : 0;
    return { c, x, s, isFocus, calm };
  });
  items.sort((a, b) => Number(a.isFocus) - Number(b.isFocus));

  return (
    <AbsoluteFill>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {items.map(({ c, x, s, calm }) => (
          <g key={c.id} transform={`translate(${x.toFixed(1)} ${groundY.toFixed(1)}) scale(${s.toFixed(4)})`}>
            <Character def={c} tl={timeline} t={stage.timeSec} mouth={stage.mouths[c.id] ?? CLOSED} seed={seed} calm={calm} />
          </g>
        ))}
      </svg>
    </AbsoluteFill>
  );
};