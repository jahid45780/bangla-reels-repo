import React from "react";
import type { CharacterDef } from "../types";
import type { Build } from "./build";
import { lighten, shade } from "./color";
import { EYE_X, EYE_Y, headWidth } from "./Face";

type P = { def: CharacterDef; build: Build };

// ---------------------------------------------------------------------------
// Hair that sits behind the body (long hair falling behind the shoulders)
// ---------------------------------------------------------------------------
export const HairBack: React.FC<P> = ({ def, build }) => {
  if (def.hairStyle !== "long" || build.covered) return null;
  const w = headWidth(build);
  return (
    <path
      d={`M ${-w - 6} -945 C ${-w - 16} -870 ${-w - 10} -800 ${-w + 6} -768 L ${w - 6} -768 C ${w + 10} -800 ${w + 16} -870 ${w + 6} -945 Z`}
      fill={def.hair}
    />
  );
};

// ---------------------------------------------------------------------------
// Hair on top of the head
// ---------------------------------------------------------------------------
const hairCap = (w: number, top: number, line: number): string =>
  [
    `M ${-w - 1} -932`,
    `C ${-w - 3} ${top + 30} ${-w * 0.6} ${top} 0 ${top}`,
    `C ${w * 0.6} ${top} ${w + 3} ${top + 30} ${w + 1} -932`,
    `C ${w * 0.92} ${line + 10} ${w * 0.55} ${line} 0 ${line}`,
    `C ${-w * 0.55} ${line} ${-w * 0.92} ${line + 10} ${-w - 1} -932`,
    "Z",
  ].join(" ");

export const HairFront: React.FC<P> = ({ def, build }) => {
  if (build.covered) return null;
  const w = headWidth(build);
  const hair = def.hair;
  const shine = lighten(hair, 0.35);

  switch (def.hairStyle) {
    case "bald":
      return (
        <g fill={hair}>
          <path d={`M ${-w - 1} -945 C ${-w - 3} -960 ${-w + 6} -975 ${-w + 16} -968 C ${-w + 10} -958 ${-w + 8} -948 ${-w + 9} -935 Z`} />
          <path d={`M ${w + 1} -945 C ${w + 3} -960 ${w - 6} -975 ${w - 16} -968 C ${w - 10} -958 ${w - 8} -948 ${w - 9} -935 Z`} />
          <ellipse cx={-14} cy={-982} rx={14} ry={6} fill="#ffffff" opacity={0.15} />
        </g>
      );

    case "messy": {
      const spikes = [-3, -2, -1, 0, 1, 2, 3].map((i) => {
        const bx = i * w * 0.28;
        const by = -996 + Math.abs(i) * 7;
        const tx = bx + i * 6;
        const ty = by - 20 - (3 - Math.abs(i)) * 4;
        return `${bx - 9},${by + 6} ${tx},${ty} ${bx + 9},${by + 6}`;
      });
      return (
        <g>
          <path d={hairCap(w, -1004, -976)} fill={hair} />
          {spikes.map((pts, i) => (
            <polygon key={i} points={pts} fill={hair} />
          ))}
          <path d={`M ${-w * 0.6} -992 Q 0 -1004 ${w * 0.5} -990`} fill="none" stroke={shine} strokeWidth={3} opacity={0.35} strokeLinecap="round" />
        </g>
      );
    }

    case "side-part":
      return (
        <g>
          <path d={hairCap(w, -1010, -978)} fill={hair} />
          <path
            d={`M ${-w * 0.45} -1008 C ${-w * 0.1} -996 ${w * 0.5} -985 ${w + 1} -944 C ${w * 0.6} -968 ${-w * 0.2} -975 ${-w * 0.6} -968 Z`}
            fill={shine}
            opacity={0.25}
          />
          <path d={`M ${-w * 0.45} -1010 L ${-w * 0.4} -982`} stroke={shade(hair, 0.4)} strokeWidth={2} />
        </g>
      );

    case "bun":
      return (
        <g>
          <circle cx={0} cy={-1018} r={21} fill={hair} />
          <path d={hairCap(w, -1006, -974)} fill={hair} />
          <path d="M 0 -1004 L 0 -975" stroke={shade(hair, 0.5)} strokeWidth={2} />
          <path d={`M ${-w * 0.6} -992 Q 0 -1004 ${w * 0.5} -990`} fill="none" stroke={shine} strokeWidth={3} opacity={0.3} strokeLinecap="round" />
        </g>
      );

    case "long":
      return (
        <g fill={hair}>
          <path d={hairCap(w, -1008, -972)} />
          <path d={`M ${-w - 1} -940 C ${-w - 6} -900 ${-w - 2} -870 ${-w + 6} -850 L ${-w + 14} -860 C ${-w + 8} -885 ${-w + 8} -910 ${-w + 10} -940 Z`} />
          <path d={`M ${w + 1} -940 C ${w + 6} -900 ${w + 2} -870 ${w - 6} -850 L ${w - 14} -860 C ${w - 8} -885 ${w - 8} -910 ${w - 10} -940 Z`} />
          <path d="M 0 -1006 L 0 -973" stroke={shade(hair, 0.5)} strokeWidth={2} />
        </g>
      );

    case "short":
    default:
      return (
        <g>
          <path d={hairCap(w, -1006, -976)} fill={hair} />
          <path d={`M ${-w * 0.6} -992 Q 0 -1004 ${w * 0.5} -990`} fill="none" stroke={shine} strokeWidth={3} opacity={0.35} strokeLinecap="round" />
        </g>
      );
  }
};

