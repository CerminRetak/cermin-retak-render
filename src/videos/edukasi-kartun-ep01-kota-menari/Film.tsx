import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Human, Shots, ShotDef, Captions, BigEyes, Mouth, blinkAt, ramp, pop, clamp01, lerp, eio, mix, VW, VH, INK, Mood } from "./kit";
import { WORDS, CHUNKS, CUES } from "./words";

// Edukasi kartun Ep01 "Kota yang Menari Dua Bulan" — Strasbourg 1518.
// Visual saja (audio premix voice/voice.mp3 di-mux farm). Kamera DIAM per shot,
// benda dunia (rumah/pohon/tiang/papan/matahari) ter-anchor, kaki napak,
// penari wajah lelah/cemas BUKAN senang, manusia tepat dua lengan.
export const FILM_FRAMES = 2563;
const G = 1470;
const hsh = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mod = (a: number, n: number) => ((a % n) + n) % n;

// ---------- PENARI perempuan (gaun, sanggul, dua lengan, kaki napak) ----------
// Origin = tanah. dance = fase tari radian; collapse 0..1 (roboh duduk);
// pray = tangan menyatu; still = berdiri diam lega.
const Dancer: React.FC<{
  x: number; y: number; s?: number; facing?: 1 | -1; mood?: Mood; blink?: number;
  look?: [number, number]; dress: string; apron?: string; hair?: string; skin?: string;
  dance?: number; collapse?: number; pray?: boolean; still?: boolean; sweat?: number; armUp?: number;
}> = (p) => {
  const s = p.s ?? 1, fc = p.facing ?? 1, w = p.dance ?? 0, col = p.collapse ?? 0;
  const dancing = p.dance !== undefined && !p.still && col < 0.5;
  const bob = dancing ? Math.abs(Math.sin(w)) * -16 : 0;
  const drop = col * 190; // roboh: badan turun, kaki menekuk
  const hipY = -330 - bob + drop, shY = -545 - bob + drop, headY = -672 - bob + drop;
  const step = dancing ? Math.sin(w) * 62 : 0;
  const lift = (ph: number) => (dancing ? Math.max(0, Math.cos(ph)) * 34 : 0);
  const feet: [number, number][] = col > 0.5
    ? [[-118, -6], [118, -6]]
    : [[-54 - step, -lift(w + Math.PI)], [54 + step, -lift(w)]];
  const sway = dancing ? Math.sin(w) * 26 : 0;
  const up = p.armUp ?? 1;
  const limb = (sx: number, sy: number, a: number, len: number, bend = 0) => {
    const r1 = (a * Math.PI) / 180, r2 = ((a + bend) * Math.PI) / 180;
    const ex = sx + Math.sin(r1) * len * 0.52, ey = sy + Math.cos(r1) * len * 0.52;
    const hx = ex + Math.sin(r2) * len * 0.48, hy = ey + Math.cos(r2) * len * 0.48;
    return { d: `M ${sx},${sy} L ${ex},${ey} L ${hx},${hy}`, hx, hy };
  };
  // tari: lengan terangkat lemas berayun (bukan pesta); pray: menyatu di dada; still: turun
  const aL = p.pray ? limb(-88, shY + 30, 38, 210, -78)
    : p.still || col > 0.5 ? limb(-88, shY + 30, -20, 232, -14)
    : limb(-88, shY + 30, -118 * up + sway, 232, -34);
  const aR = p.pray ? limb(88, shY + 30, -38, 210, 78)
    : p.still || col > 0.5 ? limb(88, shY + 30, 20, 232, 14)
    : limb(88, shY + 30, 118 * up - sway, 232, 34);
  const skin = p.skin ?? "#f2c49b", hair = p.hair ?? "#5b3a22";
  const arm = (a: { d: string; hx: number; hy: number }) => (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={a.d} stroke="#fff" strokeWidth={60} />
      <path d={a.d} stroke={p.dress} strokeWidth={42} />
      <circle cx={a.hx} cy={a.hy} r={25} fill={skin} stroke="#fff" strokeWidth={13} />
      <circle cx={a.hx} cy={a.hy} r={25} fill={skin} stroke={INK} strokeWidth={6} />
    </g>
  );
  const hemY = hipY + 210 - col * 60, hemW = 168 + col * 46;
  return (
    <g transform={`translate(${p.x} ${p.y}) scale(${s * fc} ${s})`}>
      <ellipse cx={0} cy={8} rx={155} ry={20} fill="#000" opacity={0.22} />
      {feet.map(([fx, fy], k) => {
        const hx = k ? 44 : -44;
        const kx = (hx + fx) / 2 + (col > 0.5 ? (k ? 60 : -60) : 12), ky = (hipY + fy) / 2 + col * 30;
        const d = `M ${hx},${hipY + 60} L ${kx},${ky} L ${fx},${fy - 14}`;
        return (
          <g key={k}>
            <path d={d} stroke="#fff" strokeWidth={64} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <path d={d} stroke="#e8ddc8" strokeWidth={44} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <path d={`M ${fx - 32},${fy + 2} q -4,-28 24,-30 l 32,0 q 32,2 34,30 z`} fill="#4a3421" stroke="#fff" strokeWidth={13} strokeLinejoin="round" />
            <path d={`M ${fx - 32},${fy + 2} q -4,-28 24,-30 l 32,0 q 32,2 34,30 z`} fill="#4a3421" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          </g>
        );
      })}
      {arm(aL)}
      {/* gaun mengembang + celemek */}
      <path d={`M -92,${shY} Q 0,${shY - 30} 92,${shY} L ${hemW},${hemY} Q 0,${hemY + 40} ${-hemW},${hemY} Z`}
        fill={p.dress} stroke="#fff" strokeWidth={26} strokeLinejoin="round" />
      <path d={`M -92,${shY} Q 0,${shY - 30} 92,${shY} L ${hemW},${hemY} Q 0,${hemY + 40} ${-hemW},${hemY} Z`}
        fill={p.dress} stroke={INK} strokeWidth={8} strokeLinejoin="round" />
      <path d={`M -58,${hipY - 40} L 58,${hipY - 40} L 96,${hemY - 16} Q 0,${hemY + 14} ${-96},${hemY - 16} Z`}
        fill={p.apron ?? "#f2e6cf"} stroke={INK} strokeWidth={6} strokeLinejoin="round" opacity={0.95} />
      <rect x={-96} y={hipY - 58} width={192} height={26} rx={8} fill={mix(p.dress, "#000000", 0.35)} stroke={INK} strokeWidth={6} />
      {/* kepala besar mata besar + sanggul */}
      <circle cx={0} cy={headY} r={116} fill={skin} stroke="#fff" strokeWidth={26} />
      <circle cx={0} cy={headY} r={116} fill={skin} stroke={INK} strokeWidth={8} />
      <path d={`M -116,${headY - 18} Q -112,${headY - 128} 0,${headY - 130} Q 112,${headY - 128} 116,${headY - 18} Q 60,${headY - 74} 0,${headY - 70} Q -60,${headY - 74} -116,${headY - 18} Z`} fill={hair} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      <circle cx={0} cy={headY - 138} r={42} fill={hair} stroke="#fff" strokeWidth={14} />
      <circle cx={0} cy={headY - 138} r={42} fill={hair} stroke={INK} strokeWidth={6} />
      <path d={`M -116,${headY - 30} q -16,90 8,150 M 116,${headY - 30} q 16,90 -8,150`} stroke={hair} strokeWidth={30} fill="none" strokeLinecap="round" />
      <BigEyes x={0} y={headY - 8} gap={44} r={40} look={p.look ?? [0, 4]} blink={p.blink ?? 1} mood={p.mood ?? "worried"} />
      <path d={`M 4,${headY + 30} q 12,16 -2,28`} stroke={INK} strokeWidth={7} fill="none" strokeLinecap="round" opacity={0.7} />
      <Mouth x={0} y={headY + 70} mood={p.mood ?? "worried"} w={54} />
      <ellipse cx={-76} cy={headY + 50} rx={21} ry={12} fill="#f2a0a0" opacity={0.45} />
      <ellipse cx={76} cy={headY + 50} rx={21} ry={12} fill="#f2a0a0" opacity={0.45} />
      {(p.sweat ?? 0) > 0.01 && (
        <g fill="#8fd0ff" stroke={INK} strokeWidth={5} opacity={p.sweat}>
          <path d={`M 126,${headY - 64} q -18,28 0,38 q 18,-10 0,-38 z`} />
          <path d={`M -126,${headY - 40} q -15,24 0,32 q 15,-8 0,-32 z`} />
        </g>
      )}
      {arm(aR)}
    </g>
  );
};
const FRAU = { dress: "#b83a4a", apron: "#f2e6cf", hair: "#5b3a22" };
const DRESSES = ["#3a6ea8", "#5d8a3c", "#c97a2d", "#7a4a8a", "#a83a6e", "#2d8a7a"];

