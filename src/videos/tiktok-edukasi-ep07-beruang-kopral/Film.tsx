import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Figure, Shots, ShotDef, Captions, blinkAt, ramp, eout, pop, keys, clamp01, VW, VH, INK } from "./kit";
import { WORDS, CHUNKS, VOICE_END } from "./words";

// Ep7 "Beruang yang Jadi Kopral" — Wojtek. Shot = 1 baris narasi (mulai 4 frame sebelum kata pertama).
// Line start frames: 12 134 225 381 465 602 715 843 922 1039 1176 1303 1393 1516 1642 · voice end 1720
export const FILM_FRAMES = 1786;
const G = 1500;
const OLIVE = "#5c6636", OLIVE_D = "#424a26";
const hsh = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mod = (a: number, n: number) => ((a % n) + n) % n;

const Dust: React.FC<{ f: number; c?: string }> = ({ f, c = "#ffe9c4" }) => (
  <g fill={c}>{Array.from({ length: 30 }, (_, i) => (
    <circle key={i} cx={mod(i * 173 + f * (0.3 + (i % 5) * 0.1), 1140) - 30}
      cy={280 + mod(i * 211 + Math.sin(f / 40 + i) * 24, 1100)} r={1.6 + (i % 3)} opacity={0.1 + (i % 4) * 0.05} />
  ))}</g>
);
const Vignette: React.FC = () => <rect width={VW} height={VH} fill="url(#vig7)" opacity={0.5} />;
const Cone: React.FC<{ x: number; y: number; gx: number; w?: number; c?: string }> = ({ x, y, gx, w = 340, c = "#ffd98a" }) => (
  <g>
    <polygon points={`${x},${y} ${gx - w},${G + 30} ${gx + w},${G + 30}`} fill="url(#cone7)" />
    <ellipse cx={gx} cy={G + 30} rx={w} ry={52} fill="url(#pool7)" />
    <circle cx={x} cy={y} r={90} fill="url(#glow7)" />
  </g>
);
const BigText: React.FC<{ x: number; y: number; t: number; size?: number; c?: string; children: string }> =
  ({ x, y, t, size = 110, c = "#fff7e0", children }) => {
    const k = pop(Math.round(t * 30), 0, 9); if (t <= 0) return null;
    return <g transform={`translate(${x} ${y}) scale(${Math.max(0.01, k)})`}>
      <text textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={900} fontSize={size} letterSpacing={3}
        fill={c} stroke={INK} strokeWidth={size / 9} paintOrder="stroke" strokeLinejoin="round">{children}</text></g>;
  };
const Defs: React.FC = () => (
  <svg width={0} height={0} style={{ position: "absolute" }}><defs>
    <radialGradient id="vig7" cx="50%" cy="46%" r="75%">
      <stop offset="55%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="0.85" />
    </radialGradient>
    <linearGradient id="dawn7" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#2e3d63" /><stop offset="45%" stopColor="#7d7f9e" /><stop offset="78%" stopColor="#e8b07e" /><stop offset="100%" stopColor="#f4cd96" />
    </linearGradient>
    <linearGradient id="noon7" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#4f8fc9" /><stop offset="55%" stopColor="#9ecbe8" /><stop offset="100%" stopColor="#e9e2c4" />
    </linearGradient>
    <linearGradient id="dusk7" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#33355e" /><stop offset="50%" stopColor="#8a5a6e" /><stop offset="85%" stopColor="#e08a52" /><stop offset="100%" stopColor="#f0b070" />
    </linearGradient>
    <linearGradient id="over7" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#6d7d8c" /><stop offset="60%" stopColor="#a9b4ac" /><stop offset="100%" stopColor="#d8d8c2" />
    </linearGradient>
    <linearGradient id="cone7" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ffd98a" stopOpacity="0.32" /><stop offset="100%" stopColor="#ffd98a" stopOpacity="0.04" />
    </linearGradient>
    <radialGradient id="pool7" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffd98a" stopOpacity="0.32" /><stop offset="100%" stopColor="#ffd98a" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="glow7" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffe9b0" stopOpacity="0.6" /><stop offset="100%" stopColor="#ffe9b0" stopOpacity="0" />
    </radialGradient>
  </defs></svg>
);

