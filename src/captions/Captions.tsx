import { loadFont } from "@remotion/google-fonts/HindSiliguri";
import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { CAPTIONS } from "../config";
import { parseCues, wordsFromCues, type TimedWord } from "../lib/srt-words";
import type { VideoKind } from "../types";

const { fontFamily } = loadFont("normal", { weights: ["700"], subsets: ["bengali", "latin"] });

const MAX_WORDS = 7;
const MAX_CHARS = 34;
const SENTENCE_END = /[,;:!?\u0964\u2026.]["'\u201d\u2019)]*$/;

type Page = { words: TimedWord[]; showFrom: number; showTo: number };

// Groups the timed words into short pages that fit on two lines.
const buildPages = (words: TimedWord[]): Page[] => {
  const groups: TimedWord[][] = [];
  let cur: TimedWord[] = [];
  let chars = 0;
  words.forEach((w, i) => {
    cur.push(w);
    chars += w.text.length + 1;
    const next = words[i + 1];
    const gap = next ? next.startSec - w.endSec : 99;
    const full = cur.length >= MAX_WORDS || chars >= MAX_CHARS;
    const softBreak = cur.length >= 3 && (SENTENCE_END.test(w.text) || gap > 0.4);
    if (!next || full || softBreak) {
      groups.push(cur);
      cur = [];
      chars = 0;
    }
  });
  return groups.map((g, i) => {
    const nextStart = groups[i + 1]?.[0].startSec ?? Infinity;
    const last = g[g.length - 1];
    return {
      words: g,
      showFrom: g[0].startSec - 0.05,
      showTo: Math.min(nextStart - 0.02, last.endSec + 0.35),
    };
  });
};

export const Captions: React.FC<{ srtText: string; kind: VideoKind }> = ({ srtText, kind }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pages = useMemo(() => buildPages(wordsFromCues(parseCues(srtText))), [srtText]);

  const t = frame / fps;
  const page = pages.find((p) => t >= p.showFrom && t < p.showTo);
  if (!page) return null;

  let active = 0;
  page.words.forEach((w, i) => {
    if (w.startSec <= t) active = i;
  });

  const L = CAPTIONS.layout[kind];
  const pop = interpolate(t - page.showFrom, [0, 0.12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: L.bottomPx }}>
      <div
        style={{
          fontFamily,
          fontWeight: 700,
          fontSize: L.fontSize,
          lineHeight: L.lineHeight,
          textAlign: "center",
          maxWidth: L.maxWidthPx,
          padding: `${L.fontSize * 0.28}px ${L.fontSize * 0.5}px`,
          borderRadius: L.fontSize * 0.42,
          background: "rgba(12, 14, 20, 0.62)",
          boxShadow: "0 6px 24px rgba(0, 0, 0, 0.25)",
          opacity: pop,
          transform: `translateY(${(1 - pop) * 18}px)`,
        }}
      >
        {page.words.map((w, i) => (
          <span
            key={`${w.startSec}-${i}`}
            style={{
              color: i === active ? CAPTIONS.activeColor : i < active ? CAPTIONS.textColor : "rgba(255, 255, 255, 0.6)",
              textShadow: "0 2px 4px rgba(0, 0, 0, 0.5)",
            }}
          >
            {w.text}
            {i < page.words.length - 1 ? " " : ""}
          </span>
        ))}
      </div>
    </AbsoluteFill>
  );
};