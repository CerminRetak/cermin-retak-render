import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Shots, ShotDef, Captions, BigEyes, Mouth, Mood, blinkAt, ramp, pop, clamp01, lerp, eio, mix, VW, VH, INK } from "./kit";
import { WORDS, CHUNKS, CUES } from "./words";

// Ep05 edukasi kartun: "Paus yang Diadili Setelah Mati" (Formosus, 897).
// Hormat: Formosus = sosok tua berjubah putih duduk diam, mata tertutup tenang.
// Tanpa gore: vonis lewat gulungan berkas + palu sidang. Kamera DIAM per shot,
// benda dunia (lilin/tiang/takhta) ter-anchor, kaki napak + bayangan kontak.
export const FILM_FRAMES = 2776;
const G = 1500;
const hsh = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mod = (a: number, n: number) => ((a % n) + n) % n;

// ---------- rohaniwan berjubah (tepat DUA lengan) ----------
const Cleric: React.FC<{
  x: number; y: number; s?: number; facing?: 1 | -1; robe: string; trim?: string;
  mood?: Mood; blink?: number; look?: [number, number];
  armL?: number; armR?: number; elbowL?: number; elbowR?: number;
  walk?: number; bob?: number; mitre?: boolean; beard?: string; hair?: string;
  closedEyes?: boolean; seated?: boolean; sweat?: number; holdScroll?: boolean; skin?: string;
}> = (p) => {
  const s = p.s ?? 1, fc = p.facing ?? 1, w = p.walk ?? 0;
  const walking = p.walk !== undefined && p.walk !== 0;
  const bob = (p.bob ?? 0) + (walking ? 3 + Math.cos(2 * w) * 4 : 0);
  const seated = !!p.seated;
  const shY = (seated ? -500 : -540) - bob, headY = (seated ? -632 : -672) - bob;
  const trim = p.trim ?? "#e8c33d", skin = p.skin ?? "#f2c49b";
  const step = walking ? Math.sin(w) * 52 : 0;
  const lift = (ph: number) => (walking ? Math.max(0, Math.cos(ph)) * 26 : 0);
  const limb = (sx: number, sy: number, a: number, len: number, bend = 0) => {
    const r1 = (a * Math.PI) / 180, r2 = ((a + bend) * Math.PI) / 180;
    const ex = sx + Math.sin(r1) * len * 0.52, ey = sy + Math.cos(r1) * len * 0.52;
    const hx = ex + Math.sin(r2) * len * 0.48, hy = ey + Math.cos(r2) * len * 0.48;
    return { d: `M ${sx},${sy} L ${ex},${ey} L ${hx},${hy}`, hx, hy, ex, ey };
  };
  const swing = walking ? Math.sin(w) * 18 : 0;
  const aL = limb(-104, shY + 30, (p.armL ?? -16) + swing, 252, p.elbowL ?? -14);
  const aR = limb(104, shY + 30, (p.armR ?? 16) - swing, 252, p.elbowR ?? -14);
  const sleeve = mix(p.robe, "#000000", 0.16);
  const arm = (a: ReturnType<typeof limb>) => (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={a.d} stroke="#fff" strokeWidth={72} />
      <path d={a.d} stroke={sleeve} strokeWidth={52} />
      <path d={`M ${a.ex},${a.ey} L ${a.hx},${a.hy}`} stroke={trim} strokeWidth={52} opacity={0.35} />
      <circle cx={a.hx} cy={a.hy} r={28} fill={skin} stroke="#fff" strokeWidth={14} />
      <circle cx={a.hx} cy={a.hy} r={28} fill={skin} stroke={INK} strokeWidth={6} />
    </g>
  );
  const shoe = (fx: number, fy: number) => (
    <g>
      <path d={`M ${fx - 36},${fy + 2} q -4,-32 28,-34 l 36,0 q 36,2 38,34 z`} fill="#4a3421" stroke="#fff" strokeWidth={14} strokeLinejoin="round" />
      <path d={`M ${fx - 36},${fy + 2} q -4,-32 28,-34 l 36,0 q 36,2 38,34 z`} fill="#4a3421" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    </g>
  );
  const robePath = seated
    ? `M -112,${shY} Q 0,${shY - 36} 112,${shY} L 150,-300 Q 196,-120 208,-6 L -208,-6 Q -196,-120 -150,-300 Z`
    : `M -112,${shY} Q 0,${shY - 36} 112,${shY} L 156,-8 Q 0,26 -156,-8 Z`;
  return (
    <g transform={`translate(${p.x} ${p.y}) scale(${s * fc} ${s})`}>
      <ellipse cx={0} cy={10} rx={seated ? 230 : 165} ry={22} fill="#000" opacity={0.26} />
      {arm(aL)}
      <path d={robePath} fill={p.robe} stroke="#fff" strokeWidth={26} strokeLinejoin="round" />
      <path d={robePath} fill={p.robe} stroke={INK} strokeWidth={8} strokeLinejoin="round" />
      <path d={`M 40,${shY - 16} Q 112,${shY} 112,${shY} L ${seated ? 208 : 156},-8 L 60,-2 Q 52,${shY + 200} 40,${shY - 16} Z`} fill="#000" opacity={0.13} />
      {/* stola / trim tengah */}
      <path d={`M -30,${shY - 8} L 0,${shY + 120} L 30,${shY - 8} L 30,${seated ? -60 : -30} L -30,${seated ? -60 : -30} Z`}
        fill={trim} opacity={0.9} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      <path d={`M -120,${seated ? -44 : -66} Q 0,${seated ? -16 : -38} 120,${seated ? -44 : -66}`} stroke={trim} strokeWidth={13} fill="none" opacity={0.85} />
      {!seated && shoe(-72 - step, -lift(w + Math.PI))}
      {!seated && shoe(72 + step, -lift(w))}
      {seated && shoe(-152, 0)}
      {seated && shoe(152, 0)}
      {seated && <path d={`M -150,-300 Q 0,-258 150,-300 L 168,-196 Q 0,-158 -168,-196 Z`} fill={mix(p.robe, "#000000", 0.1)} stroke={INK} strokeWidth={6} strokeLinejoin="round" />}
      {/* kepala besar */}
      <circle cx={0} cy={headY} r={118} fill={skin} stroke="#fff" strokeWidth={26} />
      <circle cx={0} cy={headY} r={118} fill={skin} stroke={INK} strokeWidth={8} />
      <circle cx={-112} cy={headY + 8} r={22} fill={skin} stroke={INK} strokeWidth={6} />
      <circle cx={112} cy={headY + 8} r={22} fill={skin} stroke={INK} strokeWidth={6} />
      {p.hair && !p.mitre && (
        <path d={`M -116,${headY - 30} Q -110,${headY - 128} 0,${headY - 124} Q 110,${headY - 128} 116,${headY - 30} Q 84,${headY - 84} 40,${headY - 66} Q 0,${headY - 92} -40,${headY - 66} Q -84,${headY - 84} -116,${headY - 30} Z`}
          fill={p.hair} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      )}
      {p.closedEyes ? (
        <g stroke={INK} strokeWidth={9} fill="none" strokeLinecap="round">
          <path d={`M -78,${headY - 16} Q -44,${headY + 4} -10,${headY - 16}`} />
          <path d={`M 10,${headY - 16} Q 44,${headY + 4} 78,${headY - 16}`} />
          <path d={`M -84,${headY - 58} Q -44,${headY - 72} -8,${headY - 60}`} stroke="#cfd4dc" />
          <path d={`M 8,${headY - 60} Q 44,${headY - 72} 84,${headY - 58}`} stroke="#cfd4dc" />
        </g>
      ) : (
        <BigEyes x={0} y={headY - 18} gap={44} r={40} look={p.look ?? [0, 0]} blink={p.blink ?? 1} mood={p.mood ?? "neutral"} />
      )}
      <path d={`M 4,${headY + 22} q 12,16 -2,28`} stroke={INK} strokeWidth={7} fill="none" strokeLinecap="round" opacity={0.7} />
      {p.beard ? (
        <path d={`M -92,${headY + 30} Q -70,${headY + 168} 0,${headY + 186} Q 70,${headY + 168} 92,${headY + 30} Q 52,${headY + 84} 0,${headY + 78} Q -52,${headY + 84} -92,${headY + 30} Z`}
          fill={p.beard} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      ) : (
        <Mouth x={0} y={headY + 62} mood={p.closedEyes ? "neutral" : (p.mood ?? "neutral")} w={56} />
      )}
      <ellipse cx={-78} cy={headY + 44} rx={22} ry={13} fill="#f2a0a0" opacity={0.45} />
      <ellipse cx={78} cy={headY + 44} rx={22} ry={13} fill="#f2a0a0" opacity={0.45} />
      {p.mitre && (
        <g>
          <path d={`M -96,${headY - 66} Q -88,${headY - 238} 0,${headY - 262} Q 88,${headY - 238} 96,${headY - 66} Q 0,${headY - 96} -96,${headY - 66} Z`}
            fill="#fdf6e0" stroke="#fff" strokeWidth={20} strokeLinejoin="round" />
          <path d={`M -96,${headY - 66} Q -88,${headY - 238} 0,${headY - 262} Q 88,${headY - 238} 96,${headY - 66} Q 0,${headY - 96} -96,${headY - 66} Z`}
            fill="#fdf6e0" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
          <path d={`M -96,${headY - 66} Q 0,${headY - 96} 96,${headY - 66} L 96,${headY - 38} Q 0,${headY - 68} -96,${headY - 38} Z`} fill="#e8c33d" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <path d={`M 0,${headY - 262} L 0,${headY - 84}`} stroke="#e8c33d" strokeWidth={15} />
          <path d={`M -22,${headY - 196} L 22,${headY - 196} M 0,${headY - 222} L 0,${headY - 170}`} stroke="#b03a3a" strokeWidth={11} strokeLinecap="round" />
        </g>
      )}
      {(p.sweat ?? 0) > 0.01 && (
        <path d={`M 128,${headY - 70} q -18,28 0,38 q 18,-10 0,-38 z`} fill="#8fd0ff" stroke={INK} strokeWidth={5} opacity={p.sweat} />
      )}
      {arm(aR)}
      {p.holdScroll && (
        <g transform={`translate(${aR.hx + 66} ${aR.hy - 40}) rotate(-8)`}>
          <rect x={-118} y={-150} width={236} height={300} rx={16} fill="#f7ead0" stroke="#fff" strokeWidth={14} />
          <rect x={-118} y={-150} width={236} height={300} rx={16} fill="#f7ead0" stroke={INK} strokeWidth={7} />
          <ellipse cx={0} cy={-150} rx={118} ry={24} fill="#e8d5ae" stroke={INK} strokeWidth={6} />
          <ellipse cx={0} cy={150} rx={118} ry={24} fill="#e8d5ae" stroke={INK} strokeWidth={6} />
          <g stroke="#8a6a44" strokeWidth={9} strokeLinecap="round" opacity={0.8}>
            <path d="M-82,-96 L82,-96 M-82,-52 L58,-52 M-82,-8 L82,-8 M-82,36 L40,36 M-82,80 L70,80" />
          </g>
          <circle cx={62} cy={112} r={30} fill="#b03a3a" stroke={INK} strokeWidth={5} />
        </g>
      )}
    </g>
  );
};
const FORMOSUS = { robe: "#fdf6e0", trim: "#e8c33d", mitre: true, beard: "#e8ecf2" } as const;
const STEPHEN = { robe: "#7d1f2d", trim: "#e8c33d", mitre: true, hair: "#2c2118" } as const;
const DEACON = { robe: "#1f6e6a", trim: "#f2e2c4", hair: "#3a2a18" } as const;

