import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Human, Shots, ShotDef, Captions, blinkAt, ramp, pop, clamp01, lerp, eio, mix, VW, VH, INK } from "./kit";
import { WORDS, CHUNKS, CUES } from "./words";

// Ep07 edukasi kartun: "Ayam Tanpa Kepala" (Mike, Fruita 1945). Tanpa gore:
// Mike = ayam sehat berleher pendek berbulu, tanpa detail luka/darah.
// Kamera DIAM per shot, benda dunia ter-anchor, kaki napak + bayangan kontak.
export const FILM_FRAMES = 2703;
const G = 1470;
const hsh = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mod = (a: number, n: number) => ((a % n) + n) % n;

// ---------- MIKE: ayam Wyandotte sehat, leher pendek, TANPA kepala/luka ----------
const Mike: React.FC<{
  x: number; y: number; s?: number; facing?: 1 | -1; walk?: number; wobble?: number;
  fat?: number; f?: number; sleep?: boolean;
}> = (p) => {
  const s = p.s ?? 1, fc = p.facing ?? 1, f = p.f ?? 0;
  const walking = p.walk !== undefined;
  const w = p.walk ?? 0;
  const bob = walking ? Math.abs(Math.sin(w)) * -12 : Math.sin(f / 20) * 4;
  const tilt = (p.wobble ?? 0) * Math.sin(walking ? w : f / 16);
  const fat = p.fat ?? 0; // 0 kurus .. 1 sangat gemuk
  const bodyRx = 225 + fat * 85, bodyRy = 175 + fat * 55;
  const bodyY = -390 + bob + fat * 26;
  const step = walking ? Math.sin(w) * 62 : 0;
  const lift = (ph: number) => (walking ? Math.max(0, Math.cos(ph)) * 44 : 0);
  const feet: [number, number, number][] = [
    [-58 - step, -lift(w + Math.PI), lift(w + Math.PI)],
    [58 + step, -lift(w), lift(w)],
  ];
  const tone = "#f7f2e4", dark = "#3a3f4a", shade = "#e3d9c2";
  return (
    <g transform={`translate(${p.x} ${p.y}) scale(${s * fc} ${s})`}>
      <ellipse cx={0} cy={8} rx={bodyRx * 0.92} ry={24} fill="#000" opacity={0.24} />
      {/* kaki kuning napak tanah + jari */}
      {feet.map(([fx, fy, lf], k) => {
        const hx = k ? 64 : -64, hy = bodyY + bodyRy - 46;
        const kx = (hx + fx) / 2 + 18 + lf * 0.4, ky = (hy + fy) / 2;
        const d = `M ${hx},${hy} L ${kx},${ky} L ${fx},${fy - 10}`;
        return (
          <g key={k} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={d} stroke="#fff" strokeWidth={34} />
            <path d={d} stroke="#e8a33d" strokeWidth={19} />
            <path d={`M ${fx - 4},${fy - 6} l 56,4 M ${fx - 2},${fy - 6} l 40,-16 M ${fx - 6},${fy - 6} l -30,2`}
              stroke="#fff" strokeWidth={26} />
            <path d={`M ${fx - 4},${fy - 6} l 56,4 M ${fx - 2},${fy - 6} l 40,-16 M ${fx - 6},${fy - 6} l -30,2`}
              stroke="#d98f26" strokeWidth={13} />
          </g>
        );
      })}
      <g transform={`rotate(${tilt} 0 ${bodyY + 60})`}>
        {/* ekor bulu tegak */}
        <g fill={dark} stroke="#fff" strokeWidth={16} strokeLinejoin="round">
          <path d={`M ${-bodyRx + 30},${bodyY - 60} q -120,-150 -70,-260 q 70,90 110,150 Z`} />
          <path d={`M ${-bodyRx + 62},${bodyY - 86} q -70,-170 6,-268 q 46,110 66,190 Z`} />
          <path d={`M ${-bodyRx + 104},${bodyY - 96} q -16,-176 74,-248 q 12,120 -6,196 Z`} />
        </g>
        <g fill={dark} stroke={INK} strokeWidth={6} strokeLinejoin="round">
          <path d={`M ${-bodyRx + 30},${bodyY - 60} q -120,-150 -70,-260 q 70,90 110,150 Z`} />
          <path d={`M ${-bodyRx + 62},${bodyY - 86} q -70,-170 6,-268 q 46,110 66,190 Z`} />
          <path d={`M ${-bodyRx + 104},${bodyY - 96} q -16,-176 74,-248 q 12,120 -6,196 Z`} />
        </g>
        {/* badan oval (makin gemuk antar-shot) */}
        <ellipse cx={0} cy={bodyY} rx={bodyRx} ry={bodyRy} fill={tone} stroke="#fff" strokeWidth={26} />
        <ellipse cx={0} cy={bodyY} rx={bodyRx} ry={bodyRy} fill={tone} stroke={INK} strokeWidth={8} />
        {/* pola sisik Wyandotte */}
        <g fill="none" stroke={dark} strokeWidth={6} opacity={0.5} strokeLinecap="round">
          {[-0.62, -0.3, 0.02, 0.34].map((fx, i) => (
            <path key={i} d={`M ${fx * bodyRx},${bodyY - bodyRy * 0.52} q 40,30 80,0 M ${(fx - 0.08) * bodyRx},${bodyY - bodyRy * 0.08} q 40,30 80,0 M ${fx * bodyRx},${bodyY + bodyRy * 0.38} q 40,30 80,0`} />
          ))}
        </g>
        <ellipse cx={-bodyRx * 0.3} cy={bodyY - bodyRy * 0.52} rx={bodyRx * 0.42} ry={bodyRy * 0.3} fill="#fff" opacity={0.55} />
        {/* leher PENDEK sehat: tunggul bulu membulat tegak, tanpa jambul/jari */}
        <path d={`M ${bodyRx - 150},${bodyY - 40} q -6,-128 44,-172 q 52,-40 104,-6 q 46,32 40,104 q -4,64 -52,92 q -78,34 -136,-18 Z`}
          fill={tone} stroke="#fff" strokeWidth={24} strokeLinejoin="round" />
        <path d={`M ${bodyRx - 150},${bodyY - 40} q -6,-128 44,-172 q 52,-40 104,-6 q 46,32 40,104 q -4,64 -52,92 q -78,34 -136,-18 Z`}
          fill={tone} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
        <g fill="none" stroke={dark} strokeWidth={6} opacity={0.55} strokeLinecap="round">
          <path d={`M ${bodyRx - 118},${bodyY - 150} q 42,30 88,10 q 30,-12 52,-40 M ${bodyRx - 124},${bodyY - 96} q 46,32 96,12`} />
        </g>
        {/* satu jambul telinga kecil di sisi leher */}
        <ellipse cx={bodyRx - 128} cy={bodyY - 176} rx={17} ry={30} fill={tone} stroke={INK} strokeWidth={6} transform={`rotate(-24 ${bodyRx - 128} ${bodyY - 176})`} />
        {/* sayap */}
        <path d={`M ${-bodyRx * 0.42},${bodyY - 78} q ${bodyRx * 0.86},-26 ${bodyRx * 0.94},${bodyRy * 0.4} q ${-bodyRx * 0.34},${bodyRy * 0.52} ${-bodyRx * 0.78},${bodyRy * 0.34} q ${-bodyRx * 0.3},-${bodyRy * 0.44} ${-bodyRx * 0.16},-${bodyRy * 0.74} Z`}
          fill={shade} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
        <path d={`M ${-bodyRx * 0.12},${bodyY - 20} q ${bodyRx * 0.4},8 ${bodyRx * 0.5},${bodyRy * 0.34} M ${-bodyRx * 0.2},${bodyY + 30} q ${bodyRx * 0.38},10 ${bodyRx * 0.48},${bodyRy * 0.3}`}
          stroke={dark} strokeWidth={6} fill="none" opacity={0.55} strokeLinecap="round" />
        {p.sleep && (
          <g fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fill="#bfe6f7">
            <text x={bodyRx + 40} y={bodyY - 270 + Math.sin(f / 22) * 8} fontSize={64}>z</text>
            <text x={bodyRx + 92} y={bodyY - 330 + Math.sin(f / 22 + 1) * 8} fontSize={88}>Z</text>
          </g>
        )}
      </g>
    </g>
  );
};