// ---------- latar Strasbourg: rumah half-timbered, jalan batu, pasar ----------
const Sky: React.FC<{ id: string; top: string; mid: string; bot: string }> = ({ id, top, mid, bot }) => (
  <g>
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={top} /><stop offset="55%" stopColor={mid} /><stop offset="100%" stopColor={bot} />
      </linearGradient>
      <radialGradient id={id + "v"} cx="50%" cy="42%" r="78%">
        <stop offset="60%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity={0.32} />
      </radialGradient>
    </defs>
    <rect width={VW} height={VH} fill={`url(#${id})`} />
  </g>
);
const Vig: React.FC<{ id: string }> = ({ id }) => <rect width={VW} height={VH} fill={`url(#${id}v)`} pointerEvents="none" />;
const Sun: React.FC<{ x?: number; y?: number; warm?: boolean }> = ({ x = 890, y = 240, warm }) => (
  <g>
    <polygon points={`${x},${y} ${x - 600},${G} ${x + 200},${G}`} fill="#ffe9a8" opacity={0.13} />
    <ellipse cx={x - 200} cy={G} rx={420} ry={42} fill="#ffe9a8" opacity={0.2} />
    <circle cx={x} cy={y} r={145} fill="#ffd94d" opacity={0.2} />
    <circle cx={x} cy={y} r={90} fill={warm ? "#ffb84d" : "#ffd94d"} stroke={INK} strokeWidth={7} />
    <circle cx={x - 28} cy={y - 30} r={18} fill="#fff3b0" opacity={0.85} />
  </g>
);
const Cloud: React.FC<{ x: number; y: number; s?: number; tone?: string }> = ({ x, y, s = 1, tone = "#ffffff" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill={tone} opacity={0.92}>
    <ellipse cx={0} cy={0} rx={118} ry={42} /><ellipse cx={-76} cy={14} rx={78} ry={32} /><ellipse cx={80} cy={14} rx={84} ry={34} />
  </g>
);
// rumah half-timbered ter-anchor di koordinat dunia
const House: React.FC<{ x: number; y?: number; w?: number; h?: number; wall: string; roof: string; f: number }> =
  ({ x, y = G - 120, w = 330, h = 470, wall, roof, f }) => (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-w / 2} y={-h} width={w} height={h} fill={wall} stroke={INK} strokeWidth={7} />
      <polygon points={`${-w / 2 - 34},${-h} 0,${-h - 210} ${w / 2 + 34},${-h}`} fill={roof} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
      <g stroke="#5b4028" strokeWidth={15}>
        <path d={`M ${-w / 2},${-h} L ${w / 2},${-h} M ${-w / 2},${-h * 0.62} L ${w / 2},${-h * 0.62} M ${-w / 2},${-h * 0.3} L ${w / 2},${-h * 0.3}`} />
        <path d={`M ${-w / 2},${-h} L ${-w / 2},0 M 0,${-h} L 0,0 M ${w / 2},${-h} L ${w / 2},0`} />
        <path d={`M ${-w / 2},${-h * 0.3} L 0,${-h * 0.62} M ${w / 2},${-h * 0.3} L 0,${-h * 0.62}`} />
      </g>
      {[-w / 4, w / 4].map((wx) => (
        <g key={wx}>
          <rect x={wx - 42} y={-h * 0.55} width={84} height={104} fill="#ffe9a8" stroke={INK} strokeWidth={6} />
          <path d={`M ${wx},${-h * 0.55} L ${wx},${-h * 0.55 + 104} M ${wx - 42},${-h * 0.55 + 52} L ${wx + 42},${-h * 0.55 + 52}`} stroke={INK} strokeWidth={5} />
          <rect x={wx - 52} y={-h * 0.55 + 104} width={104} height={22} fill="#8a4a2c" stroke={INK} strokeWidth={5} />
          {[-30, 0, 30].map((o) => <circle key={o} cx={wx + o} cy={-h * 0.55 + 100} r={13} fill="#e84d6e" stroke={INK} strokeWidth={4} />)}
        </g>
      ))}
      <rect x={-46} y={-168} width={92} height={168} rx={40} fill="#6e4a2c" stroke={INK} strokeWidth={6} />
      <circle cx={26} cy={-84} r={9} fill="#e8c33d" stroke={INK} strokeWidth={4} />
      <g transform={`translate(${w / 2 - 40} ${-h - 120})`}>
        <path d="M0,0 L0,120" stroke="#5b4028" strokeWidth={10} />
        <path d={`M0,4 q 44,${10 + Math.sin(f / 16) * 7} 86,0 q -42,26 -86,20 Z`} fill="#3a6ea8" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      </g>
    </g>
  );