// ---------- latar aula sidang Roma abad ke-9 ----------
const Sky: React.FC<{ id: string; top: string; mid: string; bot: string }> = ({ id, top, mid, bot }) => (
  <g>
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={top} /><stop offset="55%" stopColor={mid} /><stop offset="100%" stopColor={bot} />
      </linearGradient>
      <radialGradient id={id + "v"} cx="50%" cy="42%" r="78%">
        <stop offset="58%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="0.38" />
      </radialGradient>
    </defs>
    <rect width={VW} height={VH} fill={`url(#${id})`} />
  </g>
);
const Vig: React.FC<{ id: string }> = ({ id }) => <rect width={VW} height={VH} fill={`url(#${id}v)`} pointerEvents="none" />;
const Dust: React.FC<{ f: number; n?: number }> = ({ f, n = 26 }) => (
  <g fill="#ffe9c4">
    {Array.from({ length: n }, (_, i) => {
      const x = mod(hsh(i * 3 + 1) * 1180 + f * (0.6 + (i % 4) * 0.2), 1180) - 50;
      const y = 260 + mod(hsh(i * 7) * 1200 + Math.sin(f / 34 + i) * 24, 1240);
      return <circle key={i} cx={x} cy={y} r={2 + (i % 3) * 1.4} opacity={0.15 + (i % 4) * 0.07} />;
    })}
  </g>
);
// lilin ter-anchor: cahaya (kerucut + kolam) mengikuti lilinnya, bukan kamera/karakter
const Candle: React.FC<{ x: number; y?: number; s?: number; f: number; seed?: number }> = ({ x, y = G, s = 1, f, seed = 0 }) => {
  const fl = Math.sin(f / 3.1 + seed * 2.7) * 6;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <polygon points={`0,-560 -260,0 260,0`} fill="#ffcf7d" opacity={0.1} />
      <ellipse cx={0} cy={4} rx={230} ry={30} fill="#ffcf7d" opacity={0.18} />
      <ellipse cx={0} cy={6} rx={86} ry={14} fill="#000" opacity={0.25} />
      <path d="M0,-8 L0,-430" stroke="#3a2c1c" strokeWidth={17} strokeLinecap="round" />
      <path d="M0,-60 L-74,0 M0,-60 L74,0 M0,-60 L0,2" stroke="#3a2c1c" strokeWidth={13} strokeLinecap="round" fill="none" />
      <ellipse cx={0} cy={-438} rx={52} ry={15} fill="#8a6a34" stroke={INK} strokeWidth={5} />
      <rect x={-27} y={-560} width={54} height={126} rx={12} fill="#fdf3d8" stroke="#fff" strokeWidth={12} />
      <rect x={-27} y={-560} width={54} height={126} rx={12} fill="#fdf3d8" stroke={INK} strokeWidth={6} />
      <path d="M-27,-520 q 16,26 30,4 q 14,20 24,-2 l 0,-42 l -54,0 Z" fill="#f2dfae" opacity={0.9} />
      <circle cx={fl * 0.4} cy={-606} r={74} fill="#ffd94d" opacity={0.22} />
      <path d={`M ${fl},-652 Q ${34 + fl},-600 0,-566 Q ${-34 + fl},-600 ${fl},-652 Z`} fill="#ffb84d" stroke="#e87a2d" strokeWidth={5} strokeLinejoin="round" />
      <path d={`M ${fl},-628 Q ${17 + fl},-596 0,-572 Q ${-17 + fl},-596 ${fl},-628 Z`} fill="#fff3b0" />
    </g>
  );
};
const Column: React.FC<{ x: number; s?: number; tone?: string }> = ({ x, s = 1, tone = "#9d8a72" }) => (
  <g transform={`translate(${x} ${G + 30}) scale(${s})`}>
    <rect x={-74} y={-1560} width={148} height={1560} fill={tone} stroke={INK} strokeWidth={7} />
    <g stroke={mix(tone, "#000000", 0.28)} strokeWidth={9} opacity={0.7}>
      <path d="M-40,-1500 L-40,-90 M0,-1500 L0,-90 M40,-1500 L40,-90" />
    </g>
    <rect x={-104} y={-1620} width={208} height={72} rx={12} fill={mix(tone, "#ffffff", 0.16)} stroke={INK} strokeWidth={7} />
    <rect x={-104} y={-96} width={208} height={96} rx={12} fill={mix(tone, "#ffffff", 0.16)} stroke={INK} strokeWidth={7} />
    <path d="M-74,-1560 L-30,-1560 L-30,0 L-74,0 Z" fill="#000" opacity={0.14} />
  </g>
);
const Banner: React.FC<{ x: number; y: number; f: number; tone?: string }> = ({ x, y, f, tone = "#a8232f" }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-104} y={-12} width={208} height={24} rx={10} fill="#8a6a34" stroke={INK} strokeWidth={5} />
    <path d={`M -88,12 L 88,12 L 88,${372 + Math.sin(f / 26 + x) * 8} L 0,${312 + Math.sin(f / 26 + x) * 8} L -88,${372 + Math.sin(f / 26 + x) * 8} Z`}
      fill={tone} stroke="#fff" strokeWidth={14} strokeLinejoin="round" />
    <path d={`M -88,12 L 88,12 L 88,${372 + Math.sin(f / 26 + x) * 8} L 0,${312 + Math.sin(f / 26 + x) * 8} L -88,${372 + Math.sin(f / 26 + x) * 8} Z`}
      fill={tone} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    <path d="M0,96 L0,236 M-46,150 L46,150" stroke="#e8c33d" strokeWidth={22} strokeLinecap="round" />
    <circle cx={0} cy={66} r={17} fill="#e8c33d" stroke={INK} strokeWidth={4} />
  </g>
);
const Hall: React.FC<{ f: number; id: string; dark?: boolean; banners?: boolean }> = ({ f, id, dark, banners = true }) => (
  <g>
    <Sky id={id} top={dark ? "#241a3d" : "#3d2a5e"} mid={dark ? "#4a2c4d" : "#7d3a4d"} bot={dark ? "#6e4530" : "#b06a3a"} />
    {/* dinding batu + lengkung */}
    <g fill="#000" opacity={0.16}>
      {[0, 1, 2, 3, 4, 5].map((r) => <rect key={r} x={0} y={180 + r * 210} width={VW} height={10} />)}
    </g>
    {[270, 540, 810].map((cx) => (
      <g key={cx}>
        <path d={`M ${cx - 150},1180 L ${cx - 150},520 Q ${cx - 150},300 ${cx},300 Q ${cx + 150},300 ${cx + 150},520 L ${cx + 150},1180 Z`}
          fill={dark ? "#2e2148" : "#4d3266"} stroke="#00000055" strokeWidth={10} />
        <path d={`M ${cx - 150},1180 L ${cx - 150},520 Q ${cx - 150},300 ${cx},300 Q ${cx + 150},300 ${cx + 150},520 L ${cx + 150},1180`}
          fill="none" stroke="#e8c33d" strokeWidth={7} opacity={0.4} />
      </g>
    ))}
    {/* jendela tengah: cahaya senja bermotif */}
    <path d="M 440,900 L 440,500 Q 440,350 540,350 Q 640,350 640,500 L 640,900 Z" fill="#ffb84d" opacity={0.85} />
    <path d="M 440,900 L 440,500 Q 440,350 540,350 Q 640,350 640,500 L 640,900 Z" fill="none" stroke={INK} strokeWidth={8} />
    <path d="M540,352 L540,900 M442,620 L638,620" stroke={INK} strokeWidth={8} opacity={0.65} />
    <polygon points="452,900 628,900 920,1560 180,1560" fill="#ffcf7d" opacity={0.12} />
    <ellipse cx={540} cy={1552} rx={380} ry={44} fill="#ffcf7d" opacity={0.14} />
    {banners && <Banner x={270} y={330} f={f} />}
    {banners && <Banner x={810} y={330} f={f} tone="#5e2a72" />}
    {/* lantai ubin perspektif */}
    <rect x={0} y={G - 170} width={VW} height={VH - G + 170} fill={dark ? "#5e4034" : "#7d5540"} />
    <g stroke="#00000040" strokeWidth={7}>
      {[0, 1, 2, 3].map((r) => <path key={r} d={`M0,${G - 96 + r * 128} L1080,${G - 96 + r * 128}`} />)}
      {[-3, -2, -1, 0, 1, 2, 3].map((c) => <path key={c} d={`M ${540 + c * 150},${G - 170} L ${540 + c * 300},1920`} />)}
    </g>
    <path d={`M330,${G - 150} L750,${G - 150} L880,1920 L200,1920 Z`} fill="#8a2432" opacity={0.85} />
    <path d={`M366,${G - 150} L714,${G - 150} L826,1920 L254,1920 Z`} fill="none" stroke="#e8c33d" strokeWidth={9} opacity={0.7} />
    <Column x={64} s={0.98} />
    <Column x={1016} s={0.98} />
  </g>
);
const Throne: React.FC<{ x: number; y?: number; s?: number }> = ({ x, y = G + 40, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={12} rx={300} ry={30} fill="#000" opacity={0.3} />
    <path d="M -238,0 L -238,-820 Q -238,-980 0,-980 Q 238,-980 238,-820 L 238,0 Z" fill="#6e1f2a" stroke="#fff" strokeWidth={22} strokeLinejoin="round" />
    <path d="M -238,0 L -238,-820 Q -238,-980 0,-980 Q 238,-980 238,-820 L 238,0 Z" fill="#6e1f2a" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
    <path d="M -186,-40 L -186,-800 Q -186,-920 0,-920 Q 186,-920 186,-800 L 186,-40 Z" fill="#8a2432" stroke="#e8c33d" strokeWidth={9} strokeLinejoin="round" />
    <circle cx={0} cy={-858} r={46} fill="#e8c33d" stroke={INK} strokeWidth={7} />
    <path d="M0,-890 L0,-826 M-24,-858 L24,-858" stroke="#7d1f2d" strokeWidth={13} strokeLinecap="round" />
    {[-238, 238].map((ax) => (
      <g key={ax}>
        <rect x={ax - 52} y={-392} width={104} height={392} rx={26} fill="#5e3a1e" stroke="#fff" strokeWidth={16} />
        <rect x={ax - 52} y={-392} width={104} height={392} rx={26} fill="#5e3a1e" stroke={INK} strokeWidth={7} />
        <circle cx={ax} cy={-404} r={56} fill="#e8c33d" stroke="#fff" strokeWidth={14} />
        <circle cx={ax} cy={-404} r={56} fill="#e8c33d" stroke={INK} strokeWidth={7} />
      </g>
    ))}
    <rect x={-270} y={-70} width={540} height={70} rx={16} fill="#5e3a1e" stroke={INK} strokeWidth={7} />
    <rect x={-310} y={-24} width={620} height={40} rx={12} fill="#4a2c16" stroke={INK} strokeWidth={6} />
  </g>
);
const Sign: React.FC<{ x: number; y: number; text: string; sub?: string; s?: number; tone?: string }> =
  ({ x, y, text, sub, s = 1, tone = "#3a2a18" }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-330} y={-96} width={660} height={sub ? 186 : 140} rx={26} fill="#f7ead0" stroke="#fff" strokeWidth={16} />
      <rect x={-330} y={-96} width={660} height={sub ? 186 : 140} rx={26} fill="#f7ead0" stroke={INK} strokeWidth={8} />
      <text x={0} y={sub ? -14 : 30} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={76} fill={tone}>{text}</text>
      {sub && <text x={0} y={58} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={800} fontSize={50} fill="#8a5a28">{sub}</text>}
    </g>
  );