// ---------- latar bersama ----------
const Sky: React.FC<{ id: string; top: string; mid: string; bot: string }> = ({ id, top, mid, bot }) => (
  <g>
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={top} /><stop offset="55%" stopColor={mid} /><stop offset="100%" stopColor={bot} />
      </linearGradient>
      <radialGradient id={id + "v"} cx="50%" cy="42%" r="78%">
        <stop offset="60%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity={0.34} />
      </radialGradient>
    </defs>
    <rect width={VW} height={VH} fill={`url(#${id})`} />
  </g>
);
const Vig: React.FC<{ id: string }> = ({ id }) => <rect width={VW} height={VH} fill={`url(#${id}v)`} pointerEvents="none" />;
// matahari ter-anchor + kerucut + kolam cahaya (cahaya mengikuti sumbernya, diam)
const Sun: React.FC<{ x?: number; y?: number; warm?: boolean }> = ({ x = 880, y = 250, warm }) => (
  <g>
    <polygon points={`${x},${y} ${x - 580},${G} ${x + 220},${G}`} fill="#ffe9a8" opacity={0.13} />
    <ellipse cx={x - 180} cy={G} rx={420} ry={44} fill="#ffe9a8" opacity={0.2} />
    <circle cx={x} cy={y} r={150} fill="#ffd94d" opacity={0.2} />
    <circle cx={x} cy={y} r={92} fill={warm ? "#ffb84d" : "#ffd94d"} stroke={INK} strokeWidth={7} />
    <circle cx={x - 28} cy={y - 30} r={18} fill="#fff3b0" opacity={0.85} />
  </g>
);
const Cloud: React.FC<{ x: number; y: number; s?: number; tone?: string }> = ({ x, y, s = 1, tone = "#ffffff" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill={tone} opacity={0.92}>
    <ellipse cx={0} cy={0} rx={120} ry={44} /><ellipse cx={-78} cy={14} rx={80} ry={34} /><ellipse cx={82} cy={14} rx={86} ry={36} />
  </g>
);
const Dust: React.FC<{ f: number; n?: number; tone?: string }> = ({ f, n = 26, tone = "#ffe9c4" }) => (
  <g fill={tone}>
    {Array.from({ length: n }, (_, i) => {
      const x = mod(hsh(i * 3 + 1) * 1180 + f * (0.7 + (i % 4) * 0.22), 1180) - 50;
      const y = 300 + mod(hsh(i * 7) * 1150 + Math.sin(f / 34 + i) * 26, 1180);
      return <circle key={i} cx={x} cy={y} r={2 + (i % 3) * 1.4} opacity={0.16 + (i % 4) * 0.07} />;
    })}
  </g>
);
const Grass: React.FC<{ f: number; front?: boolean }> = ({ f, front }) => {
  const rows = front ? [{ y: G + 210, h: 105, n: 22, tone: "#5da84e" }] : [
    { y: G - 60, h: 110, n: 34, tone: "#4d9440" },
    { y: G + 60, h: 150, n: 30, tone: "#5da84e" },
  ];
  return (
    <g strokeLinecap="round" fill="none">
      {rows.map((row, ri) => (
        <g key={ri}>
          {Array.from({ length: row.n }, (_, i) => {
            const x = (i / (row.n - 1)) * 1160 - 40 + (hsh(i * 7 + ri * 31) - 0.5) * 30;
            const sway = Math.sin(f / 20 + i * 0.9 + ri * 2) * 11;
            const h = row.h * (0.8 + hsh(i * 3 + ri) * 0.4);
            return <path key={i} d={`M ${x},${row.y} q ${sway * 0.4},${-h * 0.6} ${sway},${-h} M ${x + 14},${row.y} q ${-sway * 0.3},${-h * 0.5} ${-sway * 0.7},${-h * 0.8}`}
              stroke={row.tone} strokeWidth={front ? 10 : 8} />;
          })}
        </g>
      ))}
    </g>
  );
};
// peternakan Colorado 1945: mesa, lumbung merah, silo, kandang ayam, pagar (semua ter-anchor)
const Farm: React.FC<{ f: number; id: string; sunset?: boolean }> = ({ f, id, sunset }) => (
  <g>
    <Sky id={id} top={sunset ? "#3a4a7d" : "#3f8fd2"} mid={sunset ? "#e87a4d" : "#8fd0f2"} bot={sunset ? "#ffd98a" : "#eaf6ff"} />
    <Sun warm={sunset} x={sunset ? 830 : 880} y={sunset ? 540 : 250} />
    <Cloud x={240} y={230} s={0.9} tone={sunset ? "#ffd9c4" : "#fff"} />
    <Cloud x={600} y={140} s={0.6} tone={sunset ? "#ffc4a8" : "#fff"} />
    {/* mesa Colorado */}
    <path d={`M0,${G - 380} L120,${G - 380} L190,${G - 560} L520,${G - 560} L600,${G - 380} L1080,${G - 380} L1080,${G} L0,${G} Z`}
      fill={sunset ? "#9d5f3a" : "#c97a4e"} opacity={0.8} />
    <path d={`M190,${G - 560} L520,${G - 560} L545,${G - 500} L215,${G - 500} Z`} fill={sunset ? "#b87a4a" : "#e09a62"} opacity={0.9} />
    <path d={`M0,${G - 260} Q 360,${G - 380} 720,${G - 280} Q 940,${G - 340} 1080,${G - 290} L1080,${G} L0,${G} Z`}
      fill={sunset ? "#7d6a38" : "#8ab84e"} opacity={0.85} />
    {/* lumbung merah + silo */}
    <g transform={`translate(196 ${G - 120})`}>
      <rect x={-150} y={-280} width={300} height={280} fill="#b83a30" stroke={INK} strokeWidth={7} />
      <polygon points="-180,-280 0,-410 180,-280" fill="#7d2a24" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
      <rect x={-62} y={-168} width={124} height={168} fill="#8f2f28" stroke="#fff" strokeWidth={9} />
      <path d="M-62,-168 L62,0 M62,-168 L-62,0" stroke="#fff" strokeWidth={9} />
      <rect x={-40} y={-262} width={80} height={64} fill="#ffe9a8" stroke={INK} strokeWidth={6} />
    </g>
    <g transform={`translate(420 ${G - 120})`}>
      <rect x={-52} y={-400} width={104} height={400} fill="#c9cdd6" stroke={INK} strokeWidth={7} />
      <path d="M-58,-400 Q 0,-486 58,-400 Z" fill="#8a8f9c" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
      <path d="M-52,-300 L52,-300 M-52,-200 L52,-200 M-52,-100 L52,-100" stroke="#9aa0ae" strokeWidth={7} />
    </g>
    {/* kandang ayam kecil kanan */}
    <g transform={`translate(906 ${G - 96})`}>
      <rect x={-130} y={-190} width={260} height={190} fill="#e8d9b8" stroke={INK} strokeWidth={7} />
      <polygon points="-158,-190 0,-292 158,-190" fill="#a84a38" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
      <rect x={-44} y={-128} width={88} height={128} fill="#5b4028" stroke={INK} strokeWidth={6} />
      <path d="M-44,0 L-120,64 M44,0 L120,64" stroke="#a87f4e" strokeWidth={16} strokeLinecap="round" />
    </g>
    {/* tanah + pagar */}
    <rect x={0} y={G - 130} width={VW} height={VH - G + 130} fill={sunset ? "#9d7a3a" : "#c9a45e"} />
    <path d={`M0,${G - 130} L1080,${G - 130} L1080,${G - 56} Q 540,${G - 116} 0,${G - 56} Z`} fill={sunset ? "#b08a46" : "#dbb96e"} />
    <g strokeLinecap="round">
      {[60, 290, 520, 750, 980].map((x) => (
        <rect key={x} x={x - 13} y={G - 250} width={26} height={196} rx={6} fill="#8a6a42" stroke={INK} strokeWidth={5} />
      ))}
      <path d={`M30,${G - 218} L1050,${G - 218} M30,${G - 146} L1050,${G - 146}`} stroke="#a87f4e" strokeWidth={17} fill="none" />
    </g>
    <Grass f={f} />
  </g>
);
// panggung pertunjukan keliling: tirai, spanduk, lampu sorot ter-anchor + kerucut ke kolam cahaya
const Stage: React.FC<{ f: number; id: string; banner: string; sub?: string }> = ({ f, id, banner, sub }) => (
  <g>
    <Sky id={id} top="#2a2140" mid="#4a3260" bot="#6e3a5e" />
    <rect x={0} y={180} width={VW} height={G - 180} fill="#5e2438" />
    {Array.from({ length: 9 }, (_, i) => (
      <path key={i} d={`M ${i * 135},180 q 34,${(G - 180) / 2} 0,${G - 180}`} stroke="#471a2c" strokeWidth={34} fill="none" opacity={0.75} />
    ))}
    <rect x={0} y={150} width={VW} height={86} fill="#7d2a44" stroke={INK} strokeWidth={7} />
    {Array.from({ length: 12 }, (_, i) => (
      <circle key={i} cx={52 + i * 90} cy={193} r={17} fill={(f + i * 7) % 28 < 14 ? "#ffe330" : "#e8a33d"} stroke={INK} strokeWidth={5} />
    ))}
    {/* spanduk */}
    <g transform={`translate(540 420)`}>
      <rect x={-430} y={-104} width={860} height={sub ? 218 : 170} rx={30} fill="#f7ead0" stroke="#fff" strokeWidth={18} />
      <rect x={-430} y={-104} width={860} height={sub ? 218 : 170} rx={30} fill="#f7ead0" stroke={INK} strokeWidth={8} />
      <text x={0} y={sub ? -6 : 34} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={86} fill="#8f2f28">{banner}</text>
      {sub && <text x={0} y={72} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={800} fontSize={52} fill="#5b4028">{sub}</text>}
    </g>
    {/* lampu sorot ter-anchor di sudut atas, kerucut mengikuti sumbernya */}
    {[{ x: 96, tx: 400 }, { x: 984, tx: 680 }].map((L, i) => (
      <g key={i}>
        <polygon points={`${L.x},300 ${L.tx - 250},${G} ${L.tx + 250},${G}`} fill="#ffe9a8" opacity={0.16} />
        <ellipse cx={L.tx} cy={G} rx={270} ry={40} fill="#ffe9a8" opacity={0.24} />
        <g transform={`translate(${L.x} 292) rotate(${i ? 24 : -24})`}>
          <rect x={-52} y={-40} width={104} height={80} rx={18} fill="#2c2f36" stroke="#fff" strokeWidth={12} />
          <rect x={-52} y={-40} width={104} height={80} rx={18} fill="#2c2f36" stroke={INK} strokeWidth={6} />
          <circle cx={0} cy={0} r={28} fill="#ffe9a8" stroke={INK} strokeWidth={6} />
        </g>
      </g>
    ))}
    {/* lantai panggung kayu */}
    <rect x={0} y={G - 40} width={VW} height={VH - G + 40} fill="#8a5a34" />
    <path d={`M0,${G - 40} L1080,${G - 40} L1080,${G + 36} Q 540,${G - 6} 0,${G + 36} Z`} fill="#a87444" />
    {[70, 150, 240].map((dy) => <path key={dy} d={`M0,${G + dy} L1080,${G + dy}`} stroke="#6e4626" strokeWidth={9} />)}
  </g>
);
// penonton foreground (kepala + bahu, diam ter-anchor, goyang kecil)
const Crowd: React.FC<{ f: number; y?: number }> = ({ f, y = 1840 }) => (
  <g>
    {Array.from({ length: 7 }, (_, i) => {
      const x = 70 + i * 158, bob = Math.sin(f / 13 + i * 1.7) * 7;
      const skin = ["#f2c49b", "#c98d64", "#8a5a3a", "#f2c49b", "#e8b088", "#a86e46", "#f2c49b"][i];
      const shirt = ["#4d7fa8", "#c94d4d", "#5da84e", "#e8a33d", "#7a5aa8", "#3aa8a0", "#c94d7a"][i];
      return (
        <g key={i} transform={`translate(${x} ${y + bob})`}>
          <path d="M-86,130 q 0,-104 86,-104 q 86,0 86,104 Z" fill={shirt} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
          <circle cx={0} cy={-58} r={64} fill={skin} stroke={INK} strokeWidth={7} />
          <path d={`M-64,-72 q 6,-58 64,-58 q 58,0 64,58 q -64,-30 -128,0 Z`} fill={["#3a2a18", "#1d1626", "#6e4a2c", "#3a2a18", "#8a8a96", "#1d1626", "#6e4a2c"][i]} />
          <circle cx={-24} cy={-52} r={9} fill={INK} /><circle cx={24} cy={-52} r={9} fill={INK} />
          <path d="M-22,-22 Q 0,-4 22,-22" stroke={INK} strokeWidth={7} fill="none" strokeLinecap="round" />
        </g>
      );
    })}
  </g>
);
const Sign: React.FC<{ x: number; y: number; text: string; sub?: string; s?: number; popAt?: number; f?: number }> =
  ({ x, y, text, sub, s = 1, popAt, f = 0 }) => (
    <g transform={`translate(${x} ${y}) scale(${s * (popAt !== undefined ? pop(f, popAt) : 1)})`}>
      <rect x={-14} y={60} width={28} height={200} fill="#7a5a38" stroke={INK} strokeWidth={6} />
      <rect x={-300} y={-104} width={600} height={sub ? 190 : 140} rx={24} fill="#f7ead0" stroke="#fff" strokeWidth={16} />
      <rect x={-300} y={-104} width={600} height={sub ? 190 : 140} rx={24} fill="#f7ead0" stroke={INK} strokeWidth={8} />
      <text x={0} y={sub ? -16 : 26} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={70} fill="#3a2a18">{text}</text>
      {sub && <text x={0} y={56} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={800} fontSize={50} fill="#8a5a28">{sub}</text>}
    </g>
  );
const OLSEN = { shirt: "#c94d3a", pants: "#3a5a8a", hat: "straw" as const };
const bounds = CUES.map((c) => Math.max(0, c - 6));
const shot = (i: number, render: ShotDef["render"]): ShotDef => ({
  from: i === 0 ? 0 : bounds[i], to: i === CUES.length - 1 ? FILM_FRAMES : bounds[i + 1], render,
});

const shots: ShotDef[] = [
  // 1 hook: Mike gede sehat + Olsen kaget + papan 18 BULAN
  shot(0, (f) => (
    <g>
      <Farm f={f} id="s1" />
      <Human x={252} y={G + 56} s={0.92} {...OLSEN} mood="surprised" blink={blinkAt(f, 1)} look={[10, 0]} armL={-120} elbowL={-30} armR={120} elbowR={-30} moustache sweat={0.8} />
      <Mike x={700} y={G + 84} s={1.12} f={f} wobble={3} fat={0.15} />
      <g transform={`translate(540 330) scale(${pop(f, 10)})`}>
        <rect x={-452} y={-104} width={904} height={208} rx={32} fill="#f7ead0" stroke="#fff" strokeWidth={18} />
        <rect x={-452} y={-104} width={904} height={208} rx={32} fill="#f7ead0" stroke={INK} strokeWidth={8} />
        <text x={0} y={-8} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={78} fill="#3a2a18">Fruita, Colorado</text>
        <text x={0} y={72} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={64} fill="#c94d3a">— 1945 —</text>
      </g>
      <g transform={`translate(806 ${G - 800}) rotate(10) scale(${pop(f, 30)})`}>
        <circle r={104} fill="#c94d3a" stroke="#fff" strokeWidth={16} />
        <circle r={104} fill="#c94d3a" stroke={INK} strokeWidth={8} />
        <text x={0} y={-6} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={62} fill="#fff">18</text>
        <text x={0} y={52} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={44} fill="#ffe9a8">BULAN!</text>
      </g>
      <Dust f={f} /><Grass f={f} front /><Vig id="s1" />
    </g>
  )),
  // 2 nama Mike, Fruita Colorado
  shot(1, (f) => (
    <g>
      <Farm f={f} id="s2" />
      <Sign x={330} y={G - 700} text="FRUITA" sub="COLORADO" s={0.9} />
      <Mike x={650} y={G + 84} s={1.14} f={f} wobble={4} fat={0.15} />
      <g transform={`translate(650 ${G - 880}) scale(${pop(f, 24)})`}>
        <rect x={-190} y={-72} width={380} height={144} rx={28} fill="#c94d3a" stroke="#fff" strokeWidth={16} />
        <rect x={-190} y={-72} width={380} height={144} rx={28} fill="#c94d3a" stroke={INK} strokeWidth={8} />
        <text x={0} y={34} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={92} fill="#fff">MIKE</text>
      </g>
      <Dust f={f} /><Grass f={f} front /><Vig id="s2" />
    </g>
  )),
  // 3 10 Sep 1945: Olsen + kapak + tunggul, Mike santai (tanpa adegan potong)
  shot(2, (f) => (
    <g>
      <Farm f={f} id="s3" />
      <Sign x={300} y={G - 760} text="10 SEP" sub="1945" s={0.86} />
      {/* tunggul kayu ter-anchor */}
      <g transform={`translate(620 ${G + 70})`}>
        <ellipse cx={0} cy={6} rx={130} ry={20} fill="#000" opacity={0.22} />
        <path d="M-104,0 L-92,-150 L92,-150 L104,0 Z" fill="#8a6a42" stroke="#fff" strokeWidth={16} strokeLinejoin="round" />
        <path d="M-104,0 L-92,-150 L92,-150 L104,0 Z" fill="#8a6a42" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
        <ellipse cx={0} cy={-150} rx={92} ry={26} fill="#e3c496" stroke={INK} strokeWidth={7} />
        <ellipse cx={0} cy={-150} rx={52} ry={14} fill="none" stroke="#b8935a" strokeWidth={6} />
      </g>
      <Mike x={920} y={G + 96} s={0.82} facing={-1} f={f} wobble={3} fat={0.12} />
      <Human x={330} y={G + 70} s={1.0} {...OLSEN} mood="determined" blink={blinkAt(f, 3)} look={[10, 6]} armR={128} elbowR={-52} armL={-30} moustache />
      {/* kapak di tangan kanan terangkat (prop nempel tangan) */}
      <g transform={`translate(528 ${G - 560}) rotate(${18 + Math.sin(f / 18) * 5})`}>
        <rect x={-13} y={-190} width={26} height={300} rx={12} fill="#a87f4e" stroke={INK} strokeWidth={6} />
        <path d="M10,-196 q 110,-26 128,44 q -62,44 -128,26 Z" fill="#9aa0ae" stroke="#fff" strokeWidth={14} strokeLinejoin="round" />
        <path d="M10,-196 q 110,-26 128,44 q -62,44 -128,26 Z" fill="#9aa0ae" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
      </g>
      <Dust f={f} /><Grass f={f} front /><Vig id="s3" />
    </g>
  )),
  // 4 kapak meleset: kapak nancap di tunggul, Mike jalan pergi sehat, Olsen kaget
  shot(3, (f) => {
    const mx = lerp(560, 830, eio(ramp(f, 6, 120)));
    return (
      <g>
        <Farm f={f} id="s4" />
        <g transform={`translate(430 ${G + 76})`}>
          <ellipse cx={0} cy={6} rx={140} ry={20} fill="#000" opacity={0.22} />
          <path d="M-112,0 L-98,-162 L98,-162 L112,0 Z" fill="#8a6a42" stroke="#fff" strokeWidth={16} strokeLinejoin="round" />
          <path d="M-112,0 L-98,-162 L98,-162 L112,0 Z" fill="#8a6a42" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
          <ellipse cx={0} cy={-162} rx={98} ry={28} fill="#e3c496" stroke={INK} strokeWidth={7} />
          {/* kapak nancap miring di tunggul (diam ter-anchor) */}
          <g transform={`translate(-16 -168) rotate(-38)`}>
            <rect x={-12} y={-250} width={24} height={270} rx={11} fill="#a87f4e" stroke={INK} strokeWidth={6} />
            <path d="M8,-256 q 104,-24 120,42 q -58,40 -120,24 Z" fill="#9aa0ae" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
          </g>
          <g stroke="#ffd94d" strokeWidth={9} strokeLinecap="round">
            <path d="M-150,-250 l-40,-40 M0,-290 l0,-58 M140,-250 l40,-40" />
          </g>
        </g>
        <Human x={216} y={G + 66} s={0.94} {...OLSEN} mood="surprised" blink={blinkAt(f, 5)} look={[10, 2]} armL={-128} elbowL={-24} armR={128} elbowR={-24} moustache sweat={0.95} />
        <Mike x={mx} y={G + 96} s={0.94} walk={f / 4.2} wobble={7} fat={0.14} f={f} />
        <Dust f={f} n={34} /><Grass f={f} front /><Vig id="s4" />
      </g>
    );
  }),
  // 5 batang otak selamat: kartu diagram lucu (abstrak, bukan gore)
  shot(4, (f) => (
    <g>
      <Farm f={f} id="s5" />
      <Mike x={340} y={G + 84} s={1.05} f={f} wobble={4} fat={0.16} />
      <g transform={`translate(760 ${G - 640}) scale(${pop(f, 14)})`}>
        <rect x={-250} y={-300} width={500} height={600} rx={36} fill="#f7ead0" stroke="#fff" strokeWidth={18} />
        <rect x={-250} y={-300} width={500} height={600} rx={36} fill="#f7ead0" stroke={INK} strokeWidth={8} />
        {/* otak kartun + batang otak menyala */}
        <g fill="#f2a0b8" stroke={INK} strokeWidth={7}>
          <ellipse cx={-72} cy={-150} rx={104} ry={88} /><ellipse cx={72} cy={-150} rx={104} ry={88} />
          <ellipse cx={0} cy={-196} rx={96} ry={72} />
        </g>
        <path d="M-120,-170 q 40,-34 80,0 M20,-206 q 40,-30 78,2 M-96,-110 q 36,26 74,0" stroke="#c96a86" strokeWidth={8} fill="none" strokeLinecap="round" />
        <rect x={-34} y={-84} width={68} height={170} rx={32} fill="#ffd94d" stroke={INK} strokeWidth={7} />
        <circle cx={0} cy={10} r={58 + Math.sin(f / 7) * 10} fill="#ffe9a8" opacity={0.55} />
        <path d="M0,86 L0,196 M0,140 q -70,20 -96,74 M0,140 q 70,20 96,74" stroke="#e8a33d" strokeWidth={13} fill="none" strokeLinecap="round" />
        <text x={0} y={272} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={56} fill="#3a2a18">BATANG OTAK</text>
      </g>
      <Dust f={f} /><Grass f={f} front /><Vig id="s5" />
    </g>
  )),
  // 6 napas + jantung + refleks: ikon mengelilingi Mike
  shot(5, (f) => {
    const beat = 1 + Math.max(0, Math.sin(f / 6)) * 0.16;
    return (
      <g>
        <Farm f={f} id="s6" />
        <Mike x={540} y={G + 90} s={1.16} f={f} wobble={4} fat={0.18} />
        {/* napas: hembusan angin */}
        <g transform={`translate(196 ${G - 700}) scale(${pop(f, 16)})`} stroke="#8fd0ff" strokeWidth={15} fill="none" strokeLinecap="round">
          <path d="M-90,-40 q 90,-46 160,0 q 40,26 -6,44 M-100,36 q 110,-40 190,4 q 44,24 -2,44" />
        </g>
        {/* jantung berdetak */}
        <g transform={`translate(884 ${G - 720}) scale(${pop(f, 44) * beat})`}>
          <path d="M0,86 C -130,0 -104,-118 -40,-118 C -12,-118 0,-96 0,-80 C 0,-96 12,-118 40,-118 C 104,-118 130,0 0,86 Z"
            fill="#e84d6e" stroke="#fff" strokeWidth={16} strokeLinejoin="round" />
          <path d="M0,86 C -130,0 -104,-118 -40,-118 C -12,-118 0,-96 0,-80 C 0,-96 12,-118 40,-118 C 104,-118 130,0 0,86 Z"
            fill="#e84d6e" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
          <path d="M-72,-28 L-30,-28 L-12,-62 L12,6 L28,-28 L72,-28" stroke="#fff" strokeWidth={11} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        {/* refleks: petir */}
        <g transform={`translate(880 ${G - 330}) scale(${pop(f, 78)})`}>
          <polygon points="26,-110 -58,26 -6,26 -30,116 66,-34 10,-34" fill="#ffe330" stroke="#fff" strokeWidth={14} strokeLinejoin="round" />
          <polygon points="26,-110 -58,26 -6,26 -30,116 66,-34 10,-34" fill="#ffe330" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
        </g>
        <Dust f={f} /><Grass f={f} front /><Vig id="s6" />
      </g>
    );
  }),
  // 7 bangkit, sempoyongan, menolak mati
  shot(6, (f) => {
    const mx = lerp(300, 740, eio(ramp(f, 4, 118)));
    return (
      <g>
        <Farm f={f} id="s7" />
        <Human x={196} y={G + 60} s={0.9} {...OLSEN} mood="happy" blink={blinkAt(f, 7)} look={[10, 0]} armL={-140} elbowL={-18} armR={140} elbowR={-18} moustache />
        <Mike x={mx} y={G + 96} s={1.05} walk={f / 3.9} wobble={9} fat={0.2} f={f} />
        <g transform={`translate(540 ${G - 900}) scale(${pop(f, 62)})`}>
          <rect x={-320} y={-76} width={640} height={152} rx={30} fill="#5da84e" stroke="#fff" strokeWidth={16} />
          <rect x={-320} y={-76} width={640} height={152} rx={30} fill="#5da84e" stroke={INK} strokeWidth={8} />
          <text x={0} y={32} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={76} fill="#fff">MENOLAK MATI!</text>
        </g>
        <Dust f={f} n={36} /><Grass f={f} front /><Vig id="s7" />
      </g>
    );
  }),
  // 8 pipet makan/minum: Olsen memberi pipet ke leher Mike
  shot(7, (f) => (
    <g>
      <Farm f={f} id="s8" />
      <Human x={982} y={G + 52} s={0.74} facing={-1} shirt="#7a5aa8" pants="#4a4a52" hat="none" mood="smug" blink={blinkAt(f, 31)} look={[-10, 4]} armL={-96} elbowL={-16} armR={36} elbowR={-96} skin="#c98d64" />
      <g transform={`translate(902 ${G - 700 + Math.sin(f / 6) * 7}) scale(${pop(f, 36)})`}>
        <ellipse rx={104} ry={66} fill="#fff" stroke={INK} strokeWidth={7} />
        <polygon points="-30,52 -74,104 22,58" fill="#fff" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <text x={0} y={24} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={62} fill="#7a5aa8">HA?!</text>
      </g>
      <Mike x={700} y={G + 90} s={1.08} facing={-1} f={f} wobble={3} fat={0.24} />
      <Human x={330} y={G + 70} s={1.0} {...OLSEN} mood="happy" blink={blinkAt(f, 9)} look={[10, 4]} armR={86} elbowR={-24} armL={-26} elbowL={-34} moustache />
      {/* pipet dari tangan Olsen ke ujung leher Mike + tetes */}
      <g>
        <path d={`M 548,${G - 430} L 512,${G - 700}`} stroke="#fff" strokeWidth={30} strokeLinecap="round" />
        <path d={`M 548,${G - 430} L 512,${G - 700}`} stroke="#8fd0ff" strokeWidth={17} strokeLinecap="round" />
        <ellipse cx={508} cy={G - 724} rx={34} ry={48} fill="#c94d3a" stroke={INK} strokeWidth={7} />
        {[0, 1, 2].map((i) => {
          const dy = mod(f * 5 + i * 46, 138);
          return <circle key={i} cx={540 - dy * 0.13} cy={G - 660 + dy} r={10} fill="#5db8e8" opacity={0.9 - dy / 200} />;
        })}
        {/* mangkuk biji di tangan kiri / tanah */}
        <g transform={`translate(190 ${G + 96})`}>
          <path d="M-110,-44 L110,-44 Q 92,34 0,40 Q -92,34 -110,-44 Z" fill="#4d7fa8" stroke="#fff" strokeWidth={14} strokeLinejoin="round" />
          <path d="M-110,-44 L110,-44 Q 92,34 0,40 Q -92,34 -110,-44 Z" fill="#4d7fa8" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
          <ellipse cx={0} cy={-48} rx={104} ry={22} fill="#e8bc4e" stroke={INK} strokeWidth={6} />
        </g>
      </g>
      <Dust f={f} /><Grass f={f} front /><Vig id="s8" />
    </g>
  )),
  // 9 kabar menyebar ke seluruh Amerika: peta + titik gelombang + radio
  shot(8, (f) => (
    <g>
      <Sky id="s9" top="#2a4a7d" mid="#3f8fd2" bot="#8fd0f2" />
      <Sun x={150} y={220} />
      <Cloud x={760} y={200} s={0.8} /><Cloud x={420} y={120} s={0.55} />
      {/* peta Amerika abstrak ter-anchor */}
      <g transform={`translate(540 760)`}>
        <path d="M-420,-190 L-250,-250 L40,-230 L300,-280 L430,-150 L380,30 L300,60 L330,220 L210,300 L120,180 L-40,240 L-190,140 L-330,190 L-400,40 Z"
          fill="#5da84e" stroke="#fff" strokeWidth={20} strokeLinejoin="round" />
        <path d="M-420,-190 L-250,-250 L40,-230 L300,-280 L430,-150 L380,30 L300,60 L330,220 L210,300 L120,180 L-40,240 L-190,140 L-330,190 L-400,40 Z"
          fill="#5da84e" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
        {/* gelombang kabar dari Colorado */}
        {[0, 1, 2].map((i) => {
          const r = mod(f * 4.4 + i * 120, 360);
          return <circle key={i} cx={-150} cy={-30} r={r} fill="none" stroke="#ffe330" strokeWidth={9} opacity={Math.max(0, 0.85 - r / 420)} />;
        })}
        <circle cx={-150} cy={-30} r={22} fill="#e84d4d" stroke="#fff" strokeWidth={8} />
        {[[180, -140], [300, 40], [60, 140], [-300, 90], [240, 210]].map(([cx, cy], i) => (
          <g key={i} transform={`translate(${cx} ${cy}) scale(${pop(f, 26 + i * 18)})`}>
            <polygon points="0,-44 12,-14 44,-14 18,6 28,40 0,18 -28,40 -18,6 -44,-14 -12,-14" fill="#ffe330" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          </g>
        ))}
      </g>
      <rect x={0} y={G - 60} width={VW} height={VH - G + 60} fill="#c9a45e" />
      <Mike x={360} y={G + 110} s={0.9} f={f} wobble={5} fat={0.28} />
      <Human x={790} y={G + 96} s={0.86} facing={-1} shirt="#4d7fa8" pants="#5b4a6e" hat="none" mood="surprised" blink={blinkAt(f, 11)} look={[-10, -4]} armL={-124} elbowL={-26} />
      <Dust f={f} /><Vig id="s9" />
    </g>
  )),
  // 10 tur pertunjukan kota ke kota: panggung + spanduk + penonton
  shot(9, (f) => (
    <g>
      <Stage f={f} id="s10" banner="MIKE" sub="AYAM AJAIB • TUR AMERIKA" />
      <Mike x={540} y={G + 66} s={1.12} walk={f / 5} wobble={6} fat={0.36} f={f} />
      <Human x={196} y={G + 60} s={0.84} {...OLSEN} mood="happy" blink={blinkAt(f, 13)} look={[10, 0]} armR={132} elbowR={-20} moustache />
      <Dust f={f} tone="#ffe9a8" /><Crowd f={f} /><Vig id="s10" />
    </g>
  )),
  // 11 majalah Time & Life
  shot(10, (f) => (
    <g>
      <Stage f={f} id="s11" banner="BINTANG MAJALAH" />
      <Mike x={540} y={G + 76} s={1.02} f={f} wobble={4} fat={0.42} />
      {[{ x: 238, t: "TIME", c: "#c92a2a", at: 16 }, { x: 842, t: "LIFE", c: "#2a4a8a", at: 40 }].map((m, i) => (
        <g key={m.t} transform={`translate(${m.x} ${G - 560}) rotate(${i ? 7 : -7}) scale(${pop(f, m.at)})`}>
          <rect x={-152} y={-216} width={304} height={432} rx={18} fill="#fff" stroke="#fff" strokeWidth={16} />
          <rect x={-152} y={-216} width={304} height={432} rx={18} fill="#fff" stroke={INK} strokeWidth={8} />
          <rect x={-152} y={-216} width={304} height={104} fill={m.c} />
          <text x={0} y={-140} textAnchor="middle" fontFamily="Georgia, serif" fontWeight={900} fontSize={76} fill="#fff">{m.t}</text>
          <ellipse cx={0} cy={44} rx={96} ry={78} fill="#f7f2e4" stroke={INK} strokeWidth={6} />
          <path d="M62,-6 q 22,-58 54,-64 q 26,8 20,52 q -4,34 -34,44 Z" fill="#f7f2e4" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          <path d="M-70,168 L70,168 M-70,196 L40,196" stroke="#9aa0ae" strokeWidth={11} strokeLinecap="round" />
        </g>
      ))}
      {/* kilat kamera */}
      {f % 44 < 5 && (
        <g transform={`translate(920 ${G - 880})`} fill="#fff" opacity={0.95}>
          <polygon points="0,-90 18,-24 86,-40 30,6 72,52 12,30 0,96 -16,28 -78,50 -32,2 -88,-38 -20,-24" />
        </g>
      )}
      <Dust f={f} tone="#ffe9a8" /><Crowd f={f} /><Vig id="s11" />
    </g>
  )),
  // 12 rekor dunia: trofi + medali
  shot(11, (f) => (
    <g>
      <Stage f={f} id="s12" banner="REKOR DUNIA!" sub="ayam tanpa kepala terlama" />
      <Mike x={430} y={G + 72} s={1.1} f={f} wobble={4} fat={0.5} />
      {/* medali di leher Mike */}
      <g transform={`translate(688 ${G - 470})`}>
        <path d="M-40,-120 L0,-16 L40,-120" stroke="#c92a2a" strokeWidth={26} fill="none" />
        <circle cx={0} cy={30} r={56} fill="#ffd94d" stroke="#fff" strokeWidth={14} />
        <circle cx={0} cy={30} r={56} fill="#ffd94d" stroke={INK} strokeWidth={7} />
        <polygon points="0,-6 11,20 40,20 17,38 26,66 0,48 -26,66 -17,38 -40,20 -11,20" fill="#e8a33d" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      </g>
      {/* trofi ter-anchor di meja */}
      <g transform={`translate(876 ${G + 66}) scale(${pop(f, 30)})`}>
        <rect x={-110} y={-70} width={220} height={70} rx={12} fill="#5b4028" stroke={INK} strokeWidth={7} />
        <path d="M-84,-330 L84,-330 L72,-190 Q 60,-110 0,-104 Q -60,-110 -72,-190 Z" fill="#ffd94d" stroke="#fff" strokeWidth={16} strokeLinejoin="round" />
        <path d="M-84,-330 L84,-330 L72,-190 Q 60,-110 0,-104 Q -60,-110 -72,-190 Z" fill="#ffd94d" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
        <path d="M-84,-300 q -84,10 -62,84 q 16,54 84,44 M84,-300 q 84,10 62,84 q -16,54 -84,44" fill="none" stroke="#e8a33d" strokeWidth={20} />
        <rect x={-20} y={-104} width={40} height={40} fill="#e8a33d" stroke={INK} strokeWidth={6} />
        <polygon points="0,-292 14,-254 54,-254 22,-230 34,-192 0,-214 -34,-192 -22,-230 -54,-254 -14,-254" fill="#fff3b0" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      </g>
      <Dust f={f} tone="#ffe9a8" /><Crowd f={f} /><Vig id="s12" />
    </g>
  )),
  // 13 makin gemuk 1 kg -> 4 kg: timbangan
  shot(12, (f) => {
    const k = eio(ramp(f, 18, 118));
    const kg = lerp(1, 4, k);
    return (
      <g>
        <Farm f={f} id="s13" />
        {/* timbangan besar ter-anchor */}
        <g transform={`translate(540 ${G + 120})`}>
          <ellipse cx={0} cy={8} rx={330} ry={26} fill="#000" opacity={0.22} />
          <rect x={-300} y={-64} width={600} height={72} rx={26} fill="#4d7fa8" stroke="#fff" strokeWidth={16} />
          <rect x={-300} y={-64} width={600} height={72} rx={26} fill="#4d7fa8" stroke={INK} strokeWidth={8} />
          <circle cx={0} cy={-28} r={30} fill="#f7ead0" stroke={INK} strokeWidth={6} />
          <path d={`M0,-28 L ${Math.sin(lerp(-0.9, 0.9, k)) * 22},${-28 - Math.cos(lerp(-0.9, 0.9, k)) * 22}`} stroke="#c92a2a" strokeWidth={8} strokeLinecap="round" />
        </g>
        <Mike x={540} y={G + 56} s={1.06} f={f} wobble={3} fat={lerp(0.2, 1, k)} />
        <g transform={`translate(540 ${G - 900})`}>
          <rect x={-330} y={-84} width={660} height={168} rx={32} fill="#f7ead0" stroke="#fff" strokeWidth={16} />
          <rect x={-330} y={-84} width={660} height={168} rx={32} fill="#f7ead0" stroke={INK} strokeWidth={8} />
          <text x={0} y={40} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={88} fill="#3a2a18">
            {`±1 kg  →  ±${kg.toFixed(0)} kg`}
          </text>
        </g>
        <Human x={176} y={G + 66} s={0.86} {...OLSEN} mood="surprised" blink={blinkAt(f, 15)} look={[10, 2]} armR={104} elbowR={-40} moustache />
        <Dust f={f} /><Grass f={f} front /><Vig id="s13" />
      </g>
    );
  }),
  // 14 Maret 1947 Phoenix malam: Mike tidur di bantal, Olsen sedih (hormat, tanpa grafis)
  shot(13, (f) => (
    <g>
      <Sky id="s14" top="#141c3a" mid="#24305e" bot="#3a4a7d" />
      <circle cx={880} cy={250} r={140} fill="#f7ead0" opacity={0.18} />
      <circle cx={880} cy={250} r={84} fill="#f7ead0" stroke={INK} strokeWidth={7} />
      <circle cx={848} cy={226} r={16} fill="#e3d9c2" /><circle cx={908} cy={282} r={12} fill="#e3d9c2" />
      {Array.from({ length: 40 }, (_, i) => (
        <circle key={i} cx={hsh(i * 3) * 1080} cy={hsh(i * 7) * 760 + 60} r={2.6 + (i % 3)} fill="#fff" opacity={0.35 + (i % 4) * 0.14} />
      ))}
      <polygon points={`880,250 300,${G} 1060,${G}`} fill="#bfe6f7" opacity={0.1} />
      <ellipse cx={680} cy={G} rx={400} ry={42} fill="#bfe6f7" opacity={0.14} />
      {/* mesa + kaktus Phoenix */}
      <path d={`M0,${G - 300} L160,${G - 300} L230,${G - 470} L560,${G - 470} L640,${G - 300} L1080,${G - 300} L1080,${G} L0,${G} Z`} fill="#3a3260" opacity={0.9} />
      <g transform={`translate(130 ${G - 60})`} stroke="#2e7d4e" strokeLinecap="round" fill="none">
        <path d="M0,0 L0,-300" strokeWidth={54} />
        <path d="M0,-190 q -84,0 -84,-84 M0,-240 q 84,0 84,-84" strokeWidth={40} />
      </g>
      <Sign x={300} y={G - 720} text="PHOENIX" sub="MARET 1947" s={0.84} />
      <rect x={0} y={G - 80} width={VW} height={VH - G + 80} fill="#4a3a5e" />
      {/* bantal tidur */}
      <g transform={`translate(680 ${G + 96})`}>
        <ellipse cx={0} cy={10} rx={320} ry={28} fill="#000" opacity={0.28} />
        <rect x={-310} y={-78} width={620} height={92} rx={46} fill="#7a5aa8" stroke="#fff" strokeWidth={16} />
        <rect x={-310} y={-78} width={620} height={92} rx={46} fill="#7a5aa8" stroke={INK} strokeWidth={8} />
        <path d="M-240,-32 L240,-32" stroke="#5e4486" strokeWidth={10} strokeLinecap="round" strokeDasharray="4 26" />
      </g>
      <Mike x={680} y={G + 30} s={1.04} f={f} wobble={0} fat={0.95} sleep />
      <Human x={246} y={G + 76} s={0.92} {...OLSEN} mood="sad" blink={blinkAt(f, 17)} look={[8, 10]} armL={-30} armR={30} elbowL={-10} elbowR={-10} moustache />
      <Dust f={f} tone="#bfe6f7" /><Vig id="s14" />
    </g>
  )),
  // 15 alat tertinggal di tempat pertunjukan: panggung kosong + alat di meja
  shot(14, (f) => (
    <g>
      <Stage f={f} id="s15" banner="PERTUNJUKAN USAI" />
      {/* meja + alat suntik/pipet tertinggal, disorot lampu */}
      <g transform={`translate(540 ${G + 80})`}>
        <ellipse cx={0} cy={8} rx={300} ry={26} fill="#000" opacity={0.25} />
        <rect x={-280} y={-190} width={560} height={44} rx={14} fill="#6e4626" stroke="#fff" strokeWidth={14} />
        <rect x={-280} y={-190} width={560} height={44} rx={14} fill="#6e4626" stroke={INK} strokeWidth={7} />
        <rect x={-240} y={-146} width={36} height={146} fill="#5b3a20" stroke={INK} strokeWidth={6} />
        <rect x={204} y={-146} width={36} height={146} fill="#5b3a20" stroke={INK} strokeWidth={6} />
        {/* alat: tabung + pendorong + ujung pipet */}
        <g transform={`translate(-40 -268) rotate(-14) scale(${pop(f, 20)})`}>
          <rect x={-190} y={-40} width={330} height={80} rx={34} fill="#bfe6f7" stroke="#fff" strokeWidth={14} />
          <rect x={-190} y={-40} width={330} height={80} rx={34} fill="#bfe6f7" stroke={INK} strokeWidth={7} />
          <rect x={-190} y={-40} width={120} height={80} rx={34} fill="#5db8e8" opacity={0.8} />
          <path d="M-120,-40 L-120,40 M-50,-40 L-50,40 M20,-40 L20,40 M90,-40 L90,40" stroke="#3a7ca8" strokeWidth={7} />
          <rect x={140} y={-14} width={120} height={28} fill="#9aa0ae" stroke={INK} strokeWidth={6} />
          <rect x={252} y={-52} width={30} height={104} rx={12} fill="#c94d3a" stroke={INK} strokeWidth={6} />
          <path d="M-190,0 L-300,0" stroke="#8fd0ff" strokeWidth={17} strokeLinecap="round" />
        </g>
      </g>
      <Human x={196} y={G + 66} s={0.86} {...OLSEN} mood="worried" blink={blinkAt(f, 19)} look={[10, 6]} armR={96} elbowR={-70} moustache sweat={0.9} />
      <Dust f={f} tone="#ffe9a8" /><Vig id="s15" />
    </g>
  )),
  // 16 Mike mati 18 bulan kemudian: senja, kandang kosong + bunga (hormat)
  shot(15, (f) => (
    <g>
      <Farm f={f} id="s16" sunset />
      <Human x={360} y={G + 70} s={0.98} {...OLSEN} mood="sad" blink={blinkAt(f, 21)} look={[6, 12]} armL={-28} armR={28} elbowL={-12} elbowR={-12} moustache />
      {/* gundukan bunga + papan nama MIKE */}
      <g transform={`translate(760 ${G + 96})`}>
        <ellipse cx={0} cy={8} rx={240} ry={24} fill="#000" opacity={0.24} />
        <path d="M-220,0 Q 0,-120 220,0 Z" fill="#6e8a4e" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
        {Array.from({ length: 14 }, (_, i) => {
          const x = -180 + i * 28, y = -34 - Math.sin((i / 13) * Math.PI) * 52;
          return (
            <g key={i} transform={`translate(${x} ${y})`}>
              <path d="M0,0 L0,26" stroke="#3a7d3a" strokeWidth={7} strokeLinecap="round" />
              {[0, 72, 144, 216, 288].map((a) => (
                <ellipse key={a} cx={Math.cos(a * Math.PI / 180) * 15} cy={Math.sin(a * Math.PI / 180) * 15} rx={13} ry={9}
                  fill={["#f28ab8", "#ffe330", "#fff", "#c94d7a"][i % 4]} stroke={INK} strokeWidth={4}
                  transform={`rotate(${a} ${Math.cos(a * Math.PI / 180) * 15} ${Math.sin(a * Math.PI / 180) * 15})`} />
              ))}
              <circle r={8} fill="#e8a33d" stroke={INK} strokeWidth={4} />
            </g>
          );
        })}
      </g>
      <Sign x={760} y={G - 560} text="MIKE" sub="1945 – 1947" s={0.88} popAt={26} f={f} />
      <Dust f={f} /><Grass f={f} front /><Vig id="s16" />
    </g>
  )),
  // 17 festival tahunan Fruita masa kini: bunting, kerumunan, Mike maskot gemuk
  shot(16, (f) => (
    <g>
      <Sky id="s17" top="#3f8fd2" mid="#8fd0f2" bot="#eaf6ff" />
      <Sun x={150} y={230} />
      <Cloud x={820} y={190} s={0.85} /><Cloud x={480} y={110} s={0.55} />
      <path d={`M0,${G - 340} L140,${G - 340} L210,${G - 510} L540,${G - 510} L620,${G - 340} L1080,${G - 340} L1080,${G} L0,${G} Z`} fill="#c97a4e" opacity={0.75} />
      <rect x={0} y={G - 160} width={VW} height={VH - G + 160} fill="#7ab84e" />
      <path d={`M0,${G - 160} L1080,${G - 160} L1080,${G - 84} Q 540,${G - 144} 0,${G - 84} Z`} fill="#8fca62" />
      {/* tenda festival ter-anchor */}
      {[{ x: 150, c: "#c94d3a" }, { x: 930, c: "#4d7fa8" }].map((t) => (
        <g key={t.x} transform={`translate(${t.x} ${G - 120})`}>
          <rect x={-130} y={-190} width={260} height={190} fill="#f7ead0" stroke={INK} strokeWidth={7} />
          <polygon points="-160,-190 0,-330 160,-190" fill={t.c} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
          <path d="M0,-330 L0,-392" stroke={INK} strokeWidth={8} strokeLinecap="round" />
          <polygon points="0,-392 66,-372 0,-350" fill="#ffe330" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <rect x={-52} y={-128} width={104} height={128} fill="#5b4028" stroke={INK} strokeWidth={6} />
        </g>
      ))}
      {/* spanduk festival + bunting */}
      <g transform={`translate(540 400)`}>
        <rect x={-460} y={-110} width={920} height={230} rx={32} fill="#c94d3a" stroke="#fff" strokeWidth={18} />
        <rect x={-460} y={-110} width={920} height={230} rx={32} fill="#c94d3a" stroke={INK} strokeWidth={8} />
        <text x={0} y={-8} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={84} fill="#fff">FESTIVAL MIKE</text>
        <text x={0} y={76} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={800} fontSize={54} fill="#ffe9a8">FRUITA • SETIAP TAHUN</text>
      </g>
      {[0, 1].map((row) => (
        <g key={row}>
          <path d={`M-20,${600 + row * 130} Q 540,${760 + row * 130} 1100,${600 + row * 130}`} stroke={INK} strokeWidth={7} fill="none" />
          {Array.from({ length: 11 }, (_, i) => {
            const t = i / 10, x = lerp(-20, 1100, t);
            const y = (1 - t) * (1 - t) * (600 + row * 130) + 2 * (1 - t) * t * (760 + row * 130) + t * t * (600 + row * 130);
            return <polygon key={i} points={`${x - 34},${y} ${x + 34},${y} ${x},${y + 76}`}
              fill={["#e84d4d", "#ffe330", "#5da84e", "#4d7fa8", "#c94d7a"][(i + row * 2) % 5]} stroke={INK} strokeWidth={5} strokeLinejoin="round" />;
          })}
        </g>
      ))}
      {/* konfeti bergerak */}
      {Array.from({ length: 36 }, (_, i) => {
        const x = mod(hsh(i * 3) * 1120 + Math.sin(f / 18 + i) * 30, 1120) - 20;
        const y = mod(hsh(i * 7) * 1400 + f * (2.2 + (i % 4) * 0.7), 1500) + 240;
        return <rect key={i} x={x} y={y} width={18} height={10} rx={3}
          fill={["#e84d4d", "#ffe330", "#5da84e", "#4d7fa8", "#c94d7a"][i % 5]} opacity={0.9}
          transform={`rotate(${(f * 6 + i * 40) % 360} ${x} ${y})`} />;
      })}
      <Mike x={540} y={G + 84} s={1.14} walk={f / 5.2} wobble={6} fat={0.85} f={f} />
      <Human x={216} y={G + 70} s={0.88} shirt="#5da84e" pants="#3a5a8a" hat="none" mood="happy" blink={blinkAt(f, 23)} look={[10, 0]} armL={-138} elbowL={-20} armR={138} elbowR={-20} />
      <Human x={880} y={G + 70} s={0.88} facing={-1} shirt="#c94d7a" pants="#5b4a6e" hat="none" mood="happy" blink={blinkAt(f, 25)} look={[-10, 0]} armL={-138} elbowL={-20} armR={138} elbowR={-20} skin="#c98d64" />
      <Dust f={f} /><Crowd f={f} /><Vig id="s17" />
    </g>
  )),
  // 18 penutup debat komentar (amandemen ricks clips)
  shot(17, (f) => (
    <g>
      <Sky id="s18" top="#3f8fd2" mid="#8fd0f2" bot="#eaf6ff" />
      <Sun x={150} y={230} />
      <Cloud x={820} y={190} s={0.85} />
      <path d={`M0,${G - 340} L140,${G - 340} L210,${G - 510} L540,${G - 510} L620,${G - 340} L1080,${G - 340} L1080,${G} L0,${G} Z`} fill="#c97a4e" opacity={0.75} />
      <rect x={0} y={G - 160} width={VW} height={VH - G + 160} fill="#7ab84e" />
      <g transform={`translate(292 430) rotate(-4) scale(${pop(f, 16)})`}>
        <rect x={-262} y={-104} width={524} height={208} rx={30} fill="#5da84e" stroke="#fff" strokeWidth={16} />
        <rect x={-262} y={-104} width={524} height={208} rx={30} fill="#5da84e" stroke={INK} strokeWidth={8} />
        <text x={0} y={32} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={74} fill="#fff">KEAJAIBAN?</text>
      </g>
      <g transform={`translate(788 430) rotate(4) scale(${pop(f, 58)})`}>
        <rect x={-262} y={-104} width={524} height={208} rx={30} fill="#c94d3a" stroke="#fff" strokeWidth={16} />
        <rect x={-262} y={-104} width={524} height={208} rx={30} fill="#c94d3a" stroke={INK} strokeWidth={8} />
        <text x={0} y={32} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={74} fill="#fff">TONTONAN?</text>
      </g>
      <Mike x={540} y={G + 84} s={1.12} walk={f / 5.2} wobble={6} fat={0.85} f={f} />
      <Human x={196} y={G + 70} s={0.88} shirt="#5da84e" pants="#3a5a8a" hat="none" mood="happy" blink={blinkAt(f, 27)} look={[10, 0]} armR={128} elbowR={-24} />
      <Human x={896} y={G + 70} s={0.88} facing={-1} shirt="#c94d3a" pants="#5b4a6e" hat="none" mood="worried" blink={blinkAt(f, 29)} look={[-10, 0]} armL={-128} elbowL={-24} skin="#c98d64" />
      <Dust f={f} /><Crowd f={f} /><Vig id="s18" />
    </g>
  )),
];

// cut lebih sering (±2-3 dtk): shot panjang dipecah cut ke framing lebih dekat, kamera tetap diam per shot
const splitShot = (i: number, at: number) => {
  const s0 = shots[i]; const orig = s0.render;
  const mid = s0.from + Math.round((s0.to - s0.from) * at);
  shots.splice(i, 1,
    { from: s0.from, to: mid, render: orig },
    { from: mid, to: s0.to, render: (f: number, p: number) => (
      <g transform="translate(540 1020) scale(1.34) translate(-540 -1020)">{orig(f + (mid - s0.from), p)}</g>
    ) });
};
[13, 12, 7, 5, 2].forEach((i) => splitShot(i, 0.52));

export const Film: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: "#8fd0f2" }}>
      <Shots f={f} shots={shots} />
      <Captions f={f} words={WORDS} chunks={CHUNKS} />
    </AbsoluteFill>
  );
};
