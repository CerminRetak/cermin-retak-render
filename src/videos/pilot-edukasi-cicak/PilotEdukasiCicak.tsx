// Pilot Edukasi Sains — "Kenapa cicak nggak jatuh dari langit-langit?"
// Kartun 2D ricksclips SIANG CERAH (anti-template vs horor): krem/kuning matahari/hijau daun/biru langit.
// JAKA terkunci: seragam merah #a83a2e, tali silang kuning #e8c832, topi #7a241c, mata besar, outline putih.
// 212 kata, VO avocado_v2:vdc_2561 speed 115 atempo 0.98 = 98.59 dtk, TOTAL 3000 frame (100 dtk).
// Kamera DIAM per shot, crossfade 8 frame antar flight. Caption chunk 1-3 kata (pola Ep13 v2).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Captions } from "./CaptionLayer";

export const PILOT_EDUKASI_CICAK_FRAMES = 3000;
const STARTS = [0, 91, 369, 544, 738, 915, 1133, 1318, 1537, 1724, 1960, 2172, 2339, 2547, 2751];
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
const blink = (f: number) => (f % 42) >= 36 ? 0.12 : 1; // kedip terbaca ~tiap 1,4 dtk
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const INK = "#263238";
const ol = { stroke: "#ffffff", strokeWidth: 12, paintOrder: "stroke" as const, strokeLinejoin: "round" as const };

/* ---------------- JAKA (origin: tengah telapak kaki, tinggi ~640) ---------------- */
type JakaProps = { x: number; y: number; s?: number; f: number; armL?: number; armR?: number;
  sit?: boolean; mouth?: "o" | "smile" | "think" | "wow"; lookX?: number; lookY?: number; tilt?: number; flip?: boolean };
