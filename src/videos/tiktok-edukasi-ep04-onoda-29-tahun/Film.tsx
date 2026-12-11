import React from "react";
import { useCurrentFrame } from "remotion";
import { Captions, Figure, INK, Shots, ShotDef, blinkAt, clamp01, eio, lerp, mix, pop, ramp, rnd } from "./kit";
import { CHUNKS, CUES, WORDS } from "./words";

export const FILM_FRAMES = 1755;
const STARTS = [0, ...CUES.slice(1).map((c) => c - 4)];
const shot = (i: number, render: ShotDef["render"], z1 = 1.05): ShotDef => ({
  from: STARTS[i], to: i + 1 < STARTS.length ? STARTS[i + 1] : FILM_FRAMES, z0: 1, z1, fx: 540, fy: 900, render,
});
const FONT = "Inter, Arial, Helvetica, sans-serif";
const OLIVE = "#5a6238";

const Sky: React.FC<{ top: string; mid: string; bot: string }> = ({ top, mid, bot }) => (
  <g><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stopColor={top} /><stop offset="55%" stopColor={mid} /><stop offset="100%" stopColor={bot} />
  </linearGradient></defs><rect width={1080} height={1920} fill="url(#sky)" /></g>
);
const Vignette = () => (
  <g><defs><radialGradient id="vig" cx="50%" cy="46%" r="75%">
    <stop offset="62%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="0.44" />
  </radialGradient></defs><rect width={1080} height={1920} fill="url(#vig)" /></g>
);
const Sun: React.FC<{ x: number; y: number; r?: number; dim?: number; poolY?: number }> = ({ x, y, r = 78, dim = 0, poolY = 1470 }) => (
  <g opacity={1 - dim * 0.7}>
    <polygon points={`${x},${y} ${x - 430},${poolY} ${x + 430},${poolY}`} fill="#ffe9a8" opacity={0.15} />
    <ellipse cx={x} cy={poolY} rx={430} ry={52} fill="#ffe9a8" opacity={0.17} />
    <circle cx={x} cy={y} r={r * 1.55} fill="#ffdf8a" opacity={0.26} />
    <circle cx={x} cy={y} r={r} fill={mix("#ffd94d", "#9a958a", dim)} stroke={INK} strokeWidth={7} />
  </g>
);
const Moon: React.FC<{ x: number; y: number; poolY?: number }> = ({ x, y, poolY = 1470 }) => (
  <g><polygon points={`${x},${y} ${x - 370},${poolY} ${x + 370},${poolY}`} fill="#dfe9ff" opacity={0.11} />
    <ellipse cx={x} cy={poolY} rx={370} ry={46} fill="#dfe9ff" opacity={0.12} />
    <circle cx={x} cy={y} r={60} fill="#f4f1e2" stroke={INK} strokeWidth={7} />
    <circle cx={x - 18} cy={y - 10} r={11} fill="#ddd8c4" /><circle cx={x + 17} cy={y + 19} r={8} fill="#ddd8c4" /></g>
);
const Lamp: React.FC<{ x: number; y: number; poolY?: number; f: number }> = ({ x, y, poolY = 1500, f }) => (
  <g><polygon points={`${x},${y} ${x - 330},${poolY} ${x + 330},${poolY}`} fill="#ffcf7a" opacity={0.16 + Math.sin(f / 5) * 0.02} />
    <ellipse cx={x} cy={poolY} rx={330} ry={44} fill="#ffcf7a" opacity={0.16} />
    <circle cx={x} cy={y} r={52} fill="#ffdf9a" opacity={0.4} />
    <path d={`M${x - 26},${y - 42} L${x + 26},${y - 42} L${x + 34},${y + 38} L${x - 34},${y + 38} Z`} fill="#3a3f4a" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    <ellipse cx={x} cy={y} rx={17} ry={27} fill="#ffb84d" /></g>
);
const Particles: React.FC<{ f: number; n?: number; color?: string; seed?: string; fall?: number }> = ({ f, n = 24, color = "#ffffff", seed = "p", fall = 0 }) => (
  <g fill={color}>{Array.from({ length: n }).map((_, k) => {
    const x0 = rnd(seed + k) * 1080, y0 = rnd(seed + "y" + k) * 1500;
    const x = ((x0 + f * (0.5 + rnd(seed + "s" + k))) % 1140) - 30;
    const y = fall ? ((y0 + f * fall * (0.7 + rnd(seed + "v" + k) * 0.7)) % 1560) : y0 + Math.sin(f / 20 + k) * 16;
    return <circle key={k} cx={x} cy={y} r={2.5 + rnd(seed + "r" + k) * 4} opacity={0.3 + rnd(seed + "o" + k) * 0.45} />;
  })}</g>
);
const Ground: React.FC<{ y?: number; c1: string; c2: string }> = ({ y = 1430, c1, c2 }) => (
  <g><path d={`M0,${y} Q270,${y - 44} 540,${y - 8} Q810,${y + 24} 1080,${y - 18} L1080,1920 L0,1920 Z`} fill={c1} />
    <path d={`M0,${y + 150} Q360,${y + 100} 720,${y + 150} Q940,${y + 178} 1080,${y + 140} L1080,1920 L0,1920 Z`} fill={c2} /></g>
);
// pohon hutan tropis berlapis
const JungleTree: React.FC<{ x: number; y: number; s?: number; c?: string; trunk?: string }> = ({ x, y, s = 1, c = "#1e5c3a", trunk = "#4a3520" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-16,0 Q-8,-260 6,-470 L26,-470 Q22,-240 30,0 Z" fill={trunk} stroke={INK} strokeWidth={5} />
    <path d="M8,-330 Q-90,-400 -150,-380 M14,-390 Q100,-460 165,-440" stroke={trunk} strokeWidth={17} fill="none" strokeLinecap="round" />
    {[[0, -520, 150], [-140, -420, 105], [150, -470, 115], [-70, -580, 100], [85, -590, 95]].map(([cx, cy, r], k) => (
      <circle key={k} cx={cx} cy={cy} r={r} fill={c} stroke={INK} strokeWidth={6} />
    ))}
    <path d="M-120,-400 q10,120 -8,210 M130,-440 q-6,110 10,190" stroke={c} strokeWidth={9} fill="none" strokeLinecap="round" />
  </g>
);
const Bush: React.FC<{ x: number; y: number; s?: number; c?: string }> = ({ x, y, s = 1, c = "#2a7a48" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill={c} stroke={INK} strokeWidth={6}>
    <circle cx={-70} cy={-34} r={58} /><circle cx={0} cy={-66} r={72} /><circle cx={72} cy={-32} r={56} />
    <path d="M-40,-90 q14,-34 40,-40 M30,-104 q22,-26 48,-24" fill="none" stroke={c} strokeWidth={13} strokeLinecap="round" />
  </g>
);
const Palm: React.FC<{ x: number; y: number; s?: number; dark?: string }> = ({ x, y, s = 1, dark = "#1e6b46" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} strokeLinecap="round">
    <path d="M0,0 Q14,-110 34,-196" fill="none" stroke="#7a5230" strokeWidth={17} />
    {[-70, -38, -8, 24, 56].map((a, k) => {
      const r = (a * Math.PI) / 180;
      return <path key={k} d={`M34,-196 Q${34 + Math.sin(r) * 90},${-196 - Math.cos(r) * 62} ${34 + Math.sin(r) * 168},${-196 - Math.cos(r) * 40 + 58}`} fill="none" stroke={dark} strokeWidth={15} />;
    })}
    <circle cx={22} cy={-186} r={13} fill="#8a5a2b" stroke={INK} strokeWidth={4} /><circle cx={46} cy={-182} r={12} fill="#8a5a2b" stroke={INK} strokeWidth={4} />
  </g>
);
const Tent: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-230,0 L0,-290 L230,0 Z" fill="#6d7248" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
    <path d="M0,-290 L230,0 L60,0 Q30,-150 0,-290 Z" fill="#565c38" />
    <path d="M-62,0 L0,-170 L62,0 Z" fill="#2e3220" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    <line x1={0} y1={-290} x2={0} y2={-352} stroke={INK} strokeWidth={7} strokeLinecap="round" />
  </g>
);
const Hut: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-150} y={-190} width={300} height={190} fill="#8a6b42" stroke={INK} strokeWidth={7} />
    <path d="M-190,-186 L0,-330 L190,-186 Q95,-150 0,-178 Q-95,-150 -190,-186 Z" fill="#a98a4e" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    <path d="M-150,-120 L150,-120 M-150,-62 L150,-62" stroke="#6d5230" strokeWidth={6} />
    <rect x={-42} y={-128} width={84} height={128} fill="#3a2c1c" stroke={INK} strokeWidth={6} />
    <rect x={72} y={-150} width={52} height={52} fill="#ffdf9a" stroke={INK} strokeWidth={5} />
  </g>
);
const Label: React.FC<{ x: number; y: number; text: string; size?: number; bg?: string; fg?: string; rot?: number; scale?: number }> = ({ x, y, text, size = 54, bg = "#16161d", fg = "#ffffff", rot = 0, scale = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${scale})`}>
    <rect x={-(text.length * size * 0.34 + 34)} y={-size * 0.78} width={text.length * size * 0.68 + 68} height={size * 1.5} rx={18} fill={bg} stroke={INK} strokeWidth={6} />
    <text textAnchor="middle" dominantBaseline="middle" fontFamily={FONT} fontWeight={900} fontSize={size} fill={fg}>{text}</text>
  </g>
);
const Leaflet: React.FC<{ x: number; y: number; rot: number; s?: number }> = ({ x, y, rot, s = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <rect x={-52} y={-70} width={104} height={140} rx={6} fill="#fdf6e3" stroke={INK} strokeWidth={5} />
    <circle cx={0} cy={-34} r={17} fill="#c8402e" />
    {[-2, 22, 46].map((yy, k) => <line key={k} x1={-36} y1={yy} x2={36} y2={yy} stroke="#8a8578" strokeWidth={6} strokeLinecap="round" />)}
  </g>
);
const FallingLeaflets: React.FC<{ f: number; n?: number; seed?: string }> = ({ f, n = 9, seed = "lf" }) => (
  <g>{Array.from({ length: n }).map((_, k) => {
    const ph = ((f * 0.55 + k * 53) % 300) / 300;
    const x = 90 + rnd(seed + k) * 900 + Math.sin(f / 13 + k * 2.4) * 56;
    const y = -60 + ph * 1420;
    return <Leaflet key={k} x={x} y={y} rot={Math.sin(f / 9 + k * 2) * 38} s={0.75 + rnd(seed + "s" + k) * 0.5} />;
  })}</g>
);
const Rifle: React.FC<{ rot?: number }> = ({ rot = 0 }) => (
  <g transform={`rotate(${rot})`}>
    <rect x={-11} y={-190} width={22} height={250} rx={9} fill="#6b4423" stroke={INK} strokeWidth={5} />
    <rect x={-6} y={-292} width={12} height={112} fill="#3a3f4a" stroke={INK} strokeWidth={4} />
    <path d="M-11,34 L34,96 L8,116 L-11,66 Z" fill="#7a5230" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    <rect x={-15} y={-96} width={30} height={17} fill="#3a3f4a" stroke={INK} strokeWidth={4} />
  </g>
);
// prajurit: seragam olive, topi militer, ransel, senapan di tangan depan; tua = janggut putih
const Soldier: React.FC<{ x: number; y: number; s?: number; f: number; mood?: "neutral" | "worried" | "happy" | "surprised" | "sad"; walk?: number; facing?: 1 | -1; coat?: string; old?: number; rifle?: boolean; armR?: number; armL?: number; look?: [number, number]; seed?: number; opacity?: number; headTilt?: number }> =
  ({ x, y, s = 1, f, mood = "neutral", walk, facing = 1, coat = OLIVE, old = 0, rifle = true, armR, armL, look, seed = 0, opacity = 1, headTilt }) => (
    <g opacity={opacity}>
      {/* ransel di punggung */}
      <g transform={`translate(${x - facing * 62 * s} ${y - 238 * s}) scale(${s})`}>
        <rect x={-42} y={-78} width={84} height={132} rx={26} fill="#4c5433" stroke={INK} strokeWidth={6} />
        <rect x={-42} y={-78} width={84} height={38} rx={18} fill="#3d4429" stroke={INK} strokeWidth={5} />
        <circle cx={0} cy={8} r={11} fill="#c9b458" stroke={INK} strokeWidth={4} />
      </g>
      <Figure x={x} y={y} s={s} facing={facing} coat={coat} coatDark={mix(coat, "#000000", 0.3)} mood={mood}
        walk={walk} blink={blinkAt(f, seed)} look={look ?? [4, -3]} armR={armR ?? -34} armL={armL}
        hair={old > 0.5 ? "bun" : "tuft"} hairColor="#d8d4c8" headTilt={headTilt}
        holdR={rifle ? <g transform="translate(6 -6)"><Rifle rot={14} /></g> : undefined} />
      {/* topi militer */}
      <g transform={`translate(${x} ${y - 398 * s}) scale(${s * facing} ${s})`}>
        <path d="M-58,14 Q-54,-40 0,-44 Q54,-40 58,14 Z" fill={mix(coat, "#000000", 0.12)} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <path d="M14,12 L104,24 Q106,38 84,38 L14,28 Z" fill={mix(coat, "#000000", 0.3)} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <circle cx={0} cy={-16} r={10} fill="#e8c84a" stroke={INK} strokeWidth={4} />
      </g>
      {/* janggut putih saat tua */}
      {old > 0.02 && <path d={`M${x - 44 * s},${y - 322 * s} Q${x},${y - 238 * s} ${x + 44 * s},${y - 322 * s} Q${x + 26 * s},${y - 282 * s} ${x},${y - 288 * s} Q${x - 26 * s},${y - 282 * s} ${x - 44 * s},${y - 322 * s} Z`}
        fill="#e8e4d8" stroke={INK} strokeWidth={4.5} opacity={old} />}
    </g>
  );
const Explorer: React.FC<{ x: number; y: number; s?: number; f: number; walk?: number; facing?: 1 | -1; mood?: "neutral" | "happy" | "surprised" | "worried"; armR?: number; armL?: number; seed?: number }> =
  ({ x, y, s = 1, f, walk, facing = 1, mood = "happy", armR, armL, seed = 20 }) => (
    <g>
      <g transform={`translate(${x - facing * 60 * s} ${y - 240 * s}) scale(${s})`}>
        <rect x={-44} y={-84} width={88} height={142} rx={28} fill="#e07a26" stroke={INK} strokeWidth={6} />
        <rect x={-44} y={-84} width={88} height={40} rx={19} fill="#b85c1a" stroke={INK} strokeWidth={5} />
      </g>
      <Figure x={x} y={y} s={s} facing={facing} coat="#2e7fc2" coatDark="#1e5a8c" mood={mood} walk={walk}
        blink={blinkAt(f, seed)} look={[5, -2]} armR={armR} armL={armL} hair="tuft" />
      <g transform={`translate(${x} ${y - 402 * s}) scale(${s})`}>
        <ellipse cx={0} cy={12} rx={96} ry={20} fill="#c9a458" stroke={INK} strokeWidth={6} />
        <path d="M-52,10 Q-48,-44 0,-48 Q48,-44 52,10 Z" fill="#dcbc72" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <path d="M-52,-6 L52,-6 L52,8 L-52,8 Z" fill="#7a4a2a" />
      </g>
    </g>
  );
const Plane: React.FC<{ x: number; y: number; s?: number; flip?: boolean }> = ({ x, y, s = 1, flip }) => (
  <g transform={`translate(${x} ${y}) scale(${(flip ? -1 : 1) * s} ${s})`}>
    <path d="M-260,20 Q-270,-34 -180,-44 L150,-44 Q258,-40 292,6 Q258,44 140,48 L-170,48 Q-248,46 -260,20 Z" fill="#c9ced6" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    <path d="M-236,-38 L-300,-128 L-226,-128 L-150,-44 Z" fill="#8a93a6" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    <path d="M-30,34 L70,150 L150,150 L96,40 Z" fill="#8a93a6" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    {[-150, -90, -30, 30, 90, 150].map((wx, k) => <circle key={k} cx={wx} cy={-12} r={15} fill="#7ab5d9" stroke={INK} strokeWidth={4.5} />)}
    <path d="M196,-38 Q246,-30 268,2 L196,4 Z" fill="#33506e" stroke={INK} strokeWidth={5} />
  </g>
);

// ---------- 16 shot ----------
const SHOTS: ShotDef[] = [
  // 1 hook: hutan dini hari, selebaran jatuh, Onoda di semak; 1945 -> +29 tahun
  shot(0, (f) => (
    <g>
      <Sky top="#10182e" mid="#1e3350" bot="#3d5d6e" />
      {Array.from({ length: 36 }).map((_, k) => <circle key={k} cx={rnd("st" + k) * 1080} cy={rnd("sty" + k) * 620} r={1.8 + rnd("str" + k) * 2.4} fill="#ffffff" opacity={0.4 + rnd("sto" + k) * 0.55} />)}
      <Moon x={205} y={265} poolY={1480} />
      <JungleTree x={120} y={1480} s={1.15} c="#163d2a" /><JungleTree x={960} y={1470} s={1.25} c="#143824" />
      <JungleTree x={540} y={1440} s={0.85} c="#1a4a32" />
      <Ground y={1430} c1="#1e4630" c2="#14301f" />
      <FallingLeaflets f={f} n={8} />
      <Bush x={790} y={1610} s={1.05} c="#1e5c3a" />
      <Soldier x={660} y={1560} s={1.05} f={f} mood="worried" look={[-6, -9]} armR={-52} seed={1} /><Bush x={240} y={1570} s={1.05} c="#1a5033" /><Bush x={980} y={1580} c="#1e5c3a" />
      <Label x={330} y={640} text="1945" size={92} scale={pop(f, 40, 12)} />
      <Label x={560} y={800} text="+29 TAHUN KEMUDIAN" size={54} bg="#c8402e" scale={pop(f, 104, 12)} />
      <Particles f={f} seed="h1" color="#ffe9a8" n={22} />
      <Vignette />
    </g>
  ), 1.035),
  // 2 nama: Onoda muda pagi di kamp
  shot(1, (f) => (
    <g>
      <Sky top="#2f6ba8" mid="#7ab5d9" bot="#f7e3b0" />
      <Sun x={880} y={280} r={72} poolY={1480} />
      <JungleTree x={110} y={1470} s={1} c="#1e5c3a" /><Palm x={975} y={1480} s={1.05} />
      <Ground y={1430} c1="#3d7d4a" c2="#2a5c34" />
      <Tent x={265} y={1490} s={0.92} />
      <Soldier x={640} y={1580} s={1.08} f={f} mood="neutral" look={[3, -2]} armR={-30} seed={2} />
      <Label x={540} y={330} text="HIROO ONODA" size={66} scale={pop(f, 18, 12)} />
      <Particles f={f} seed="h2" color="#fff6d8" />
      <Vignette />
    </g>
  )),
  // 3 ditugaskan di Pulau Lubang: peta pulau + pantai
  shot(2, (f) => (
    <g>
      <Sky top="#2f83c4" mid="#8ecdf0" bot="#cdeef5" />
      <Sun x={180} y={270} r={70} poolY={1300} />
      {/* laut + pulau */}
      <path d="M0,1080 Q270,1030 540,1072 Q810,1110 1080,1062 L1080,1920 L0,1920 Z" fill="#2e7fc2" />
      {[1180, 1300, 1430].map((y, k) => <path key={k} d={`M60,${y} q60,-22 120,0 q60,22 120,0 M640,${y + 30} q60,-22 120,0 q60,22 120,0`} stroke="#bfe0f5" strokeWidth={7} fill="none" strokeLinecap="round" opacity={0.75} />)}
      <path d="M170,1120 Q330,920 580,900 Q860,890 940,1060 Q880,1180 600,1190 Q300,1200 170,1120 Z" fill="#4da35e" stroke={INK} strokeWidth={7} />
      <JungleTree x={420} y={1120} s={0.62} /><JungleTree x={680} y={1110} s={0.72} c="#1a5033" /><Palm x={300} y={1140} s={0.8} /><Palm x={830} y={1130} s={0.75} />
      {/* pin lokasi */}
      <g transform={`translate(565 800) scale(${pop(f, 30, 12)})`}>
        <path d="M0,120 Q-72,30 -72,-28 A72,72 0 1 1 72,-28 Q72,30 0,120 Z" fill="#c8402e" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
        <circle cy={-28} r={30} fill="#ffffff" stroke={INK} strokeWidth={5} />
      </g>
      <Label x={540} y={560} text="PULAU LUBANG • FILIPINA" size={52} scale={pop(f, 44, 12)} />
      <Ground y={1560} c1="#e8d9a8" c2="#d4c084" />
      <Soldier x={lerp(280, 640, ramp(f, 0, 84))} y={1690} s={0.92} f={f} mood="neutral" walk={f * 0.32} seed={3} />
      <Particles f={f} seed="h3" color="#ffffff" />
      <Vignette />
    </g>
  )),
  // 4 perintah: jangan pernah menyerah (tenda sore, lampu minyak)
  shot(3, (f) => (
    <g>
      <Sky top="#3a2f4a" mid="#8c5a52" bot="#e8a86a" />
      <Sun x={150} y={1050} r={84} dim={0.15} poolY={1490} />
      <JungleTree x={975} y={1470} s={1.05} c="#274a36" />
      <Ground y={1430} c1="#3d5c3a" c2="#2a4228" />
      <Tent x={540} y={1470} s={1.18} />
      <Lamp x={540} y={1180} poolY={1520} f={f} />
      {/* komandan menyerahkan kertas perintah */}
      <Soldier x={330} y={1580} s={1} f={f} mood="neutral" coat="#4a4a42" old={0.85} rifle={false} armR={72} look={[6, 0]} seed={4} />
      <g transform={`translate(478 1330) rotate(-6) scale(${pop(f, 12, 10)})`}>
        <rect x={-56} y={-76} width={112} height={152} rx={7} fill="#fdf6e3" stroke={INK} strokeWidth={6} />
        <circle cy={-38} r={18} fill="#c8402e" />
        {[-4, 22, 48].map((yy, k) => <line key={k} x1={-38} y1={yy} x2={38} y2={yy} stroke="#8a8578" strokeWidth={6} strokeLinecap="round" />)}
      </g>
      <Soldier x={740} y={1580} s={1} f={f} facing={-1} mood="neutral" armR={-58} look={[-5, -2]} seed={5} />
      <Label x={540} y={420} text="JANGAN PERNAH MENYERAH" size={52} bg="#c8402e" scale={pop(f, 38, 11)} />
      <Particles f={f} seed="h4" color="#ffdf9a" n={20} />
      <Vignette />
    </g>
  )),
  // 5 bersembunyi di hutan: jalan ke kanan masuk hutan lebat, parallax berlawanan
  shot(4, (f) => {
    const px = -f * 2.1;
    return <g>
      <Sky top="#24405e" mid="#3d6b6e" bot="#7a9a6a" />
      <Sun x={890} y={300} r={62} dim={0.3} poolY={1480} />
      <g transform={`translate(${px * 0.35} 0)`}>
        <JungleTree x={200} y={1460} s={1.1} c="#1a5033" /><JungleTree x={700} y={1450} s={0.95} c="#1e5c3a" /><JungleTree x={1180} y={1460} s={1.1} c="#163d2a" />
      </g>
      <Ground y={1430} c1="#2a5c38" c2="#1c4226" />
      <Soldier x={lerp(240, 700, ramp(f, 0, 92))} y={1570} s={1} f={f} mood="worried" walk={f * 0.34} look={[6, -4]} seed={6} />
      <g transform={`translate(${px} 0)`}>
        <Bush x={180} y={1600} s={1.2} /><Bush x={620} y={1620} s={1.35} c="#22663f" /><Bush x={1060} y={1600} s={1.2} /><Bush x={1480} y={1620} s={1.3} />
      </g>
      <Particles f={f} seed="h5" color="#d8ecc8" n={22} />
      <Vignette />
    </g>;
  }),
  // 6 selebaran disebar dari pesawat
  shot(5, (f) => (
    <g>
      <Sky top="#2f6ba8" mid="#7ab5d9" bot="#d8ecc8" />
      <Sun x={165} y={270} r={68} poolY={1480} />
      <g transform={`translate(${lerp(-240, 1300, ramp(f, 0, 112))} 430)`}><Plane x={0} y={0} s={0.92} /></g>
      <JungleTree x={120} y={1470} c="#1e5c3a" /><JungleTree x={965} y={1460} s={1.1} c="#1a5033" />
      <Ground y={1430} c1="#3d7d4a" c2="#2a5c34" />
      <FallingLeaflets f={f} n={13} seed="lf6" />
      <Soldier x={540} y={1570} s={1} f={f} mood="surprised" look={[0, -9]} armR={-95} seed={7} />
      <Bush x={250} y={1590} s={1.1} /><Bush x={850} y={1600} s={1.15} c="#22663f" />
      <Particles f={f} seed="h6" color="#ffffff" n={18} />
      <Vignette />
    </g>
  )),
  // 7 mengira propaganda musuh: close-up, geleng, tanda X
  shot(6, (f) => (
    <g>
      <Sky top="#1c3350" mid="#2e5238" bot="#4a6b42" />
      <Moon x={890} y={260} poolY={1480} />
      <JungleTree x={110} y={1470} s={1.1} c="#163d2a" /><JungleTree x={975} y={1460} c="#143824" />
      <Ground y={1430} c1="#22482c" c2="#16301d" />
      <Soldier x={430} y={1600} s={1.14} f={f} mood="worried" rifle={false} armR={64} armL={-18}
        headTilt={Math.sin(f / 6) * 7 * ramp(f, 34, 52)} look={[7, 2]} seed={8} />
      <g transform={`translate(720 1180) rotate(${Math.sin(f / 7) * 6})`}>
        <Leaflet x={0} y={0} rot={0} s={1.9} />
        <g opacity={ramp(f, 40, 56)} stroke="#e03c2a" strokeWidth={26} strokeLinecap="round">
          <line x1={-92} y1={-118} x2={92} y2={118} /><line x1={92} y1={-118} x2={-92} y2={118} />
        </g>
      </g>
      <Label x={540} y={470} text="PROPAGANDA MUSUH?" size={56} bg="#c8402e" rot={-3} scale={pop(f, 42, 11)} />
      <Particles f={f} seed="h7" color="#ffe9a8" n={20} />
      <Vignette />
    </g>
  )),
  // 8 rekan pergi satu per satu
  shot(7, (f) => (
    <g>
      <Sky top="#3a3f5e" mid="#6b6b7a" bot="#c2a97e" />
      <Sun x={880} y={320} r={64} dim={0.45} poolY={1480} />
      <JungleTree x={130} y={1470} c="#274a36" /><JungleTree x={960} y={1460} s={0.95} c="#22402e" />
      <Ground y={1430} c1="#3d5c3a" c2="#2a4228" />
      {[0, 1, 2].map((k) => {
        const start = 14 + k * 26, p = ramp(f, start, start + 58);
        return <Soldier key={k} x={lerp(560 + k * 60, 1240, eio(p))} y={1560 - k * 26} s={0.92 - k * 0.05} f={f}
          mood="sad" walk={p > 0 && p < 1 ? f * 0.34 : 0} coat={mix(OLIVE, "#3a3f4a", k * 0.25)}
          opacity={1 - p * 0.85} seed={9 + k} />;
      })}
      <Soldier x={330} y={1580} s={1.02} f={f} mood="sad" look={[7, 0]} armR={-18} seed={12} />
      <Bush x={180} y={1600} s={1.1} c="#22663f" />
      <Particles f={f} seed="h8" color="#e8dcc0" n={20} />
      <Vignette />
    </g>
  )),
  // 9 bertahan sendirian bertahun-tahun: gubuk, musim + tahun berputar, janggut tumbuh
  shot(8, (f) => {
    const year = 1946 + Math.floor(ramp(f, 6, 92) * 27);
    const rain = Math.floor(f / 30) % 2 === 1;
    return <g>
      <Sky top={rain ? "#2c3e5e" : "#2f6ba8"} mid={rain ? "#4a6076" : "#7ab5d9"} bot={rain ? "#7d94a6" : "#f7e3b0"} />
      {rain
        ? <g fill="#4a5566">{[240, 540, 840].map((x, k) => <g key={k}><circle cx={x} cy={330} r={86} /><circle cx={x + 84} cy={356} r={64} /><circle cx={x - 84} cy={356} r={60} /></g>)}</g>
        : <Sun x={875} y={290} r={70} poolY={1480} />}
      <JungleTree x={105} y={1470} s={1.05} c="#1a5033" /><Palm x={980} y={1480} />
      <Ground y={1430} c1="#356b3f" c2="#244c2c" />
      <Hut x={360} y={1500} s={1.05} />
      {/* api kecil di depan gubuk */}
      <g transform="translate(640 1540)">
        <path d="M-52,26 L52,-8 M-52,-8 L52,26" stroke="#6b4423" strokeWidth={15} strokeLinecap="round" />
        <path d={`M0,${-64 - Math.sin(f / 4) * 12} Q34,-18 16,16 Q0,30 -16,16 Q-34,-18 0,${-64 - Math.sin(f / 4) * 12} Z`} fill="#ff8c2e" stroke={INK} strokeWidth={5} />
        <path d="M0,-34 Q18,-8 8,12 Q0,20 -8,12 Q-18,-8 0,-34 Z" fill="#ffd94d" />
        <ellipse cx={0} cy={40} rx={120} ry={20} fill="#ffcf7a" opacity={0.25} />
      </g>
      <Soldier x={800} y={1580} s={1} f={f} mood="neutral" old={ramp(f, 10, 90)} look={[-5, 2]} seed={13} />
      <Label x={540} y={620} text={String(year)} size={104} scale={1} />
      {rain && <Particles f={f} seed="rain9" color="#bfe0f5" fall={7} n={60} />}
      <Particles f={f} seed="h9" color="#ffe9a8" n={16} />
      <Vignette />
    </g>;
  }),
  // 10 1974 petualang menemukannya di tepi sungai
  shot(9, (f) => (
    <g>
      <Sky top="#3d7a9e" mid="#9fd3d9" bot="#fdeec0" />
      <Sun x={540} y={300} r={76} poolY={1400} />
      <JungleTree x={105} y={1400} s={0.95} c="#1e5c3a" /><JungleTree x={980} y={1390} s={1.05} c="#1a5033" />
      <Ground y={1360} c1="#3d7d4a" c2="#2a5c34" />
      {/* sungai */}
      <path d="M0,1520 Q270,1470 540,1512 Q810,1552 1080,1502 L1080,1920 L0,1920 Z" fill="#3d9ec9" />
      {[1600, 1720].map((y, k) => <path key={k} d={`M70,${y} q60,-20 120,0 q60,20 120,0 M640,${y + 26} q60,-20 120,0 q60,20 120,0`} stroke="#d5f0fa" strokeWidth={7} fill="none" strokeLinecap="round" opacity={0.8} />)}
      <Explorer x={lerp(180, 430, ramp(f, 8, 78))} y={1540} s={0.98} f={f} walk={f < 78 ? f * 0.34 : 0} mood={f > 76 ? "surprised" : "happy"} armR={f > 76 ? -110 : undefined} />
      <Soldier x={760} y={1540} s={1} f={f} facing={-1} mood="surprised" old={1} look={[-6, -2]} armR={-70} seed={14} />
      <Label x={540} y={560} text="1974" size={110} bg="#c8402e" scale={pop(f, 10, 12)} />
      <Particles f={f} seed="h10" color="#ffffff" n={20} />
      <Vignette />
    </g>
  )),
  // 11 tetap menolak menyerah: geleng + tangan menyilang
  shot(10, (f) => (
    <g>
      <Sky top="#2f6ba8" mid="#7ab5d9" bot="#e8e0b8" />
      <Sun x={175} y={285} r={68} poolY={1480} />
      <JungleTree x={970} y={1470} c="#1e5c3a" /><Palm x={105} y={1480} s={0.95} />
      <Ground y={1430} c1="#3d7d4a" c2="#2a5c34" />
      <Explorer x={300} y={1570} s={0.95} f={f} mood="worried" armR={-125} armL={125} />
      <Soldier x={730} y={1580} s={1.05} f={f} facing={-1} mood="neutral" old={1} rifle={false}
        armR={-64} armL={64} headTilt={Math.sin(f / 5.5) * 8 * ramp(f, 30, 48)} look={[-5, 0]} seed={15} />
      {/* senapan tetap di bahu */}
      <g transform="translate(800 1210) rotate(24)"><Rifle /></g>
      <Label x={540} y={520} text="TIDAK!" size={84} bg="#c8402e" rot={-4} scale={pop(f, 36, 10)} />
      <Particles f={f} seed="h11" color="#fff6d8" n={18} />
      <Vignette />
    </g>
  )),
  // 12 hanya atas perintah komandannya: gelembung pikiran komandan
  shot(11, (f) => (
    <g>
      <Sky top="#3d5d7a" mid="#7a9ab5" bot="#e8d9b0" />
      <Sun x={890} y={290} r={66} poolY={1480} />
      <JungleTree x={110} y={1470} c="#1e5c3a" />
      <Ground y={1430} c1="#356b3f" c2="#244c2c" />
      <Soldier x={360} y={1580} s={1.02} f={f} mood="neutral" old={1} armR={-128} look={[6, -8]} seed={16} />
      {/* gelembung pikiran */}
      <g transform={`translate(720 760) scale(${pop(f, 40, 12)})`}>
        <circle cx={-190} cy={210} r={26} fill="#ffffff" stroke={INK} strokeWidth={6} />
        <circle cx={-140} cy={160} r={40} fill="#ffffff" stroke={INK} strokeWidth={6} />
        <ellipse cx={0} cy={0} rx={268} ry={208} fill="#ffffff" stroke={INK} strokeWidth={7} />
        <Soldier x={-70} y={150} s={0.72} f={f} mood="neutral" coat="#4a4a42" old={0.9} rifle={false} armR={66} seed={17} />
        <g transform="translate(96 30) rotate(-5)">
          <rect x={-58} y={-80} width={116} height={160} rx={7} fill="#fdf6e3" stroke={INK} strokeWidth={6} />
          <circle cy={-40} r={19} fill="#c8402e" />
          {[-6, 20, 46].map((yy, k) => <line key={k} x1={-40} y1={yy} x2={40} y2={yy} stroke="#8a8578" strokeWidth={6} strokeLinecap="round" />)}
        </g>
      </g>
      <Bush x={880} y={1590} s={1.1} />
      <Particles f={f} seed="h12" color="#ffffff" n={18} />
      <Vignette />
    </g>
  )),
  // 13 komandan diterbangkan ke Lubang
  shot(12, (f) => (
    <g>
      <Sky top="#2f83c4" mid="#8ecdf0" bot="#fdeec0" />
      <Sun x={175} y={275} r={70} poolY={1480} />
      <g transform={`translate(${lerp(1250, 560, eio(ramp(f, 4, 66)))} ${lerp(360, 640, eio(ramp(f, 4, 66)))})`}><Plane x={0} y={0} s={1.02} flip /></g>
      <JungleTree x={100} y={1470} s={0.95} c="#1e5c3a" /><Palm x={980} y={1480} />
      <Ground y={1430} c1="#57a047" c2="#3d7d34" />
      <path d="M180,1560 L920,1560 L980,1700 L120,1700 Z" fill="#8a8578" stroke={INK} strokeWidth={6} />
      {[300, 480, 660].map((x, k) => <line key={k} x1={x} y1={1618} x2={x + 90} y2={1618} stroke="#fdf6e3" strokeWidth={11} strokeLinecap="round" />)}
      <Soldier x={lerp(640, 470, ramp(f, 58, 92))} y={1590} s={0.98} f={f} facing={-1} mood="neutral" coat="#4a4a42" old={0.95} rifle={false}
        walk={f > 58 && f < 92 ? f * 0.32 : 0} armR={52} seed={18} />
      <Soldier x={270} y={1590} s={1} f={f} mood="surprised" old={1} look={[6, -3]} armR={-40} seed={19} />
      <Particles f={f} seed="h13" color="#ffffff" n={18} />
      <Vignette />
    </g>
  )),
  // 14 meletakkan senjatanya saat matahari terbit
  shot(13, (f) => {
    const lay = eio(ramp(f, 38, 76)); // kata "meletakkan" lokal ~40
    return <g>
      <Sky top="#3a3f6e" mid="#c96a52" bot="#ffd98a" />
      <Sun x={540} y={lerp(1180, 980, ramp(f, 0, 92))} r={118} poolY={1500} />
      <JungleTree x={105} y={1470} c="#274a36" /><JungleTree x={980} y={1460} s={1.05} c="#22402e" />
      <Ground y={1440} c1="#3d6b42" c2="#2a4c2e" />
      {/* komandan membacakan perintah */}
      <Soldier x={300} y={1580} s={1} f={f} mood="neutral" coat="#4a4a42" old={0.95} rifle={false} armR={58} armL={-40} look={[5, 4]} seed={21} />
      <g transform="translate(442 1300) rotate(-4)">
        <rect x={-62} y={-84} width={124} height={168} rx={7} fill="#fdf6e3" stroke={INK} strokeWidth={6} />
        <circle cy={-44} r={20} fill="#c8402e" />
        {[-8, 20, 48].map((yy, k) => <line key={k} x1={-42} y1={yy} x2={42} y2={yy} stroke="#8a8578" strokeWidth={6} strokeLinecap="round" />)}
      </g>
      <Soldier x={760} y={1580} s={1.02} f={f} facing={-1} mood={lay > 0.7 ? "happy" : "neutral"} old={1} rifle={false}
        armR={lerp(-52, 18, lay)} look={[-4, lerp(-2, 7, lay)]} headTilt={lerp(0, 9, lay)} seed={22} />
      {/* senapan turun dari bahu ke tanah */}
      <g transform={`translate(${lerp(838, 640, lay)} ${lerp(1220, 1568, lay)}) rotate(${lerp(24, 96, lay)})`}><Rifle /></g>
      <Particles f={f} seed="h14" color="#ffdf9a" n={22} />
      <Vignette />
    </g>;
  }),
  // 15 tiga puluh tahun: garis waktu 1945 -> 1974
  shot(14, (f) => (
    <g>
      <Sky top="#2c2a4a" mid="#6b4a5e" bot="#e89a5a" />
      <Sun x={540} y={1050} r={104} dim={0.1} poolY={1500} />
      <JungleTree x={105} y={1470} c="#274a36" /><JungleTree x={980} y={1460} c="#22402e" />
      <Ground y={1440} c1="#33543a" c2="#223c28" />
      <Hut x={225} y={1500} s={0.8} />
      <Soldier x={810} y={1580} s={1} f={f} mood="neutral" old={1} rifle={false} look={[-5, 0]} seed={23} />
      {/* garis waktu */}
      <line x1={130} y1={700} x2={950} y2={700} stroke="#ffffff" strokeWidth={10} strokeLinecap="round" />
      <line x1={130} y1={700} x2={lerp(130, 950, ramp(f, 8, 96))} y2={700} stroke="#ffd94d" strokeWidth={14} strokeLinecap="round" />
      <circle cx={130} cy={700} r={26} fill="#c8402e" stroke={INK} strokeWidth={6} />
      <circle cx={950} cy={700} r={26} fill="#3d9e57" stroke={INK} strokeWidth={6} />
      <Label x={215} y={560} text="1945" size={72} scale={pop(f, 6, 11)} />
      <Label x={865} y={560} text="1974" size={72} bg="#3d9e57" scale={pop(f, 82, 11)} />
      <Label x={540} y={860} text="29 TAHUN DI HUTAN" size={56} bg="#c8402e" scale={pop(f, 30, 11)} />
      <FallingLeaflets f={f} n={5} seed="lf15" />
      <Particles f={f} seed="h15" color="#f0c9a3" n={20} />
      <Vignette />
    </g>
  )),
  // 16 pertanyaan: kesetiaan atau keras kepala
  shot(15, (f) => (
    <g>
      <Sky top="#2f4a6e" mid="#c97a52" bot="#ffd98a" />
      <Sun x={540} y={1020} r={112} poolY={1500} />
      <JungleTree x={105} y={1470} c="#274a36" /><JungleTree x={980} y={1460} s={1.05} c="#22402e" />
      <Ground y={1440} c1="#3d6b42" c2="#2a4c2e" />
      <Soldier x={540} y={1600} s={1.06} f={f} mood="neutral" old={1} rifle={false} armR={-96} armL={96} look={[0, -6]} seed={24} />
      <g transform="translate(655 1500) rotate(96)"><Rifle /></g>
      <Label x={300} y={600} text="KESETIAAN" size={56} bg="#3d9e57" rot={-4} scale={pop(f, 30, 11)} />
      <Label x={780} y={600} text="KERAS KEPALA" size={56} bg="#c8402e" rot={4} scale={pop(f, 72, 11)} />
      <g transform={`translate(540 800) scale(${pop(f, 92, 12)})`}>
        <circle r={70} fill="#ffd94d" stroke={INK} strokeWidth={8} />
        <text textAnchor="middle" dominantBaseline="middle" y={6} fontFamily={FONT} fontWeight={900} fontSize={100} fill="#16161d">?</text>
      </g>
      <Bush x={200} y={1600} s={1.05} /><Bush x={900} y={1600} s={1.05} c="#22663f" />
      <Particles f={f} seed="h16" color="#ffdf9a" n={22} />
      <Vignette />
    </g>
  ), 1.04),
];

export const Film: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <div style={{ width: 1080, height: 1920, position: "relative", background: "#101018", overflow: "hidden" }}>
      <Shots f={f} shots={SHOTS} />
      <Captions f={f} words={WORDS} chunks={CHUNKS} />
    </div>
  );
};