const Tomb: React.FC<{ x: number; y?: number; s?: number; open?: number; plaque?: boolean }> =
  ({ x, y = G + 60, s = 1, open = 0, plaque }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={0} cy={14} rx={380} ry={32} fill="#000" opacity={0.28} />
      <rect x={-350} y={-300} width={700} height={300} rx={26} fill="#b8a88e" stroke="#fff" strokeWidth={18} />
      <rect x={-350} y={-300} width={700} height={300} rx={26} fill="#b8a88e" stroke={INK} strokeWidth={8} />
      <path d="M-350,-300 L350,-300 L350,-196 L-350,-196 Z" fill="#000" opacity={0.12} />
      <path d="M-300,-120 L300,-120 M-300,-56 L300,-56" stroke="#8a7a5e" strokeWidth={9} opacity={0.7} />
      <g transform={`translate(${open * 330} ${-open * 46}) rotate(${open * 7} 0 -330)`}>
        <path d="M -386,-300 Q -386,-428 0,-438 Q 386,-428 386,-300 Z" fill="#cfc0a4" stroke="#fff" strokeWidth={18} strokeLinejoin="round" />
        <path d="M -386,-300 Q -386,-428 0,-438 Q 386,-428 386,-300 Z" fill="#cfc0a4" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
        <path d="M0,-404 L0,-330 M-30,-368 L30,-368" stroke="#8a7a5e" strokeWidth={15} strokeLinecap="round" />
      </g>
      {plaque && (
        <g>
          <rect x={-190} y={-176} width={380} height={104} rx={16} fill="#f7ead0" stroke={INK} strokeWidth={7} />
          <text x={0} y={-104} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={58} fill="#3a2a18">FORMOSUS</text>
        </g>
      )}
      {/* bunga hormat */}
      {[-260, -180, 190, 272].map((fx, i) => (
        <g key={fx} transform={`translate(${fx} -6)`}>
          <path d="M0,0 Q -6,-56 -16,-84 M0,0 Q 8,-50 20,-78" stroke="#3d7d3a" strokeWidth={9} fill="none" strokeLinecap="round" />
          <circle cx={-18} cy={-92} r={24} fill={i % 2 ? "#e87a9d" : "#f2f2f2"} stroke={INK} strokeWidth={5} />
          <circle cx={22} cy={-86} r={20} fill={i % 2 ? "#f2f2f2" : "#e8c33d"} stroke={INK} strokeWidth={5} />
          <circle cx={-18} cy={-92} r={8} fill="#e8c33d" /><circle cx={22} cy={-86} r={7} fill="#e87a2d" />
        </g>
      ))}
    </g>
  );