const Tower: React.FC<{ x: number; y?: number }> = ({ x, y = G - 120 }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-78} y={-760} width={156} height={760} fill="#c9b8a0" stroke={INK} strokeWidth={7} />
    <polygon points="-104,-760 0,-1010 104,-760" fill="#4a5a6e" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    <path d="M0,-1010 L0,-1086 M-26,-1058 L26,-1058" stroke={INK} strokeWidth={10} strokeLinecap="round" />
    <path d="M-40,-660 q 40,-52 80,0 l 0,120 l -80,0 Z" fill="#3a2a3a" stroke={INK} strokeWidth={6} />
    <circle cx={0} cy={-430} r={52} fill="#f7ead0" stroke={INK} strokeWidth={7} />
    <path d="M0,-430 L0,-468 M0,-430 L30,-414" stroke={INK} strokeWidth={8} strokeLinecap="round" />
    <rect x={-52} y={-190} width={104} height={190} rx={50} fill="#6e4a2c" stroke={INK} strokeWidth={6} />
  </g>
);
// jalan batu: batu-batu ter-anchor (tidak bergerak)
const Street: React.FC<{ tone?: string }> = ({ tone = "#9a8a76" }) => (
  <g>
    <rect x={0} y={G - 130} width={VW} height={VH - G + 130} fill={tone} />
    <path d={`M0,${G - 130} L1080,${G - 130} L1080,${G - 62} Q 540,${G - 118} 0,${G - 62} Z`} fill={mix(tone, "#ffffff", 0.16)} />
    {Array.from({ length: 64 }, (_, i) => {
      const row = Math.floor(i / 8), col = i % 8;
      const x = col * 140 + (row % 2) * 66 - 30, y = G - 30 + row * 62;
      return <ellipse key={i} cx={x} cy={y} rx={58} ry={17} fill={mix(tone, i % 3 ? "#000000" : "#ffffff", 0.12)} stroke="#00000033" strokeWidth={4} />;
    })}
  </g>
);
const Tree: React.FC<{ x: number; y?: number; s?: number; f: number; autumn?: boolean }> = ({ x, y = G - 60, s = 1, f, autumn }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0,0 Q -12,-200 4,-360" stroke="#6e4a2c" strokeWidth={42} fill="none" strokeLinecap="round" />
    <path d="M0,-260 Q -100,-340 -168,-330 M2,-320 Q 100,-390 172,-362" stroke="#6e4a2c" strokeWidth={24} fill="none" strokeLinecap="round" />
    <g fill={autumn ? "#d97a2d" : "#4d8a3c"}>
      {[-172, -84, 8, 102, 178].map((cx, i) => (
        <ellipse key={i} cx={cx + Math.sin(f / 30 + i * 2) * 5} cy={-386 - (i % 2) * 40} rx={102} ry={58} opacity={0.94} />
      ))}
    </g>
    <g fill={autumn ? "#e8a33d" : "#5da34a"}>
      {[-128, -24, 78, 156].map((cx, i) => (
        <ellipse key={i} cx={cx + Math.sin(f / 26 + i) * 5} cy={-420 - (i % 2) * 28} rx={74} ry={42} opacity={0.92} />
      ))}
    </g>
  </g>
);
const Stall: React.FC<{ x: number; y?: number; s?: number; awning: string }> = ({ x, y = G - 40, s = 1, awning }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-170} y={-190} width={340} height={190} fill="#a87a4e" stroke={INK} strokeWidth={7} />
    <path d="M-170,-120 L170,-120 M-170,-58 L170,-58" stroke="#7a5a38" strokeWidth={10} />
    {[-120, -40, 40, 120].map((cx, i) => (
      <g key={cx}>
        <circle cx={cx} cy={-212} r={30} fill={["#e84d4d", "#e8a33d", "#7dd87d", "#e84d6e"][i]} stroke={INK} strokeWidth={5} />
        <circle cx={cx + 26} cy={-196} r={24} fill={["#e8a33d", "#e84d4d", "#e8c33d", "#a83a6e"][i]} stroke={INK} strokeWidth={5} />
      </g>
    ))}
    <path d="M-196,-300 L196,-300 L164,-208 L-164,-208 Z" fill={awning} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    {[-120, -40, 40, 120].map((cx) => <path key={cx} d={`M ${cx},-300 L ${cx * 0.84},-208`} stroke="#ffffff88" strokeWidth={22} />)}
    <path d="M-178,-300 L-178,0 M178,-300 L178,0" stroke="#6e4a2c" strokeWidth={16} strokeLinecap="round" />
  </g>
);
const Dust: React.FC<{ f: number; n?: number; leaves?: boolean }> = ({ f, n = 24, leaves }) => (
  <g fill={leaves ? "#e8a33d" : "#fff3d0"}>
    {Array.from({ length: n }, (_, i) => {
      const x = mod(hsh(i * 3 + 1) * 1180 + f * (0.6 + (i % 4) * 0.2), 1180) - 50;
      const y = 320 + mod(hsh(i * 7) * 1120 + f * (leaves ? 1.1 : 0.15) + Math.sin(f / 30 + i) * 24, 1160);
      return leaves
        ? <ellipse key={i} cx={x} cy={y} rx={13} ry={7} opacity={0.75} transform={`rotate(${(f * 3 + i * 40) % 360} ${x} ${y})`} />
        : <circle key={i} cx={x} cy={y} r={2 + (i % 3) * 1.4} opacity={0.16 + (i % 4) * 0.07} />;
    })}
  </g>
);
const City: React.FC<{ f: number; id: string; sunset?: boolean; autumn?: boolean; market?: boolean; chapel?: boolean }> =
  ({ f, id, sunset, autumn, market, chapel }) => (
    <g>
      <Sky id={id} top={sunset ? "#3a4a7d" : "#3f8fd2"} mid={sunset ? "#e87a4d" : "#8fd0f2"} bot={sunset ? "#ffd98a" : "#eaf6ff"} />
      <Sun warm={sunset} x={sunset ? 840 : 890} y={sunset ? 500 : 240} />
      <Cloud x={220} y={230} s={0.88} tone={sunset ? "#ffd9c4" : "#ffffff"} />
      <Cloud x={600} y={140} s={0.6} tone={sunset ? "#ffc4a8" : "#ffffff"} />
      <Tower x={chapel ? 880 : 120} />
      <House x={chapel ? 300 : 430} w={340} h={480} wall="#f2e2c4" roof="#a84a38" f={f} />
      <House x={chapel ? 620 : 790} w={310} h={420} wall="#f7d9b0" roof="#7a4a6e" f={f + 20} />
      <House x={1040} w={280} h={520} wall="#e8d8f0" roof="#4a6e8a" f={f + 40} />
      <Street tone={sunset ? "#8a7260" : "#9a8a76"} />
      <Tree x={70} f={f} s={0.9} autumn={autumn} />
      {market && <Stall x={880} awning="#b83a4a" s={0.92} />}
      {market && <Stall x={150} y={G - 16} awning="#3a6ea8" s={0.72} />}
    </g>
  );