// ---------- Wojtek the bear: origin = between feet, height ~580 at s=1 ----------
type BearPose = "stand" | "salute" | "carry" | "wave" | "sit";
const Bear: React.FC<{ x: number; y?: number; s?: number; pose?: BearPose; cap?: boolean; stripes?: number;
  mood?: "happy" | "sad" | "proud" | "neutral"; walk?: number; blink?: number; crate?: boolean; shell?: boolean }> =
  ({ x, y = G, s = 1.3, pose = "stand", cap, stripes = 0, mood = "happy", walk, blink = 1, crate, shell }) => {
    const w = walk ?? 0, walking = walk !== undefined;
    const bob = walking ? Math.cos(2 * w) * 4 : 0;
    const stepL = walking ? Math.sin(w) * 34 : 0, stepR = walking ? -Math.sin(w) * 34 : 0;
    const liftL = walking ? Math.max(0, Math.cos(w + Math.PI)) * 16 : 0;
    const liftR = walking ? Math.max(0, Math.cos(w)) * 16 : 0;
    const pawR: [number, number] = pose === "salute" ? [86, -548] : pose === "wave" ? [150, -520] : pose === "carry" ? [58, -268] : [128, -238];
    const pawL: [number, number] = pose === "carry" ? [-58, -268] : pose === "sit" ? [-118, -120] : [-128, -238];
    const browY = mood === "sad" ? -516 : mood === "proud" ? -524 : -520;
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <ellipse cx={0} cy={4} rx={112} ry={14} fill="#000" opacity={0.25} />
        {/* legs + feet (lift only while swinging forward) */}
        {pose === "sit" ? <g fill="#6e4a2f" stroke={INK} strokeWidth={6}>
          <ellipse cx={-88} cy={-26} rx={56} ry={30} /><ellipse cx={88} cy={-26} rx={56} ry={30} />
          <ellipse cx={-88} cy={-20} rx={26} ry={16} fill="#a97c50" stroke="none" /><ellipse cx={88} cy={-20} rx={26} ry={16} fill="#a97c50" stroke="none" /></g>
        : <g>
          <path d={`M-38,-150 L${-44 + stepL},${-18 - liftL}`} stroke="#6e4a2f" strokeWidth={44} strokeLinecap="round" fill="none" />
          <path d={`M38,-150 L${44 + stepR},${-18 - liftR}`} stroke="#7d5535" strokeWidth={44} strokeLinecap="round" fill="none" />
          <ellipse cx={-40 + stepL} cy={-10 - liftL} rx={36} ry={15} fill="#5d3e27" stroke={INK} strokeWidth={5} />
          <ellipse cx={48 + stepR} cy={-10 - liftR} rx={36} ry={15} fill="#5d3e27" stroke={INK} strokeWidth={5} />
        </g>}
        {/* arms behind crate */}
        <path d={`M-84,${-352 + bob} Q-128,-300 ${pawL[0]},${pawL[1] + bob}`} stroke="#6e4a2f" strokeWidth={40} strokeLinecap="round" fill="none" />
        <path d={`M84,${-352 + bob} Q${pose === "salute" || pose === "wave" ? 150 : 128},${pose === "salute" || pose === "wave" ? -460 : -300} ${pawR[0]},${pawR[1] + bob}`} stroke="#7d5535" strokeWidth={40} strokeLinecap="round" fill="none" />
        {/* body */}
        <ellipse cx={0} cy={-262 + bob} rx={106} ry={152} fill="#7d5535" stroke={INK} strokeWidth={7} />
        <ellipse cx={0} cy={-228 + bob} rx={62} ry={98} fill="#c49a6b" />
        <path d={`M-70,${-360 + bob} q70,-26 140,0`} stroke="#5d3e27" strokeWidth={5} fill="none" opacity={0.6} />
        {/* corporal stripes on right arm */}
        {stripes > 0 && <g stroke="#f2c94c" strokeWidth={9} strokeLinecap="round">
          {Array.from({ length: stripes }, (_, i) => <path key={i} d={`M${104 + i * 4},${-330 + i * 26 + bob} l34,14`} />)}</g>}
        {/* head */}
        <g transform={`translate(0 ${bob})`}>
          <circle cx={-70} cy={-548} r={36} fill="#7d5535" stroke={INK} strokeWidth={6} />
          <circle cx={70} cy={-548} r={36} fill="#7d5535" stroke={INK} strokeWidth={6} />
          <circle cx={-70} cy={-548} r={17} fill="#c49a6b" /><circle cx={70} cy={-548} r={17} fill="#c49a6b" />
          <circle cx={0} cy={-472} r={96} fill="#8a5f3a" stroke={INK} strokeWidth={7} />
          <ellipse cx={0} cy={-434} rx={50} ry={36} fill="#dcb98c" stroke={INK} strokeWidth={4} />
          <ellipse cx={0} cy={-452} rx={17} ry={12} fill={INK} />
          <path d={mood === "sad" ? "M-16,-412 Q0,-424 16,-412" : "M-18,-418 Q0,-402 18,-418"} stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />
          {[-34, 34].map((ex) => <g key={ex}>
            <ellipse cx={ex} cy={-494} rx={12} ry={14 * blink} fill={INK} />
            <circle cx={ex + 4} cy={-500} r={3.6} fill="#fff" opacity={blink > 0.4 ? 0.95 : 0} />
            <path d={`M${ex - 15},${browY} L${ex + 15},${browY - (mood === "sad" ? (ex < 0 ? -6 : 6) : 2)}`} stroke={INK} strokeWidth={6} strokeLinecap="round" />
          </g>)}
          {(mood === "happy" || mood === "proud") && <g fill="#e8a0a0" opacity={0.35}>
            <ellipse cx={-62} cy={-452} rx={14} ry={8} /><ellipse cx={62} cy={-452} rx={14} ry={8} /></g>}
          {cap && <g>
            <path d="M-78,-528 Q0,-606 78,-528 L78,-512 Q0,-540 -78,-512 Z" fill={OLIVE} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
            <path d="M-84,-530 Q0,-508 84,-530 L96,-514 Q0,-490 -96,-514 Z" fill={OLIVE_D} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
            <circle cx={0} cy={-536} r={11} fill="#f2c94c" stroke={INK} strokeWidth={4} />
          </g>}
        </g>
        {/* paws */}
        <circle cx={pawL[0]} cy={pawL[1] + bob} r={24} fill="#6e4a2f" stroke={INK} strokeWidth={5} />
        <circle cx={pawR[0]} cy={pawR[1] + bob} r={24} fill="#7d5535" stroke={INK} strokeWidth={5} />
        {crate && <g transform={`translate(0 ${-300 + bob})`}>
          <rect x={-96} y={-62} width={192} height={124} rx={8} fill="#8a6a42" stroke={INK} strokeWidth={7} />
          <path d="M-96,-20 L96,-20 M-96,24 L96,24 M-96,-62 L96,62 M96,-62 L-96,62" stroke="#5d4526" strokeWidth={6} />
          <rect x={-96} y={-62} width={192} height={124} rx={8} fill="none" stroke={INK} strokeWidth={7} />
        </g>}
        {shell && <g transform={`translate(0 ${-300 + bob}) rotate(24)`}>
          <path d="M-26,70 L-26,-30 Q-26,-86 0,-104 Q26,-86 26,-30 L26,70 Z" fill="#4c5a3a" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          <path d="M-26,-6 L26,-6 M-26,34 L26,34" stroke="#f2c94c" strokeWidth={8} />
        </g>}
      </g>
    );
  };