const Gavel: React.FC<{ x: number; y: number; s?: number; strike?: number }> = ({ x, y, s = 1, strike = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={16} rx={240} ry={30} fill="#000" opacity={0.3} />
    <ellipse cx={0} cy={0} rx={216} ry={52} fill="#6e4a2c" stroke="#fff" strokeWidth={14} />
    <ellipse cx={0} cy={0} rx={216} ry={52} fill="#6e4a2c" stroke={INK} strokeWidth={7} />
    <ellipse cx={0} cy={-16} rx={168} ry={38} fill="#8a5f38" stroke={INK} strokeWidth={6} />
    <g transform={`rotate(${-38 + strike * 34} 190 -30)`}>
      <path d="M190,-30 L-40,-196" stroke="#fff" strokeWidth={52} strokeLinecap="round" />
      <path d="M190,-30 L-40,-196" stroke="#7a5230" strokeWidth={34} strokeLinecap="round" />
      <g transform="translate(-86 -226) rotate(-38)">
        <rect x={-150} y={-66} width={300} height={132} rx={44} fill="#8a5f38" stroke="#fff" strokeWidth={16} />
        <rect x={-150} y={-66} width={300} height={132} rx={44} fill="#8a5f38" stroke={INK} strokeWidth={8} />
        <rect x={-150} y={-66} width={58} height={132} rx={26} fill="#e8c33d" stroke={INK} strokeWidth={6} />
        <rect x={92} y={-66} width={58} height={132} rx={26} fill="#e8c33d" stroke={INK} strokeWidth={6} />
      </g>
    </g>
    {strike > 0.85 && (
      <g stroke="#ffd94d" strokeWidth={13} strokeLinecap="round">
        <path d="M-240,-90 l-58,-40 M0,-130 l0,-72 M240,-90 l58,-40" />
      </g>
    )}
  </g>
);
const ScrollBig: React.FC<{ x: number; y: number; s?: number; stamp?: string; cross?: boolean }> =
  ({ x, y, s = 1, stamp, cross }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-250} y={-330} width={500} height={660} rx={24} fill="#f7ead0" stroke="#fff" strokeWidth={18} />
      <rect x={-250} y={-330} width={500} height={660} rx={24} fill="#f7ead0" stroke={INK} strokeWidth={8} />
      <ellipse cx={0} cy={-330} rx={250} ry={40} fill="#e8d5ae" stroke={INK} strokeWidth={7} />
      <ellipse cx={0} cy={330} rx={250} ry={40} fill="#e8d5ae" stroke={INK} strokeWidth={7} />
      <g stroke="#8a6a44" strokeWidth={13} strokeLinecap="round" opacity={0.85}>
        <path d="M-178,-226 L178,-226 M-178,-152 L120,-152 M-178,-78 L178,-78 M-178,-4 L88,-4 M-178,70 L160,70 M-178,144 L60,144" />
      </g>
      {cross && <path d="M-196,-268 L196,268 M196,-268 L-196,268" stroke="#b03a3a" strokeWidth={34} strokeLinecap="round" opacity={0.92} />}
      {stamp && (
        <g transform="rotate(-11)">
          <rect x={-228} y={168} width={456} height={128} rx={18} fill="none" stroke="#b03a3a" strokeWidth={15} />
          <text x={0} y={258} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={82} fill="#b03a3a">{stamp}</text>
        </g>
      )}
    </g>
  );

