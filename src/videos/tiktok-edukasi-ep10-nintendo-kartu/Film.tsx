import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Figure, Shots, ShotDef, Captions, blinkAt, ramp, pop, keys, clamp01, lerp, VW, VH, INK } from "./kit";
import { WORDS, CHUNKS } from "./words";

// Ep 10 "Nintendo Jualan Kartu" (nintendo-kartu). Line cue frames:
// 12 172 307 394 504 591 684 788 939 1042 1165 1264 1370 1500 · voice end 1616
export const FILM_FRAMES = 1682;
const LF = [12, 172, 307, 394, 504, 591, 684, 788, 939, 1042, 1165, 1264, 1370, 1500];
const G = 1500;
const hsh = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mod = (a: number, n: number) => ((a % n) + n) % n;

const Defs: React.FC = () => (
  <svg width={0} height={0} style={{ position: "absolute" }}><defs>
    <radialGradient id="vig10" cx="50%" cy="46%" r="75%">
      <stop offset="55%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="0.8" />
    </radialGradient>
    {([["night10", "#0a1028", "#18244a", "#2a3358"], ["day10", "#7ec8e8", "#bfe6f2", "#eaf7e0"],
       ["dusk10", "#3a3568", "#b85c6e", "#f0a868"], ["dawn10", "#2c3e6e", "#e8906a", "#f7c873"],
       ["room10", "#3a2c22", "#5a4230", "#7a5a3c"], ["roomD10", "#e8dcc4", "#f4e8c8", "#fff2d8"]] as const).map(([id, a, b, c]) => (
      <linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={a} /><stop offset="58%" stopColor={b} /><stop offset="100%" stopColor={c} />
      </linearGradient>))}
    <linearGradient id="cone10" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ffe9a8" stopOpacity="0.34" /><stop offset="100%" stopColor="#ffe9a8" stopOpacity="0.04" />
    </linearGradient>
    <radialGradient id="pool10" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffe9a8" stopOpacity="0.4" /><stop offset="100%" stopColor="#ffe9a8" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="glow10" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#fff3c8" stopOpacity="0.75" /><stop offset="100%" stopColor="#fff3c8" stopOpacity="0" />
    </radialGradient>
  </defs></svg>
);
const LightCone: React.FC<{ x: number; y: number; gy?: number; w?: number; o?: number }> = ({ x, y, gy = G + 30, w = 360, o = 1 }) => (
  <g opacity={o}>
    <polygon points={`${x - 26},${y} ${x - w},${gy} ${x + w},${gy}`} fill="url(#cone10)" />
    <ellipse cx={x} cy={gy} rx={w} ry={52} fill="url(#pool10)" />
    <circle cx={x} cy={y} r={120} fill="url(#glow10)" />
  </g>
);
const Dust: React.FC<{ f: number; c?: string }> = ({ f, c = "#fff6d8" }) => (
  <g fill={c}>{Array.from({ length: 30 }, (_, i) => (
    <circle key={i} cx={mod(i * 173 + f * (0.4 + (i % 5) * 0.14), 1140) - 30}
      cy={260 + mod(i * 211 + Math.sin(f / 42 + i) * 30, 1120)} r={1.7 + (i % 3)} opacity={0.1 + (i % 4) * 0.05} />))}</g>
);
const Sky: React.FC<{ f: number; id: string }> = ({ f, id }) => (
  <g><rect width={VW} height={VH} fill={`url(#${id})`} />
    <g fill="#ffffff" opacity={0.4}>{[0, 1, 2].map((i) => {
      const cx = mod(hsh(i * 7 + 4) * 1400 + f * (0.3 + i * 0.1), 1500) - 210, cy = [170, 300, 440][i];
      return <g key={i}><ellipse cx={cx} cy={cy} rx={175} ry={26} /><ellipse cx={cx + 110} cy={cy + 14} rx={125} ry={20} /></g>;
    })}</g></g>
);
const Sun: React.FC<{ x: number; y: number; r?: number; c?: string }> = ({ x, y, r = 56, c = "#ffd968" }) => (
  <g><circle cx={x} cy={y} r={r * 2.6} fill="url(#glow10)" /><circle cx={x} cy={y} r={r} fill={c} stroke="#e8a83c" strokeWidth={6} /></g>
);
const Ground: React.FC<{ tone?: string; y?: number }> = ({ tone = "#8a7a5e", y = G }) => (
  <g><rect y={y} width={VW} height={VH - y} fill={tone} /><rect y={y} width={VW} height={24} fill="#000" opacity={0.15} />
    <g stroke="#000" strokeWidth={4} opacity={0.14}>{Array.from({ length: 8 }, (_, i) => (
      <path key={i} d={`M0,${y + 70 + i * 52} L${VW},${y + 70 + i * 52}`} />))}</g></g>
);
const BigText: React.FC<{ x: number; y: number; t: string; size?: number; c?: string; popAt?: number; f?: number }> =
  ({ x, y, t, size = 92, c = "#fff6d8", popAt, f = 0 }) => {
  const k = popAt === undefined ? 1 : pop(f, popAt, 12);
  if (k <= 0.01) return null;
  return (<g transform={`translate(${x} ${y}) scale(${k})`}>
    <text textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={900} fontSize={size} letterSpacing={3}
      fill={c} stroke={INK} strokeWidth={size / 7} paintOrder="stroke" strokeLinejoin="round">{t}</text></g>);
};
// hanafuda card: white card, flower motif; origin centre
const FLOWERS = ["#e84a6e", "#f2c14e", "#c85ae8", "#e86a2e", "#4a9ae8", "#e83c3c", "#f28ab0", "#7ac84a", "#e8a812", "#9a5ae8", "#f26a4a", "#4ac8b0"];
const Card: React.FC<{ x: number; y: number; s?: number; rot?: number; ci?: number }> = ({ x, y, s = 1, rot = 0, ci = 0 }) => {
  const c = FLOWERS[mod(ci, 12)];
  return (<g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <rect x={-62} y={-92} width={124} height={184} rx={14} fill="#fff8e6" stroke={INK} strokeWidth={7} />
    <rect x={-48} y={-78} width={96} height={156} rx={9} fill="#fdf0d0" stroke="#d8c49a" strokeWidth={3} />
    <path d="M0,66 Q-8,10 2,-34" stroke="#2e7a44" strokeWidth={8} fill="none" strokeLinecap="round" />
    <path d="M-2,34 q-34,-6 -42,-32 q30,-4 42,32 M2,14 q34,-8 40,-34 q-30,-2 -40,34" fill="#3d9a54" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    {[0, 72, 144, 216, 288].map((a) => (
      <ellipse key={a} cx={Math.cos(a * Math.PI / 180) * 26} cy={-48 + Math.sin(a * Math.PI / 180) * 26} rx={21} ry={15}
        fill={c} stroke={INK} strokeWidth={4} transform={`rotate(${a} ${Math.cos(a * Math.PI / 180) * 26} ${-48 + Math.sin(a * Math.PI / 180) * 26})`} />))}
    <circle cx={0} cy={-48} r={13} fill="#f7d94e" stroke={INK} strokeWidth={4} />
  </g>);
};
const Table: React.FC<{ x?: number; y?: number; w?: number }> = ({ x = 540, y = G - 180, w = 760 }) => (
  <g><rect x={x - w / 2} y={y} width={w} height={36} rx={8} fill="#7a5a38" stroke={INK} strokeWidth={6} />
    <g stroke="#5a4030" strokeWidth={4}>{[0.2, 0.45, 0.7].map((t) => <path key={t} d={`M${x - w / 2 + w * t},${y + 4} l0,28`} />)}</g>
    {[x - w / 2 + 50, x + w / 2 - 80].map((lx) => <rect key={lx} x={lx} y={y + 36} width={32} height={G - y - 36} fill="#5a4030" stroke={INK} strokeWidth={5} />)}</g>
);
const Lamp: React.FC<{ x: number; y: number; f: number }> = ({ x, y, f }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-46,0 q8,-34 46,-36 q38,2 46,36 Z" fill="#8a5a34" stroke={INK} strokeWidth={5} />
    <ellipse cx={0} cy={-58 + Math.sin(f / 6) * 3} rx={14} ry={26} fill="#ffd968" stroke="#e8862e" strokeWidth={4} />
  </g>
);
const Calendar: React.FC<{ x: number; y: number; t: string; s?: number; rot?: number }> = ({ x, y, t, s = 1, rot = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <rect x={-118} y={-140} width={236} height={280} rx={16} fill="#fff8e6" stroke={INK} strokeWidth={7} />
    <rect x={-118} y={-140} width={236} height={62} rx={16} fill="#c8402e" stroke={INK} strokeWidth={5} />
    {[-64, 64].map((dx) => <circle key={dx} cx={dx} cy={-140} r={13} fill="#8a93ad" stroke={INK} strokeWidth={4} />)}
    <text y={38} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={900} fontSize={76} fill="#24304e">{t}</text>
    <g fill="#e4ded2" stroke={INK} strokeWidth={3}>{Array.from({ length: 8 }, (_, i) => (
      <rect key={i} x={-88 + (i % 4) * 48} y={62 + Math.floor(i / 4) * 42} width={36} height={32} rx={6} />))}</g>
  </g>
);
// Kyoto machiya shopfront; origin ground centre
const Shop: React.FC<{ x: number; w?: number; tone?: string; roof?: string; lit?: boolean; sign?: string }> =
  ({ x, w = 620, tone = "#e8d4ae", roof = "#4a4a58", lit = true, sign }) => (
  <g transform={`translate(${x} ${G})`}>
    <rect x={-w / 2} y={-620} width={w} height={620} fill={tone} stroke={INK} strokeWidth={7} />
    <path d={`M${-w / 2 - 60},-606 L0,-790 L${w / 2 + 60},-606 L${w / 2 - 10},-560 L${-w / 2 + 10},-560 Z`} fill={roof} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    <g stroke="#000" strokeWidth={4} opacity={0.18}>{[-0.3, -0.1, 0.1, 0.3].map((t) => (
      <path key={t} d={`M${t * w},-700 L${t * w * 1.7},-590`} />))}</g>
    {/* wooden lattice front */}
    <rect x={-w / 2 + 36} y={-470} width={w - 72} height={330} fill={lit ? "#ffd98a" : "#6a6258"} stroke={INK} strokeWidth={6} />
    <g stroke="#5a4030" strokeWidth={7}>{Array.from({ length: 7 }, (_, i) => (
      <path key={i} d={`M${-w / 2 + 36 + i * (w - 72) / 6},-470 l0,330`} />))}
      <path d={`M${-w / 2 + 36},-305 L${w / 2 - 36},-305`} /></g>
    <rect x={-70} y={-140} width={140} height={140} fill="#5a4030" stroke={INK} strokeWidth={6} />
    <circle cx={44} cy={-72} r={9} fill="#f2c14e" stroke={INK} strokeWidth={4} />
    {sign && <g><rect x={-190} y={-556} width={380} height={72} rx={10} fill="#fff8e6" stroke={INK} strokeWidth={6} />
      <text y={-504} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={900} fontSize={46} letterSpacing={2} fill="#c8402e">{sign}</text></g>}
  </g>
);
type P = { f: number; x: number; y?: number; s?: number; coat: string; mood?: any; walk?: number; facing?: 1 | -1;
  look?: [number, number]; armL?: number; armR?: number; elbowL?: number; elbowR?: number; hair?: "tuft" | "bun" | "none";
  hairColor?: string; glasses?: boolean; headTilt?: number; sweat?: number; holdR?: React.ReactNode; seed?: number };
const Person: React.FC<P> = (p) => (
  <Figure x={p.x} y={p.y ?? G} s={p.s ?? 1.5} facing={p.facing ?? 1} coat={p.coat} hair={p.hair ?? "tuft"}
    hairColor={p.hairColor} mood={p.mood ?? "neutral"} look={p.look ?? [0, 0]} blink={blinkAt(p.f, p.seed ?? 3)}
    walk={p.walk} armL={p.armL} armR={p.armR} elbowL={p.elbowL} elbowR={p.elbowR} glasses={p.glasses}
    headTilt={p.headTilt} sweat={p.sweat} holdR={p.holdR} />
);
const Brush = (
  <g transform="rotate(24)"><rect x={-7} y={-96} width={14} height={96} rx={6} fill="#6b4a2a" stroke={INK} strokeWidth={4} />
    <path d="M-10,0 L10,0 L4,44 Q0,58 -4,44 Z" fill="#e84a6e" stroke={INK} strokeWidth={4.5} strokeLinejoin="round" /></g>
);
const Controller = (
  <g transform="rotate(-8)"><rect x={-78} y={-34} width={156} height={68} rx={30} fill="#3a3f52" stroke={INK} strokeWidth={6} />
    <path d="M-48,-16 l0,32 M-64,0 l32,0" stroke="#f4f4f2" strokeWidth={11} strokeLinecap="round" />
    <circle cx={42} cy={-12} r={11} fill="#e83c3c" stroke={INK} strokeWidth={4} />
    <circle cx={64} cy={10} r={11} fill="#f2c14e" stroke={INK} strokeWidth={4} /></g>
);
const Tree: React.FC<{ x: number; s?: number; f: number }> = ({ x, s = 1, f }) => (
  <g transform={`translate(${x} ${G}) scale(${s})`}>
    <path d="M-24,0 q10,-260 -14,-470 l52,0 q-14,220 12,470 Z" fill="#6b4a34" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    <g stroke="#8a6a4a" strokeWidth={9} strokeLinecap="round"><path d="M-8,-120 q14,-90 4,-190 M12,-60 q-12,-110 -2,-220" /></g>
    <path d="M0,-430 q-110,-60 -170,-170 M10,-460 q100,-50 150,-160 M0,-480 q-30,-100 -100,-150" stroke="#6b4a34" strokeWidth={20} fill="none" strokeLinecap="round" />
    <g transform={`translate(${Math.sin(f / 38 + x) * 3} 0)`}>
      {[[-150, -640, 110], [140, -660, 118], [0, -730, 140], [-70, -560, 92], [80, -566, 96]].map(([cx, cy, r], i) => (
        <circle key={i} cx={cx} cy={cy} r={r} fill={i % 2 ? "#2a7a3e" : "#35934c"} stroke={INK} strokeWidth={6} />))}
      {Array.from({ length: 16 }, (_, i) => (
        <circle key={i} cx={-190 + hsh(i * 3 + x) * 380} cy={-800 + hsh(i * 5 + x) * 300} r={8 + (i % 3) * 4} fill="#6abe6e" opacity={0.7} />))}
    </g>
  </g>
);

export const Film: React.FC = () => {
  const f = useCurrentFrame();
  const fadeIn = ramp(f, 0, 10), fadeOut = 1 - ramp(f, FILM_FRAMES - 20, FILM_FRAMES - 2);
  const shot = (i: number, render: (sf: number) => React.ReactNode, o: Partial<ShotDef> = {}): ShotDef => ({
    from: i === 0 ? 0 : LF[i] - 3, to: i === LF.length - 1 ? FILM_FRAMES : LF[i + 1] - 3,
    z0: 1, z1: 1.06, fx: 540, fy: 1020, ...o, render,
  });

  const shots: ShotDef[] = [
    // 1 hook: Kyoto shop at night, craftsman paints hanafuda under oil lamp, calendar 1889
    shot(0, (sf) => (
      <g><rect width={VW} height={VH} fill="url(#room10)" />
        {/* shoji window with moon */}
        <g><rect x={660} y={180} width={330} height={440} fill="#2a3a6e" stroke={INK} strokeWidth={8} />
          <circle cx={900} cy={300} r={110} fill="url(#glow10)" opacity={0.8} />
          <circle cx={900} cy={300} r={46} fill="#eef1f8" />
          <g fill="#dfe6ff">{Array.from({ length: 18 }, (_, i) => (
            <circle key={i} cx={690 + hsh(i * 3) * 280} cy={210 + hsh(i * 7) * 380} r={2.4} opacity={0.8} />))}</g>
          <g stroke="#5a4030" strokeWidth={9}><path d="M770,180 l0,440 M880,180 l0,440 M660,326 l330,0 M660,472 l330,0" /></g></g>
        <Calendar x={230} y={400} t="1889" s={1.05} rot={-3} />
        {/* shelves with card boxes */}
        <g><rect x={70} y={760} width={360} height={26} fill="#5a4030" stroke={INK} strokeWidth={5} />
          {[0, 1, 2].map((i) => <g key={i} transform={`translate(${140 + i * 118} 700)`}>
            <rect x={-48} y={-60} width={96} height={120} rx={8} fill={FLOWERS[i * 3]} stroke={INK} strokeWidth={5} />
            <circle cy={-16} r={20} fill="#fff8e6" stroke={INK} strokeWidth={4} /></g>)}</g>
        <Ground tone="#5a4632" y={G + 40} />
        <LightCone x={760} y={G - 300} gy={G + 60} w={340} />
        <Table y={G - 190} w={820} />
        <Card x={620} y={G - 262} s={0.85} rot={-6} ci={0} />
        <Card x={800} y={G - 256} s={0.8} rot={9} ci={3} />
        <Lamp x={940} y={G - 190} f={f} />
        <Person f={f} x={400} s={1.65} coat="#2e5e8a" mood="happy" look={[7, 5]}
          armR={74 + Math.sin(sf / 4.5) * 13} elbowR={-26} holdR={Brush} />
        <BigText x={540} y={1060} t="1889" size={150} c="#ffd968" popAt={60} f={sf} />
        <Dust f={f} c="#ffe9b0" /></g>), { z0: 1, z1: 1.05, fx: 540, fy: 1060 }),
    // 2 founder in Kyoto: walks right past machiya, parallax houses move left
    shot(1, (sf) => {
      const scroll = sf * 2.4;
      return (<g><Sky f={f} id="day10" /><Sun x={900} y={200} r={54} />
        <LightCone x={900} y={200} w={290} o={0.75} />
        {/* distant pagoda */}
        <g transform="translate(150 1180)" fill="#8a4a3a" stroke={INK} strokeWidth={5}>
          {[0, 1, 2, 3].map((i) => <path key={i} d={`M${-90 + i * 16},${-i * 120} L0,${-70 - i * 120} L${90 - i * 16},${-i * 120} L${62 - i * 12},${-i * 120 + 34} L${-62 + i * 12},${-i * 120 + 34} Z`} />)}
          <rect x={-6} y={-560} width={12} height={90} fill="#5a4030" /></g>
        <Ground tone="#9a8a6a" y={G - 10} />
        {[-1, 0, 1].map((u) => <Shop key={u} x={u * 700 + 560 - mod(scroll, 700)} w={560} tone={u === 0 ? "#e8d4ae" : "#dcc49c"} />)}
        <Person f={f} x={keys(sf, [[0, 240], [132, 470]])} s={1.6} coat="#2e5e8a" mood="happy" walk={f * 0.32}
          look={[6, -3]} armR={66} elbowR={-30} holdR={<g transform="translate(0 -40) scale(0.62)"><Card x={0} y={0} ci={1} /></g>} />
        <BigText x={540} y={300} t="KYOTO" size={110} popAt={52} f={sf} />
        <Dust f={f} /></g>); }),
    // 3 handmade hanafuda: big card on table, brush paints flower
    shot(2, (sf) => (
      <g><rect width={VW} height={VH} fill="url(#roomD10)" />
        <g><rect x={90} y={170} width={360} height={480} fill="#bfe6f2" stroke={INK} strokeWidth={8} />
          <Sun x={210} y={300} r={44} />
          <g stroke="#5a4030" strokeWidth={9}><path d="M270,170 l0,480 M90,410 l360,0" /></g></g>
        <LightCone x={270} y={300} gy={G + 40} w={380} o={0.8} />
        <Ground tone="#a8906c" y={G + 30} />
        <Table y={G - 210} w={900} />
        <Card x={560} y={G - 420} s={1.9} rot={-3} ci={0} />
        {/* paint pots */}
        {[300, 390, 480].map((x, i) => <g key={x} transform={`translate(${x} ${G - 210})`}>
          <path d="M-36,0 l8,-52 l56,0 l8,52 Z" fill={FLOWERS[i * 2]} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <ellipse cy={-52} rx={28} ry={9} fill="#fff" opacity={0.35} /></g>)}
        <Person f={f} x={880} s={1.55} coat="#2e5e8a" mood="happy" facing={-1} look={[-7, 4]}
          armR={78 + Math.sin(sf / 4) * 15} elbowR={-22} holdR={Brush} />
        <Dust f={f} /></g>), { z0: 1.04, z1: 1.1, fy: 1000 }),
    // 4 twelve flower cards pop in a grid, afternoon light
    shot(3, (sf) => (
      <g><rect width={VW} height={VH} fill="url(#roomD10)" />
        <LightCone x={930} y={240} gy={G + 60} w={420} o={0.85} /><Sun x={930} y={240} r={52} c="#ffb35c" />
        <Ground tone="#8a6a4a" y={G + 120} />
        <Table y={G + 90} w={980} />
        {Array.from({ length: 12 }, (_, i) => {
          const k = pop(sf, 6 + i * 6, 11);
          const cx = 205 + (i % 4) * 225, cy = 520 + Math.floor(i / 4) * 400;
          return k > 0.01 ? <g key={i} transform={`translate(${cx} ${cy}) scale(${k}) translate(${-cx} ${-cy})`}>
            <Card x={cx} y={cy} s={1.35} rot={(i % 3 - 1) * 5} ci={i} /></g> : null;
        })}
        <BigText x={540} y={250} t="12 BULAN" size={104} popAt={40} f={sf} />
        <Dust f={f} /></g>), { z0: 0.98, z1: 1.04, fy: 980 }),
    // 5 mulberry bark -> paper: tree, drying sheets, craftsman holds sheet
    shot(4, (sf) => (
      <g><Sky f={f} id="day10" /><Sun x={880} y={190} r={54} />
        <LightCone x={880} y={190} w={300} o={0.8} />
        <Ground tone="#5c9450" y={G - 10} />
        <Tree x={230} s={1.15} f={f} />
        {/* bark strips peeling */}
        <g stroke="#c8a878" strokeWidth={16} strokeLinecap="round" fill="none">
          <path d={`M${300},${G - 330} q40,90 18,190 M${268},${G - 430} q-34,80 -14,170`} /></g>
        {/* drying line with paper sheets */}
        <path d={`M470,${G - 640} Q740,${G - 560} 1020,${G - 660}`} stroke={INK} strokeWidth={5} fill="none" />
        {[0.12, 0.38, 0.64, 0.88].map((t, i) => {
          const x = lerp(470, 1020, t), y = G - 640 + Math.sin(t * Math.PI) * 52 - t * 20;
          return <g key={i} transform={`translate(${x} ${y}) rotate(${Math.sin(f / 30 + i * 2) * 4})`}>
            <rect x={-62} y={0} width={124} height={190} rx={6} fill="#fff6dc" stroke={INK} strokeWidth={5} />
            <g stroke="#d8c49a" strokeWidth={3}>{[40, 80, 120, 160].map((yy) => <path key={yy} d={`M-62,${yy} L62,${yy}`} />)}</g>
          </g>; })}
        <Person f={f} x={640} s={1.6} coat="#7a4a8a" mood="happy" look={[5, -6]}
          armR={96} elbowR={-14} holdR={<g transform="translate(30 -110) rotate(6)">
            <rect x={-70} y={-95} width={140} height={190} rx={6} fill="#fff6dc" stroke={INK} strokeWidth={5} />
            <circle cy={-30} r={26} fill="#e84a6e" stroke={INK} strokeWidth={4} /></g>} />
        <Dust f={f} /></g>)),
    // 6 decades: shopfront, calendar years flip, founder ages
    shot(5, (sf) => {
      const years = ["1889", "1900", "1910", "1920", "1930"];
      const yi = Math.min(years.length - 1, Math.floor(sf / 19));
      return (<g><Sky f={f} id="dusk10" /><Sun x={160} y={420} r={62} c="#f08a4e" />
        <LightCone x={160} y={420} gy={G + 30} w={330} o={0.85} />
        <Ground tone="#8a7a5e" y={G - 10} />
        <Shop x={500} w={700} sign="NINTENDO" />
        <Calendar x={905} y={620} t={years[yi]} s={0.92} rot={3} />
        <Person f={f} x={500} s={1.55} coat="#2e5e8a" mood="happy" hair="bun" hairColor="#c9c4ba"
          armR={keys(sf, [[0, 14], [40, 86], [88, 86]])} look={[4, -4]} />
        <Dust f={f} c="#ffd9b0" /></g>); }),
    // 7 tries various products: shelf of generic goods pops, shrug
    shot(6, (sf) => (
      <g><rect width={VW} height={VH} fill="url(#room10)" />
        <LightCone x={540} y={300} gy={G + 40} w={430} o={0.9} />
        <circle cx={540} cy={300} r={44} fill="#ffd968" stroke="#e8862e" strokeWidth={6} />
        <path d="M540,0 L540,256" stroke={INK} strokeWidth={7} />
        <Ground tone="#5a4632" y={G + 30} />
        {[640, 950].map((y) => <rect key={y} x={90} y={y} width={900} height={28} fill="#5a4030" stroke={INK} strokeWidth={5} />)}
        {/* products: card box, ball, toy blocks, jar, taxi-ish car, doll box */}
        {[
          <g key="a" transform="translate(220 545)"><rect x={-58} y={-95} width={116} height={190} rx={10} fill="#e84a6e" stroke={INK} strokeWidth={6} /><circle cy={-30} r={26} fill="#fff8e6" stroke={INK} strokeWidth={4} /></g>,
          <g key="b" transform="translate(460 560)"><circle r={78} fill="#4a9ae8" stroke={INK} strokeWidth={6} /><path d="M-78,0 Q0,-44 78,0 M-40,-66 Q0,0 -40,66 M40,-66 Q0,0 40,66" stroke="#fff" strokeWidth={6} fill="none" /></g>,
          <g key="c" transform="translate(700 575)">{[0, 1, 2].map((i) => <rect key={i} x={-70 + i * 8} y={-60 - i * 52} width={110} height={56} rx={8} fill={FLOWERS[i * 3 + 1]} stroke={INK} strokeWidth={5} />)}</g>,
          <g key="d" transform="translate(920 555)"><path d="M-46,85 l10,-150 q36,-26 72,0 l10,150 Z" fill="#bfe6f2" stroke={INK} strokeWidth={6} strokeLinejoin="round" /><rect x={-30} y={-88} width={60} height={26} fill="#c8402e" stroke={INK} strokeWidth={4} /></g>,
          <g key="e" transform="translate(300 880)"><path d="M-120,40 q6,-52 60,-58 l26,-44 q70,-14 104,10 l44,34 q40,8 38,58 Z" fill="#f2c14e" stroke={INK} strokeWidth={6} strokeLinejoin="round" /><circle cx={-62} cy={48} r={26} fill="#2a2a30" stroke={INK} strokeWidth={5} /><circle cx={82} cy={48} r={26} fill="#2a2a30" stroke={INK} strokeWidth={5} /><rect x={-16} y={-96} width={52} height={26} fill="#fff8e6" stroke={INK} strokeWidth={4} /></g>,
          <g key="f" transform="translate(640 855)"><rect x={-62} y={-95} width={124} height={190} rx={10} fill="#7ac84a" stroke={INK} strokeWidth={6} /><circle cy={-38} r={30} fill="#fff8e6" stroke={INK} strokeWidth={4} /><path d="M-30,60 Q0,10 30,60" stroke={INK} strokeWidth={6} fill="none" /></g>,
          <g key="g" transform="translate(900 870)"><rect x={-70} y={-80} width={140} height={160} rx={12} fill="#c85ae8" stroke={INK} strokeWidth={6} /><circle cx={-26} cy={-20} r={14} fill="#fff" /><circle cx={28} cy={24} r={14} fill="#fff" /></g>,
        ].map((el, i) => {
          const k = pop(sf, 8 + i * 11, 11);
          return k > 0.01 ? <g key={i} opacity={clamp01(k)}>{el}</g> : null;
        })}
        <Person f={f} x={540} s={1.6} coat="#c85a2e" mood="surprised"
          armL={keys(sf, [[20, -12], [52, -104]])} armR={keys(sf, [[20, 12], [52, 104]])}
          elbowL={36} elbowR={-36} headTilt={6} look={[0, -5]} />
        <Dust f={f} c="#ffe9b0" /></g>), { z0: 1.02, z1: 1.08, fy: 1040 }),
    // 8 1977: CRT TV + first home console lights up, living room night
    shot(7, (sf) => {
      const on = ramp(sf, 34, 52);
      return (<g><rect width={VW} height={VH} fill="url(#room10)" />
        <g><rect x={720} y={170} width={300} height={400} fill="#141d3c" stroke={INK} strokeWidth={8} />
          <circle cx={930} cy={290} r={40} fill="#eef1f8" />
          <g stroke="#5a4030" strokeWidth={9}><path d="M870,170 l0,400 M720,370 l300,0" /></g></g>
        <Ground tone="#4a3828" y={G + 30} />
        {/* TV stand + CRT */}
        <rect x={180} y={G - 300} width={560} height={34} fill="#5a4030" stroke={INK} strokeWidth={6} />
        {[230, 640].map((x) => <rect key={x} x={x} y={G - 266} width={34} height={266} fill="#4a3626" stroke={INK} strokeWidth={5} />)}
        <g transform={`translate(460 ${G - 560})`}>
          <path d="M-60,-260 L-190,-430 M60,-260 L210,-420" stroke="#8a93ad" strokeWidth={9} strokeLinecap="round" />
          <circle cx={-190} cy={-430} r={13} fill="#c8402e" stroke={INK} strokeWidth={4} />
          <circle cx={210} cy={-420} r={13} fill="#c8402e" stroke={INK} strokeWidth={4} />
          <rect x={-270} y={-260} width={540} height={430} rx={36} fill="#8a5a38" stroke={INK} strokeWidth={8} />
          <rect x={-232} y={-222} width={400} height={354} rx={26} fill={on > 0.5 ? "#7ee8a8" : "#2a3a3a"} stroke={INK} strokeWidth={7} />
          {on > 0.5 && <g>
            <rect x={-232} y={40} width={400} height={92} fill="#2e9a54" />
            <g fill="#fff8e6">{[[-180, -150], [-60, -180], [70, -140]].map(([cx, cy], i) => (
              <g key={i}><ellipse cx={cx} cy={cy} rx={52} ry={17} /><ellipse cx={cx + 34} cy={cy + 10} rx={38} ry={13} /></g>))}</g>
            {/* pixel hero + blocks */}
            <g><rect x={-120} y={-30} width={44} height={44} fill="#e83c3c" stroke={INK} strokeWidth={4} />
              <rect x={-120} y={14} width={44} height={30} fill="#2e5ee8" stroke={INK} strokeWidth={4} />
              <rect x={30} y={-74} width={44} height={44} fill="#f2c14e" stroke={INK} strokeWidth={4} />
              <text x={52} y={-42} textAnchor="middle" fontFamily="Arial" fontWeight={900} fontSize={34} fill="#7a4a08">?</text></g>
          </g>}
          <circle cx={218} cy={-170} r={24} fill="#5a4030" stroke={INK} strokeWidth={5} />
          <circle cx={218} cy={-96} r={24} fill="#5a4030" stroke={INK} strokeWidth={5} />
          <g stroke="#5a4030" strokeWidth={7}>{[0, 1, 2].map((i) => <path key={i} d={`M186,${-20 + i * 34} L250,${-20 + i * 34}`} />)}</g>
        </g>
        {/* console box under TV */}
        <g transform={`translate(460 ${G - 348})`}>
          <rect x={-180} y={-48} width={360} height={96} rx={16} fill="#d8d4cc" stroke={INK} strokeWidth={7} />
          <rect x={-180} y={-48} width={360} height={30} fill="#c8402e" stroke={INK} strokeWidth={5} />
          <circle cx={130} cy={14} r={13} fill={on > 0.5 ? "#5ee87a" : "#8a93ad"} stroke={INK} strokeWidth={4} />
        </g>
        <LightCone x={460} y={G - 560} gy={G + 70} w={400} o={0.35 + on * 0.6} />
        <Person f={f} x={860} s={1.6} coat="#e84a2e" mood={on > 0.5 ? "happy" : "surprised"} facing={-1}
          look={[-7, -4]} armR={82} elbowR={-18} holdR={Controller} seed={7} />
        <BigText x={400} y={300} t="1977" size={150} c="#ffd968" popAt={12} f={sf} />
        <Dust f={f} c="#ffe9b0" /></g>); }),
    // 9 almost 90 years: timeline walk 1889 -> 1977
    shot(8, (sf) => {
      const px = keys(sf, [[0, 200], [100, 800]]);
      return (<g><Sky f={f} id="dawn10" /><Sun x={px} y={430} r={58} c="#ffb35c" />
        <LightCone x={px} y={430} gy={G + 40} w={320} o={0.8} />
        <Ground tone="#7a6a52" y={G - 10} />
        {/* timeline */}
        <path d={`M90,${G - 330} L990,${G - 330}`} stroke="#fff8e6" strokeWidth={14} strokeLinecap="round" />
        <path d={`M90,${G - 330} L${px},${G - 330}`} stroke="#e83c3c" strokeWidth={14} strokeLinecap="round" />
        {[90, 315, 540, 765, 990].map((x, i) => <circle key={x} cx={x} cy={G - 330} r={24}
          fill={x <= px ? "#e83c3c" : "#fff8e6"} stroke={INK} strokeWidth={6} />)}
        <Calendar x={200} y={760} t="1889" s={0.95} rot={-3} />
        <Calendar x={880} y={760} t="1977" s={0.95} rot={3} />
        <Person f={f} x={px} s={1.6} coat="#2e5e8a" mood="happy" walk={f * 0.34} look={[6, -4]}
          armR={64} elbowR={-28} holdR={<g transform="translate(0 -40) scale(0.62)"><Card x={0} y={0} ci={5} /></g>} />
        <BigText x={540} y={300} t="±90 TAHUN" size={104} popAt={34} f={sf} />
        <Dust f={f} c="#ffe0b8" /></g>); }),
    // 10 paper card -> game giant: card morphs into glowing screen/building
    shot(9, (sf) => {
      const k = ramp(sf, 30, 78);
      return (<g><Sky f={f} id="dawn10" /><Sun x={540} y={520} r={72} c="#ffb35c" />
        <LightCone x={540} y={520} gy={G + 40} w={440} o={0.9} />
        <Ground tone="#6a7a5e" y={G - 10} />
        {/* modern building rising behind */}
        <g transform={`translate(700 ${G})`} opacity={0.35 + k * 0.65}>
          <rect x={-230} y={-880 * (0.4 + k * 0.6)} width={460} height={880 * (0.4 + k * 0.6)} fill="#dfe6f2" stroke={INK} strokeWidth={8} />
          <g fill="#7ec8e8" stroke={INK} strokeWidth={4}>{Array.from({ length: 12 }, (_, i) => (
            <rect key={i} x={-190 + (i % 3) * 140} y={-800 * (0.4 + k * 0.6) + Math.floor(i / 3) * 150} width={104} height={96} />))}</g>
          <rect x={-230} y={-880 * (0.4 + k * 0.6)} width={460} height={76} fill="#e60012" stroke={INK} strokeWidth={6} />
          <text y={-880 * (0.4 + k * 0.6) + 54} textAnchor="middle" fontFamily="Arial" fontWeight={900} fontSize={50} letterSpacing={3} fill="#fff">NINTENDO</text>
        </g>
        <Shop x={250} w={420} sign="" />
        <g transform={`translate(${lerp(300, 560, k)} ${lerp(G - 560, G - 640, k)}) scale(${1 + k * 0.5}) rotate(${lerp(-8, 6, k)})`}>
          <Card x={0} y={0} s={1.15} ci={0} /></g>
        <Person f={f} x={330} s={1.65} coat="#e84a2e" mood="surprised" look={[6, -7]}
          armL={keys(sf, [[26, -12], [58, -138]])} armR={keys(sf, [[26, 12], [58, 138]])} />
        <Dust f={f} c="#ffe0b8" /></g>); }),
    // 11 other companies closed: dark shutters, one lit shop
    shot(10, (sf) => (
      <g><Sky f={f} id="night10" />
        <g fill="#dfe6ff">{Array.from({ length: 50 }, (_, i) => (
          <circle key={i} cx={hsh(i * 3 + 1) * VW} cy={hsh(i * 3 + 2) * 560 + 30} r={1.8} opacity={0.7} />))}</g>
        <circle cx={910} cy={230} r={48} fill="#eef1f8" />
        <Ground tone="#3a3f52" y={G - 10} />
        <Shop x={200} w={360} tone="#7a7268" roof="#33333e" lit={false} />
        <Shop x={880} w={360} tone="#7a7268" roof="#33333e" lit={false} />
        {/* closed shutters + X */}
        {[200, 880].map((x) => <g key={x}>
          <g stroke="#4a463e" strokeWidth={8}>{Array.from({ length: 6 }, (_, i) => (
            <path key={i} d={`M${x - 130},${G - 440 + i * 52} L${x + 130},${G - 440 + i * 52}`} />))}</g>
          <path d={`M${x - 70},${G - 500} L${x + 70},${G - 380} M${x + 70},${G - 500} L${x - 70},${G - 380}`} stroke="#c8402e" strokeWidth={16} strokeLinecap="round" />
        </g>)}
        <LightCone x={540} y={G - 560} gy={G + 40} w={330} />
        <Shop x={540} w={430} sign="NINTENDO" />
        <Person f={f} x={540} s={1.55} coat="#2e5e8a" mood="neutral" look={[0, -3]}
          armR={keys(sf, [[0, 14], [42, 84]])} />
        <Dust f={f} c="#ffe9b0" /></g>), { z0: 1.02, z1: 1.08, fy: 1020 }),
    // 12 dare to change total: big turning arrow card -> controller, sunrise
    shot(11, (sf) => {
      const k = ramp(sf, 18, 70);
      return (<g><Sky f={f} id="dawn10" /><Sun x={540} y={600} r={78} c="#ffb35c" />
        <LightCone x={540} y={600} gy={G + 40} w={450} o={0.9} />
        <Ground tone="#6a7a5e" y={G - 10} />
        {/* circular arrow */}
        <g transform={`translate(540 760) rotate(${k * 180})`} opacity={0.95}>
          <path d="M-300,60 A310,310 0 1 1 300,60" fill="none" stroke="#e83c3c" strokeWidth={44} strokeLinecap="round" />
          <path d="M300,140 L228,18 L372,10 Z" fill="#e83c3c" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        </g>
        <g opacity={1 - k}><Card x={300} y={760} s={1.5} rot={-8} ci={2} /></g>
        <g transform={`translate(780 760) scale(${0.6 + k * 1.5})`} opacity={k}>{Controller}</g>
        <Person f={f} x={540} s={1.7} coat="#e84a2e" mood="happy" look={[0, -6]}
          armL={keys(sf, [[14, -12], [48, -142]])} armR={keys(sf, [[14, 12], [48, 142]])} />
        <BigText x={540} y={300} t="BERUBAH TOTAL" size={88} popAt={44} f={sf} />
        <Dust f={f} c="#ffe0b8" /></g>); }),
    // 13 over 130 years: modern building, hanafuda in hand foreground
    shot(12, (sf) => (
      <g><Sky f={f} id="day10" /><Sun x={170} y={200} r={54} />
        <LightCone x={170} y={200} w={300} o={0.8} />
        <Ground tone="#7a9a6a" y={G - 10} />
        <g transform={`translate(620 ${G})`}>
          <rect x={-320} y={-940} width={640} height={940} fill="#dfe6f2" stroke={INK} strokeWidth={8} />
          <rect x={-320} y={-940} width={640} height={92} fill="#e60012" stroke={INK} strokeWidth={6} />
          <text y={-874} textAnchor="middle" fontFamily="Arial" fontWeight={900} fontSize={62} letterSpacing={4} fill="#fff">NINTENDO</text>
          <g fill="#7ec8e8" stroke={INK} strokeWidth={4}>{Array.from({ length: 15 }, (_, i) => (
            <rect key={i} x={-272 + (i % 3) * 196} y={-790 + Math.floor(i / 3) * 148} width={150} height={104} />))}</g>
          <rect x={-80} y={-190} width={160} height={190} fill="#3a4a6e" stroke={INK} strokeWidth={6} />
        </g>
        <Tree x={120} s={0.95} f={f} />
        <Person f={f} x={330} s={1.75} coat="#e84a2e" mood="happy" look={[5, -5]}
          armR={88} elbowR={-16} holdR={<g transform="translate(16 -70) scale(0.8)"><Card x={0} y={0} ci={0} /></g>} />
        <BigText x={540} y={270} t="130+ TAHUN" size={116} c="#ffd968" popAt={30} f={sf} />
        <Dust f={f} /></g>)),
    // 14 closing question: building + card + ?
    shot(13, (sf) => (
      <g><Sky f={f} id="dusk10" /><Sun x={850} y={480} r={64} c="#f08a4e" />
        <LightCone x={850} y={480} gy={G + 40} w={380} o={0.9} />
        <Ground tone="#5e7a52" y={G - 10} />
        <g transform={`translate(680 ${G})`}>
          <rect x={-280} y={-860} width={560} height={860} fill="#cdd8ea" stroke={INK} strokeWidth={8} />
          <rect x={-280} y={-860} width={560} height={84} fill="#e60012" stroke={INK} strokeWidth={6} />
          <text y={-800} textAnchor="middle" fontFamily="Arial" fontWeight={900} fontSize={56} letterSpacing={4} fill="#fff">NINTENDO</text>
          <g fill="#ffd98a" stroke={INK} strokeWidth={4}>{Array.from({ length: 12 }, (_, i) => (
            <rect key={i} x={-232 + (i % 3) * 172} y={-720 + Math.floor(i / 3) * 150} width={128} height={100} />))}</g>
        </g>
        <Tree x={110} s={1.05} f={f} />
        <Person f={f} x={330} s={1.8} coat="#e8a812" mood="happy" look={[8, -6]} headTilt={-5}
          armR={keys(sf, [[26, 14], [58, 80]])} elbowR={-18}
          holdR={<g transform="translate(10 -60) scale(0.72)"><Card x={0} y={0} ci={4} /></g>} />
        <BigText x={850} y={320} t="?" size={190} c="#ffd968" popAt={60} f={sf} />
        <Dust f={f} c="#ffd9b0" /></g>), { z0: 1.08, z1: 1.0, fx: 540, fy: 1020 }),
  ];

  return (
    <AbsoluteFill style={{ background: "#1a1a28" }}>
      <Defs />
      <div style={{ position: "absolute", inset: 0, opacity: fadeIn * fadeOut }}>
        <Shots f={f} shots={shots} />
        <svg width={VW} height={VH} viewBox={`0 0 ${VW} ${VH}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <rect width={VW} height={VH} fill="url(#vig10)" opacity={0.5} />
        </svg>
      </div>
      <Captions f={f} words={WORDS} chunks={CHUNKS} />
    </AbsoluteFill>
  );
};