const Jaka: React.FC<JakaProps> = ({ x, y, s = 1, f, armL = 18, armR = -18, sit = false, mouth = "smile", lookX = 0, lookY = 0, tilt = 0, flip = false }) => {
  const bob = Math.sin(f / 9) * 4;
  const bl = blink(f);
  const arm = (side: 1 | -1, ang: number) => (
    <g transform={`translate(${side * 92} -372) rotate(${ang})`}>
      <rect x={-26} y={-10} width={52} height={150} rx={26} fill="#a83a2e" {...ol} />
      <circle cx={0} cy={152} r={30} fill="#f2b183" {...ol} />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y + bob}) scale(${(flip ? -1 : 1) * s} ${s})`}>
      {/* kaki: tepat 2 */}
      {sit ? (<>
        <path d="M-58 -190 L-118 -96 L-118 -18" fill="none" stroke="#2e4a7a" strokeWidth={56} strokeLinecap="round" />
        <path d="M58 -190 L118 -96 L118 -18" fill="none" stroke="#2e4a7a" strokeWidth={56} strokeLinecap="round" />
        <ellipse cx={-118} cy={-8} rx={46} ry={20} fill="#5b3a29" {...ol} />
        <ellipse cx={118} cy={-8} rx={46} ry={20} fill="#5b3a29" {...ol} />
      </>) : (<>
        <rect x={-78} y={-205} width={58} height={185} rx={24} fill="#2e4a7a" {...ol} />
        <rect x={20} y={-205} width={58} height={185} rx={24} fill="#2e4a7a" {...ol} />
        <ellipse cx={-52} cy={-6} rx={48} ry={20} fill="#5b3a29" {...ol} />
        <ellipse cx={54} cy={-6} rx={48} ry={20} fill="#5b3a29" {...ol} />
      </>)}
      {arm(-1, armL)}{arm(1, armR)}
      {/* torso seragam merah + tali silang kuning */}
      <path d="M-105 -400 Q0 -438 105 -400 L92 -185 Q0 -160 -92 -185 Z" fill="#a83a2e" {...ol} />
      <path d="M-88 -398 L86 -205" stroke="#e8c832" strokeWidth={30} strokeLinecap="round" />
      <path d="M88 -398 L-86 -205" stroke="#e8c832" strokeWidth={30} strokeLinecap="round" />
      <circle cx={0} cy={-302} r={17} fill="#fff3d6" stroke={INK} strokeWidth={5} />
      {/* kepala */}
      <g transform={`translate(0 -512) rotate(${tilt})`}>
        <circle cx={-112} cy={8} r={26} fill="#f2b183" {...ol} />
        <circle cx={112} cy={8} r={26} fill="#f2b183" {...ol} />
        <circle cx={0} cy={0} r={118} fill="#f6c08d" {...ol} />
        <ellipse cx={-72} cy={48} rx={24} ry={14} fill="#f49b7a" opacity={0.75} />
        <ellipse cx={72} cy={48} rx={24} ry={14} fill="#f49b7a" opacity={0.75} />
        {/* mata besar */}
        {[-46, 46].map((ex) => (
          <g key={ex} transform={`translate(${ex} -12) scale(1 ${bl})`}>
            <ellipse cx={0} cy={0} rx={34} ry={42} fill="#ffffff" stroke={INK} strokeWidth={6} />
            <circle cx={lookX} cy={lookY} r={17} fill={INK} />
            <circle cx={lookX + 6} cy={lookY - 7} r={6} fill="#ffffff" />
          </g>
        ))}
        <path d="M-78 -60 Q-46 -76 -16 -62" fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" />
        <path d="M16 -62 Q46 -76 78 -60" fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" />
        <path d="M0 18 Q10 34 0 44" fill="none" stroke="#c97b4a" strokeWidth={7} strokeLinecap="round" />
        {mouth === "o" && <ellipse cx={0} cy={76} rx={20} ry={26} fill="#7a2e22" stroke={INK} strokeWidth={5} />}
        {mouth === "wow" && <path d="M-34 62 Q0 108 34 62 Q0 78 -34 62Z" fill="#7a2e22" stroke={INK} strokeWidth={5} />}
        {mouth === "smile" && <path d="M-38 60 Q0 96 38 60" fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" />}
        {mouth === "think" && <path d="M-26 78 Q4 66 30 78" fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" />}
        {/* topi coklat/merah */}
        <path d="M-122 -78 Q-108 -162 0 -166 Q108 -162 122 -78 Q0 -112 -122 -78Z" fill="#7a241c" {...ol} />
        <ellipse cx={0} cy={-76} rx={152} ry={24} fill="#93301f" {...ol} />
        <circle cx={0} cy={-166} r={16} fill="#e8c832" {...ol} />
      </g>
    </g>
  );
};

/* ---------------- CICAK (origin: tengah badan, panjang ~420) ---------------- */
type CicakProps = { x: number; y: number; s?: number; f: number; rot?: number; flip?: boolean; walk?: number; wave?: boolean; hang?: boolean };
const Cicak: React.FC<CicakProps> = ({ x, y, s = 1, f, rot = 0, flip = false, walk = 0, wave = false, hang = false }) => {
  const bl = blink(f + 17);
  const sway = Math.sin(f / 7) * 5;
  const leg = (lx: number, ly: number, dir: number, ph: number, raised = false) => {
    const sw = walk ? Math.sin(f / 3.2 + ph) * 16 : 0;
    const ex = lx + dir * (raised ? 46 : 88), ey = ly + (raised ? -96 : dir * 6) + sw;
    return (
      <g key={`${lx}-${ly}-${dir}`}>
        <path d={`M${lx} ${ly} Q${lx + dir * 60} ${ly - 26 + sw} ${ex} ${ey}`} fill="none" stroke="#2f9e73" strokeWidth={30} strokeLinecap="round" />
        {[-34, -17, 0, 17, 34].map((a) => {
          const r = (a + (dir > 0 ? 0 : 180)) * Math.PI / 180;
          const tx = ex + Math.cos(r) * 44, ty = ey + Math.sin(r) * 44 + (raised ? -8 : 10);
          return <g key={a}><path d={`M${ex} ${ey} L${tx} ${ty}`} stroke="#2f9e73" strokeWidth={13} strokeLinecap="round" />
            <ellipse cx={tx} cy={ty} rx={15} ry={10} fill="#8fe3bb" stroke="#ffffff" strokeWidth={5} transform={`rotate(${a} ${tx} ${ty})`} /></g>;
        })}
      </g>
    );
  };
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${(flip ? -1 : 1) * s} ${s})`}>
      <path d={`M-150 6 Q-300 ${26 + sway} -392 ${-34 + sway * 1.6}`} fill="none" stroke="#35b48a" strokeWidth={34} strokeLinecap="round" />
      <path d={`M-150 6 Q-300 ${26 + sway} -392 ${-34 + sway * 1.6}`} fill="none" stroke="#ffffff" strokeWidth={46} strokeLinecap="round" opacity={0.0} />
      {leg(-96, -34, -1, 0)}{leg(-96, 38, -1, 2.4)}
      {leg(96, 38, 1, 1.2)}
      {wave ? leg(96, -34, 1, 3.6, true) : leg(96, -34, 1, 3.6)}
      {hang && <circle cx={196} cy={-120} r={10} fill="none" />}
      <ellipse cx={0} cy={0} rx={168} ry={76} fill="#35b48a" {...ol} />
      <ellipse cx={6} cy={30} rx={128} ry={42} fill="#d9f6df" />
      {[-90, -34, 24, 78].map((dx, i) => <circle key={dx} cx={dx} cy={-34 + (i % 2) * 20} r={13} fill="#ffd23f" opacity={0.9} />)}
      <g transform="translate(168 -6)">
        <ellipse cx={0} cy={0} rx={92} ry={72} fill="#3fbf8f" {...ol} />
        <ellipse cx={34} cy={34} rx={48} ry={26} fill="#d9f6df" />
        {[-30, 38].map((ex) => (
          <g key={ex} transform={`translate(${ex} -34) scale(1 ${bl})`}>
            <circle cx={0} cy={0} r={30} fill="#ffffff" stroke={INK} strokeWidth={6} />
            <circle cx={7} cy={3} r={15} fill={INK} /><circle cx={12} cy={-3} r={5.5} fill="#ffffff" />
          </g>
        ))}
        <circle cx={72} cy={16} r={6} fill={INK} />
        <path d="M28 44 Q58 62 84 40" fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" />
        <ellipse cx={-8} cy={30} rx={20} ry={12} fill="#f49b7a" opacity={0.8} />
      </g>
    </g>
  );
};

