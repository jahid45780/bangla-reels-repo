import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { PALETTE } from "../config";
import type { BackgroundKind } from "../types";

// PLACEHOLDER. Batch 5 replaces this with layered parallax scenes.
const TINTS: Record<BackgroundKind, [string, string]> = {
  "living-room": ["#efe6d2", "#aebfc9"],
  "bedroom-gamer": ["#1b1035", "#3b1f6b"],
  "study-night": ["#14213d", "#2a3a5c"],
  "dining-room": ["#f3dfb8", "#c8a06a"],
  street: ["#9fc3e0", "#7a7f85"],
  "wedding-hall": ["#f6d6a8", "#b5483b"],
  "city-street": ["#7aa7cf", "#55606b"],
  "tuition-room": ["#e8efe2", "#7a8f6a"],
  alley: ["#c9b38a", "#8a7a64"],
  "bedroom-morning": ["#ffe3b0", "#c9d8ea"],
};

export const SceneBackground: React.FC<{ kind: BackgroundKind }> = ({ kind }) => {
  const frame = useCurrentFrame();
  const [top, bottom] = TINTS[kind];
  const drift = Math.sin(frame / 90) * 10;
  return (
    <AbsoluteFill style={{ background: `linear-gradient(${top}, ${bottom})` }}>
      <AbsoluteFill
        style={{
          top: "68%",
          backgroundColor: PALETTE.floor,
          transform: `translateX(${drift}px)`,
        }}
      />
    </AbsoluteFill>
  );
};