// ---------------------------------------------------------------------------
// Cloth over the head (sari pallu or scarf) that frames the face
// ---------------------------------------------------------------------------
export const HeadCover: React.FC<P> = ({ def, build }) => {
  if (!build.covered) return null;
  const w = headWidth(build);
  const cloth = def.outfit.top;
  const sw = build.shoulderW;
  const outer = `M 0 -1010 C ${w + 34} -1010 ${w + 38} -940 ${w + 30} -884 C ${w + 34} -856 ${sw + 2} -842 ${sw + 6} -806 L ${-sw - 6} -806 C ${-sw - 2} -842 ${-w - 34} -856 ${-w - 30} -884 C ${-w - 38} -940 ${-w - 34} -1010 0 -1010 Z`;
  const ow = w - 4;
  const inner = `M ${-ow} -925 A ${ow} 62 0 0 1 ${ow} -925 A ${ow} 66 0 0 1 ${-ow} -925 Z`;
  return (
    <g>
      <path d={`${outer} ${inner}`} fillRule="evenodd" fill={cloth} stroke={shade(cloth, 0.3)} strokeWidth={2} />
      <path d={`M ${w + 20} -990 C ${w + 28} -930 ${w + 24} -870 ${w + 40} -810`} fill="none" stroke={shade(cloth, 0.3)} strokeWidth={2} opacity={0.4} />
      <path d={`M ${-w - 20} -990 C ${-w - 28} -930 ${-w - 24} -870 ${-w - 40} -810`} fill="none" stroke={shade(cloth, 0.3)} strokeWidth={2} opacity={0.4} />
      <path d={`M ${-ow} -925 A ${ow} 62 0 0 1 ${ow} -925`} fill="none" stroke={lighten(cloth, 0.3)} strokeWidth={2} opacity={0.5} />
    </g>
  );
};

// ---------------------------------------------------------------------------
// Moustache, stubble and beard
// ---------------------------------------------------------------------------
export const FacialHair: React.FC<P> = ({ def, build }) => {
  const c = def.hair;
  if (build.facial === "none") return null;

  const mustache = (
    <path
      d="M 0 -898 C -8 -907 -23 -906 -30 -896 C -21 -901 -10 -897 0 -893 C 10 -897 21 -901 30 -896 C 23 -906 8 -907 0 -898 Z"
      fill={c}
    />
  );
  if (build.facial === "mustache") return mustache;

  const jaw =
    build.facial === "beard"
      ? "M -44 -906 Q -50 -840 0 -826 Q 50 -840 44 -906 Q 26 -884 0 -884 Q -26 -884 -44 -906 Z"
      : "M -44 -906 Q -46 -860 0 -857 Q 46 -860 44 -906 Q 26 -878 0 -878 Q -26 -878 -44 -906 Z";
  return (
    <g>
      <path d={jaw} fill={c} opacity={build.facial === "stubble" ? 0.3 : 0.92} />
      {build.facial === "beard" ? mustache : null}
    </g>
  );
};

// ---------------------------------------------------------------------------
// Glasses and caps
// ---------------------------------------------------------------------------
export const Glasses: React.FC<P> = ({ def, build }) => {
  if (def.accessory !== "glasses") return null;
  const w = headWidth(build);
  return (
    <g fill="none" stroke="#2b2b2b" strokeWidth={3}>
      <circle cx={-EYE_X} cy={EYE_Y} r={17} fill="#ffffff" fillOpacity={0.12} />
      <circle cx={EYE_X} cy={EYE_Y} r={17} fill="#ffffff" fillOpacity={0.12} />
      <path d={`M -4 ${EYE_Y - 2} Q 0 ${EYE_Y - 6} 4 ${EYE_Y - 2}`} />
      <path d={`M ${-EYE_X - 17} ${EYE_Y - 2} L ${-w - 4} ${EYE_Y - 6}`} />
      <path d={`M ${EYE_X + 17} ${EYE_Y - 2} L ${w + 4} ${EYE_Y - 6}`} />
    </g>
  );
};

export const HeadWear: React.FC<P> = ({ def, build }) => {
  if (def.accessory !== "cap") return null;
  const w = headWidth(build) * 0.97;
  return (
    <g>
      <path
        d={`M ${-w} -972 C ${-w} -1034 ${w} -1034 ${w} -972 Q 0 -958 ${-w} -972 Z`}
        fill="#f3f3ef"
        stroke={shade("#f3f3ef", 0.2)}
        strokeWidth={2}
      />
      <path d={`M ${-w} -972 Q 0 -958 ${w} -972`} fill="none" stroke={shade("#f3f3ef", 0.3)} strokeWidth={4} />
    </g>
  );
};

// ---------------------------------------------------------------------------
// Headphones resting around the neck (drawn between the torso and the head)
// ---------------------------------------------------------------------------
export const NeckPhones: React.FC<P> = ({ def }) => {
  if (def.accessory !== "headphones") return null;
  return (
    <g>
      <path
        d="M -48 -835 C -50 -790 -40 -770 0 -768 C 40 -770 50 -790 48 -835"
        fill="none"
        stroke="#222226"
        strokeWidth={9}
        strokeLinecap="round"
      />
      {([-1, 1] as const).map((s) => (
        <g key={s}>
          <rect x={s * 50 - 14} y={-808} width={28} height={38} rx={12} fill="#2d2d33" />
          <rect x={s * 50 - 9} y={-802} width={18} height={26} rx={8} fill="#c23b3b" />
        </g>
      ))}
    </g>
  );
};