// aula dalam: tiang + jendela lengkung + cahaya jendela bermotif
const Hall: React.FC<{ f: number; id: string }> = ({ f, id }) => (
  <g>
    <Sky id={id} top="#6e4a5e" mid="#a86e5e" bot="#e8c49a" />
    <rect x={0} y={120} width={VW} height={G - 60} fill="#c9a87a" />
    {[180, 540, 900].map((x) => (
      <g key={x}>
        <path d={`M ${x - 110},${G - 140} L ${x - 110},520 Q ${x},330 ${x + 110},520 L ${x + 110},${G - 140} Z`} fill="#ffe9a8" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
        <path d={`M ${x},380 L ${x},${G - 140} M ${x - 110},760 L ${x + 110},760`} stroke={INK} strokeWidth={6} />
        <polygon points={`${x - 90},${G - 140} ${x + 90},${G - 140} ${x + 240},${G + 120} ${x - 240},${G + 120}`} fill="#ffe9a8" opacity={0.2} />
      </g>
    ))}
    {[0, 360, 720, 1080].map((x) => <rect key={x} x={x - 34} y={120} width={68} height={G - 180} fill="#8a6a4a" stroke={INK} strokeWidth={6} />)}
    <rect x={0} y={60} width={VW} height={90} fill="#6e4a2c" stroke={INK} strokeWidth={6} />
    {[-1, 1].map((sd) => (
      <g key={sd} transform={`translate(${540 + sd * 330} 150)`}>
        <path d="M0,0 L0,86" stroke={INK} strokeWidth={7} />
        <circle cx={0} cy={116} r={34} fill="#ffd94d" opacity={0.35} />
        <path d="M-16,128 q 16,-44 32,0 q -16,16 -32,0 Z" fill="#ffb84d" stroke={INK} strokeWidth={5} />
      </g>
    ))}
    <Street tone="#a87a5e" />
  </g>
);
const Sign: React.FC<{ x: number; y: number; text: string; sub?: string; s?: number; big?: boolean }> = ({ x, y, text, sub, s = 1, big }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-14} y={60} width={28} height={200} fill="#7a5a38" stroke={INK} strokeWidth={6} />
    <rect x={-300} y={-100} width={600} height={sub ? 182 : 136} rx={24} fill="#f7ead0" stroke="#fff" strokeWidth={16} />
    <rect x={-300} y={-100} width={600} height={sub ? 182 : 136} rx={24} fill="#f7ead0" stroke={INK} strokeWidth={8} />
    <text x={0} y={sub ? -16 : 26} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={big ? 104 : 66} fill="#3a2a18">{text}</text>
    {sub && <text x={0} y={54} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={800} fontSize={50} fill="#8a5a28">{sub}</text>}
  </g>
);
const Badge: React.FC<{ x: number; y: number; scale: number; children: React.ReactNode }> = ({ x, y, scale, children }) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>{children}</g>
);
const OFFICIAL = { shirt: "#4a3a6e", pants: "#3a2a4e", hat: "none" as const };
const bounds = CUES.map((c) => Math.max(0, c - 6));
const shot = (i: number, render: ShotDef["render"]): ShotDef => ({
  from: i === 0 ? 0 : bounds[i], to: i === CUES.length - 1 ? FILM_FRAMES : bounds[i + 1], render,
});
const crowd = (f: number, n: number, yBase: number, sBase: number, seed = 0) =>
  Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / 4), col = i % 4;
    const x = 150 + col * 260 + (row % 2) * 90 + Math.sin(f / 14 + i * 1.7) * 8;
    return (
      <Dancer key={i} x={x} y={yBase - row * 120} s={sBase - row * 0.09} dress={DRESSES[(i + seed) % DRESSES.length]}
        hair={["#5b3a22", "#2c1c12", "#8a6a3a", "#4a2c1a"][i % 4]} mood={i % 3 === 0 ? "sad" : "worried"}
        blink={blinkAt(f, i * 3 + seed)} dance={f / 4.6 + i * 1.9} sweat={0.75} look={[0, 6]} />
    );
  });