/* ---------------- latar bersama ---------------- */
const Sun: React.FC<{ f: number; x?: number; y?: number }> = ({ f, x = 905, y = 215 }) => (
  <g transform={`translate(${x} ${y})`}>
    <g transform={`rotate(${(f / 6) % 360})`}>
      {Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6;
        return <line key={i} x1={Math.cos(a) * 92} y1={Math.sin(a) * 92} x2={Math.cos(a) * 128} y2={Math.sin(a) * 128} stroke="#ffb703" strokeWidth={15} strokeLinecap="round" />; })}
    </g>
    <circle r={82} fill="#ffd23f" stroke="#ffffff" strokeWidth={10} />
    <circle cx={-26} cy={-10} r={9} fill={INK} /><circle cx={26} cy={-10} r={9} fill={INK} />
    <path d="M-28 22 Q0 46 28 22" fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" />
  </g>
);
const Cloud: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill="#ffffff" opacity={0.95}>
    <ellipse cx={0} cy={0} rx={105} ry={44} /><ellipse cx={-62} cy={14} rx={66} ry={34} /><ellipse cx={64} cy={14} rx={70} ry={36} />
  </g>
);
const Plant: React.FC<{ x: number; y: number; s?: number; f: number }> = ({ x, y, s = 1, f }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {[-52, -26, 0, 26, 52].map((a, i) => (
      <path key={a} d={`M0 0 Q${a * 1.5 + Math.sin(f / 11 + i) * 7} -118 ${a * 2.1} -196`} fill="none"
        stroke={i % 2 ? "#3fae5a" : "#57c46e"} strokeWidth={25} strokeLinecap="round" />))}
    <path d="M-72 0 L72 0 L54 118 L-54 118Z" fill="#e07a4f" {...ol} />
    <rect x={-82} y={-24} width={164} height={34} rx={12} fill="#c75b39" {...ol} />
  </g>
);
/** teras siang: langit, genteng, dinding krem, tiang, jendela, pintu, jemuran, lantai */
const Teras: React.FC<{ f: number }> = ({ f }) => (
  <g>
    <rect width={1080} height={1920} fill="#aee3f5" />
    <Sun f={f} /><Cloud x={210 + Math.sin(f / 90) * 22} y={205} /><Cloud x={560} y={128} s={0.7} />
    <rect x={0} y={430} width={1080} height={1130} fill="#fff3d6" />
    {/* genteng */}
    <path d="M-40 470 L540 250 L1120 470 L1120 545 L-40 545Z" fill="#d96f4e" />
    {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${-20 + i * 135} 540 Q${45 + i * 135} 470 ${110 + i * 135} 540`} fill="none" stroke="#b34f31" strokeWidth={17} />)}
    <rect x={0} y={540} width={1080} height={54} fill="#8a5a3b" />
    {/* langit-langit teras */}
    <rect x={0} y={594} width={1080} height={150} fill="#ffe9bd" />
    {Array.from({ length: 6 }, (_, i) => <line key={i} x1={0} y1={619 + i * 25} x2={1080} y2={619 + i * 25} stroke="#e8cf9a" strokeWidth={6} />)}
    {/* jendela + pintu */}
    <g><rect x={96} y={830} width={270} height={350} rx={20} fill="#7ec8e3" stroke="#8a5a3b" strokeWidth={22} />
      <line x1={231} y1={830} x2={231} y2={1180} stroke="#8a5a3b" strokeWidth={16} />
      <line x1={96} y1={1005} x2={366} y2={1005} stroke="#8a5a3b" strokeWidth={16} />
      <path d="M120 1150 L250 860 L310 860 L185 1150Z" fill="#ffffff" opacity={0.35} /></g>
    <g><rect x={742} y={800} width={248} height={560} rx={18} fill="#4f9d69" stroke="#8a5a3b" strokeWidth={20} />
      <circle cx={946} cy={1090} r={17} fill="#ffd23f" stroke={INK} strokeWidth={5} />
      <rect x={782} y={845} width={168} height={210} rx={14} fill="#bfe8f5" stroke="#35704a" strokeWidth={12} /></g>
    {/* jemuran */}
    <line x1={60} y1={790} x2={700} y2={752} stroke={INK} strokeWidth={6} />
    {[0, 1, 2].map((i) => { const cx = 150 + i * 185, sw = Math.sin(f / 10 + i * 2) * 7;
      const cols = ["#ff8fab", "#4cc9f0", "#ffd23f"];
      return <g key={i} transform={`translate(${cx} ${782 - i * 10}) rotate(${sw / 3})`}>
        <path d="M-62 0 L62 0 L52 138 Q0 158 -52 138Z" fill={cols[i]} {...ol} /></g>; })}
    {/* tiang + lantai */}
    <rect x={34} y={594} width={58} height={966} fill="#a06a42" /><rect x={988} y={594} width={58} height={966} fill="#a06a42" />
    <rect x={0} y={1560} width={1080} height={360} fill="#f2c894" />
    {Array.from({ length: 5 }, (_, i) => <line key={i} x1={0} y1={1632 + i * 72} x2={1080} y2={1632 + i * 72} stroke="#dda96e" strokeWidth={8} />)}
    {Array.from({ length: 6 }, (_, i) => <line key={i} x1={i * 216} y1={1560} x2={i * 216 - 90} y2={1920} stroke="#dda96e" strokeWidth={8} />)}
    <Plant x={150} y={1435} f={f} /><Plant x={935} y={1455} s={0.85} f={f + 30} />
  </g>
);
/** langit-langit close (low angle) */
const Ceiling: React.FC<{ f: number }> = ({ f }) => (
  <g>
    <rect width={1080} height={1920} fill="#ffe9bd" />
    {Array.from({ length: 12 }, (_, i) => <line key={i} x1={0} y1={90 + i * 130} x2={1080} y2={90 + i * 130} stroke="#e8cf9a" strokeWidth={9} />)}
    <rect x={0} y={560} width={1080} height={86} fill="#a06a42" />
    <rect x={0} y={1120} width={1080} height={86} fill="#a06a42" />
    <g transform="translate(880 300)"><line x1={0} y1={-300} x2={0} y2={-40} stroke={INK} strokeWidth={8} />
      <path d="M-86 40 L0 -52 L86 40Z" fill="#ffd23f" {...ol} /><circle cy={58} r={34} fill="#fff7ae" {...ol} /></g>
    <rect x={0} y={1560} width={1080} height={360} fill="#aee3f5" />
    <Cloud x={240} y={1700} s={0.9} /><Cloud x={800} y={1800} s={0.75} />
  </g>
);
const Tag: React.FC<{ x: number; y: number; text: string; pop: number; color?: string }> = ({ x, y, text, pop, color = "#ffffff" }) => {
  const w = text.length * 34 + 64;
  return <g transform={`translate(${x} ${y}) scale(${0.6 + 0.4 * pop})`} opacity={pop}>
    <rect x={-w / 2} y={-46} width={w} height={92} rx={46} fill={color} stroke={INK} strokeWidth={7} />
    <text textAnchor="middle" dy={17} fontFamily="Arial Rounded MT Bold, Arial, sans-serif" fontWeight={900} fontSize={52} fill={INK}>{text}</text>
  </g>;
};
const Sparkles: React.FC<{ f: number; n?: number; y0?: number; y1?: number }> = ({ f, n = 26, y0 = 200, y1 = 1200 }) => (
  <g>{Array.from({ length: n }, (_, i) => {
    const x = 60 + rnd(i * 3 + 1) * 960, y = y0 + rnd(i * 3 + 2) * (y1 - y0);
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(f / 6 + i * 1.7));
    return <path key={i} d={`M${x} ${y - 17 * tw} L${x + 5 * tw} ${y - 5 * tw} L${x + 17 * tw} ${y} L${x + 5 * tw} ${y + 5 * tw} L${x} ${y + 17 * tw} L${x - 5 * tw} ${y + 5 * tw} L${x - 17 * tw} ${y} L${x - 5 * tw} ${y - 5 * tw}Z`} fill="#ffb703" opacity={tw} />;
  })}</g>
);

/* ---------------- flight ---------------- */
const Flight: React.FC<{ id: number; f: number; local: number; dur: number }> = ({ id, f, local, dur }) => {
  const p = clamp01(local / Math.max(1, dur));
  switch (id) {
    case 1: { // hook low angle
      const cx = 300 + smooth(p) * 430;
      return <g><Ceiling f={f} />
        <Cicak x={cx} y={408} s={1.05} f={f} rot={180} walk={1} />
        <Jaka x={330} y={1780} s={1.42} f={f} mouth="o" lookX={10} lookY={-15} tilt={-6} armL={42} armR={-42} />
        <text x={880} y={1010} fontSize={150} fontWeight={900} fill="#e4572e" stroke="#ffffff" strokeWidth={14} paintOrder="stroke" fontFamily="Arial, sans-serif" transform={`rotate(${Math.sin(f / 5) * 6} 880 1010)`}>?</text>
      </g>;
    }
    case 2:
      return <g><Teras f={f} />
        <Cicak x={620 + Math.sin(f / 26) * 60} y={668} s={0.62} f={f} rot={180} walk={1} />
        <rect x={300} y={1300} width={300} height={42} rx={18} fill="#8a5a3b" {...ol} />
        <rect x={322} y={1342} width={36} height={218} fill="#8a5a3b" /><rect x={542} y={1342} width={36} height={218} fill="#8a5a3b" />
        <Jaka x={450} y={1585} s={1.14} f={f} sit mouth="o" lookX={13} lookY={-14} armL={30} armR={-58} />
      </g>;
    case 3: { // telapak meluncur
      const slide = smooth(clamp01((local - dur * 0.42) / (dur * 0.4))) * 330;
      return <g><rect width={1080} height={1920} fill="#fff3d6" />
        {Array.from({ length: 8 }, (_, i) => <line key={i} x1={0} y1={160 + i * 210} x2={1080} y2={160 + i * 210} stroke="#f0dcb2" strokeWidth={8} />)}
        <rect x={0} y={0} width={1080} height={300} fill="#aee3f5" /><Sun f={f} x={150} y={150} />
        <Cicak x={800} y={520} s={0.78} f={f} rot={-90} />
        <path d={`M468 1390 Q640 ${1180 + slide * 0.55} 742 ${880 + slide}`} fill="none" stroke="#a83a2e" strokeWidth={86} strokeLinecap="round" />
        <Jaka x={360} y={1740} s={1.3} f={f} mouth="o" lookX={14} lookY={-8} armL={24} armR={-160} />
        <g transform={`translate(742 ${760 + slide})`}>
          <ellipse rx={92} ry={118} fill="#f6c08d" {...ol} />
          {[-64, -22, 22, 64].map((dx) => <rect key={dx} x={dx - 19} y={-218} width={38} height={118} rx={19} fill="#f6c08d" {...ol} />)}
          {slide > 24 && [-52, 0, 52].map((dx) => <line key={dx} x1={dx} y1={-300} x2={dx} y2={-190} stroke="#4cc9f0" strokeWidth={13} strokeLinecap="round" opacity={0.85} />)}
        </g>
      </g>;
    }
    case 4: { // bukan lem/pengisap/cairan
      const icons = ["lem", "pengisap", "cairan"];
      return <g><Teras f={f} />
        <Jaka x={320} y={1680} s={1.3} f={f} mouth="think" lookX={12} lookY={-12} tilt={7} armL={58} armR={-30} />
        <Cicak x={790} y={700} s={0.66} f={f} rot={180} />
        {icons.map((k, i) => { const on = smooth(clamp01((local - 26 - i * 52) / 16));
          const cx = 660 + (i % 2) * 230 - (i === 2 ? 115 : 0), cy = 980 + Math.floor(i / 2) * 280;
          return <g key={k} transform={`translate(${cx} ${cy}) scale(${0.5 + 0.5 * on})`} opacity={on}>
            <circle r={112} fill="#ffffff" stroke={INK} strokeWidth={8} />
            {k === "lem" && <g><rect x={-42} y={-58} width={84} height={128} rx={20} fill="#ffd23f" {...ol} /><path d="M-30 -58 L0 -102 L30 -58Z" fill="#e4572e" {...ol} /><text textAnchor="middle" dy={26} fontSize={44} fontWeight={900} fill={INK} fontFamily="Arial">LEM</text></g>}
            {k === "pengisap" && <g><rect x={-13} y={-104} width={26} height={104} rx={12} fill="#8a5a3b" /><path d="M-74 62 Q0 -34 74 62 Q0 34 -74 62Z" fill="#e4572e" {...ol} /></g>}
            {k === "cairan" && <path d="M0 -96 Q66 -6 66 38 Q66 92 0 92 Q-66 92 -66 38 Q-66 -6 0 -96Z" fill="#4cc9f0" {...ol} />}
            <line x1={-82} y1={-82} x2={82} y2={82} stroke="#e4572e" strokeWidth={24} strokeLinecap="round" />
            <line x1={82} y1={-82} x2={-82} y2={82} stroke="#e4572e" strokeWidth={24} strokeLinecap="round" />
          </g>; })}
      </g>;
    }
    case 5: // macro lamellae
      return <g><rect width={1080} height={1920} fill="#d9f6df" />
        <circle cx={540} cy={640} r={470} fill="#b8ecc8" /><circle cx={540} cy={640} r={470} fill="none" stroke="#ffffff" strokeWidth={16} />
        <Cicak x={300} y={300} s={0.6} f={f} rot={24} />
        <g transform="translate(540 700)">
          <path d="M-70 -330 Q0 -390 70 -330 L96 60 Q0 130 -96 60Z" fill="#2f9e73" {...ol} />
          {[-52, 52].map((dx) => <g key={dx}>
            <path d={`M${dx} 40 Q${dx * 2.4} 190 ${dx * 3.1} 330`} fill="none" stroke="#2f9e73" strokeWidth={92} strokeLinecap="round" />
            {Array.from({ length: 6 }, (_, i) => { const t = i / 5;
              const bx = dx + (dx * 3.1 - dx) * t, by = 70 + 270 * t;
              return <ellipse key={i} cx={bx} cy={by} rx={86 - t * 22} ry={30} fill={i % 2 ? "#8fe3bb" : "#5fd3a1"} stroke="#ffffff" strokeWidth={7} transform={`rotate(${dx > 0 ? 38 : -38} ${bx} ${by})`} />; })}
          </g>)}
        </g>
        <Tag x={540} y={1265} text="lamellae" pop={smooth(clamp01((local - 40) / 18))} color="#ffd23f" />
        <Sparkles f={f} n={16} y0={180} y1={1150} />
      </g>;
    case 6: // hutan setae
      return <g><rect width={1080} height={1920} fill="#1d6a52" />
        <rect x={0} y={0} width={1080} height={330} fill="#2f9e73" />
        {Array.from({ length: 7 }, (_, i) => <ellipse key={i} cx={90 + i * 150} cy={322} rx={86} ry={42} fill="#5fd3a1" />)}
        {Array.from({ length: 110 }, (_, i) => {
          const x = 30 + rnd(i * 7 + 1) * 1020, len = 520 + rnd(i * 7 + 2) * 620;
          const sw = Math.sin(f / 12 + i) * 16;
          return <path key={i} d={`M${x} 340 Q${x + sw} ${340 + len / 2} ${x + sw * 1.7} ${340 + len}`}
            fill="none" stroke={i % 3 ? "#8fe3bb" : "#ffd23f"} strokeWidth={7 + rnd(i) * 6} strokeLinecap="round" opacity={0.92} />;
        })}
        <rect x={0} y={1500} width={1080} height={420} fill="#ffe9bd" />
        <Tag x={540} y={1330} text="setae" pop={smooth(clamp01((local - 60) / 18))} color="#ffd23f" />
      </g>;
    case 7: { // cabang spatulae
      const grow = smooth(clamp01(local / (dur * 0.62)));
      return <g><rect width={1080} height={1920} fill="#e8f8ee" />
        <circle cx={540} cy={660} r={480} fill="#c9f2d8" /><circle cx={540} cy={660} r={480} fill="none" stroke="#ffffff" strokeWidth={16} />
        <path d="M540 1180 L540 700" stroke="#2f9e73" strokeWidth={54} strokeLinecap="round" />
        {Array.from({ length: 15 }, (_, i) => {
          const a = (-78 + i * 11) * Math.PI / 180, len = (330 + (i % 4) * 46) * grow;
          const ex = 540 + Math.sin(a) * len, ey = 700 - Math.cos(a) * len;
          const mx = 540 + Math.sin(a) * len * 0.55, my = 700 - Math.cos(a) * len * 0.55;
          return <g key={i}><path d={`M540 700 Q${mx} ${my} ${ex} ${ey}`} fill="none" stroke="#35b48a" strokeWidth={17} strokeLinecap="round" />
            <ellipse cx={ex} cy={ey} rx={52} ry={24} fill="#ffd23f" stroke="#ffffff" strokeWidth={7} transform={`rotate(${-78 + i * 11} ${ex} ${ey})`} /></g>;
        })}
        <Tag x={540} y={1335} text="spatulae" pop={smooth(clamp01((local - dur * 0.55) / 18))} color="#ffd23f" />
        <Sparkles f={f} n={14} y0={220} y1={1050} />
      </g>;
    }
    case 8: // rapat + molekul
      return <g><rect width={1080} height={1920} fill="#fff3d6" />
        <rect x={0} y={980} width={1080} height={940} fill="#f2c894" />
        {Array.from({ length: 5 }, (_, i) => <line key={i} x1={0} y1={1120 + i * 170} x2={1080} y2={1120 + i * 170} stroke="#dda96e" strokeWidth={9} />)}
        {Array.from({ length: 9 }, (_, i) => { const x = 110 + i * 108, dip = Math.sin(f / 8 + i) * 7;
          return <g key={i}><path d={`M${x} 250 Q${x + 26} 640 ${x} ${952 + dip}`} fill="none" stroke="#35b48a" strokeWidth={24} strokeLinecap="round" />
            <ellipse cx={x} cy={968 + dip} rx={54} ry={23} fill="#ffd23f" stroke="#ffffff" strokeWidth={7} /></g>; })}
        {Array.from({ length: 34 }, (_, i) => {
          const x = 60 + rnd(i * 5 + 2) * 960, y = 1010 + rnd(i * 5 + 3) * 190;
          const pulse = 0.5 + 0.5 * Math.sin(f / 5 + i * 2.1);
          return <g key={i}><line x1={x} y1={y} x2={x} y2={y - 44 - pulse * 30} stroke="#e4572e" strokeWidth={6} opacity={0.35 + pulse * 0.6} />
            <circle cx={x} cy={y} r={13 + pulse * 6} fill="#4cc9f0" stroke="#ffffff" strokeWidth={5} /></g>;
        })}
        <Tag x={540} y={420} text="rapat banget!" pop={smooth(clamp01((local - 50) / 18))} />
      </g>;
    case 9: { // van der Waals meter
      const fill = smooth(clamp01((local - dur * 0.3) / (dur * 0.55)));
      return <g><rect width={1080} height={1920} fill="#aee3f5" />
        <rect x={0} y={0} width={1080} height={330} fill="#ffe9bd" />
        {Array.from({ length: 3 }, (_, i) => <line key={i} x1={0} y1={90 + i * 90} x2={1080} y2={90 + i * 90} stroke="#e8cf9a" strokeWidth={8} />)}
        <rect x={0} y={330} width={1080} height={44} fill="#a06a42" />
        <Sun f={f} x={125} y={660} /><Cloud x={880} y={560} s={0.8} />
        <Cicak x={540} y={500} s={1.18} f={f} rot={180} />
        <Sparkles f={f} n={30} y0={300} y1={980} />
        <Tag x={540} y={1015} text="van der Waals" pop={smooth(clamp01((local - 24) / 18))} color="#ffd23f" />
        <g transform="translate(540 1210)">
          <rect x={-390} y={-58} width={780} height={116} rx={58} fill="#ffffff" stroke={INK} strokeWidth={9} />
          <rect x={-372} y={-40} width={744 * fill} height={80} rx={40} fill="#35b48a" />
          <text textAnchor="middle" dy={20} fontSize={56} fontWeight={900} fill={fill > 0.55 ? "#ffffff" : INK} fontFamily="Arial">KUAT!</text>
        </g>
      </g>;
    }
    case 10: // gelantung satu kaki
      return <g><Ceiling f={f} />
        <g transform={`rotate(${Math.sin(f / 10) * 7} 600 560)`}>
          <Cicak x={600} y={790} s={1.02} f={f} rot={115} hang />
        </g>
        <Tag x={540} y={1085} text="tokek: 1 jari cukup!" pop={smooth(clamp01((local - dur * 0.5) / 18))} color="#ffd23f" />
        <Jaka x={300} y={1790} s={1.24} f={f} mouth="wow" lookX={12} lookY={-15} armL={52} armR={-52} />
      </g>;
    case 11: { // kupas selotip
      const peel = smooth(clamp01((local - dur * 0.25) / (dur * 0.6)));
      return <g><rect width={1080} height={1920} fill="#e8f8ee" />
        <rect x={0} y={1020} width={1080} height={900} fill="#ffe9bd" />
        {Array.from({ length: 6 }, (_, i) => <line key={i} x1={0} y1={1140 + i * 140} x2={1080} y2={1140 + i * 140} stroke="#e8cf9a" strokeWidth={8} />)}
        <Cicak x={330} y={430} s={0.72} f={f} rot={16} />
        <g transform="translate(560 1020)">
          <path d={`M-430 0 L${120 - peel * 60} 0 Q${300 - peel * 40} ${-30 - peel * 190} ${330 - peel * 190} ${-250 - peel * 210}`}
            fill="none" stroke="#2f9e73" strokeWidth={104} strokeLinecap="round" />
          {Array.from({ length: 7 }, (_, i) => { const t = i / 6;
            const bx = -380 + t * (500 - peel * 60), by = -6 - Math.max(0, t - 0.72) * peel * 620;
            return <ellipse key={i} cx={bx} cy={by} rx={74} ry={27} fill={i % 2 ? "#8fe3bb" : "#5fd3a1"} stroke="#ffffff" strokeWidth={7}
              transform={`rotate(${-Math.max(0, t - 0.72) * peel * 160} ${bx} ${by})`} />; })}
          <path d="M-430 66 L430 66" stroke="#ffb703" strokeWidth={10} strokeDasharray="26 20" strokeLinecap="round" />
        </g>
        <Tag x={540} y={1295} text="dikupas kayak selotip" pop={smooth(clamp01((local - dur * 0.45) / 18))} />
      </g>;
    }
    case 12: { // lari nempel-lepas
      const cx = 180 + ((local * 7.5) % 760);
      return <g><Ceiling f={f} />
        {[-190, -120, -55].map((dx) => <line key={dx} x1={cx + dx - 90} y1={408} x2={cx + dx} y2={408} stroke="#4cc9f0" strokeWidth={15} strokeLinecap="round" opacity={0.8} />)}
        <Cicak x={cx} y={408} s={0.98} f={f} rot={180} walk={1} />
        <Jaka x={540} y={1760} s={1.3} f={f} mouth="wow" lookX={Math.max(-15, Math.min(15, (cx - 540) / 22))} lookY={-15} armL={38} armR={-38} />
      </g>;
    }
    case 13: // perbandingan tangan vs kaki
      return <g><rect width={1080} height={1920} fill="#fff3d6" />
        <rect x={0} y={0} width={540} height={1920} fill="#ffe3c2" />
        <rect x={540} y={0} width={540} height={1920} fill="#d9f6df" />
        <line x1={540} y1={0} x2={540} y2={1920} stroke="#ffffff" strokeWidth={16} />
        <g transform={`translate(270 ${620 + smooth(p) * 260}) scale(1.28)`}>
          <ellipse rx={118} ry={150} fill="#f6c08d" {...ol} />
          {[-82, -28, 28, 82].map((dx) => <rect key={dx} x={dx - 23} y={-272} width={46} height={142} rx={23} fill="#f6c08d" {...ol} />)}
          {Array.from({ length: 22 }, (_, i) => <circle key={i} cx={-92 + rnd(i * 3) * 184} cy={-110 + rnd(i * 3 + 1) * 230} r={11 + rnd(i) * 12} fill="#e8a06c" opacity={0.85} />)}
        </g>
        <text x={270} y={330} textAnchor="middle" fontSize={58} fontWeight={900} fill={INK} fontFamily="Arial">tangan Jaka</text>
        <text x={270} y={1210} textAnchor="middle" fontSize={54} fontWeight={900} fill="#e4572e" fontFamily="Arial">kasar → meluncur</text>
        <Cicak x={810} y={600} s={0.95} f={f} rot={-90} />
        <text x={810} y={330} textAnchor="middle" fontSize={58} fontWeight={900} fill={INK} fontFamily="Arial">kaki cicak</text>
        <text x={810} y={1210} textAnchor="middle" fontSize={54} fontWeight={900} fill="#2f9e73" fontFamily="Arial">rapat → nempel</text>
        <Sparkles f={f} n={12} y0={700} y1={1080} />
      </g>;
    case 14:
      return <g><Teras f={f} />
        <Cicak x={790} y={830} s={0.82} f={f} rot={-90} wave />
        <Jaka x={380} y={1670} s={1.32} f={f} mouth="wow" lookX={14} lookY={-10} armL={26} armR={-158} />
        <Sparkles f={f} n={34} y0={620} y1={1250} />
      </g>;
    default: // 15 penutup
      return <g><Teras f={f} />
        <Cicak x={660} y={668} s={0.68} f={f} rot={180} wave />
        <Jaka x={430} y={1660} s={1.26} f={f} mouth="wow" lookX={8} lookY={-12} armL={30} armR={-168 + Math.sin(f / 4) * 14} />
        <Tag x={540} y={395} text="Sains, bukan sulap!" pop={smooth(clamp01((local - 30) / 18))} color="#ffd23f" />
        <Sparkles f={f} n={24} y0={620} y1={1300} />
      </g>;
  }
};

export const PilotEdukasiCicak: React.FC = () => {
  const f = useCurrentFrame();
  let id = 1;
  for (let i = 0; i < STARTS.length; i++) if (f >= STARTS[i]) id = i + 1;
  const start = STARTS[id - 1];
  const end = id < STARTS.length ? STARTS[id] : PILOT_EDUKASI_CICAK_FRAMES;
  const fade = id > 1 ? clamp01((f - start) / 8) : 1;
  const prevEnd = start;
  const prevStart = id > 1 ? STARTS[id - 2] : 0;
  return (
    <AbsoluteFill style={{ background: "#aee3f5" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        {fade < 1 && <Flight id={id - 1} f={f} local={prevEnd - prevStart - 1} dur={prevEnd - prevStart} />}
        <g opacity={fade}><Flight id={id} f={f} local={f - start} dur={end - start} /></g>
      </svg>
      <Captions />
    </AbsoluteFill>
  );
};
