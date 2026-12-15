import React from "react";
import type { MouthBlend } from "../lib/lipsync";
import type { Timeline } from "../lib/timeline";
import type { CharacterDef, Outfit } from "../types";
import { buildFor, type Build } from "./build";
import { lighten, shade } from "./color";
import { Face } from "./Face";
import { FacialHair, Glasses, HairBack, HairFront, HeadCover, HeadWear, NeckPhones } from "./Hair";
import { poseFor, type ArmPose } from "./pose";

// Drawing units: feet on y = 0, head top near y = -990 (same space as Face.tsx and Hair.tsx).
const SHOULDER_Y = -804;
const WAIST_Y = -585;
const UPPER = 165; // upper arm length
const FORE = 150; // forearm length

type Pt = { x: number; y: number };
type Kind = Outfit["kind"];

const r1 = (n: number): number => Math.round(n * 10) / 10;

// Point at distance len from a, in direction deg (0 = straight down, 90 = sideways away from the body).
const along = (a: Pt, deg: number, len: number, side: 1 | -1): Pt => {
  const rad = (deg * Math.PI) / 180;
  return { x: a.x + side * Math.sin(rad) * len, y: a.y + Math.cos(rad) * len };
};

// Tapered limb polygon from a (width wa) to b (width wb).
const limb = (a: Pt, b: Pt, wa: number, wb: number): string => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const p = (pt: Pt, w: number, s: number): string => `${r1(pt.x + nx * (w / 2) * s)} ${r1(pt.y + ny * (w / 2) * s)}`;
  return `M ${p(a, wa, 1)} L ${p(b, wb, 1)} L ${p(b, wb, -1)} L ${p(a, wa, -1)} Z`;
};

// ---------------------------------------------------------------------------
// What each outfit looks like
// ---------------------------------------------------------------------------
const SLEEVE: Record<Kind, number> = {
  tshirt: 105,
  shirt: 300,
  panjabi: 305,
  sari: 105,
  salwar: 120,
  hoodie: 305,
  vest: 0,
  uniform: 110,
  jersey: 115,
  pyjama: 300,
};

const HEM: Record<Kind, number> = {
  tshirt: -430,
  shirt: -420,
  panjabi: -300,
  sari: -612,
  salwar: -330,
  hoodie: -415,
  vest: -450,
  uniform: -470,
  jersey: -425,
  pyjama: -440,
};

type Fabrics = {
  top: string;
  topFill: string; // plain colour or pattern url
  bottom: string;
  bottomFill: string;
  defs: React.ReactElement;
};