const bounds = CUES.map((c) => Math.max(0, c - 6));
const shot = (i: number, render: ShotDef["render"]): ShotDef => ({
  from: i === 0 ? 0 : bounds[i], to: i === CUES.length - 1 ? FILM_FRAMES : bounds[i + 1], render,
});
const seatedFormosus = (x: number, s = 1.02) => (
  <g>
    <Throne x={x} s={s} />
    <Cleric x={x} y={G + 36} s={s} {...FORMOSUS} closedEyes seated armL={-30} armR={30} elbowL={56} elbowR={-56} />
  </g>
);

const shots: ShotDef[] = [
  // 1 hook: Formosus duduk diam di takhta, Stephen menunjuk menuduh
  shot(0, (f) => (
    <g>
      <Hall f={f} id="h1" dark />
      <Sign x={540} y={178} text="Roma, 897" s={0.82} />
      <Candle x={176} f={f} s={0.94} seed={1} /><Candle x={912} f={f} s={0.94} seed={4} />
      {seatedFormosus(452, 1.06)}
      <Cleric x={866} y={G + 66} s={0.98} {...STEPHEN} mood="determined" blink={blinkAt(f, 3)} look={[-10, 0]}
        armL={-78 + Math.sin(f / 9) * 6} elbowL={2} armR={30} elbowR={-30} />
      <Dust f={f} /><Vig id="h1" />
    </g>
  )),
  // 2 nama Formosus 891-896 (hidup, tersenyum)
  shot(1, (f) => (
    <g>
      <Hall f={f} id="h2" />
      <Candle x={168} f={f} s={0.9} seed={2} /><Candle x={920} f={f} s={0.9} seed={5} />
      <Cleric x={470} y={G + 72} s={1.12} {...FORMOSUS} mood="happy" blink={blinkAt(f, 5)} look={[6, 0]}
        armR={126 + Math.sin(f / 11) * 10} elbowR={-18} armL={-22} bob={Math.sin(f / 16) * 4} />
      <g transform={`translate(782 ${G - 880}) scale(${pop(f, 40)})`}><Sign x={0} y={0} text="891–896" s={0.72} /></g>
      <Dust f={f} /><Vig id="h2" />
    </g>
  )),
  // 3 wafat April 896, makam terhormat + lilin
  shot(2, (f) => (
    <g>
      <Hall f={f} id="h3" dark />
      <Tomb x={500} s={1.02} plaque />
      <Candle x={140} f={f} s={0.86} seed={3} /><Candle x={948} f={f} s={0.86} seed={6} />
      <Cleric x={912} y={G + 78} s={0.82} {...DEACON} mood="sad" blink={blinkAt(f, 7)} look={[-8, 10]} armL={-30} armR={-64} elbowR={-70} bob={6} />
      <g transform={`translate(540 ${G - 1010}) scale(${pop(f, 30)})`}><Sign x={0} y={0} text="APRIL 896" s={0.8} /></g>
      <Dust f={f} /><Vig id="h3" />
    </g>
  )),
  // 4 musuh politik belum selesai: Stephen smug di bayangan
  shot(3, (f) => (
    <g>
      <Hall f={f} id="h4" dark />
      <Tomb x={300} s={0.72} plaque />
      <rect x={600} y={0} width={480} height={VH} fill="#140d24" opacity={0.45} />
      <Candle x={726} f={f} s={0.8} seed={8} />
      <Cleric x={858} y={G + 72} s={1.1} {...STEPHEN} mood="smug" blink={blinkAt(f, 9)} look={[-10, 2]}
        armL={-58 + Math.sin(f / 8) * 6} elbowL={-88} armR={58 - Math.sin(f / 8) * 6} elbowR={88} />
      <Dust f={f} /><Vig id="h4" />
    </g>
  )),
  // 5 Januari 897: Stephen memerintahkan makam digali (slab terbuka, tanpa jenazah grafis)
  shot(4, (f) => {
    const open = eio(ramp(f, 70, 140));
    return (
      <g>
        <Hall f={f} id="h5" dark />
        <Tomb x={430} s={0.98} open={open} plaque />
        <Cleric x={896} y={G + 70} s={1.0} {...STEPHEN} mood="determined" blink={blinkAt(f, 11)} look={[-10, 4]}
          armL={-104 + Math.sin(f / 8) * 6} elbowL={2} armR={28} elbowR={-26} />
        <Cleric x={150} y={G + 84} s={0.78} robe="#5e4a72" trim="#f2e2c4" hair="#241a12" mood="worried" blink={blinkAt(f, 13)} look={[10, 6]} armR={74} elbowR={-64} sweat={0.85} />
        <g transform={`translate(470 ${G - 1040}) scale(${pop(f, 24)})`}><Sign x={0} y={0} text="JANUARI 897" s={0.84} /></g>
        <Dust f={f} n={34} /><Vig id="h5" />
      </g>
    );
  }),
  // 6 didandani pakaian kepausan, didudukkan di takhta
  shot(5, (f) => (
    <g>
      <Hall f={f} id="h6" dark />
      <Candle x={150} f={f} s={0.92} seed={1} /><Candle x={938} f={f} s={0.92} seed={4} />
      {seatedFormosus(540, 1.08)}
      <Cleric x={196} y={G + 84} s={0.84} {...DEACON} mood="worried" blink={blinkAt(f, 15)} look={[10, 2]} armR={88} elbowR={-30} sweat={0.7} />
      <Cleric x={890} y={G + 84} s={0.84} robe="#5e4a72" trim="#f2e2c4" hair="#241a12" mood="worried" blink={blinkAt(f, 17)} look={[-10, 2]} armL={-88} elbowL={30} sweat={0.7} />
      <Dust f={f} /><Vig id="h6" />
    </g>
  )),
  // 7 sidang sungguhan: barisan rohaniwan
  shot(6, (f) => (
    <g>
      <Hall f={f} id="h7" dark />
      {seatedFormosus(540, 0.92)}
      {[150, 300].map((x, i) => (
        <Cleric key={x} x={x} y={G + 96 - i * 26} s={0.8 - i * 0.08} robe={i ? "#5e4a72" : "#1f6e6a"} trim="#f2e2c4" hair="#2c2118"
          mood="worried" blink={blinkAt(f, 19 + i * 4)} look={[10, 0]} armR={66 + Math.sin(f / 13 + i * 2) * 12} elbowR={-58} bob={Math.sin(f / 15 + i * 3) * 3} />
      ))}
      {[930, 792].map((x, i) => (
        <Cleric key={x} x={x} y={G + 96 - i * 26} s={0.8 - i * 0.08} robe={i ? "#7d4a2d" : "#274a7d"} trim="#f2e2c4" hair="#241a12"
          mood="surprised" blink={blinkAt(f, 23 + i * 4)} look={[-10, 0]} armL={-66 - Math.sin(f / 12 + i * 2) * 12} elbowL={58} bob={Math.sin(f / 14 + i * 3) * 3} />
      ))}
      <Candle x={540} y={G + 150} f={f} s={0.62} seed={7} />
      <Dust f={f} /><Vig id="h7" />
    </g>
  )),
  // 8 diakon menjawab atas namanya
  shot(7, (f) => (
    <g>
      <Hall f={f} id="h8" dark />
      <Candle x={150} f={f} s={0.9} seed={2} />
      {seatedFormosus(392, 1.02)}
      <Cleric x={806} y={G + 72} s={1.04} {...DEACON} mood="surprised" blink={blinkAt(f, 27)} look={[-6, -2]}
        armL={-118 + Math.sin(f / 7) * 9} elbowL={-24} armR={34} elbowR={-84} sweat={0.9} bob={Math.abs(Math.sin(f / 9)) * 5} />
      <g transform={`translate(806 ${G - 920}) scale(${pop(f, 36)})`}>
        <circle r={62} fill="#ffd94d" stroke="#fff" strokeWidth={14} />
        <circle r={62} fill="#ffd94d" stroke={INK} strokeWidth={7} />
        <text x={0} y={34} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={88} fill="#3a2a18">!</text>
      </g>
      <Dust f={f} /><Vig id="h8" />
    </g>
  )),
  // 9 tuduhan: Stephen menunjuk + gulungan tuduhan
  shot(8, (f) => (
    <g>
      <Hall f={f} id="h9" dark />
      {seatedFormosus(300, 0.86)}
      <Cleric x={700} y={G + 72} s={1.04} {...STEPHEN} mood="determined" blink={blinkAt(f, 29)} look={[-10, 0]}
        armL={-100 + Math.sin(f / 8) * 7} elbowL={2} armR={64} elbowR={-40} holdScroll />
      <Candle x={990} f={f} s={0.84} seed={5} />
      <Dust f={f} /><Vig id="h9" />
    </g>
  )),
  // 10 vonis bersalah: palu sidang + cap BERSALAH (impact shake kecil)
  shot(9, (f) => {
    const strike = f < 66 ? ramp(f, 44, 66) * 0.25 : f < 80 ? eio(ramp(f, 66, 80)) : 1 - ramp(f, 96, 130) * 0.55;
    const shake = f >= 80 && f < 88 ? Math.sin(f * 2.4) * 7 : 0;
    return (
      <g transform={`translate(${shake} 0)`}>
        <Hall f={f} id="h10" dark />
        <g transform={`translate(540 ${G - 830}) scale(${pop(f, 78)})`}><ScrollBig x={0} y={0} s={0.92} stamp="BERSALAH" /></g>
        <Gavel x={540} y={G + 96} s={1.06} strike={strike} />
        <Candle x={140} f={f} s={0.86} seed={3} /><Candle x={948} f={f} s={0.86} seed={6} />
        <Dust f={f} n={34} /><Vig id="h10" />
      </g>
    );
  }),
  // 11 masa kepausan dibatalkan: berkas disilang
  shot(10, (f) => (
    <g>
      <Hall f={f} id="h11" dark />
      {seatedFormosus(320, 0.9)}
      <g transform={`translate(760 ${G - 760}) scale(${pop(f, 30)}) rotate(4)`}><ScrollBig x={0} y={0} s={0.84} cross /></g>
      <Cleric x={940} y={G + 92} s={0.76} robe="#5e4a72" trim="#f2e2c4" hair="#241a12" mood="sad" blink={blinkAt(f, 31)} look={[-8, 8]} armL={-40} armR={40} />
      <Dust f={f} /><Vig id="h11" />
    </g>
  )),
  // 12 Sungai Tiber senja: perahu berlayar menjauh (terbungkus kain, hormat)
  shot(11, (f) => {
    const boatX = lerp(300, 660, eio(ramp(f, 0, 86)));
    return (
      <g>
        <Sky id="h12" top="#3a4a7d" mid="#e87a4d" bot="#ffd98a" />
        <circle cx={836} cy={560} r={150} fill="#ffd94d" opacity={0.22} />
        <circle cx={836} cy={560} r={92} fill="#ffb84d" stroke={INK} strokeWidth={7} />
        <polygon points="836,560 300,1330 1040,1330" fill="#ffe9a8" opacity={0.12} />
        {/* Roma jauh: kubah + menara ter-anchor */}
        <g fill="#4d3266">
          <path d="M60,1330 L60,1010 L210,1010 L210,1330 Z M110,1010 Q135,900 160,1010 Z" />
          <path d="M880,1330 L880,940 L950,940 L950,1330 Z M862,940 L915,852 L968,940 Z" />
          <path d="M240,1330 L240,1120 L470,1120 L470,1330 Z" opacity={0.8} />
        </g>
        <g fill="#ffd98a" opacity={0.9}>
          {[100, 160, 300, 380, 905].map((x, i) => <rect key={x} x={x} y={1060 + (i % 3) * 76} width={26} height={38} rx={12} />)}
        </g>
        {/* jembatan batu */}
        <path d="M0,1330 L1080,1330 L1080,1470 L0,1470 Z" fill="#9d8a72" stroke={INK} strokeWidth={7} />
        {[190, 540, 890].map((cx) => (
          <path key={cx} d={`M ${cx - 130},1470 Q ${cx},1338 ${cx + 130},1470 Z`} fill="#2e5e7d" stroke={INK} strokeWidth={6} />
        ))}
        <path d="M0,1306 L1080,1306" stroke="#7d6a54" strokeWidth={26} />
        {/* sungai */}
        <rect x={0} y={1470} width={VW} height={450} fill="#2e5e7d" />
        <rect x={0} y={1470} width={VW} height={450} fill="#e87a4d" opacity={0.16} />
        {Array.from({ length: 22 }, (_, i) => {
          const x = mod(hsh(i * 5) * 1160 + f * (1.6 + (i % 3)), 1160) - 40;
          return <path key={i} d={`M ${x},${1520 + (i % 6) * 62} q 44,-16 88,0`} stroke="#bfe6f7" strokeWidth={8} fill="none" strokeLinecap="round" opacity={0.55} />;
        })}
        <ellipse cx={836} cy={1620} rx={150} ry={190} fill="#ffb84d" opacity={0.2} />
        {/* perahu bergerak ke kanan, hadap kanan; sosok terbungkus kain putih hormat */}
        <g transform={`translate(${boatX} ${1610 + Math.sin(f / 14) * 8})`}>
          <ellipse cx={0} cy={66} rx={300} ry={30} fill="#000" opacity={0.25} />
          <path d="M -300,-30 L 300,-30 L 226,64 L -226,64 Z" fill="#6e4a2c" stroke="#fff" strokeWidth={16} strokeLinejoin="round" />
          <path d="M -300,-30 L 300,-30 L 226,64 L -226,64 Z" fill="#6e4a2c" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
          <path d="M -238,-34 Q -210,-140 0,-146 Q 210,-140 238,-34 Z" fill="#fdf6e0" stroke="#fff" strokeWidth={14} strokeLinejoin="round" />
          <path d="M -238,-34 Q -210,-140 0,-146 Q 210,-140 238,-34 Z" fill="#fdf6e0" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
          <path d="M0,-146 L0,-40" stroke="#e8c33d" strokeWidth={13} />
          <path d="M-34,-108 L34,-108" stroke="#b03a3a" strokeWidth={11} strokeLinecap="round" />
          <path d="M 300,-30 L 392,-96" stroke="#4a3421" strokeWidth={17} strokeLinecap="round" />
          <path d="M-330,44 q -70,20 -130,4 M330,44 q 70,20 130,4" stroke="#bfe6f7" strokeWidth={9} fill="none" strokeLinecap="round" opacity={0.7} />
        </g>
        <Dust f={f} n={18} /><Vig id="h12" />
      </g>
    );
  }),
  // 13 Roma marah besar: kerumunan
  shot(12, (f) => (
    <g>
      <Hall f={f} id="h13" />
      {[190, 420, 650, 880].map((x, i) => (
        <Cleric key={x} x={x} y={G + 84 - (i % 2) * 30} s={0.94 - (i % 2) * 0.1}
          robe={["#274a7d", "#7d4a2d", "#1f6e6a", "#5e4a72"][i]} trim="#f2e2c4" hair="#2c2118"
          mood="determined" blink={blinkAt(f, 33 + i * 3)} look={[0, -4]}
          armL={-132 + Math.sin(f / 6 + i * 2) * 14} elbowL={-16} armR={132 - Math.cos(f / 6 + i * 2) * 14} elbowR={16}
          bob={Math.abs(Math.sin(f / 7 + i * 2)) * 12} />
      ))}
      <Dust f={f} n={36} /><Vig id="h13" />
    </g>
  )),
  // 14 Stephen digulingkan + dipenjara (jeruji, tanpa kekerasan)
  shot(13, (f) => (
    <g>
      <Hall f={f} id="h14" dark banners={false} />
      <rect x={210} y={330} width={660} height={1240} fill="#1d1626" opacity={0.55} />
      <Cleric x={540} y={G + 72} s={1.06} {...STEPHEN} mood="sad" blink={blinkAt(f, 41)} look={[0, 12]}
        armL={-118} elbowL={-36} armR={118} elbowR={36} sweat={0.85} bob={8} />
      <g stroke="#3c4048" strokeLinecap="round">
        {[300, 420, 540, 660, 780].map((x) => <path key={x} d={`M ${x},330 L ${x},1570`} strokeWidth={34} />)}
        <path d="M210,620 L870,620 M210,1240 L870,1240" strokeWidth={30} />
      </g>
      <g stroke="#8a8a96" strokeLinecap="round" opacity={0.8}>
        {[292, 412, 532, 652, 772].map((x) => <path key={x} d={`M ${x},340 L ${x},1560`} strokeWidth={8} />)}
      </g>
      <Candle x={128} f={f} s={0.84} seed={9} />
      <Dust f={f} /><Vig id="h14" />
    </g>
  )),
  // 15 nama dipulihkan, dimakamkan kembali dengan hormat (cahaya pagi)
  shot(14, (f) => (
    <g>
      <Hall f={f} id="h15" />
      <polygon points="440,360 640,360 920,1560 160,1560" fill="#fff3b0" opacity={0.16} />
      <Tomb x={460} s={1.0} plaque />
      <Candle x={140} f={f} s={0.84} seed={2} />
      <Cleric x={900} y={G + 76} s={0.94} robe="#fdf6e0" trim="#1f6e6a" mitre beard="#8a8a96" mood="happy" blink={blinkAt(f, 43)}
        look={[-10, 4]} armL={-84 + Math.sin(f / 16) * 6} elbowL={-18} armR={30} />
      <Dust f={f} /><Vig id="h15" />
    </g>
  )),
  // 16 berkas dibakar + pengadilan orang mati dilarang
  shot(15, (f) => (
    <g>
      <Hall f={f} id="h16" dark />
      {/* anglo api ter-anchor */}
      <g transform={`translate(430 ${G + 92})`}>
        <ellipse cx={0} cy={16} rx={280} ry={32} fill="#000" opacity={0.3} />
        <path d="M -240,-170 L 240,-170 L 170,0 L -170,0 Z" fill="#3c4048" stroke="#fff" strokeWidth={16} strokeLinejoin="round" />
        <path d="M -240,-170 L 240,-170 L 170,0 L -170,0 Z" fill="#3c4048" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
        <ellipse cx={0} cy={-170} rx={240} ry={42} fill="#26262e" stroke={INK} strokeWidth={7} />
        {[0, 1, 2, 3, 4].map((i) => {
          const fx = -150 + i * 74, fh = 190 + Math.sin(f / 4 + i * 2.2) * 46;
          return (
            <path key={i} d={`M ${fx},-176 Q ${fx + 44},${-176 - fh * 0.55} ${fx + Math.sin(f / 5 + i) * 18},${-176 - fh} Q ${fx - 44},${-176 - fh * 0.55} ${fx},-176 Z`}
              fill={i % 2 ? "#ffb84d" : "#e87a2d"} opacity={0.92} stroke="#c95a1e" strokeWidth={4} strokeLinejoin="round" />
          );
        })}
        <g transform="rotate(-18) translate(-60 -250)">
          <rect x={-120} y={-36} width={240} height={72} rx={34} fill="#f7ead0" stroke={INK} strokeWidth={6} />
          <ellipse cx={-120} cy={0} rx={20} ry={36} fill="#e8d5ae" stroke={INK} strokeWidth={5} />
        </g>
        {Array.from({ length: 16 }, (_, i) => {
          const x = -170 + hsh(i * 7) * 340 + Math.sin(f / 9 + i * 3) * 22;
          const y = -240 - mod(f * (2.4 + (i % 3)) + i * 90, 420);
          return <circle key={i} cx={x} cy={y} r={4 + (i % 3) * 2} fill="#ffd94d" opacity={0.75} />;
        })}
      </g>
      <Cleric x={856} y={G + 78} s={0.92} {...DEACON} mood="determined" blink={blinkAt(f, 45)} look={[-10, 2]}
        armL={-96 + Math.sin(f / 12) * 8} elbowL={-20} armR={28} />
      <g transform={`translate(760 ${G - 940}) scale(${pop(f, 52)})`}>
        <circle r={104} fill="#fdf6e0" stroke="#fff" strokeWidth={14} />
        <circle r={104} fill="#fdf6e0" stroke="#b03a3a" strokeWidth={17} />
        <path d="M-52,26 L52,26 M0,26 L0,-40 M-34,-58 L34,-58" stroke="#3a2a18" strokeWidth={17} strokeLinecap="round" />
        <path d="M-74,74 L74,-74" stroke="#b03a3a" strokeWidth={24} strokeLinecap="round" />
      </g>
      <Dust f={f} n={30} /><Vig id="h16" />
    </g>
  )),
  // 17 pelajaran: bayangan dendam mengejar takhta
  shot(16, (f) => (
    <g>
      <Hall f={f} id="h17" dark />
      <Candle x={946} f={f} s={0.9} seed={4} />
      <path d={`M 880,${G + 80} L 300,${G + 150} L 340,${G + 196} L 900,${G + 130} Z`} fill="#140d24" opacity={0.55} />
      {seatedFormosus(400, 1.0)}
      <Cleric x={862} y={G + 70} s={1.02} {...STEPHEN} mood="smug" blink={blinkAt(f, 47)} look={[-10, 0]}
        armL={-92 + Math.sin(f / 10) * 6} elbowL={0} armR={30} elbowR={-28} />
      <Dust f={f} /><Vig id="h17" />
    </g>
  )),
  // 18 peristiwa paling aneh: rohaniwan garuk kepala + tanda tanya
  shot(17, (f) => (
    <g>
      <Hall f={f} id="h18" />
      {seatedFormosus(540, 0.88)}
      {[196, 884].map((x, i) => (
        <Cleric key={x} x={x} y={G + 92} s={0.86} robe={i ? "#274a7d" : "#1f6e6a"} trim="#f2e2c4" hair="#2c2118"
          mood="surprised" blink={blinkAt(f, 49 + i * 4)} look={[i ? -8 : 8, -6]}
          armL={i ? -40 : -148 + Math.sin(f / 6) * 12} elbowL={i ? -20 : -52}
          armR={i ? 148 - Math.sin(f / 6) * 12 : 40} elbowR={i ? 52 : -20} sweat={0.8} />
      ))}
      {[330, 540, 750].map((x, i) => (
        <g key={x} transform={`translate(${x} ${G - 1060 - (i % 2) * 90}) scale(${pop(f, 26 + i * 22)})`}>
          <circle r={58} fill="#ffd94d" stroke="#fff" strokeWidth={13} />
          <circle r={58} fill="#ffd94d" stroke={INK} strokeWidth={7} />
          <text x={0} y={32} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={80} fill="#3a2a18">?</text>
        </g>
      ))}
      <Dust f={f} /><Vig id="h18" />
    </g>
  )),
  // 19 nama bersih kembali: fajar, makam bunga, merpati putih
  shot(18, (f) => {
    const doveX = lerp(180, 820, eio(ramp(f, 10, 120)));
    const doveY = 520 - Math.sin(ramp(f, 10, 120) * Math.PI) * 130 + Math.sin(f / 6) * 10;
    const flap = Math.sin(f / 3.4) * 34;
    return (
      <g>
        <Sky id="h19" top="#4a7dc9" mid="#f2a65e" bot="#ffe9b8" />
        <circle cx={540} cy={980} r={260} fill="#ffd94d" opacity={0.24} />
        <circle cx={540} cy={980} r={150} fill="#ffd94d" stroke={INK} strokeWidth={7} />
        <polygon points="540,980 120,1560 960,1560" fill="#ffe9a8" opacity={0.14} />
        <g fill="#5e4a72" opacity={0.85}>
          <path d="M40,1400 L40,1080 L180,1080 L180,1400 Z M84,1080 Q110,980 136,1080 Z" />
          <path d="M900,1400 L900,1020 L972,1020 L972,1400 Z M884,1020 L936,936 L988,1020 Z" />
        </g>
        <rect x={0} y={G - 110} width={VW} height={VH - G + 110} fill="#7d9d4a" />
        <path d={`M0,${G - 110} L1080,${G - 110} L1080,${G - 30} Q 540,${G - 90} 0,${G - 30} Z`} fill="#93b85c" />
        {Array.from({ length: 30 }, (_, i) => (
          <g key={i} transform={`translate(${hsh(i * 11) * 1080} ${G + 40 + hsh(i * 7) * 300})`}>
            <path d="M0,0 q 4,-30 12,-44" stroke="#3d7d3a" strokeWidth={7} fill="none" strokeLinecap="round" />
            <circle cx={14} cy={-50} r={13} fill={["#e87a9d", "#f2f2f2", "#e8c33d"][i % 3]} stroke={INK} strokeWidth={4} />
          </g>
        ))}
        <Tomb x={540} s={1.06} plaque />
        <Candle x={150} f={f} s={0.8} seed={2} /><Candle x={938} f={f} s={0.8} seed={5} />
        {/* merpati putih terbang searah hadap (ke kanan) */}
        <g transform={`translate(${doveX} ${doveY})`}>
          <ellipse cx={0} cy={0} rx={74} ry={44} fill="#ffffff" stroke="#fff" strokeWidth={12} />
          <ellipse cx={0} cy={0} rx={74} ry={44} fill="#ffffff" stroke={INK} strokeWidth={6} />
          <circle cx={66} cy={-30} r={32} fill="#ffffff" stroke={INK} strokeWidth={6} />
          <circle cx={76} cy={-38} r={7} fill={INK} />
          <path d="M96,-28 L132,-18 L96,-8 Z" fill="#e8a33d" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <path d={`M-8,-16 Q -70,${-96 - flap} -140,${-70 - flap} Q -76,-30 -30,6 Z`} fill="#f2f2f2" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          <path d="M-70,6 L-142,-16 L-128,26 L-150,44 L-66,34 Z" fill="#e8ecf2" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        </g>
        <Dust f={f} n={18} /><Vig id="h19" />
      </g>
    );
  }),
  // 20 penutup debat komentar (amandemen formula)
  shot(19, (f) => (
    <g>
      <Hall f={f} id="h20" />
      <Candle x={140} f={f} s={0.88} seed={1} /><Candle x={948} f={f} s={0.88} seed={4} />
      <Cleric x={300} y={G + 72} s={1.04} {...STEPHEN} mood="smug" blink={blinkAt(f, 51)} look={[10, 0]}
        armR={92 + Math.sin(f / 10) * 8} elbowR={-24} armL={-26} />
      {seatedFormosus(800, 0.92)}
      <g transform={`translate(540 ${G - 980}) scale(${pop(f, 30)})`}>
        <circle r={76} fill="#ffd94d" stroke="#fff" strokeWidth={15} />
        <circle r={76} fill="#ffd94d" stroke={INK} strokeWidth={8} />
        <text x={0} y={42} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={104} fill="#3a2a18">?</text>
      </g>
      <Dust f={f} /><Vig id="h20" />
    </g>
  )),
];

