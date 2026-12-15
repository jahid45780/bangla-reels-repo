import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import type { BackgroundKind } from "../types";

// Everything is drawn on a 1080 x 1920 canvas. The characters stand on y = 1728, so the
// floor line sits behind their legs and the sky or wall fills the upper part.
const W = 1080;
const H = 1920;
const HORIZON = 1330;

const Grad: React.FC<{ id: string; top: string; bottom: string }> = ({ id, top, bottom }) => (
  <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stopColor={top} />
    <stop offset="1" stopColor={bottom} />
  </linearGradient>
);

const Cloud: React.FC<{ x: number; y: number; s: number; tint?: string }> = ({ x, y, s, tint = "#f6f9fc" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill={tint} opacity={0.95}>
    <ellipse cx={0} cy={0} rx={120} ry={34} />
    <ellipse cx={-50} cy={-22} rx={52} ry={34} />
    <ellipse cx={30} cy={-30} rx={62} ry={40} />
  </g>
);

const Clouds: React.FC<{ frame: number; tint?: string }> = ({ frame, tint }) => {
  const drift = (frame * 0.18) % (W + 500);
  return (
    <g>
      <Cloud x={((220 + drift) % (W + 500)) - 250} y={250} s={1.2} tint={tint} />
      <Cloud x={((820 + drift * 0.7) % (W + 500)) - 250} y={170} s={0.9} tint={tint} />
      <Cloud x={((560 + drift * 0.5) % (W + 500)) - 250} y={430} s={0.7} tint={tint} />
    </g>
  );
};

const Window: React.FC<{ x: number; y: number; w: number; h: number; sky: string; frame?: string }> = ({ x, y, w, h, sky, frame = "#f2ead8" }) => (
  <g>
    <rect x={x - 12} y={y - 12} width={w + 24} height={h + 24} rx={8} fill={frame} />
    <rect x={x} y={y} width={w} height={h} fill={sky} />
    <rect x={x + w / 2 - 5} y={y} width={10} height={h} fill={frame} />
    <rect x={x} y={y + h / 2 - 5} width={w} height={10} fill={frame} />
  </g>
);

const Floor: React.FC<{ top: string; bottom: string; line: string }> = ({ top, bottom, line }) => (
  <g>
    <rect y={HORIZON} width={W} height={H - HORIZON} fill="url(#floor)" />
    <defs>
      <Grad id="floor" top={top} bottom={bottom} />
    </defs>
    {[0, 1, 2, 3, 4, 5, 6].map((i) => (
      <path key={i} d={`M ${i * 180 - 90} ${HORIZON} L ${i * 260 - 400} ${H}`} stroke={line} strokeWidth={3} opacity={0.35} />
    ))}
    <rect y={HORIZON - 26} width={W} height={26} fill={line} opacity={0.55} />
  </g>
);

// ---------------------------------------------------------------------------
// Village (street) and lane (alley): the look of the reference video
// ---------------------------------------------------------------------------
const Palm: React.FC<{ x: number }> = ({ x }) => (
  <g transform={`translate(${x} 0)`}>
    <path d="M 0 1290 C 10 1150 -10 1050 16 930" fill="none" stroke="#8a5a34" strokeWidth={26} strokeLinecap="round" />
    {[-70, -35, 0, 35, 70].map((a) => (
      <path
        key={a}
        d={`M 16 930 C ${16 + a * 1.8} ${880 - Math.abs(a) * 0.3} ${16 + a * 3.2} ${900 + Math.abs(a) * 0.9} ${16 + a * 4} ${980 + Math.abs(a) * 1.1}`}
        fill="none"
        stroke="#3c8a3e"
        strokeWidth={22}
        strokeLinecap="round"
      />
    ))}
  </g>
);

const Fence: React.FC = () => (
  <g>
    <rect x={0} y={1262} width={W} height={10} fill="#8a5a34" />
    <rect x={0} y={1300} width={W} height={10} fill="#8a5a34" />
    {Array.from({ length: 28 }).map((_, i) => (
      <path key={i} d={`M ${i * 40 + 4} 1346 L ${i * 40 + 4} 1250 L ${i * 40 + 16} 1236 L ${i * 40 + 28} 1250 L ${i * 40 + 28} 1346 Z`} fill="#9a6a3e" />
    ))}
  </g>
);

const Hen: React.FC<{ x: number; y: number; frame: number }> = ({ x, y, frame }) => {
  const peck = Math.max(0, Math.sin(frame / 9)) * 8;
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx={0} cy={0} rx={36} ry={28} fill="#a8532c" />
      <circle cx={-30} cy={-18 + peck} r={14} fill="#a8532c" />
      <path d={`M -42 ${-18 + peck} L -54 ${-14 + peck} L -42 ${-12 + peck} Z`} fill="#e3a63a" />
      <path d="M 30 -6 Q 52 -26 44 -2 Z" fill="#7c3c1d" />
      <path d="M -10 24 L -10 40 M 8 24 L 8 40" stroke="#e3a63a" strokeWidth={4} />
    </g>
  );
};

