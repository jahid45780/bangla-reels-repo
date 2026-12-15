import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { PALETTE } from "../config";
import { CLOSED, mouthOpenness } from "../lib/lipsync";
import type { StageState } from "../lib/stage";
import type { CharacterDef } from "../types";

// PLACEHOLDER. Draws simple heads so you can check who speaks and when the mouth moves.
// Batch 4 replaces this with the full layered Bangladeshi character rig, same props.
type Props = { characters: CharacterDef[]; stage: StageState };

export const CastStage: React.FC<Props> = ({ characters, stage }) => {
  const { width, height } = useVideoConfig();
  const cast = characters.filter((c) => c.role !== "voice-only" && c.role !== "offscreen");
  const n = Math.max(1, cast.length);
  const r = Math.min(110, width / (n + 1) / 2.2);

  return (
    <AbsoluteFill>
      <svg width={width} height={height}>
        {cast.map((c, i) => {
          const cx = (width * (i + 1)) / (n + 1);
          const cy = height * 0.55;
          const speaking = stage.speakers.includes(c.id);
          const open = mouthOpenness(stage.mouths[c.id] ?? CLOSED);
          return (
            <g key={c.id}>
              <rect
                x={cx - r * 0.9}
                y={cy + r * 0.9}
                width={r * 1.8}
                height={r * 2.6}
                rx={r * 0.4}
                fill={c.outfit.top}
                stroke={PALETTE.outline}
                strokeWidth={4}
              />
              <circle cx={cx} cy={cy} r={r} fill={c.skin} stroke={PALETTE.outline} strokeWidth={5} />
              <circle cx={cx - r * 0.35} cy={cy - r * 0.15} r={r * 0.09} fill={PALETTE.outline} />
              <circle cx={cx + r * 0.35} cy={cy - r * 0.15} r={r * 0.09} fill={PALETTE.outline} />
              <ellipse
                cx={cx}
                cy={cy + r * 0.45}
                rx={r * 0.3}
                ry={r * 0.04 + r * 0.28 * open}
                fill={open > 0.05 ? "#5a1f1f" : PALETTE.outline}
                stroke={PALETTE.outline}
                strokeWidth={3}
              />
              <text
                x={cx}
                y={cy - r * 1.25}
                textAnchor="middle"
                fontSize={r * 0.28}
                fontFamily="sans-serif"
                fill={speaking ? PALETTE.warmLamp : PALETTE.white}
              >
                {c.nameEn}
              </text>
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};