// Amandemen formula: cut lebih sering (±2-3 dtk) — paruh kedua shot panjang
// dipotong ke framing lebih dekat (kamera tetap DIAM per shot); shot 7 paruh
// kedua = beat diremehkan: pendukung Formosus dibungkam faksi Stephen.
const Diremehkan: React.FC<{ f: number }> = ({ f }) => (
  <g>
    <Hall f={f} id="h7b" dark />
    <Candle x={150} f={f} s={0.9} seed={3} />
    <Cleric x={330} y={G + 76} s={1.02} {...DEACON} mood="sad" blink={blinkAt(f, 53)} look={[10, 4]}
      armR={118} elbowR={-30} armL={-30} sweat={0.85} bob={6} />
    <g transform={`translate(330 ${G - 940}) scale(${pop(f, 8)})`}>
      <ellipse rx={118} ry={76} fill="#ffffff" stroke="#fff" strokeWidth={12} />
      <ellipse rx={118} ry={76} fill="#ffffff" stroke={INK} strokeWidth={7} />
      <path d="M-30,64 L-52,118 L26,70 Z" fill="#ffffff" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      <g fill="#3a2a18"><circle cx={-44} cy={0} r={13} /><circle cx={0} cy={0} r={13} /><circle cx={44} cy={0} r={13} /></g>
      <path d="M-96,-58 L96,58 M96,-58 L-96,58" stroke="#b03a3a" strokeWidth={20} strokeLinecap="round" />
    </g>
    <Cleric x={790} y={G + 72} s={1.06} robe="#7d1f2d" trim="#e8c33d" hair="#241a12" mood="determined" blink={blinkAt(f, 55)}
      look={[-10, 0]} armL={-122 + Math.sin(f / 8) * 6} elbowL={-10} armR={30} elbowR={-26} />
    <Dust f={f} /><Vig id="h7b" />
  </g>
);
[1, 2, 4, 5, 10, 14, 16, 17].forEach((i) => {
  const orig = shots[i].render, dur = shots[i].to - shots[i].from;
  shots[i].render = (f, p) => f < dur / 2 ? orig(f, p) : (
    <g transform="translate(-189 -315) scale(1.35)">{orig(f, p)}</g>
  );
});
{
  const orig = shots[6].render, dur = shots[6].to - shots[6].from;
  shots[6].render = (f, p) => f < dur / 2 ? orig(f, p) : <Diremehkan f={f - Math.floor(dur / 2)} />;
}

export const Film: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: "#3d2a5e" }}>
      <Shots f={f} shots={shots} />
      <Captions f={f} words={WORDS} chunks={CHUNKS} />
    </AbsoluteFill>
  );
};
