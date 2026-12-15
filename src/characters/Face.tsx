import React from "react";
import type { MouthBlend } from "../lib/lipsync";
import type { CharacterDef, MouthShape } from "../types";
import type { Build } from "./build";
import { lighten, mix, shade } from "./color";
import type { FaceLook } from "./pose";

// Drawing units: the figure stands on y = 0 and grows towards negative y.
// The head is centered at x = 0, eyes at y = -928, mouth at y = -888.
export const INK = "#2a1b17";
export const EYE_X = 21;
export const EYE_Y = -928;
export const HEAD_TOP = -990;

export const headWidth = (b: Build): number => 52 * b.faceW;

// Egg shaped head outline. The jaw value controls how wide the chin is.
export const headPath = (b: Build): string => {
  const w = headWidth(b);
  const jw = w * (0.6 + 0.3 * b.jaw);
  return [
    `M 0 ${HEAD_TOP}`,
    `C ${w * 0.72} ${HEAD_TOP} ${w} -960 ${w} -922`,
    `C ${w} -890 ${jw} -866 ${jw * 0.42} -861`,
    `Q 0 -857 ${-jw * 0.42} -861`,
    `C ${-jw} -866 ${-w} -890 ${-w} -922`,
    `C ${-w} -960 ${-w * 0.72} ${HEAD_TOP} 0 ${HEAD_TOP}`,
    "Z",
  ].join(" ");
};

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

// ---------------------------------------------------------------------------
// Mouth shapes (Rhubarb A to H and X), drawn around (0, 0)
// ---------------------------------------------------------------------------
type MouthStyle = { lip: string; inner: string; tongue: string; teeth: string };

const openMouth = (
  rx: number,
  top: number,
  bottom: number,
  s: MouthStyle,
  teeth: boolean,
  tongue: boolean,
  key: string,
): React.ReactElement => (
  <g key={key}>
    <path
      d={`M ${-rx} 0 Q 0 ${-top * 2} ${rx} 0 Q 0 ${bottom * 2} ${-rx} 0 Z`}
      fill={s.inner}
      stroke={s.lip}
      strokeWidth={3}
      strokeLinejoin="round"
    />
    {teeth ? (
      <rect
        x={-rx * 0.68}
        y={-top * 0.95}
        width={rx * 1.36}
        height={Math.min(5, top * 0.9 + 1)}
        rx={1.5}
        fill={s.teeth}
      />
    ) : null}
    {tongue ? (
      <ellipse cx={0} cy={bottom * 0.75} rx={rx * 0.5} ry={Math.max(2, bottom * 0.4)} fill={s.tongue} />
    ) : null}
  </g>
);

const mouthShape = (shape: MouthShape, smile: number, s: MouthStyle): React.ReactElement => {
  const c = smile * 8;
  switch (shape) {
    case "A":
      return (
        <path d={`M -14 0 Q 0 ${c * 0.4} 14 0`} fill="none" stroke={s.lip} strokeWidth={4.5} strokeLinecap="round" />
      );
    case "B":
      return openMouth(14, 3, 5, s, true, false, "B");
    case "C":
      return openMouth(15, 6, 10, s, true, true, "C");
    case "D":
      return openMouth(18, 8, 20, s, true, true, "D");
    case "E":
      return openMouth(11, 8, 11, s, false, true, "E");
    case "F":
      return <ellipse cx={0} cy={0} rx={7} ry={7} fill={s.inner} stroke={s.lip} strokeWidth={3.5} />;
    case "G":
      return (
        <g>
          {openMouth(14, 4, 3, s, true, false, "G")}
          <path d="M -12 2 Q 0 10 12 2" fill="none" stroke={s.lip} strokeWidth={4} strokeLinecap="round" />
        </g>
      );
    case "H":
      return openMouth(13, 5, 8, s, true, true, "H");
    case "X":
    default:
      return (
        <path
          d={`M -15 ${-c * 0.4} Q 0 ${c} 15 ${-c * 0.4}`}
          fill="none"
          stroke={s.lip}
          strokeWidth={3.5}
          strokeLinecap="round"
        />
      );
  }
};

// ---------------------------------------------------------------------------
// Face component: neck, ears, head, eyes, brows, nose, mouth and emotion marks
// ---------------------------------------------------------------------------
type Props = {
  def: CharacterDef;
  build: Build;
  look: FaceLook;
  mouth: MouthBlend;
  uid: string; // unique id for gradients and clip paths
  timeSec: number;
};