const Village: React.FC<{ frame: number; lane: boolean }> = ({ frame, lane }) => (
  <g>
    <defs>
      <Grad id="vsky" top="#7fb7e6" bottom="#d6ecfb" />
      <Grad id="vground" top="#d2aa74" bottom="#a67d4c" />
    </defs>
    <rect width={W} height={HORIZON} fill="url(#vsky)" />
    <Clouds frame={frame} />
    <path d="M -20 1160 C 160 980 360 1000 540 1100 C 700 1170 860 980 1100 1060 L 1100 1340 L -20 1340 Z" fill="#4e9348" />
    <path d="M -20 1230 C 220 1120 420 1180 620 1210 C 800 1240 940 1150 1100 1200 L 1100 1340 L -20 1340 Z" fill="#3f8040" />
    <circle cx={120} cy={1090} r={90} fill="#2f6f35" />
    <circle cx={210} cy={1130} r={70} fill="#357a3a" />
    {lane ? (
      <g>
        <rect x={-10} y={860} width={330} height={440} fill="#e58aa8" />
        <rect x={-10} y={830} width={330} height={40} fill="#b9547a" />
        <rect x={70} y={950} width={90} height={110} fill="#f4e6c4" />
        <rect x={740} y={760} width={350} height={540} fill="#4fb3a8" />
        <rect x={740} y={730} width={350} height={40} fill="#2f8378" />
        <rect x={810} y={880} width={110} height={120} fill="#f4e6c4" />
        <rect x={950} y={880} width={80} height={120} fill="#f4e6c4" />
      </g>
    ) : (
      <g>
        <rect x={-10} y={1020} width={300} height={280} fill="#c99a68" />
        <path d="M -20 1030 L 120 940 L 330 1030 Z" fill="#8c98a3" />
        <rect x={60} y={1110} width={90} height={190} fill="#6b4328" />
        <rect x={730} y={1060} width={380} height={240} fill="#c99a68" />
        <path d="M 710 1070 L 900 960 L 1110 1070 Z" fill="#8c98a3" />
        <rect x={900} y={1120} width={90} height={80} fill="#4a3426" />
        <path d="M 880 1160 L 940 1160" stroke="#c99a68" strokeWidth={6} />
      </g>
    )}
    <Palm x={lane ? 420 : 640} />
    <path d="M 760 1300 C 700 1180 820 1100 940 1180" fill="none" stroke="#4aa045" strokeWidth={34} strokeLinecap="round" />
    <path d="M 140 1300 C 220 1200 340 1180 420 1240" fill="none" stroke="#4aa045" strokeWidth={30} strokeLinecap="round" />
    <Fence />
    <rect y={1340} width={W} height={H - 1340} fill="url(#vground)" />
    {[80, 300, 520, 760, 960].map((x, i) => (
      <path key={x} d={`M ${x} 1352 l -8 -26 M ${x} 1352 l 2 -30 M ${x} 1352 l 10 -24`} stroke="#4f8f3d" strokeWidth={5} strokeLinecap="round" opacity={0.9 - i * 0.05} />
    ))}
    {lane ? (
      <g>
        <rect x={520} y={1240} width={8} height={90} fill="#6b4328" />
        <rect x={546} y={1240} width={8} height={90} fill="#6b4328" />
        <rect x={572} y={1240} width={8} height={90} fill="#6b4328" />
        <rect x={516} y={1232} width={68} height={8} fill="#8a5a34" />
      </g>
    ) : (
      <Hen x={880} y={1500} frame={frame} />
    )}
  </g>
);