const Soldier: React.FC<{ x: number; y?: number; s?: number; mood?: any; walk?: number; facing?: 1 | -1;
  armL?: number; armR?: number; elbowL?: number; elbowR?: number; look?: [number, number]; seed?: number; coat?: string }> =
  ({ x, y = G, s = 1.35, mood = "neutral", walk, facing = 1, armL, armR, elbowL, elbowR, look = [0, 0], seed = 1, coat = OLIVE }) => (
    <g>
      <rect x={x - 78 * s * facing} y={y - 330 * s} width={44 * s} height={120 * s} rx={14 * s} fill="#6b5a3e" stroke={INK} strokeWidth={5} />
      <Figure x={x} y={y} s={s} facing={facing} coat={coat} coatDark={OLIVE_D} hair="none" mood={mood} look={look}
        blink={blinkAt(0, seed)} walk={walk} armL={armL} armR={armR} elbowL={elbowL} elbowR={elbowR} />
      {/* helmet dome over head (head cy = y-352s, r=62s) */}
      <path d={`M${x - 72 * s},${y - 372 * s} Q${x},${y - 478 * s} ${x + 72 * s},${y - 372 * s} Q${x},${y - 348 * s} ${x - 72 * s},${y - 372 * s} Z`}
        fill={OLIVE_D} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      <path d={`M${x - 40 * s},${y - 414 * s} Q${x},${y - 448 * s} ${x + 40 * s},${y - 414 * s}`} stroke="#79854e" strokeWidth={6 * s} fill="none" strokeLinecap="round" />
    </g>
  );

const Tent: React.FC<{ x: number; s?: number; c?: string }> = ({ x, s = 1, c = "#6d7448" }) => (
  <g transform={`translate(${x} ${G}) scale(${s})`}>
    <path d="M-190,0 L0,-260 L190,0 Z" fill={c} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    <path d="M-52,0 L0,-150 L52,0 Z" fill="#3c422a" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    <path d="M0,-260 L0,-308" stroke={INK} strokeWidth={6} /><path d="M0,-308 l52,12 l-52,12 Z" fill="#c8402e" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    <path d="M-190,0 L-240,26 M190,0 L240,26" stroke={INK} strokeWidth={4} />
  </g>
);
const Mountains: React.FC<{ c1?: string; c2?: string; snow?: boolean }> = ({ c1 = "#7a6a58", c2 = "#5d5040", snow }) => (
  <g>
    <path d={`M-40,${G} L180,760 L360,${G} L520,860 L720,${G} L900,720 L1120,${G} Z`} fill={c1} />
    <path d={`M-40,${G} L260,940 L470,${G} L700,900 L920,${G} L1080,980 L1120,${G} Z`} fill={c2} />
    {snow && <g fill="#f4f6f8"><path d="M128,852 L180,760 L232,852 L196,830 L180,852 L160,828 Z" /><path d="M848,814 L900,720 L952,814 L918,790 L900,814 L880,788 Z" /></g>}
    <g stroke="#000" strokeWidth={4} opacity={0.18}><path d="M180,760 L230,1020 M900,720 L850,1040 M520,860 L560,1120" /></g>
  </g>
);
const Ground: React.FC<{ c?: string; scroll?: number }> = ({ c = "#7c7a52", scroll = 0 }) => (
  <g>
    <rect y={G} width={VW} height={VH - G} fill={c} />
    <rect y={G} width={VW} height={26} fill="#000" opacity={0.16} />
    {Array.from({ length: 16 }, (_, i) => {
      const x = mod(i * 97 - scroll, 1180) - 50;
      return <path key={i} d={`M${x},${G + 90 + (i % 4) * 66} q10,-26 4,-44 M${x + 16},${G + 92 + (i % 4) * 66} q-6,-22 6,-38`} stroke="#4c5a34" strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.8} />;
    })}
    {Array.from({ length: 8 }, (_, i) => <ellipse key={`r${i}`} cx={mod(i * 167 - scroll * 1.1, 1180) - 50} cy={G + 140 + (i % 3) * 92} rx={30 + (i % 3) * 12} ry={11} fill="#000" opacity={0.14} />)}
  </g>
);
const Sun: React.FC<{ x: number; y: number; r?: number; c?: string }> = ({ x, y, r = 62, c = "#ffdf8a" }) => (
  <g><circle cx={x} cy={y} r={r * 2.4} fill="url(#glow7)" /><circle cx={x} cy={y} r={r} fill={c} stroke={INK} strokeWidth={5} /></g>
);
const Cannon: React.FC<{ x: number; s?: number }> = ({ x, s = 1 }) => (
  <g transform={`translate(${x} ${G}) scale(${s})`}>
    <circle cx={-30} cy={-56} r={56} fill="#3c422a" stroke={INK} strokeWidth={7} />
    <circle cx={-30} cy={-56} r={18} fill="#8a6a42" stroke={INK} strokeWidth={5} />
    {[0, 60, 120].map((a) => <path key={a} transform={`rotate(${a} -30 -56)`} d="M-30,-108 L-30,-4" stroke="#23281a" strokeWidth={8} />)}
    <path d="M-60,-90 L210,-196 L228,-158 L-20,-52 Z" fill="#4c5636" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    <ellipse cx={222} cy={-178} rx={17} ry={24} fill="#23281a" transform="rotate(24 222 -178)" />
    <path d="M-40,-70 L-190,0 L-120,0 L-6,-44 Z" fill="#3c422a" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
  </g>
);
const CrateStack: React.FC<{ x: number; s?: number }> = ({ x, s = 1 }) => (
  <g transform={`translate(${x} ${G}) scale(${s})`} fill="#8a6a42" stroke={INK} strokeWidth={6}>
    <rect x={-110} y={-96} width={150} height={96} rx={6} /><rect x={46} y={-96} width={150} height={96} rx={6} />
    <rect x={-34} y={-190} width={150} height={96} rx={6} />
    <path d="M-110,-96 L40,0 M40,-96 L-110,0 M46,-96 L196,0 M196,-96 L46,0 M-34,-190 L116,-94 M116,-190 L-34,-94" stroke="#5d4526" strokeWidth={5} fill="none" />
  </g>
);