const fabrics = (def: CharacterDef, uid: string): Fabrics => {
  const { kind, top, bottom } = def.outfit;
  const chkTop = `chk-top-${uid}`;
  const chkBot = `chk-bot-${uid}`;
  const strTop = `str-top-${uid}`;
  const checkedTop = kind === "shirt";
  const striped = kind === "pyjama";
  const lungi = kind === "vest";
  return {
    top,
    topFill: checkedTop ? `url(#${chkTop})` : striped ? `url(#${strTop})` : top,
    bottom,
    bottomFill: lungi ? `url(#${chkBot})` : striped ? `url(#${strTop})` : bottom,
    defs: (
      <defs>
        <pattern id={chkTop} width={9} height={9} patternUnits="userSpaceOnUse">
          <rect width={9} height={9} fill={top} />
          <path d="M 0 0.5 H 9 M 0.5 0 V 9" stroke={lighten(top, 0.5)} strokeWidth={1.1} opacity={0.5} />
        </pattern>
        <pattern id={chkBot} width={11} height={11} patternUnits="userSpaceOnUse">
          <rect width={11} height={11} fill={bottom} />
          <path d="M 0 0.8 H 11 M 0.8 0 V 11" stroke={lighten(bottom, 0.7)} strokeWidth={1.6} opacity={0.8} />
          <path d="M 0 6 H 11 M 6 0 V 11" stroke={shade(bottom, 0.3)} strokeWidth={1} opacity={0.5} />
        </pattern>
        <pattern id={strTop} width={20} height={20} patternUnits="userSpaceOnUse">
          <rect width={20} height={20} fill={top} />
          <rect width={8} height={20} fill={lighten(top, 0.6)} opacity={0.85} />
        </pattern>
        <pattern id={`gam-${uid}`} width={10} height={10} patternUnits="userSpaceOnUse">
          <rect width={10} height={10} fill="#c8453a" />
          <path d="M 0 1 H 10 M 1 0 V 10" stroke="#f4efe6" strokeWidth={2} opacity={0.9} />
        </pattern>
        <linearGradient id={`shade-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.1} />
          <stop offset="0.55" stopColor="#000000" stopOpacity={0} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.16} />
        </linearGradient>
      </defs>
    ),
  };
};

// ---------------------------------------------------------------------------
// Arms: skin first, then the sleeve on top, then the hand
// ---------------------------------------------------------------------------
type ArmProps = {
  side: 1 | -1;
  pose: ArmPose;
  shoulder: Pt;
  def: CharacterDef;
  b: Build;
  fab: Fabrics;
  uid: string;
};

const Arm: React.FC<ArmProps> = ({ side, pose, shoulder, def, b, fab }) => {
  const skin = def.skin;
  const armSkin = shade(skin, 0.04);
  const elbow = along(shoulder, pose.u, UPPER, side);
  const wrist = along(elbow, pose.f, FORE, side);
  const len = SLEEVE[def.outfit.kind];
  const rot = -side * pose.f;
  const sleeveFill = fab.topFill;
  const sleeveBase = fab.top;

  let sleeve: React.ReactNode = null;
  if (len > 0) {
    if (len <= UPPER) {
      const end = along(shoulder, pose.u, len, side);
      sleeve = <path d={limb(shoulder, end, 36, 30 - (len / UPPER) * 3)} fill={sleeveFill} stroke={sleeveBase} strokeWidth={0.5} />;
    } else {
      const forePart = Math.min(FORE - 12, len - UPPER);
      const end = along(elbow, pose.f, forePart, side);
      sleeve = (
        <g>
          <path d={limb(shoulder, elbow, 36, 30)} fill={sleeveFill} stroke={sleeveBase} strokeWidth={0.5} />
          <circle cx={elbow.x} cy={elbow.y} r={15} fill={sleeveFill} />
          <path d={limb(elbow, end, 30, 25)} fill={sleeveFill} stroke={sleeveBase} strokeWidth={0.5} />
          <path d={limb(along(elbow, pose.f, forePart - 6, side), end, 27, 27)} fill={shade(sleeveBase, 0.18)} />
        </g>
      );
    }
  }

  const male = !b.female;
  const showWatch = male && side === -1 && def.ageYears >= 18 && SLEEVE[def.outfit.kind] < 300;

  return (
    <g>
      <path d={limb(shoulder, elbow, 30, 25)} fill={armSkin} />
      <circle cx={elbow.x} cy={elbow.y} r={12.5} fill={armSkin} />
      <path d={limb(elbow, wrist, 24, 18)} fill={armSkin} />
      {sleeve}
      <circle cx={shoulder.x} cy={shoulder.y} r={17} fill={len > 0 ? sleeveBase : armSkin} />
      {/* hand */}
      <g transform={`translate(${r1(wrist.x)} ${r1(wrist.y)}) rotate(${r1(rot)})`}>
        {showWatch ? <rect x={-10} y={-20} width={20} height={9} rx={2.5} fill="#1b1b1f" /> : null}
        {b.female ? (
          <g fill="none" stroke="#b8322e" strokeWidth={2.4}>
            <ellipse cx={0} cy={-9} rx={10.5} ry={2.6} />
            <ellipse cx={0} cy={-15} rx={10.5} ry={2.6} />
          </g>
        ) : null}
        <ellipse cx={0} cy={14} rx={11} ry={17} fill={armSkin} />
        <ellipse cx={-side * 9} cy={9} rx={4.2} ry={10} fill={armSkin} transform={`rotate(${side * 14} ${-side * 9} 9)`} />
        <path d="M -5 24 L -5 30 M 0 26 L 0 32 M 5 24 L 5 30" stroke={shade(skin, 0.25)} strokeWidth={1.4} opacity={0.5} strokeLinecap="round" />
      </g>
    </g>
  );
};

// ---------------------------------------------------------------------------
// Legs and feet
// ---------------------------------------------------------------------------
const Shoe: React.FC<{ x: number; side: 1 | -1; color: string; bare: boolean; skin: string }> = ({ x, side, color, bare, skin }) => {
  if (bare) {
    // Sandal on a bare foot.
    return (
      <g>
        <path d={`M ${x - 15} -30 L ${x + 15} -30 L ${x + 16} -14 Q ${x + side * 36} -12 ${x + side * 30} -2 L ${x - 15} -2 Z`} fill={shade(skin, 0.06)} />
        <path d={`M ${x - 17} -10 L ${x + side * 32} -10 L ${x + side * 32} 2 L ${x - 17} 2 Z`} fill={color} />
        <path d={`M ${x - 12} -30 L ${x + 6} -12`} stroke={color} strokeWidth={4} />
      </g>
    );
  }
  return (
    <g>
      <path d={`M ${x - 19} -42 L ${x + 19} -42 L ${x + 19} -20 Q ${x + side * 40} -17 ${x + side * 36} 0 L ${x - 19} 0 Z`} fill={color} />
      <path d={`M ${x - 19} -4 L ${x + side * 36} -4 L ${x + side * 36} 0 L ${x - 19} 0 Z`} fill={shade(color, 0.45)} />
    </g>
  );
};

type LegsProps = { def: CharacterDef; b: Build; fab: Fabrics };

const Legs: React.FC<LegsProps> = ({ def, b, fab }) => {
  const kind = def.outfit.kind;
  const hw = b.hipW;
  const skin = def.skin;
  const shoes = def.outfit.shoes;
  const ls = ([-1, 1] as const).map((s) => {
    const x = s * hw * 0.5;
    switch (kind) {
      case "vest": {
        // Lungi: bare lower legs and sandals.
        return (
          <g key={s}>
            <path d={limb({ x, y: -230 }, { x: x * 1.02, y: -34 }, 30, 23)} fill={shade(skin, 0.05)} />
            <Shoe x={x * 1.02} side={s} color={shoes} bare skin={skin} />
          </g>
        );
      }
      case "sari": {
        return (
          <g key={s}>
            <Shoe x={s * 24} side={s} color={shoes} bare skin={skin} />
          </g>
        );
      }
      case "panjabi":
      case "salwar": {
        return (
          <g key={s}>
            <path d={limb({ x, y: -485 }, { x: s * 22, y: -40 }, 54, 30)} fill={fab.bottomFill} />
            <path d={limb({ x: x * 0.4, y: -485 }, { x: s * 22 * 0.4, y: -40 }, 8, 4)} fill={shade(def.outfit.bottom, 0.12)} opacity={0.5} />
            <Shoe x={s * 24} side={s} color={shoes} bare={kind === "panjabi"} skin={skin} />
          </g>
        );
      }
      case "pyjama": {
        return (
          <g key={s}>
            <path d={limb({ x, y: -485 }, { x: s * 28, y: -34 }, 52, 40)} fill={fab.bottomFill} />
            <Shoe x={s * 28} side={s} color="#7a5b45" bare skin={skin} />
          </g>
        );
      }
      default: {
        return (
          <g key={s}>
            <path d={limb({ x, y: -490 }, { x: s * 26, y: -40 }, 50, 36)} fill={fab.bottomFill} />
            <path d={limb({ x: x * 0.2, y: -490 }, { x: s * 26 * 0.2, y: -40 }, 7, 4)} fill={shade(def.outfit.bottom, 0.3)} opacity={0.45} />
            <Shoe x={s * 26} side={s} color={shoes} bare={false} skin={skin} />
          </g>
        );
      }
    }
  });
  return <g>{ls}</g>;
};

// ---------------------------------------------------------------------------
// Torso and the clothes that sit on it
// ---------------------------------------------------------------------------
const torsoPath = (sw: number, waist: number, hem: number, hemHalf: number): string =>
  [
    `M ${-sw} -800`,
    `C ${-sw} -816 ${-sw * 0.55} -822 0 -822`,
    `C ${sw * 0.55} -822 ${sw} -816 ${sw} -800`,
    `Q ${sw + 2} -690 ${waist} ${WAIST_Y}`,
    `L ${hemHalf} ${hem}`,
    `L ${-hemHalf} ${hem}`,
    `L ${-waist} ${WAIST_Y}`,
    `Q ${-sw - 2} -690 ${-sw} -800`,
    "Z",
  ].join(" ");

type TorsoProps = { def: CharacterDef; b: Build; fab: Fabrics; uid: string };

const Torso: React.FC<TorsoProps> = ({ def, b, fab, uid }) => {
  const kind = def.outfit.kind;
  const sw = b.shoulderW;
  const hw = b.hipW;
  const skin = def.skin;
  const neckSkin = shade(skin, 0.14);
  const top = fab.top;
  const waist = sw * 0.8;
  const hem = HEM[kind];
  const dark = shade(top, 0.22);

  const crew = (
    <g>
      <path d="M -27 -821 C -25 -800 -12 -791 0 -791 C 12 -791 25 -800 27 -821 Z" fill={neckSkin} />
      <path d="M -27 -821 C -25 -800 -12 -791 0 -791 C 12 -791 25 -800 27 -821" fill="none" stroke={dark} strokeWidth={6} strokeLinecap="round" />
    </g>
  );

  const placket = (len: number): React.ReactElement => (
    <g>
      <path d={`M 0 -790 L 0 ${-790 + len}`} stroke={dark} strokeWidth={2.2} />
      {[0.18, 0.42, 0.66].map((k) => (
        <circle key={k} cx={0} cy={-790 + len * k} r={2.6} fill={lighten(top, 0.35)} stroke={dark} strokeWidth={0.8} />
      ))}
    </g>
  );

  const shading = (d: string): React.ReactElement => <path d={d} fill={`url(#shade-${uid})`} />;

  switch (kind) {
    case "shirt": {
      const d = torsoPath(sw, waist, hem, hw + 6);
      return (
        <g>
          <path d={d} fill={fab.topFill} />
          {shading(d)}
          <path d="M -24 -821 L 0 -764 L 24 -821 Z" fill={neckSkin} />
          <path d="M -32 -826 L -6 -768 L -24 -770 L -38 -806 Z" fill={lighten(top, 0.12)} stroke={dark} strokeWidth={1} />
          <path d="M 32 -826 L 6 -768 L 24 -770 L 38 -806 Z" fill={lighten(top, 0.12)} stroke={dark} strokeWidth={1} />
          <path d="M 0 -764 L 0 -430" stroke={dark} strokeWidth={1.6} opacity={0.6} />
          {[-720, -660, -600, -540, -480].map((y) => (
            <circle key={y} cx={0} cy={y} r={2.5} fill={lighten(top, 0.45)} />
          ))}
          <rect x={sw * 0.34} y={-720} width={26} height={30} rx={2} fill="none" stroke={dark} strokeWidth={1.4} opacity={0.7} />
        </g>
      );
    }
    case "uniform": {
      const d = torsoPath(sw, waist, hem, hw + 2);
      return (
        <g>
          <path d={d} fill={top} />
          {shading(d)}
          <path d="M -24 -821 L 0 -772 L 24 -821 Z" fill={neckSkin} />
          <path d="M -30 -826 L -4 -772 L -22 -774 L -36 -808 Z" fill={lighten(top, 0.04)} stroke={shade(top, 0.2)} strokeWidth={1} />
          <path d="M 30 -826 L 4 -772 L 22 -774 L 36 -808 Z" fill={lighten(top, 0.04)} stroke={shade(top, 0.2)} strokeWidth={1} />
          <path d="M -6 -778 L 6 -778 L 9 -700 L 0 -684 L -9 -700 Z" fill={def.outfit.bottom} />
          <rect x={-hw - 3} y={-486} width={2 * hw + 6} height={16} fill="#2b2b2b" />
          <rect x={-8} y={-483} width={16} height={10} rx={2} fill="#b9b2a2" />
        </g>
      );
    }
    case "jersey": {
      const d = torsoPath(sw, waist, hem, hw + 4);
      return (
        <g>
          <path d={d} fill={top} />
          {shading(d)}
          <path d="M -34 -821 L 0 -758 L 34 -821 Z" fill={neckSkin} />
          <path d="M -34 -821 L 0 -758 L 34 -821" fill="none" stroke="#f1d54a" strokeWidth={6} strokeLinejoin="round" />
          <path d={`M ${-sw + 3} -690 Q ${-waist} -640 ${-waist} ${WAIST_Y}`} fill="none" stroke="#f1d54a" strokeWidth={5} opacity={0.9} />
          <path d={`M ${sw - 3} -690 Q ${waist} -640 ${waist} ${WAIST_Y}`} fill="none" stroke="#f1d54a" strokeWidth={5} opacity={0.9} />
        </g>
      );
    }
    case "hoodie": {
      const d = torsoPath(sw + 4, waist + 2, hem, hw + 10);
      return (
        <g>
          <ellipse cx={0} cy={-812} rx={46} ry={22} fill={shade(top, 0.2)} />
          <path d={d} fill={top} />
          {shading(d)}
          <path d="M -30 -821 C -28 -796 -14 -786 0 -786 C 14 -786 28 -796 30 -821 Z" fill={neckSkin} />
          <path d="M -30 -821 C -28 -796 -14 -786 0 -786 C 14 -786 28 -796 30 -821" fill="none" stroke={shade(top, 0.3)} strokeWidth={8} strokeLinecap="round" />
          <path d="M -12 -790 L -14 -730 M 12 -790 L 14 -730" stroke="#e8e4da" strokeWidth={3} strokeLinecap="round" />
          <path d={`M ${-sw * 0.55} -600 L ${sw * 0.55} -600 L ${sw * 0.7} -500 L ${-sw * 0.7} -500 Z`} fill={shade(top, 0.1)} stroke={shade(top, 0.28)} strokeWidth={1.5} />
        </g>
      );
    }
    case "panjabi": {
      const d = torsoPath(sw, waist + 8, hem, hw + 26);
      return (
        <g>
          <path d={d} fill={top} />
          {shading(d)}
          <path d="M -21 -821 C -19 -800 -8 -789 0 -789 C 8 -789 19 -800 21 -821 Z" fill={neckSkin} />
          <path d="M -21 -821 C -19 -800 -8 -789 0 -789 C 8 -789 19 -800 21 -821" fill="none" stroke={shade(top, 0.2)} strokeWidth={5} strokeLinecap="round" />
          {placket(120)}
          <path d={`M ${-hw - 26} ${hem} L ${-hw - 26} ${hem - 60}`} stroke={shade(top, 0.15)} strokeWidth={1.4} opacity={0.5} />
          <path d={`M ${hw + 26} ${hem} L ${hw + 26} ${hem - 60}`} stroke={shade(top, 0.15)} strokeWidth={1.4} opacity={0.5} />
          <path d="M 0 -660 L 0 -320" stroke={shade(top, 0.1)} strokeWidth={1.2} opacity={0.25} />
        </g>
      );
    }
    case "pyjama": {
      const d = torsoPath(sw, waist, hem, hw + 4);
      return (
        <g>
          <path d={d} fill={fab.topFill} />
          {shading(d)}
          <path d="M -24 -821 L 0 -776 L 24 -821 Z" fill={neckSkin} />
          <path d="M -26 -822 L 0 -774 L 26 -822" fill="none" stroke={shade(top, 0.25)} strokeWidth={5} strokeLinejoin="round" />
          {placket(80)}
        </g>
      );
    }
    case "vest": {
      // Sleeveless undershirt above a lungi.
      const d = torsoPath(sw - 6, waist - 4, hem, hw);
      const lungi = `M ${-hw - 6} -545 L ${hw + 6} -545 L ${hw + 22} -176 L ${-hw - 22} -176 Z`;
      return (
        <g>
          <path d={lungi} fill={fab.bottomFill} />
          <path d={lungi} fill={`url(#shade-${uid})`} />
          <path d={`M ${-hw - 6} -545 Q 0 -520 ${hw + 6} -545 L ${hw + 6} -520 Q 0 -495 ${-hw - 6} -520 Z`} fill={shade(def.outfit.bottom, 0.25)} />
          <path d={`M ${-hw - 22} -176 L ${hw + 22} -176 L ${hw + 22} -188 L ${-hw - 22} -188 Z`} fill={shade(def.outfit.bottom, 0.3)} opacity={0.8} />
          <path d={d} fill={top} />
          {shading(d)}
          <path d="M -36 -822 C -38 -770 -24 -744 0 -744 C 24 -744 38 -770 36 -822 Z" fill={neckSkin} />
          <path d="M -36 -822 C -38 -770 -24 -744 0 -744 C 24 -744 38 -770 36 -822" fill="none" stroke={shade(top, 0.2)} strokeWidth={4} />
        </g>
      );
    }
    case "sari": {
      const blouse = shade(top, 0.12);
      const skirt = `M ${-hw - 2} -604 L ${hw + 2} -604 L ${hw + 24} -24 Q 0 -8 ${-hw - 24} -24 Z`;
      const bd = torsoPath(sw, waist - 2, hem, hw - 4);
      return (
        <g>
          <path d={skirt} fill={top} />
          <path d={skirt} fill={`url(#shade-${uid})`} />
          {[-34, -17, 0, 17, 34].map((x) => (
            <path key={x} d={`M ${x * 0.9} -560 L ${x * 1.25} -40`} stroke={shade(top, 0.25)} strokeWidth={2} opacity={0.35} />
          ))}
          <path d={`M ${-hw - 22} -66 L ${hw + 22} -66 L ${hw + 24} -24 Q 0 -8 ${-hw - 24} -24 Z`} fill={shade(top, 0.45)} />
          <path d={`M ${-hw - 20} -52 L ${hw + 20} -52`} stroke={lighten(top, 0.5)} strokeWidth={3} opacity={0.7} />
          <path d={bd} fill={blouse} />
          {shading(bd)}
          <path d="M -30 -821 C -30 -790 -16 -770 0 -770 C 16 -770 30 -790 30 -821 Z" fill={neckSkin} />
          <path d="M -30 -821 C -30 -790 -16 -770 0 -770 C 16 -770 30 -790 30 -821" fill="none" stroke={shade(blouse, 0.2)} strokeWidth={4} />
          {/* pallu band across the chest and the waist fold */}
          <path d={limb({ x: -sw * 0.62, y: -808 }, { x: sw * 0.55, y: -596 }, 44, 44)} fill={lighten(top, 0.28)} />
          <path d={limb({ x: -sw * 0.62, y: -808 }, { x: sw * 0.55, y: -596 }, 6, 6)} fill={shade(top, 0.3)} opacity={0.5} />
          <path d={`M ${-hw - 2} -604 L ${hw + 2} -604 L ${hw + 2} -586 L ${-hw - 2} -586 Z`} fill={shade(top, 0.15)} />
        </g>
      );
    }
    case "salwar": {
      const d = torsoPath(sw, waist, hem, hw + 12);
      return (
        <g>
          <path d={d} fill={top} />
          {shading(d)}
          <path d={`M ${-hw - 12} ${hem} L ${-hw - 12} ${hem - 70} M ${hw + 12} ${hem} L ${hw + 12} ${hem - 70}`} stroke={shade(top, 0.2)} strokeWidth={1.5} opacity={0.5} />
          {crew}
          <path d={limb({ x: -sw * 0.7, y: -808 }, { x: sw * 0.3, y: -540 }, 34, 34)} fill={lighten(top, 0.35)} opacity={0.92} />
        </g>
      );
    }
    case "tshirt":
    default: {
      const d = torsoPath(sw, waist, hem, hw + 6);
      return (
        <g>
          <path d={d} fill={top} />
          {shading(d)}
          {crew}
          <path d={`M ${-hw - 6} ${hem} L ${hw + 6} ${hem}`} stroke={shade(top, 0.25)} strokeWidth={2} opacity={0.6} />
        </g>
      );
    }
  }
};

// Accessories that sit on the body (head items live in Hair.tsx).
const BodyAccessoryBack: React.FC<{ def: CharacterDef; b: Build }> = ({ def, b }) => {
  if (def.accessory !== "backpack") return null;
  const sw = b.shoulderW;
  return (
    <g>
      <rect x={-sw - 14} y={-790} width={2 * sw + 28} height={250} rx={34} fill="#2f3b4a" />
      <rect x={-sw - 14} y={-790} width={2 * sw + 28} height={250} rx={34} fill="#000000" opacity={0.12} />
      <rect x={-sw + 6} y={-640} width={2 * sw - 12} height={70} rx={14} fill="#3a4a5c" />
    </g>
  );
};

const BodyAccessoryFront: React.FC<{ def: CharacterDef; b: Build; uid: string }> = ({ def, b, uid }) => {
  const sw = b.shoulderW;
  if (def.accessory === "backpack") {
    return (
      <g>
        <path d={limb({ x: -sw * 0.55, y: -812 }, { x: -sw * 0.5, y: -590 }, 18, 18)} fill="#262e38" />
        <path d={limb({ x: sw * 0.55, y: -812 }, { x: sw * 0.5, y: -590 }, 18, 18)} fill="#262e38" />
        <rect x={-sw * 0.55} y={-700} width={sw * 1.1} height={7} rx={3} fill="#262e38" />
      </g>
    );
  }
  if (def.accessory === "gamchha") {
    const a = { x: -sw * 0.72, y: -812 };
    const z = { x: -sw * 0.38, y: -540 };
    return (
      <g>
        <path d={limb(a, z, 36, 40)} fill={`url(#gam-${uid})`} />
        <path d={`M ${z.x - 20} ${z.y} L ${z.x + 20} ${z.y}`} stroke="#c8453a" strokeWidth={3} strokeDasharray="2 3" />
        <path d={limb(a, { x: a.x + 18, y: a.y + 40 }, 44, 40)} fill="#b23c32" />
      </g>
    );
  }
  return null;
};

// ---------------------------------------------------------------------------
// The whole character
// ---------------------------------------------------------------------------
const REST: ArmPose = { u: 6, f: 10 };
const calmArm = (a: ArmPose, k: number): ArmPose => ({ u: a.u + (REST.u - a.u) * k, f: a.f + (REST.f - a.f) * k });

type Props = {
  def: CharacterDef;
  tl: Timeline;
  t: number;
  mouth: MouthBlend;
  seed: string;
  calm?: number; // 0 full gestures, 1 arms relaxed (used for characters waiting at the edge)
};

export const Character: React.FC<Props> = ({ def, tl, t, mouth, seed, calm = 0 }) => {
  const b = buildFor(def);
  const pose = poseFor(def, tl, t, `${seed}:${def.id}`);
  const uid = `${seed}-${def.id}`.replace(/[^a-zA-Z0-9_-]/g, "");
  const fab = fabrics(def, uid);
  const sw = b.shoulderW;
  const lShoulder: Pt = { x: -sw + 4, y: SHOULDER_Y };
  const rShoulder: Pt = { x: sw - 4, y: SHOULDER_Y };
  const headTransform = `translate(0 ${r1(pose.headDrop)}) rotate(${r1(pose.headTilt)} 0 -850) translate(0 -850) scale(${b.headK}) translate(0 850)`;
  const props = { def, build: b };

  return (
    <g>
      {fab.defs}
      <ellipse cx={0} cy={4} rx={96} ry={13} fill="#000000" opacity={0.2} />
      <g transform={`scale(1 ${r1(pose.squash * 1000) / 1000})`}>
        <Legs def={def} b={b} fab={fab} />
        <g transform={`translate(${r1(pose.swayX)} ${r1(pose.bobY)})`}>
          <BodyAccessoryBack def={def} b={b} />
          <HairBack {...props} />
          <Torso def={def} b={b} fab={fab} uid={uid} />
          <NeckPhones {...props} />
          <BodyAccessoryFront def={def} b={b} uid={uid} />
          <g transform={headTransform}>
            <Face def={def} build={b} look={pose.look} mouth={mouth} uid={uid} timeSec={t} />
            <HairFront {...props} />
            <HeadCover {...props} />
            <FacialHair {...props} />
            <Glasses {...props} />
            <HeadWear {...props} />
          </g>
          <Arm side={-1} pose={calmArm(pose.lArm, calm)} shoulder={lShoulder} def={def} b={b} fab={fab} uid={uid} />
          <Arm side={1} pose={calmArm(pose.rArm, calm)} shoulder={rShoulder} def={def} b={b} fab={fab} uid={uid} />
        </g>
      </g>
    </g>
  );
};