// ---------------------------------------------------------------------------
// City street
// ---------------------------------------------------------------------------
const CityStreet: React.FC<{ frame: number }> = ({ frame }) => (
  <g>
    <defs>
      <Grad id="csky" top="#8dbbe3" bottom="#dcecf7" />
    </defs>
    <rect width={W} height={HORIZON} fill="url(#csky)" />
    <Clouds frame={frame} />
    {[
      { x: -20, w: 300, h: 640, c: "#b9a98f" },
      { x: 270, w: 260, h: 820, c: "#8fa3b8" },
      { x: 520, w: 280, h: 560, c: "#c9a38a" },
      { x: 790, w: 330, h: 760, c: "#9fb39a" },
    ].map((b) => (
      <g key={b.x}>
        <rect x={b.x} y={HORIZON - b.h} width={b.w} height={b.h} fill={b.c} />
        {Array.from({ length: Math.floor(b.h / 130) }).map((_, r) =>
          [0, 1, 2].map((cIdx) => (
            <rect key={`${r}-${cIdx}`} x={b.x + 28 + cIdx * (b.w / 3.1)} y={HORIZON - b.h + 40 + r * 130} width={b.w / 5} height={70} fill="#e9f2f8" opacity={0.85} />
          )),
        )}
      </g>
    ))}
    <rect x={150} y={1010} width={420} height={110} rx={10} fill="#1f6b4a" />
    <rect x={162} y={1022} width={396} height={86} rx={6} fill="none" stroke="#f3ead2" strokeWidth={3} />
    <rect x={0} y={HORIZON - 60} width={W} height={60} fill="#7f7f84" />
    <rect y={HORIZON} width={W} height={H - HORIZON} fill="#5d6068" />
    <rect y={HORIZON} width={W} height={40} fill="#a9a59c" />
    {[0, 1, 2, 3, 4].map((i) => (
      <rect key={i} x={i * 240 + ((frame * 2) % 240) - 240} y={1620} width={130} height={16} fill="#e8e4d4" opacity={0.8} />
    ))}
  </g>
);

// ---------------------------------------------------------------------------
// Rooms
// ---------------------------------------------------------------------------
type Room = {
  wallTop: string;
  wallBottom: string;
  floorTop: string;
  floorBottom: string;
  line: string;
};

const ROOMS: Record<string, Room> = {
  "living-room": { wallTop: "#f1e7d0", wallBottom: "#e2d4b6", floorTop: "#b5c3cc", floorBottom: "#8fa2ae", line: "#7e929e" },
  "bedroom-gamer": { wallTop: "#1b1035", wallBottom: "#35205f", floorTop: "#2b2140", floorBottom: "#171028", line: "#4b3a78" },
  "study-night": { wallTop: "#14213d", wallBottom: "#27385c", floorTop: "#3a3328", floorBottom: "#241f18", line: "#4d4436" },
  "dining-room": { wallTop: "#f6e3bd", wallBottom: "#e3c58f", floorTop: "#c8a06a", floorBottom: "#9a7646", line: "#8a6a3e" },
  "tuition-room": { wallTop: "#ece8d6", wallBottom: "#dbd5bb", floorTop: "#a99674", floorBottom: "#7c6a4c", line: "#6c5c42" },
  "bedroom-morning": { wallTop: "#ffe9c2", wallBottom: "#f6cf9c", floorTop: "#c9a47a", floorBottom: "#9d7b57", line: "#8a6b4a" },
  "wedding-hall": { wallTop: "#7a1f2e", wallBottom: "#a8393f", floorTop: "#e7c98a", floorBottom: "#b99654", line: "#9c7e44" },
};