export const Film: React.FC = () => {
  const f = useCurrentFrame();
  const fadeIn = ramp(f, 0, 10), fadeOut = 1 - ramp(f, FILM_FRAMES - 18, FILM_FRAMES - 2);
  const B = [0, 130, 221, 377, 461, 598, 711, 839, 918, 1035, 1172, 1299, 1389, 1512, 1638, FILM_FRAMES];
  const shots: ShotDef[] = [
    // 1 hook: bear in formation at dawn camp, salute lands on "prajurit"
    { from: B[0], to: B[1], z0: 1, z1: 1.05, fx: 540, fy: 1020, render: (sf) => (
      <g><rect width={VW} height={VH} fill="url(#dawn7)" />
        <Sun x={884} y={430} r={54} c="#ffb070" /><Mountains c1="#5d5a72" c2="#47445e" />
        <Tent x={150} s={0.85} /><Tent x={950} s={0.7} c="#5d6440" />
        <Ground c="#6d6a4a" /><Cone x={884} y={430} gx={600} w={420} />
        <Soldier x={196} s={1.28} seed={2} armR={sf > 62 ? 118 : 8} elbowR={sf > 62 ? -128 : 0} />
        <Soldier x={884} s={1.28} seed={5} armR={sf > 62 ? 118 : 8} elbowR={sf > 62 ? -128 : 0} />
        <Bear x={540} s={1.42} cap pose={sf > 58 ? "salute" : "stand"} mood="proud" blink={blinkAt(f, 7)} />
        <Dust f={f} /></g>) },
    // 2 name Wojtek, Iran mountains portrait
    { from: B[1], to: B[2], z0: 1.02, z1: 1.1, fx: 470, fy: 980, render: (sf) => (
      <g><rect width={VW} height={VH} fill="url(#noon7)" />
        <Sun x={170} y={330} /><Mountains snow /><Ground c="#9a8a5e" /><Cone x={170} y={330} gx={470} w={380} />
        <Bear x={470} s={1.5} mood="happy" blink={blinkAt(f, 7)} />
        <Soldier x={872} s={1.3} seed={3} mood="happy" look={[-8, 2]} armR={42} elbowR={-55} />
        <BigText x={540} y={330} t={sf / 30 - 0.5} size={124}>WOJTEK</BigText>
        <Dust f={f} /></g>) },
    // 3 1942 adoption: cub beside soldier, tent
    { from: B[2], to: B[3], z0: 1, z1: 1.06, fx: 540, fy: 1040, render: (sf) => (
      <g><rect width={VW} height={VH} fill="url(#noon7)" />
        <Sun x={900} y={360} /><Mountains /><Tent x={190} s={1.05} /><Ground c="#8f855c" /><Cone x={900} y={360} gx={640} w={400} />
        <Soldier x={430} s={1.5} seed={4} mood="happy" look={[8, 6]} armR={86} elbowR={-70} armL={40} elbowL={-50} />
        <Bear x={716} s={0.62 + ramp(sf, 30, 120) * 0.1} mood="happy" blink={blinkAt(f, 9)} />
        <BigText x={540} y={320} t={sf / 30 - 0.3} size={130}>1942</BigText>
        <Dust f={f} /></g>) },
    // 4 grows with artillery unit
    { from: B[3], to: B[4], z0: 1.02, z1: 1.08, fx: 540, fy: 1020, render: (sf) => (
      <g><rect width={VW} height={VH} fill="url(#dawn7)" />
        <Sun x={150} y={470} r={50} c="#ffb070" /><Mountains c1="#6a5f66" c2="#4e4650" />
        <Ground c="#6d6a4a" /><Cone x={150} y={470} gx={420} w={400} />
        <Cannon x={690} s={1.05} /><CrateStack x={150} s={0.8} />
        <Bear x={430} s={1.05 + ramp(sf, 0, 80) * 0.32} cap mood="happy" blink={blinkAt(f, 7)} />
        <Soldier x={612} s={1.25} seed={6} mood="happy" look={[-8, 0]} />
        <Dust f={f} /></g>) },
    // 5 1944 sailing to Italy: ship deck, sea parallax
    { from: B[4], to: B[5], z0: 1, z1: 1.05, fx: 540, fy: 1000, render: (sf) => (
      <g><rect width={VW} height={VH} fill="url(#dusk7)" />
        <Sun x={540} y={760} r={78} c="#ff9a52" />
        <rect y={980} width={VW} height={940} fill="#2e4a66" />
        {Array.from({ length: 22 }, (_, i) => <path key={i} d={`M${mod(i * 131 - sf * 3, 1200) - 60},${1040 + (i % 6) * 120} q40,-16 80,0`} stroke="#7fb2d9" strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.55} />)}
        {/* ship hull + superstructure */}
        <path d="M60,1500 L150,1240 L930,1240 L1020,1500 Z" fill="#3a4149" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
        <rect x={330} y={1010} width={420} height={240} fill="#525a63" stroke={INK} strokeWidth={6} />
        <rect x={620} y={880} width={74} height={150} fill="#3a4149" stroke={INK} strokeWidth={6} />
        <path d="M657,880 q-30,-70 24,-104 q44,44 10,104" fill="#cfd4da" opacity={0.75} />
        {Array.from({ length: 6 }, (_, i) => <circle key={i} cx={390 + i * 62} cy={1090} r={17} fill="#ffca7a" stroke={INK} strokeWidth={4} />)}
        <path d="M150,1240 L930,1240" stroke="#f2c94c" strokeWidth={8} />
        <Cone x={540} y={760} gx={540} w={460} />
        <Soldier x={300} y={1246} s={1.05} seed={2} mood="happy" />
        <Bear x={560} y={1246} s={1.12} cap mood="happy" blink={blinkAt(f, 7)} />
        <Soldier x={810} y={1246} s={1.05} seed={8} mood="happy" armR={110} elbowR={-30} />
        <BigText x={540} y={330} t={sf / 30 - 0.3} size={130}>1944</BigText>
        <Dust f={f} /></g>) },
    // 6 pets forbidden: officer stops bear at gangplank, no-paw sign
    { from: B[5], to: B[6], z0: 1.03, z1: 1.1, fx: 540, fy: 1020, render: (sf) => (
      <g><rect width={VW} height={VH} fill="url(#dusk7)" />
        <Sun x={150} y={420} r={52} c="#ff9a52" />
        <path d="M700,1500 L700,760 L1080,760 L1080,1500 Z" fill="#3a4149" stroke={INK} strokeWidth={6} />
        {Array.from({ length: 4 }, (_, i) => <circle key={i} cx={790 + i * 82} cy={880} r={20} fill="#ffca7a" stroke={INK} strokeWidth={4} />)}
        <path d="M300,1500 L760,1180 L820,1240 L430,1500 Z" fill="#8a6a42" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <Ground c="#5e5a44" /><Cone x={150} y={420} gx={400} w={380} />
        <Bear x={330} s={1.3} mood="sad" blink={blinkAt(f, 7)} />
        <Soldier x={700} y={1408} s={1.35} seed={11} mood="worried" facing={-1} armR={92} elbowR={0} look={[-6, 0]} coat="#4a5568" />
        <g transform={`translate(540 560) scale(${Math.max(0.01, pop(sf, 26, 10))})`}>
          <circle r={118} fill="#f4f1e6" stroke="#c8402e" strokeWidth={26} />
          <g fill={INK}><ellipse cx={0} cy={30} rx={44} ry={34} />
            {[-58, -20, 20, 58].map((px, i) => <ellipse key={i} cx={px} cy={-28 - (i === 1 || i === 2 ? 16 : 0)} rx={17} ry={23} />)}</g>
          <path d="M-84,84 L84,-84" stroke="#c8402e" strokeWidth={26} strokeLinecap="round" />
        </g>
        <Dust f={f} /></g>) },
    // 7 solution: registered on the list, stamp lands
    { from: B[6], to: B[7], z0: 1.04, z1: 1.12, fx: 540, fy: 1000, render: (sf) => (
      <g><rect width={VW} height={VH} fill="url(#dawn7)" />
        <Sun x={910} y={400} r={52} c="#ffb070" /><Mountains c1="#5d5a72" c2="#47445e" /><Tent x={140} s={0.8} />
        <Ground c="#6d6a4a" /><Cone x={910} y={400} gx={620} w={400} />
        {/* big clipboard list */}
        <g transform="rotate(-3 700 900)">
          <rect x={520} y={560} width={360} height={520} rx={18} fill="#f4ecd8" stroke={INK} strokeWidth={7} />
          <rect x={640} y={528} width={120} height={58} rx={14} fill="#8a6a42" stroke={INK} strokeWidth={6} />
          {[0, 1, 2, 3].map((i) => <path key={i} d={`M566,${660 + i * 74} l250,0`} stroke="#9a927c" strokeWidth={9} strokeLinecap="round" />)}
          <text x={700} y={972} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={900} fontSize={64} fill={INK}
            opacity={ramp(sf, 34, 48)}>WOJTEK</text>
          <g transform={`translate(756 1006) rotate(-12) scale(${Math.max(0.01, pop(sf, 58, 8))})`} opacity={sf >= 58 ? 0.92 : 0}>
            <rect x={-118} y={-42} width={236} height={84} rx={12} fill="none" stroke="#2e6e4e" strokeWidth={9} />
            <text textAnchor="middle" y={20} fontFamily="Arial, sans-serif" fontWeight={900} fontSize={52} fill="#2e6e4e">PRAJURIT</text>
          </g>
        </g>
        <Bear x={330} s={1.42} cap pose={sf > 62 ? "salute" : "stand"} mood="proud" blink={blinkAt(f, 7)} />
        <Dust f={f} /></g>) },
    // 8 rank + service number: dog tag close-up
    { from: B[7], to: B[8], z0: 1.06, z1: 1.14, fx: 470, fy: 960, render: (sf) => (
      <g><rect width={VW} height={VH} fill="url(#dawn7)" />
        <Sun x={890} y={380} r={50} c="#ffb070" /><Mountains c1="#5d5a72" c2="#47445e" /><Ground c="#6d6a4a" />
        <Cone x={890} y={380} gx={500} w={420} />
        <Bear x={440} s={1.62} cap stripes={1} mood="proud" blink={blinkAt(f, 7)} />
        {/* dog tag swinging in */}
        <g transform={`translate(800 ${keys(sf, [[0, 520], [26, 900], [40, 862]])}) rotate(${Math.sin(sf / 9) * 7})`}>
          <path d="M0,-300 q-8,150 0,238" stroke="#c8ccd4" strokeWidth={7} fill="none" strokeDasharray="3 12" strokeLinecap="round" />
          <rect x={-128} y={-62} width={256} height={140} rx={64} fill="#c8ccd4" stroke={INK} strokeWidth={7} />
          <circle cx={-92} cy={8} r={14} fill="#8a8f99" stroke={INK} strokeWidth={4} />
          <text x={18} y={-2} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={900} fontSize={46} fill={INK}>WOJTEK</text>
          <text x={18} y={46} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={800} fontSize={34} fill="#4a4f59">No. DINAS</text>
        </g>
        <Dust f={f} /></g>) },
    // 9 Monte Cassino hill + monastery, smoky dusk
    { from: B[8], to: B[9], z0: 1, z1: 1.07, fx: 540, fy: 1000, render: (sf) => (
      <g><rect width={VW} height={VH} fill="url(#dusk7)" />
        <Sun x={180} y={560} r={56} c="#ff8a4a" />
        <path d={`M-40,${G} L300,820 L620,${G} L860,920 L1120,${G} Z`} fill="#4e4650" />
        <path d={`M120,${G} L430,980 L760,${G} Z`} fill="#3e3842" />
        {/* monastery on the hill */}
        <g transform="translate(430 980)">
          <rect x={-150} y={-120} width={300} height={120} fill="#d8cbb2" stroke={INK} strokeWidth={6} />
          <path d="M-166,-120 L0,-196 L166,-120 Z" fill="#8a4a3a" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          <rect x={-34} y={-300} width={68} height={150} fill="#d8cbb2" stroke={INK} strokeWidth={6} />
          <path d="M-46,-300 L0,-364 L46,-300 Z" fill="#8a4a3a" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          {[-100, -40, 40, 100].map((wx) => <rect key={wx} x={wx - 16} y={-92} width={32} height={52} fill="#3a3442" />)}
          <path d="M-14,-262 l28,0 M0,-282 l0,44" stroke={INK} strokeWidth={7} strokeLinecap="round" />
        </g>
        {/* smoke columns */}
        {[0, 1, 2].map((i) => <path key={i} d={`M${720 + i * 130},1080 q${Math.sin(sf / 22 + i) * 26},-160 ${Math.sin(sf / 17 + i * 2) * 40},-320`}
          stroke="#9a8f96" strokeWidth={34 - i * 6} fill="none" strokeLinecap="round" opacity={0.4} />)}
        <Ground c="#57503e" /><Cone x={180} y={560} gx={430} w={420} />
        <Bear x={400} s={1.35} cap mood="neutral" blink={blinkAt(f, 7)} />
        <Soldier x={730} s={1.3} seed={6} mood="worried" look={[-6, -6]} />
        <BigText x={540} y={300} t={sf / 30 - 0.6} size={86}>MONTE CASSINO</BigText>
        <Dust f={f} c="#d8b8a0" /></g>) },
    // 10 carrying ammo crate, walking right, parallax crates (motion QC shot)
    { from: B[9], to: B[10], z0: 1.02, z1: 1.08, fx: 540, fy: 1020, render: (sf) => (
      <g><rect width={VW} height={VH} fill="url(#dusk7)" />
        <Sun x={890} y={460} r={54} c="#ff9a52" />
        <path d={`M-40,${G} L300,900 L620,${G} L900,960 L1120,${G} Z`} fill="#4e4650" />
        <Ground c="#5e563e" scroll={sf * 4.2} /><Cone x={890} y={460} gx={560} w={420} />
        {[-1, 0, 1].map((u) => <CrateStack key={u} x={u * 760 + 240 - mod(sf * 4.2, 760)} s={0.85} />)}
        <Soldier x={keys(sf, [[0, 150], [137, 300]])} s={1.28} seed={3} mood="happy" walk={f * 0.34} look={[8, 0]} />
        <Bear x={keys(sf, [[0, 470], [137, 640]])} s={1.38} cap pose="carry" crate mood="proud" walk={f * 0.34} blink={blinkAt(f, 7)} />
        <Dust f={f} c="#d8b8a0" /></g>) },
    // 11 unit emblem: shield with bear carrying shell, torch light
    { from: B[10], to: B[11], z0: 1.05, z1: 1.13, fx: 540, fy: 960, render: (sf) => (
      <g><rect width={VW} height={VH} fill="url(#dusk7)" />
        <Mountains c1="#4e4650" c2="#3a3442" /><Tent x={130} s={0.85} /><Tent x={960} s={0.85} />
        <Ground c="#57503e" />
        {/* torch */}
        <g transform="translate(880 1500)">
          <path d="M0,0 L0,-330" stroke="#5d4526" strokeWidth={20} strokeLinecap="round" />
          <path d={`M0,-330 q${Math.sin(sf / 6) * 14},-70 0,-128 q44,58 22,104 q-10,24 -22,24 q-12,0 -22,-24 q-22,-46 22,-104`} fill="#ff9a3c" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <ellipse cx={0} cy={-386} rx={17} ry={34} fill="#ffdf8a" />
        </g>
        <Cone x={880} y={1110} gx={540} w={460} />
        {/* shield emblem pop */}
        <g transform={`translate(540 920) scale(${Math.max(0.01, pop(sf, 30, 11))})`}>
          <path d="M-260,-320 L260,-320 L260,60 Q260,300 0,400 Q-260,300 -260,60 Z" fill="#a8322e" stroke="#f2c94c" strokeWidth={18} strokeLinejoin="round" />
          <path d="M-260,-320 L260,-320 L260,-196 L-260,-196 Z" fill="#f4f1e6" />
          <g transform="translate(0 250) scale(0.92)"><Bear x={0} y={0} s={1} cap pose="carry" shell mood="proud" /></g>
        </g>
        <Dust f={f} /></g>) },
    // 12 corporal: stripes pop, salute, applause
    { from: B[11], to: B[12], z0: 1.04, z1: 1.12, fx: 540, fy: 1000, render: (sf) => (
      <g><rect width={VW} height={VH} fill="url(#noon7)" />
        <Sun x={170} y={350} /><Mountains snow /><Tent x={950} s={0.8} /><Ground c="#7c7a52" />
        <Cone x={170} y={350} gx={500} w={420} />
        <Soldier x={200} s={1.3} seed={2} mood="happy" armR={120 + Math.sin(sf / 5) * 14} elbowR={-24} armL={-120 - Math.sin(sf / 5) * 14} elbowL={24} />
        <Soldier x={880} s={1.3} seed={5} mood="happy" armR={120 - Math.sin(sf / 5) * 14} elbowR={-24} armL={-120 + Math.sin(sf / 5) * 14} elbowL={24} />
        <Bear x={540} s={1.5} cap stripes={sf > 44 ? 2 : 1} pose={sf > 50 ? "salute" : "stand"} mood="proud" blink={blinkAt(f, 7)} />
        <BigText x={540} y={320} t={sf / 30 - 1.4} size={118}>KOPRAL</BigText>
        <Dust f={f} /></g>) },
    // 13 Edinburgh zoo, veteran visits
    { from: B[12], to: B[13], z0: 1, z1: 1.06, fx: 540, fy: 1020, render: (sf) => (
      <g><rect width={VW} height={VH} fill="url(#over7)" />
        <Sun x={860} y={360} r={48} c="#f0e6c8" />
        <path d={`M-40,${G} L240,980 L520,${G} L820,1020 L1120,${G} Z`} fill="#7d8a72" />
        {/* stone castle silhouette far */}
        <g fill="#5d6a5e"><rect x={96} y={760} width={150} height={240} /><rect x={120} y={690} width={52} height={110} /><rect x={196} y={716} width={44} height={84} /></g>
        <Ground c="#6d7d54" /><Cone x={860} y={360} gx={540} w={440} />
        {/* enclosure: rocks + pool + fence in front */}
        <ellipse cx={470} cy={G + 60} rx={330} ry={54} fill="#5e7d8c" opacity={0.85} />
        <g fill="#8a8f85" stroke={INK} strokeWidth={5}>
          <ellipse cx={210} cy={G - 30} rx={110} ry={64} /><ellipse cx={760} cy={G - 20} rx={96} ry={54} /><ellipse cx={640} cy={G - 74} rx={70} ry={46} />
        </g>
        <Bear x={460} s={1.34} pose="sit" mood="happy" blink={blinkAt(f, 7)} />
        <g stroke="#3a4149" strokeWidth={9} strokeLinecap="round">
          {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${70 + i * 118},${G + 190} L${70 + i * 118},${G - 60}`} />)}
          <path d={`M40,${G + 30} L1040,${G + 30} M40,${G + 130} L1040,${G + 130}`} />
        </g>
        <Soldier x={900} y={G + 210} s={1.18} seed={12} mood="happy" coat="#4a5568" armR={96} elbowR={-20} look={[-8, -2]} />
        <BigText x={540} y={320} t={sf / 30 - 1.6} size={104}>EDINBURGH</BigText>
        <Dust f={f} c="#e8ece0" /></g>) },
    // 14 not a fairy tale: history book + stamp SEJARAH
    { from: B[13], to: B[14], z0: 1.04, z1: 1.12, fx: 540, fy: 980, render: (sf) => (
      <g><rect width={VW} height={VH} fill="url(#dawn7)" />
        <Sun x={540} y={420} r={66} c="#ffb070" /><Mountains c1="#5d5a72" c2="#47445e" /><Ground c="#6d6a4a" />
        <Cone x={540} y={420} gx={540} w={480} />
        {/* open history book */}
        <g transform="translate(540 1330)">
          <path d="M0,0 Q-220,-56 -400,-16 L-400,150 Q-220,110 0,166 Q220,110 400,150 L400,-16 Q220,-56 0,0 Z" fill="#f4ecd8" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
          <path d="M0,0 L0,166" stroke="#9a927c" strokeWidth={6} />
          {[-1, 1].map((sd) => [0, 1, 2].map((i) => <path key={`${sd}-${i}`} d={`M${sd * 52},${34 + i * 40} q${sd * 150},-26 ${sd * 296},-8`} stroke="#9a927c" strokeWidth={9} fill="none" strokeLinecap="round" />))}
        </g>
        <Bear x={400} s={1.44} cap stripes={2} pose="salute" mood="proud" blink={blinkAt(f, 7)} />
        <Soldier x={800} s={1.32} seed={2} mood="happy" armR={118} elbowR={-128} />
        <g transform={`translate(540 620) rotate(-8) scale(${Math.max(0.01, pop(sf, 66, 9))})`} opacity={sf >= 66 ? 0.95 : 0}>
          <rect x={-300} y={-84} width={600} height={168} rx={20} fill="none" stroke="#c8402e" strokeWidth={16} />
          <text textAnchor="middle" y={42} fontFamily="Arial, sans-serif" fontWeight={900} fontSize={112} letterSpacing={6} fill="#c8402e">SEJARAH</text>
        </g>
        <Dust f={f} /></g>) },
    // 15 closing question: sunset silhouettes + animal icons
    { from: B[14], to: B[15], z0: 1.02, z1: 1.1, fx: 540, fy: 1000, render: (sf) => (
      <g><rect width={VW} height={VH} fill="url(#dusk7)" />
        <Sun x={540} y={900} r={92} c="#ff8a4a" />
        <Mountains c1="#4e3f52" c2="#382e40" /><Ground c="#4c4438" />
        <Cone x={540} y={900} gx={540} w={500} />
        <Bear x={430} s={1.46} cap stripes={2} pose={sf > 30 ? "wave" : "stand"} mood="happy" blink={blinkAt(f, 7)} />
        <Soldier x={800} s={1.34} seed={5} mood="happy" armR={110} elbowR={-24} />
        {/* small dog + horse silhouettes fade in as the question lands */}
        <g opacity={ramp(sf, 44, 74)} fill="#2c2434">
          <g transform="translate(150 1500)"><ellipse cx={0} cy={-52} rx={62} ry={34} /><circle cx={64} cy={-88} r={26} />
            <path d="M52,-108 l14,-26 l12,24 Z M-56,-72 q-34,-26 -26,-58 l16,4 q-2,26 22,40 Z" />
            <path d="M-40,-24 l0,24 M36,-24 l0,24" stroke="#2c2434" strokeWidth={15} strokeLinecap="round" /></g>
          <g transform="translate(950 1500) scale(0.9)"><ellipse cx={0} cy={-96} rx={78} ry={40} />
            <path d="M58,-118 q34,-52 66,-58 l10,34 q-30,10 -44,44 Z M-72,-116 q-26,44 -14,92 l18,-4 q-6,-44 12,-76 Z" />
            <path d="M-52,-62 l-4,62 M48,-62 l4,62" stroke="#2c2434" strokeWidth={16} strokeLinecap="round" /></g>
        </g>
        <BigText x={540} y={430} t={sf / 30 - 0.4} size={190} c="#ffdf8a">?</BigText>
        <Dust f={f} /></g>) },
  ];
  return (
    <AbsoluteFill style={{ background: "#2e3d63" }}>
      <Defs />
      <div style={{ position: "absolute", inset: 0, opacity: fadeIn * fadeOut }}>
        <Shots f={f} shots={shots} />
        <svg width={VW} height={VH} viewBox={`0 0 ${VW} ${VH}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <Vignette />
        </svg>
      </div>
      <Captions f={f} words={WORDS} chunks={CHUNKS} y={1360} />
    </AbsoluteFill>
  );
};