export const Face: React.FC<Props> = ({ def, build, look, mouth, uid, timeSec }) => {
  const skin = def.skin;
  const w = headWidth(build);
  const browColor = def.hair;
  const lipColor = mix(shade(skin, 0.15), "#a8323e", build.female ? 0.6 : 0.4);
  const style: MouthStyle = { lip: lipColor, inner: "#4a1417", tongue: "#c8606a", teeth: "#f8f4ea" };

  // Mouth: the Rhubarb blend, or an emotion mouth when the character is silent.
  let from: MouthShape = mouth.from;
  let to: MouthShape = mouth.to;
  let mixAmount = mouth.mix;
  if (from === "X" && to === "X" && look.mouthOverride) {
    const o = look.mouthOverride;
    const alt: MouthShape = o === "D" ? "C" : o === "C" ? "B" : o;
    const s: MouthShape = Math.sin(timeSec * (o === "D" ? 16 : 9)) > 0 ? o : alt;
    from = s;
    to = s;
    mixAmount = 0;
  }

  const eye = (side: -1 | 1): React.ReactElement => {
    const cx = side * EYE_X;
    const open = clamp(look.eyeOpen * (1 - look.squint * 0.75), 0.04, 1.4);
    const ry = 8.5 * open;
    const lash = build.female ? 4 : 3.2;

    if (look.squint >= 0.85) {
      // Happy closed eye, drawn as an arc.
      return (
        <path
          key={`eye${side}`}
          d={`M ${cx - 13} ${EYE_Y + 2} Q ${cx} ${EYE_Y - 12} ${cx + 13} ${EYE_Y + 2}`}
          fill="none"
          stroke={INK}
          strokeWidth={lash + 0.8}
          strokeLinecap="round"
        />
      );
    }

    const lx = clamp(look.lookX, -5, 5);
    const ly = clamp(look.lookY, -3, 3);
    const clipId = `eye-${uid}-${side}`;
    return (
      <g key={`eye${side}`}>
        <clipPath id={clipId}>
          <ellipse cx={cx} cy={EYE_Y} rx={13} ry={ry} />
        </clipPath>
        <ellipse cx={cx} cy={EYE_Y} rx={13} ry={ry} fill="#f5f0e6" />
        <g clipPath={`url(#${clipId})`}>
          <circle cx={cx + lx} cy={EYE_Y + ly} r={7.2} fill="#3b2417" />
          <circle cx={cx + lx} cy={EYE_Y + ly} r={3.6} fill="#0c0807" />
          <circle cx={cx + lx - 2.2} cy={EYE_Y + ly - 2.4} r={1.9} fill="#ffffff" opacity={0.9} />
        </g>
        <path
          d={`M ${cx - 14} ${EYE_Y} A 14 ${ry + 0.5} 0 0 1 ${cx + 14} ${EYE_Y}`}
          fill="none"
          stroke={INK}
          strokeWidth={lash}
          strokeLinecap="round"
        />
        <path
          d={`M ${cx - 12} ${EYE_Y} A 12 ${ry} 0 0 0 ${cx + 12} ${EYE_Y}`}
          fill="none"
          stroke={shade(skin, 0.4)}
          strokeWidth={1.5}
          opacity={0.5}
        />
        {build.female ? (
          <path
            d={`M ${cx + side * 13} ${EYE_Y - 1} L ${cx + side * 19} ${EYE_Y - 5}`}
            stroke={INK}
            strokeWidth={2.6}
            strokeLinecap="round"
          />
        ) : null}
      </g>
    );
  };

  const brow = (side: -1 | 1): React.ReactElement => {
    const lift = look.browLift + (side === -1 ? look.browAsym : 0);
    const tilt = side === -1 ? look.browTilt : -look.browTilt;
    const thick = build.female ? 4.2 : build.elder ? 7 : 6;
    return (
      <g key={`brow${side}`} transform={`translate(${side * EYE_X} ${-953 - lift}) rotate(${tilt})`}>
        <path d="M -14 2 Q 0 -5 14 0" fill="none" stroke={browColor} strokeWidth={thick} strokeLinecap="round" />
      </g>
    );
  };

  const tear = (side: -1 | 1, i: number): React.ReactElement => {
    const phase = (timeSec * 0.9 + i * 0.5 + (side > 0 ? 0.25 : 0)) % 1;
    return (
      <ellipse
        key={`tear${side}${i}`}
        cx={side * (26 + phase * 3)}
        cy={-918 + phase * 55}
        rx={3}
        ry={4.2}
        fill="#8ec9f2"
        opacity={1 - phase}
      />
    );
  };

  const wrinkleColor = shade(skin, 0.35);
  const wr = 0.35 * build.wrinkles;

  return (
    <g>
      <defs>
        <radialGradient id={`skin-${uid}`} cx="45%" cy="38%" r="75%">
          <stop offset="0%" stopColor={lighten(skin, 0.12)} />
          <stop offset="60%" stopColor={skin} />
          <stop offset="100%" stopColor={shade(skin, 0.14)} />
        </radialGradient>
      </defs>

      {/* neck and ears */}
      <path d="M -17 -872 L -17 -815 Q 0 -806 17 -815 L 17 -872 Z" fill={shade(skin, 0.14)} />
      <ellipse cx={0} cy={-858} rx={22} ry={8} fill={shade(skin, 0.4)} opacity={0.22} />
      {([-1, 1] as const).map((s) => (
        <g key={`ear${s}`}>
          <ellipse cx={s * (w - 1)} cy={-920} rx={9} ry={16} fill={shade(skin, 0.05)} />
          <ellipse cx={s * (w - 1)} cy={-920} rx={4} ry={9} fill={shade(skin, 0.25)} opacity={0.5} />
        </g>
      ))}

      {/* head */}
      <path d={headPath(build)} fill={`url(#skin-${uid})`} />
      {([-1, 1] as const).map((s) => (
        <ellipse
          key={`cheek${s}`}
          cx={s * 30}
          cy={-902}
          rx={13}
          ry={8}
          fill="#d9585e"
          opacity={look.blush * 0.35 + (build.female ? 0.08 : 0)}
        />
      ))}
      {([-1, 1] as const).map((s) => (
        <ellipse
          key={`socket${s}`}
          cx={s * EYE_X}
          cy={EYE_Y - 3}
          rx={18}
          ry={11}
          fill={shade(skin, 0.35)}
          opacity={0.18}
        />
      ))}

      {/* eyes and brows */}
      {eye(-1)}
      {eye(1)}
      {brow(-1)}
      {brow(1)}

      {/* nose */}
      <path
        d="M -3 -940 C -6 -922 -11 -913 -10 -906 Q 0 -898 10 -906 C 11 -913 7 -922 4 -940"
        fill="none"
        stroke={shade(skin, 0.28)}
        strokeWidth={2.2}
        opacity={0.55}
        strokeLinecap="round"
      />
      <ellipse cx={-5.5} cy={-905.5} rx={2.6} ry={1.8} fill={shade(skin, 0.5)} opacity={0.7} />
      <ellipse cx={5.5} cy={-905.5} rx={2.6} ry={1.8} fill={shade(skin, 0.5)} opacity={0.7} />
      <ellipse cx={-2} cy={-912} rx={4} ry={6} fill={lighten(skin, 0.25)} opacity={0.28} />

      {/* wrinkles (older characters) */}
      {build.wrinkles > 0 ? (
        <g fill="none" stroke={wrinkleColor} strokeWidth={1.6} strokeLinecap="round" opacity={wr}>
          <path d="M -26 -968 Q 0 -973 26 -968" />
          <path d="M -22 -961 Q 0 -965 22 -961" />
          <path d="M -34 -904 Q -37 -892 -30 -882" />
          <path d="M 34 -904 Q 37 -892 30 -882" />
          <path d="M -34 -930 L -40 -934 M -34 -924 L -41 -923" />
          <path d="M 34 -930 L 40 -934 M 34 -924 L 41 -923" />
        </g>
      ) : null}

      {/* mouth */}
      <g transform={`translate(0 -888) scale(${build.female ? 0.92 : 1})`}>
        {from !== to ? <g opacity={1 - mixAmount}>{mouthShape(from, look.smile, style)}</g> : null}
        <g opacity={from === to ? 1 : mixAmount}>{mouthShape(to, look.smile, style)}</g>
      </g>

      {/* emotion marks */}
      {look.tears ? (
        <g>
          {([-1, 1] as const).map((s) => [0, 1].map((i) => tear(s, i)))}
        </g>
      ) : null}
      {look.sweat ? (
        <path
          transform={`translate(40 ${-972 + Math.sin(timeSec * 3) * 2})`}
          d="M 0 -9 C 6 -1 6 6 0 6 C -6 6 -6 -1 0 -9 Z"
          fill="#9fd8f5"
          stroke="#5aa7d6"
          strokeWidth={1.5}
        />
      ) : null}
      {look.anger ? (
        <path
          transform={`translate(38 -982) scale(${1 + Math.sin(timeSec * 9) * 0.12})`}
          d="M -9 -3 Q -3 -3 -3 -9 M 9 -3 Q 3 -3 3 -9 M -9 3 Q -3 3 -3 9 M 9 3 Q 3 3 3 9"
          fill="none"
          stroke="#d6322c"
          strokeWidth={3}
          strokeLinecap="round"
        />
      ) : null}
    </g>
  );
};