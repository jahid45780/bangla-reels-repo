import React from "react";
import { AbsoluteFill, Easing, interpolate } from "remotion";
import { CAMERA } from "../config";
import { noise01 } from "../lib/random";
import type { Shot } from "../lib/shots";

type Props = {
  shot: Shot;
  localFrame: number; // frames since this scene started
  durationFrames: number; // length of this scene in frames
  seed: string; // keeps the shake identical in every render chunk
  originX?: number; // percent, where the zoom is centered
  originY?: number;
  children: React.ReactNode;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// Frame based camera: slow push, punch zoom and shake. No randomness, only seeded noise.
export const CameraRig: React.FC<Props> = ({
  shot,
  localFrame,
  durationFrames,
  seed,
  originX = 50,
  originY = 55,
  children,
}) => {
  const dur = Math.max(1, durationFrames);
  const f = Math.max(0, localFrame);
  let scale = 1;
  let amp = 0; // shake amplitude in pixels

  if (shot === "wide") {
    scale = interpolate(f, [0, dur], [1, 1.02], clamp);
  } else if (shot === "push") {
    scale = interpolate(f, [0, dur], [1, 1 + CAMERA.emotionalPush], clamp);
  } else if (shot === "punch") {
    const k = interpolate(f, [0, CAMERA.punchFrames], [1, 0], {
      ...clamp,
      easing: Easing.out(Easing.cubic),
    });
    // The extra 0.03 hides the frame edges while the picture shakes.
    scale = 1.03 + CAMERA.punchZoom * k + 0.015 * (f / dur);
    amp = CAMERA.shakePx * interpolate(f, [0, CAMERA.punchFrames * 2], [1, 0], clamp);
  } else {
    scale = 1.03;
    amp = CAMERA.shakePx * 0.35;
  }

  const dx = amp > 0 ? (noise01(`${seed}:x`, f) - 0.5) * 2 * amp : 0;
  const dy = amp > 0 ? (noise01(`${seed}:y`, f) - 0.5) * 2 * amp : 0;

  return (
    <AbsoluteFill
      style={{
        transform: `translate(${dx}px, ${dy}px) scale(${scale})`,
        transformOrigin: `${originX}% ${originY}%`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};