const RoomScene: React.FC<{ kind: BackgroundKind; frame: number }> = ({ kind, frame }) => {
  const r = ROOMS[kind] ?? ROOMS["living-room"];
  const flicker = 0.85 + Math.sin(frame / 7) * 0.08;
  return (
    <g>
      <defs>
        <Grad id="wall" top={r.wallTop} bottom={r.wallBottom} />
        <radialGradient id="lamp" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffd98a" stopOpacity={0.75} />
          <stop offset="1" stopColor="#ffd98a" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="neon" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#8a5cff" stopOpacity={0.7} />
          <stop offset="1" stopColor="#8a5cff" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect width={W} height={HORIZON} fill="url(#wall)" />
      <Floor top={r.floorTop} bottom={r.floorBottom} line={r.line} />

      {kind === "living-room" ? (
        <g>
          <Window x={90} y={420} w={260} h={360} sky="#a9d3f0" />
          <path d="M 60 400 L 130 400 L 110 820 L 50 820 Z" fill="#c25b47" />
          <path d="M 380 400 L 310 400 L 330 820 L 390 820 Z" fill="#c25b47" />
          <rect x={560} y={520} width={300} height={200} rx={6} fill="#f7f1e2" stroke="#8a6a3e" strokeWidth={12} />
          <circle cx={710} cy={620} r={52} fill="#e5a95c" />
          <rect x={470} y={1040} width={560} height={210} rx={34} fill="#7e5a8f" />
          <rect x={470} y={1000} width={560} height={90} rx={34} fill="#946ba6" />
        </g>
      ) : null}

      {kind === "bedroom-gamer" ? (
        <g>
          <rect x={40} y={760} width={1000} height={14} fill="#8a5cff" opacity={0.9 * flicker} />
          <ellipse cx={780} cy={900} rx={330} ry={260} fill="url(#neon)" />
          <rect x={560} y={760} width={420} height={240} rx={12} fill="#0f0a1f" stroke="#2c2447" strokeWidth={10} />
          <rect x={578} y={778} width={384} height={204} fill="#3b82f6" opacity={0.55 * flicker} />
          <path d="M 600 900 L 700 830 L 760 880 L 850 800" fill="none" stroke="#9be7ff" strokeWidth={8} />
          <rect x={540} y={1010} width={460} height={20} fill="#3a2f58" />
          <rect x={90} y={470} width={200} height={260} rx={8} fill="#201642" stroke="#ff5cc8" strokeWidth={6} opacity={flicker} />
          <circle cx={190} cy={600} r={56} fill="none" stroke="#5cf0ff" strokeWidth={8} />
        </g>
      ) : null}

      {kind === "study-night" ? (
        <g>
          <Window x={700} y={380} w={260} h={340} sky="#0c1630" frame="#3a4560" />
          <circle cx={830} cy={470} r={34} fill="#f6efc4" opacity={0.95} />
          <rect x={70} y={560} width={300} height={420} fill="#4a3a2a" />
          {[0, 1, 2].map((i) => (
            <rect key={i} x={86} y={580 + i * 130} width={268} height={110} fill="#2f241a" />
          ))}
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={i} x={96 + i * 42} y={604} width={32} height={80} fill={["#c0504d", "#4f81bd", "#e0b040", "#6b8f71", "#8064a2", "#d9822b"][i]} />
          ))}
          <ellipse cx={720} cy={1020} rx={380} ry={300} fill="url(#lamp)" opacity={flicker} />
          <rect x={560} y={1040} width={420} height={24} fill="#6b4a2c" />
          <path d="M 860 1040 L 880 930 L 940 880" fill="none" stroke="#2a2a2e" strokeWidth={10} />
          <path d="M 900 860 L 980 860 L 960 910 L 920 910 Z" fill="#f2c14e" />
        </g>
      ) : null}

      {kind === "dining-room" ? (
        <g>
          <Window x={110} y={430} w={240} h={320} sky="#bfe0f4" />
          <rect x={540} y={440} width={380} height={250} rx={8} fill="#f7f1e2" stroke="#8a5a34" strokeWidth={14} />
          <path d="M 560 660 L 660 560 L 740 640 L 800 580 L 900 670 Z" fill="#5f9a5a" />
          <path d="M 540 150 L 540 320" stroke="#4a3426" strokeWidth={6} />
          <path d="M 470 340 Q 540 290 610 340 Z" fill="#d9822b" />
          <ellipse cx={540} cy={470} rx={180} ry={120} fill="url(#lamp)" />
          <rect x={60} y={1030} width={960} height={26} fill="#8a5a34" />
          <rect x={90} y={1056} width={20} height={200} fill="#6b4328" />
          <rect x={970} y={1056} width={20} height={200} fill="#6b4328" />
        </g>
      ) : null}

      {kind === "tuition-room" ? (
        <g>
          <rect x={150} y={420} width={780} height={420} rx={10} fill="#355c46" stroke="#8a5a34" strokeWidth={22} />
          <path d="M 220 520 Q 300 480 380 520 T 540 520" fill="none" stroke="#f2f2ec" strokeWidth={5} opacity={0.8} />
          <path d="M 220 620 L 480 620 M 220 700 L 420 700" stroke="#f2f2ec" strokeWidth={5} opacity={0.7} />
          <path d="M 640 560 l 40 40 M 680 560 l -40 40 M 720 600 h 90 M 720 640 h 90" stroke="#f2f2ec" strokeWidth={6} opacity={0.85} />
          <rect x={160} y={846} width={760} height={16} fill="#b79a6e" />
          <rect x={900} y={260} width={120} height={150} rx={6} fill="#f7f1e2" stroke="#8a5a34" strokeWidth={8} />
          <ellipse cx={200} cy={1000} rx={260} ry={200} fill="url(#lamp)" opacity={0.5} />
        </g>
      ) : null}

      {kind === "bedroom-morning" ? (
        <g>
          <Window x={640} y={360} w={300} h={400} sky="#ffb86b" frame="#f7ecd6" />
          <circle cx={790} cy={640} r={90} fill="#fff3b0" opacity={0.9} />
          <ellipse cx={790} cy={640} rx={420} ry={360} fill="url(#lamp)" opacity={0.55} />
          <rect x={-30} y={900} width={380} height={350} rx={20} fill="#6f8fbf" />
          <rect x={-30} y={860} width={380} height={80} rx={30} fill="#9db7dc" />
          <rect x={80} y={760} width={150} height={150} rx={22} fill="#f7f1e2" />
          <rect x={440} y={1040} width={120} height={120} rx={20} fill="#7a4a28" />
          <circle cx={500} cy={1000} r={46} fill="#e4d3a8" stroke="#3a2a20" strokeWidth={8} />
          <path d={`M 500 1000 L 500 970 M 500 1000 L 520 1010`} stroke="#3a2a20" strokeWidth={6} strokeLinecap="round" />
        </g>
      ) : null}

      {kind === "wedding-hall" ? (
        <g>
          <path d="M 0 0 Q 540 220 1080 0 L 1080 90 Q 540 330 0 90 Z" fill="#f2c14e" opacity={0.9} />
          {Array.from({ length: 14 }).map((_, i) => {
            const x = 40 + i * 76;
            const y = 120 + Math.sin(i * 0.5) * 18 + Math.abs(i - 6.5) * 6;
            const on = (Math.floor(frame / 12) + i) % 3 !== 0;
            return (
              <g key={i}>
                <path d={`M ${x} ${y - 40} L ${x} ${y}`} stroke="#3a2a20" strokeWidth={3} />
                <circle cx={x} cy={y + 10} r={15} fill={on ? "#ffe08a" : "#f2b53a"} />
              </g>
            );
          })}
          <path d="M 80 360 L 300 360 L 270 1260 L 50 1260 Z" fill="#e8b84a" opacity={0.9} />
          <path d="M 1000 360 L 780 360 L 810 1260 L 1030 1260 Z" fill="#e8b84a" opacity={0.9} />
          <rect x={310} y={500} width={460} height={520} rx={230} fill="#c4552d" />
          <rect x={350} y={540} width={380} height={440} rx={190} fill="#f3d08a" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <circle key={i} cx={380 + i * 64} cy={760 - Math.sin(i * 0.9) * 40} r={26} fill={["#e5538b", "#f7b32b", "#f06e5a", "#f7b32b", "#e5538b", "#f06e5a"][i]} />
          ))}
        </g>
      ) : null}
    </g>
  );
};

export const SceneBackground: React.FC<{ kind: BackgroundKind }> = ({ kind }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice">
        {kind === "street" ? <Village frame={frame} lane={false} /> : null}
        {kind === "alley" ? <Village frame={frame} lane /> : null}
        {kind === "city-street" ? <CityStreet frame={frame} /> : null}
        {kind !== "street" && kind !== "alley" && kind !== "city-street" ? <RoomScene kind={kind} frame={frame} /> : null}
      </svg>
    </AbsoluteFill>
  );
};