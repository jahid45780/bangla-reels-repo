import { loadFont } from "@remotion/google-fonts/HindSiliguri";
import { parseSrt } from "@remotion/captions";
import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { CAPTIONS } from "../config";
import type { VideoKind } from "../types";

// PLACEHOLDER. Batch 6 adds word by word highlight. The font is loaded here already.
const { fontFamily } = loadFont("normal", { weights: ["700"], subsets: ["bengali", "latin"] });

export const Captions: React.FC<{ srtText: string; kind: VideoKind }> = ({ srtText, kind }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cues = useMemo(() => {
    if (!srtText.trim()) return [];
    try {
      return parseSrt({ input: srtText.replace(/^\uFEFF/, "") }).captions;
    } catch {
      return [];
    }
  }, [srtText]);

  const ms = (frame / fps) * 1000;
  const cue = cues.find((c) => ms >= c.startMs && ms < c.endMs);
  if (!cue) return null;

  const L = CAPTIONS.layout[kind];
  return (
    <AbsoluteFill
      style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: L.bottomPx }}
    >
      <div
        style={{
          fontFamily,
          fontWeight: 700,
          fontSize: L.fontSize,
          lineHeight: L.lineHeight,
          color: CAPTIONS.textColor,
          textAlign: "center",
          maxWidth: L.maxWidthPx,
          whiteSpace: "pre-wrap",
          WebkitTextStroke: `${L.strokeWidth}px ${CAPTIONS.strokeColor}`,
          paintOrder: "stroke fill",
        }}
      >
        {cue.text}
      </div>
    </AbsoluteFill>
  );
};