const shots: ShotDef[] = [
  // 1 hook: kartu Strasbourg 1518 + Frau menari lelah, warga menonton seperti
  // tontonan aneh (beat diremehkan visual: menunjuk, belum ikut terseret)
  shot(0, (f) => (
    <g>
      <City f={f} id="s1" market />
      <Sign x={330} y={400} text="Strasbourg, 1518" s={0.92} />
      <Human x={185} y={G + 34} s={0.74} shirt="#3a6ea8" pants="#5b4a3a" hat="straw" mood="surprised" blink={blinkAt(f, 3)} look={[10, 2]} armR={96} elbowR={-8} armL={-18} />
      <Dancer x={890} y={G + 26} s={0.7} facing={-1} dress={DRESSES[2]} mood="surprised" blink={blinkAt(f, 5)} still look={[-10, 2]} />
      <Dancer x={545} y={G + 96} s={1.06} {...FRAU} mood="worried" blink={blinkAt(f, 1)} dance={f / 4.4} sweat={0.9} look={[6, 6]} />
      <Dust f={f} /><Vig id="s1" />
    </g>
  )),
  // 2 Strasbourg 1518: papan + Frau mulai menari (kata kunci "tiba-tiba")
  shot(1, (f) => (
    <g>
      <City f={f} id="s2" market />
      <Sign x={330} y={G - 560} text="STRASBOURG" sub="Juli 1518" s={0.86} />
      <Dancer x={700} y={G + 80} s={0.98} {...FRAU} mood={f < 96 ? "neutral" : "surprised"} blink={blinkAt(f, 2)}
        dance={f < 96 ? undefined : f / 4.4} still={f < 96} sweat={f < 96 ? 0 : 0.7} look={[0, 4]} />
      <Dust f={f} /><Vig id="s2" />
    </g>
  )),
  // 3 tidak ada musik/pesta: ikon nada dicoret, tetap menari
  shot(2, (f) => (
    <g>
      <City f={f} id="s3" />
      <Dancer x={480} y={G + 86} s={1.02} {...FRAU} mood="worried" blink={blinkAt(f, 4)} dance={f / 4.4} sweat={0.9} />
      <Badge x={840} y={G - 700} scale={pop(f, 18)}>
        <circle r={92} fill="#f7ead0" stroke="#fff" strokeWidth={16} />
        <circle r={92} fill="#f7ead0" stroke={INK} strokeWidth={8} />
        <path d="M18,-52 L18,34 M18,-52 q 44,4 40,40" stroke={INK} strokeWidth={13} fill="none" strokeLinecap="round" />
        <ellipse cx={-8} cy={42} rx={27} ry={20} fill={INK} transform="rotate(-18 -8 42)" />
        <path d="M-66,-66 L66,66" stroke="#e84d4d" strokeWidth={20} strokeLinecap="round" />
      </Badge>
      <Dust f={f} /><Vig id="s3" />
    </g>
  )),
  // 4 roboh -> istirahat -> menari lagi
  shot(3, (f) => {
    const col = f < 46 ? ramp(f, 30, 46) : f < 92 ? 1 : 1 - ramp(f, 92, 110);
    return (
      <g>
        <City f={f} id="s4" market />
        <Dancer x={540} y={G + 92} s={1.04} {...FRAU} mood={col > 0.5 ? "sad" : "worried"} blink={blinkAt(f, 6)}
          dance={f / 4.4} collapse={col} sweat={0.95} look={[0, 8]} />
        {col > 0.5 && (
          <g fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fill="#4a6ea8">
            <text x={760} y={G - 430} fontSize={64} opacity={0.9}>Z</text>
            <text x={822} y={G - 510} fontSize={88} opacity={0.75}>Z</text>
          </g>
        )}
        <Dust f={f} /><Vig id="s4" />
      </g>
    );
  }),
  // 5 >30 orang terseret
  shot(4, (f) => (
    <g>
      <City f={f} id="s5" market />
      {crowd(f, 8, G + 96, 0.74)}
      <Badge x={540} y={430} scale={pop(f, 40)}>
        <rect x={-230} y={-86} width={460} height={172} rx={30} fill="#f7ead0" stroke="#fff" strokeWidth={16} />
        <rect x={-230} y={-86} width={460} height={172} rx={30} fill="#f7ead0" stroke={INK} strokeWidth={8} />
        <text x={0} y={44} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={116} fill="#b83a4a">30+</text>
      </Badge>
      <Dust f={f} /><Vig id="s5" />
    </g>
  )),
  // 6 close-up wajah lelah, bukan senang
  shot(5, (f) => (
    <g>
      <City f={f} id="s6" />
      <Dancer x={330} y={G + 110} s={1.18} {...FRAU} mood="sad" blink={blinkAt(f, 7)} dance={f / 4.8} sweat={0.95} look={[0, 8]} />
      <Dancer x={770} y={G + 96} s={1.05} dress={DRESSES[1]} hair="#2c1c12" mood="worried" blink={blinkAt(f, 9)} dance={f / 4.8 + 2.2} sweat={0.9} look={[-6, 8]} />
      <Dust f={f} /><Vig id="s6" />
    </g>
  )),
  // 7 pejabat panik
  shot(6, (f) => (
    <g>
      <City f={f} id="s7" />
      <Human x={360} y={G + 70} s={0.98} {...OFFICIAL} mood="surprised" blink={blinkAt(f, 10)} look={[10, 0]} armL={-128} elbowL={-50} armR={128} elbowR={-50} sweat={0.9} moustache />
      <Human x={730} y={G + 70} s={0.98} shirt="#6e3a2c" pants="#4e2c1e" hat="none" mood="worried" blink={blinkAt(f, 12)} look={[-10, -4]} armR={140} elbowR={-20} sweat={0.85} />
      <Dancer x={545} y={G + 6} s={0.56} {...FRAU} mood="worried" blink={blinkAt(f, 11)} dance={f / 4.4} sweat={0.8} />
      <Dust f={f} /><Vig id="s7" />
    </g>
  )),
  // 8 aula + musisi + penari profesional
  shot(7, (f) => (
    <g>
      <Hall f={f} id="s8" />
      {/* musisi kecapi: alat dipegang, lengan menempel ke alat */}
      <g>
        <Human x={250} y={G + 60} s={0.86} shirt="#3a6ea8" pants="#2c4a6e" hat="none" mood="worried" blink={blinkAt(f, 13)} look={[8, 4]} armL={-64} elbowL={-70} armR={58} elbowR={-96} />
        <g transform={`translate(330 ${G - 330}) rotate(-24)`}>
          <ellipse rx={86} ry={104} fill="#c98d4e" stroke="#fff" strokeWidth={14} />
          <ellipse rx={86} ry={104} fill="#c98d4e" stroke={INK} strokeWidth={7} />
          <circle r={30} fill="#5b4028" stroke={INK} strokeWidth={5} />
          <rect x={-13} y={-252} width={26} height={176} rx={10} fill="#8a5a28" stroke={INK} strokeWidth={6} />
          <path d="M-18,-80 L-18,-238 M0,-86 L0,-244 M18,-80 L18,-238" stroke="#f7ead0" strokeWidth={4} />
        </g>
      </g>
      {/* musisi drum */}
      <g>
        <Human x={850} y={G + 60} s={0.86} shirt="#5d8a3c" pants="#3c5e28" hat="none" mood="worried" blink={blinkAt(f, 15)} look={[-8, 6]}
          armL={-52 + Math.sin(f / 3) * 16} elbowL={-60} armR={52 - Math.sin(f / 3) * 16} elbowR={-60} />
        <g transform={`translate(850 ${G - 210})`}>
          <ellipse cx={0} cy={-52} rx={118} ry={34} fill="#f2e6cf" stroke="#fff" strokeWidth={13} />
          <ellipse cx={0} cy={-52} rx={118} ry={34} fill="#f2e6cf" stroke={INK} strokeWidth={7} />
          <path d="M-118,-52 L-104,86 Q 0,116 104,86 L118,-52 Q 0,-16 -118,-52 Z" fill="#b83a4a" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
          <path d="M-104,-16 L104,52 M104,-16 L-104,52" stroke="#f7ead0" strokeWidth={9} />
        </g>
      </g>
      <Dancer x={545} y={G + 92} s={0.96} {...FRAU} mood="worried" blink={blinkAt(f, 14)} dance={f / 4.2} sweat={0.9} />
      <g fill="#3a2a18" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900}>
        <text x={420} y={G - 760 + Math.sin(f / 10) * 10} fontSize={72} opacity={0.8}>♪</text>
        <text x={650} y={G - 820 + Math.cos(f / 11) * 10} fontSize={88} opacity={0.8}>♫</text>
      </g>
      <Dust f={f} /><Vig id="s8" />
    </g>
  )),
  // 9 logika pejabat: menari terus = penyakit habis (panah turun)
  shot(8, (f) => (
    <g>
      <Hall f={f} id="s9" />
      <Human x={300} y={G + 66} s={0.94} {...OFFICIAL} mood="determined" blink={blinkAt(f, 16)} look={[10, -6]} armR={122} elbowR={-16} moustache />
      <Dancer x={720} y={G + 84} s={0.94} {...FRAU} mood="worried" blink={blinkAt(f, 17)} dance={f / 4.2} sweat={0.9} />
      <Badge x={540} y={470} scale={pop(f, 34)}>
        <circle r={86} fill="#7dd87d" stroke="#fff" strokeWidth={15} />
        <circle r={86} fill="#7dd87d" stroke={INK} strokeWidth={8} />
        <path d="M0,-48 L0,34 M-34,2 L0,42 L34,2" stroke="#fff" strokeWidth={24} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Badge>
      <Dust f={f} /><Vig id="s9" />
    </g>
  )),
  // 10 makin parah: ±400 (impact shake di reveal angka)
  shot(9, (f) => {
    const shake = f > 92 && f < 100 ? Math.sin(f * 2.4) * 7 : 0;
    return (
      <g transform={`translate(${shake} 0)`}>
        <City f={f} id="s10" market />
        {crowd(f, 12, G + 110, 0.72, 2)}
        <Badge x={540} y={420} scale={pop(f, 92)}>
          <rect x={-280} y={-92} width={560} height={184} rx={30} fill="#f7ead0" stroke="#fff" strokeWidth={16} />
          <rect x={-280} y={-92} width={560} height={184} rx={30} fill="#f7ead0" stroke={INK} strokeWidth={8} />
          <text x={0} y={50} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={128} fill="#b83a4a">±400</text>
        </Badge>
        <Dust f={f} n={32} /><Vig id="s10" />
      </g>
    );
  }),
  // 11 sebagian roboh, catatan kematian diperdebatkan (tanda ?)
  shot(10, (f) => (
    <g>
      <City f={f} id="s11" market />
      <Dancer x={300} y={G + 96} s={0.92} dress={DRESSES[3]} hair="#2c1c12" mood="sad" blink={blinkAt(f, 18)} collapse={1} sweat={0.8} />
      <Dancer x={790} y={G + 96} s={0.92} dress={DRESSES[4]} mood="sad" blink={blinkAt(f, 20)} collapse={1} sweat={0.8} />
      <Dancer x={545} y={G + 60} s={0.86} {...FRAU} mood="worried" blink={blinkAt(f, 19)} dance={f / 5} sweat={0.95} />
      <Badge x={540} y={450} scale={pop(f, 96)}>
        <circle r={76} fill="#ffd94d" stroke="#fff" strokeWidth={15} />
        <circle r={76} fill="#ffd94d" stroke={INK} strokeWidth={8} />
        <text x={0} y={40} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={104} fill="#3a2a18">?</text>
      </Badge>
      <Dust f={f} /><Vig id="s11" />
    </g>
  )),
  // 12 awal September mereda: daun gugur, tari melambat lalu berhenti
  shot(11, (f) => {
    const slow = ramp(f, 40, 130);
    return (
      <g>
        <City f={f} id="s12" autumn sunset />
        <Sign x={300} y={G - 560} text="SEPTEMBER" sub="1518" s={0.8} />
        <Dancer x={690} y={G + 84} s={0.98} {...FRAU} mood={slow > 0.7 ? "neutral" : "worried"} blink={blinkAt(f, 21)}
          dance={f / lerp(4.4, 14, slow)} still={slow > 0.92} sweat={0.9 * (1 - slow)} armUp={1 - slow * 0.85} look={[0, 4]} />
        <Dust f={f} n={30} leaves /><Vig id="s12" />
      </g>
    );
  }),
  // 13 kapel Santo Vitus: berdoa
  shot(12, (f) => (
    <g>
      <City f={f} id="s13" chapel autumn />
      <Sign x={330} y={G - 540} text="ST. VITUS" s={0.78} />
      <Dancer x={430} y={G + 92} s={0.94} {...FRAU} mood="sad" blink={blinkAt(f, 22)} pray still look={[0, 8]} />
      <Dancer x={720} y={G + 92} s={0.9} dress={DRESSES[0]} hair="#2c1c12" mood="sad" blink={blinkAt(f, 24)} pray still look={[0, 8]} />
      <Dust f={f} n={26} leaves /><Vig id="s13" />
    </g>
  )),
  // 14 kota berhenti menari: tenang
  shot(13, (f) => (
    <g>
      <City f={f} id="s14" market autumn />
      <Dancer x={430} y={G + 88} s={1.0} {...FRAU} mood="neutral" blink={blinkAt(f, 25)} still look={[6, 0]} />
      <Dancer x={760} y={G + 80} s={0.92} dress={DRESSES[5]} mood="neutral" blink={blinkAt(f, 27)} still look={[-6, 0]} />
      <Human x={180} y={G + 66} s={0.82} {...OFFICIAL} mood="neutral" blink={blinkAt(f, 26)} look={[8, 0]} moustache />
      <Dust f={f} n={20} leaves /><Vig id="s14" />
    </g>
  )),
  // 15 teori psikogenik massal: otak + gelombang pikiran
  shot(14, (f) => (
    <g>
      <City f={f} id="s15" autumn />
      <Dancer x={330} y={G + 88} s={0.98} {...FRAU} mood="worried" blink={blinkAt(f, 28)} still look={[8, -6]} />
      <Dancer x={790} y={G + 88} s={0.94} dress={DRESSES[1]} hair="#2c1c12" mood="worried" blink={blinkAt(f, 30)} still look={[-8, -6]} />
      <Badge x={560} y={560} scale={pop(f, 78)}>
        <path d="M-120,30 q -56,-90 30,-128 q 26,-58 96,-44 q 70,-16 92,44 q 82,34 34,128 q -6,64 -84,58 l -96,0 q -78,4 -72,-58 Z"
          fill="#f2a0b8" stroke="#fff" strokeWidth={16} strokeLinejoin="round" />
        <path d="M-120,30 q -56,-90 30,-128 q 26,-58 96,-44 q 70,-16 92,44 q 82,34 34,128 q -6,64 -84,58 l -96,0 q -78,4 -72,-58 Z"
          fill="#f2a0b8" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
        <path d="M-70,-60 q 40,-34 76,0 M-84,6 q 44,-30 88,4 M30,-104 q 8,80 -6,160 M84,-52 q 40,10 34,54" stroke="#c95e82" strokeWidth={11} fill="none" strokeLinecap="round" />
      </Badge>
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M ${430 + i * 8},${G - 700} Q 560,${G - 790 - i * 46} ${690 - i * 8},${G - 700}`}
          stroke="#8fd0ff" strokeWidth={9} fill="none" strokeLinecap="round" opacity={0.35 + 0.3 * Math.abs(Math.sin(f / 12 + i))} />
      ))}
      <Dust f={f} /><Vig id="s15" />
    </g>
  )),
  // 16 lapar, sakit, takut: mangkuk kosong + awan gelap di atas kota
  shot(15, (f) => (
    <g>
      <City f={f} id="s16" autumn />
      <g transform={`translate(540 330)`}>
        <Cloud x={-160} y={0} s={1.15} tone="#5a5a6e" />
        <Cloud x={170} y={26} s={0.95} tone="#4a4a5e" />
        {[-240, -90, 60, 210].map((x, i) => (
          <path key={x} d={`M ${x},96 l -26,${86 + (i % 2) * 30}`} stroke="#8fd0ff" strokeWidth={10} strokeLinecap="round" opacity={0.75} />
        ))}
      </g>
      <Dancer x={400} y={G + 92} s={0.98} {...FRAU} mood="sad" blink={blinkAt(f, 31)} still look={[0, 8]} />
      {/* mangkuk kosong di tangan (prop menempel tangan kanan bawah) */}
      <g transform={`translate(560 ${G - 240})`}>
        <path d="M-96,0 Q 0,86 96,0 Q 0,30 -96,0 Z" fill="#8a6a4a" stroke="#fff" strokeWidth={13} strokeLinejoin="round" />
        <path d="M-96,0 Q 0,86 96,0 Q 0,30 -96,0 Z" fill="#8a6a4a" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
        <ellipse cx={0} cy={2} rx={96} ry={20} fill="#6e5236" stroke={INK} strokeWidth={6} />
      </g>
      <Dancer x={830} y={G + 88} s={0.9} dress={DRESSES[2]} mood="worried" blink={blinkAt(f, 33)} still sweat={0.7} look={[-6, 4]} />
      <Dust f={f} /><Vig id="s16" />
    </g>
  )),
  // 17 penutup: Frau close-up + ?
  shot(16, (f) => (
    <g>
      <City f={f} id="s17" market sunset autumn />
      <Dancer x={470} y={G + 100} s={1.14} {...FRAU} mood="neutral" blink={blinkAt(f, 34)} still look={[8, -4]} />
      <Badge x={880} y={G - 820} scale={pop(f, 36)}>
        <circle r={70} fill="#ffd94d" stroke="#fff" strokeWidth={15} />
        <circle r={70} fill="#ffd94d" stroke={INK} strokeWidth={8} />
        <text x={0} y={38} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={96} fill="#3a2a18">?</text>
      </Badge>
      <Dust f={f} n={26} leaves /><Vig id="s17" />
    </g>
  )),
];

export const Film: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: "#8fd0f2" }}>
      <Shots f={f} shots={shots} />
      <Captions f={f} words={WORDS} chunks={CHUNKS} />
    </AbsoluteFill>
  );
};
