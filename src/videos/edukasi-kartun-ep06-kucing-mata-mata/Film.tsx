import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Cat, Human, Shots, ShotDef, Captions, blinkAt, ramp, pop, lerp, eio, mix, VW, VH, INK } from "./kit";
import { WORDS, CHUNKS, CUES } from "./words";

// Ep06 Edukasi Kartun: Kucing Mata-Mata CIA (Acoustic Kitty, 1960-an).
// Kamera DIAM per shot; bangku/pohon/lampu taman ter-anchor; paw napak; arah jalan benar.
// Adegan taksi: taksi lewat + tanda tanya, TANPA tabrakan.
export const FILM_FRAMES = 1873;
const G = 1470;
const hsh = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mod = (a: number, n: number) => ((a % n) + n) % n;

const Sky: React.FC<{ id: string; top: string; mid: string; bot: string }> = ({ id, top, mid, bot }) => (
  <g>
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={top} /><stop offset="55%" stopColor={mid} /><stop offset="100%" stopColor={bot} />
      </linearGradient>
      <radialGradient id={id + "v"} cx="50%" cy="42%" r="78%">
        <stop offset="60%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="0.32" />
      </radialGradient>
    </defs>
    <rect width={VW} height={VH} fill={`url(#${id})`} />
  </g>
);
const Vig: React.FC<{ id: string }> = ({ id }) => <rect width={VW} height={VH} fill={`url(#${id}v)`} pointerEvents="none" />;
const Sun: React.FC<{ x?: number; y?: number; warm?: boolean }> = ({ x = 880, y = 250, warm }) => (
  <g>
    <polygon points={`${x},${y} ${x - 560},${G} ${x + 240},${G}`} fill="#ffe9a8" opacity={0.13} />
    <ellipse cx={x - 160} cy={G} rx={400} ry={42} fill="#ffe9a8" opacity={0.2} />
    <circle cx={x} cy={y} r={150} fill="#ffd94d" opacity={0.2} />
    <circle cx={x} cy={y} r={92} fill={warm ? "#ffb84d" : "#ffd94d"} stroke={INK} strokeWidth={7} />
    <circle cx={x - 28} cy={y - 30} r={18} fill="#fff3b0" opacity={0.85} />
  </g>
);
const Cloud: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill="#ffffff" opacity={0.92}>
    <ellipse cx={0} cy={0} rx={120} ry={44} /><ellipse cx={-78} cy={14} rx={80} ry={34} /><ellipse cx={82} cy={14} rx={86} ry={36} />
  </g>
);
const Dust: React.FC<{ f: number; n?: number; tone?: string }> = ({ f, n = 24, tone = "#fff3c4" }) => (
  <g fill={tone}>
    {Array.from({ length: n }, (_, i) => {
      const x = mod(hsh(i * 3 + 1) * 1180 + f * (0.6 + (i % 4) * 0.2), 1180) - 50;
      const y = 280 + mod(hsh(i * 7) * 1150 + Math.sin(f / 34 + i) * 26, 1180);
      return <circle key={i} cx={x} cy={y} r={2 + (i % 3) * 1.4} opacity={0.15 + (i % 4) * 0.07} />;
    })}
  </g>
);
// pohon taman ter-anchor
const ParkTree: React.FC<{ x: number; y?: number; s?: number; f: number }> = ({ x, y = G, s = 1, f }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={6} rx={120} ry={18} fill="#000" opacity={0.18} />
    <path d="M-26,0 Q -18,-260 -34,-430 L34,-430 Q 18,-260 26,0 Z" fill="#7a5230" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    <path d="M-8,-300 Q -120,-380 -190,-370 M8,-360 Q 120,-440 195,-420" stroke="#7a5230" strokeWidth={30} fill="none" strokeLinecap="round" />
    {[-200, -100, 0, 105, 200].map((cx, i) => (
      <ellipse key={i} cx={cx + Math.sin(f / 30 + i * 2) * 5} cy={-500 - (i % 2) * 56} rx={128} ry={88} fill={i % 2 ? "#3e9e4f" : "#2f8a42"} stroke={INK} strokeWidth={6} />
    ))}
    {[-140, -30, 80, 165].map((cx, i) => (
      <ellipse key={i} cx={cx + Math.sin(f / 26 + i) * 5} cy={-560 - (i % 2) * 36} rx={88} ry={58} fill="#57b866" opacity={0.95} />
    ))}
  </g>
);
// bangku taman ter-anchor
const Bench: React.FC<{ x: number; y?: number; s?: number }> = ({ x, y = G, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={8} rx={300} ry={22} fill="#000" opacity={0.2} />
    <g fill="#2e6e4e" stroke={INK} strokeWidth={6}>
      <rect x={-300} y={-330} width={600} height={44} rx={16} />
      <rect x={-300} y={-258} width={600} height={44} rx={16} />
      <rect x={-320} y={-168} width={640} height={48} rx={16} fill="#35855e" />
    </g>
    <g fill="#26303a" stroke={INK} strokeWidth={6}>
      <path d="M-272,-330 L-238,-330 L-252,0 L-292,0 Z" />
      <path d="M238,-330 L272,-330 L292,0 L252,0 Z" />
    </g>
  </g>
);
// lampu taman ter-anchor + kolam cahaya
const Lamp: React.FC<{ x: number; y?: number; s?: number }> = ({ x, y = G, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={6} rx={110} ry={16} fill="#000" opacity={0.18} />
    <ellipse cx={0} cy={0} rx={150} ry={24} fill="#ffe9a8" opacity={0.16} />
    <rect x={-13} y={-560} width={26} height={560} fill="#26303a" stroke={INK} strokeWidth={5} />
    <path d="M-52,0 L52,0 L34,-64 L-34,-64 Z" fill="#26303a" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    <polygon points="-46,-560 46,-560 26,-660 -26,-660" fill="#ffe9a8" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    <polygon points="-58,-660 58,-660 0,-724" fill="#26303a" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    <circle cx={0} cy={-612} r={20} fill="#fff3b0" />
  </g>
);
// gedung kedutaan jauh berlapis
const Embassy: React.FC<{ x?: number; y?: number; s?: number }> = ({ x = 540, y = G - 210, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={0.96}>
    <rect x={-470} y={-430} width={940} height={430} fill="#e8dcc2" stroke={INK} strokeWidth={7} />
    <polygon points="-510,-430 0,-580 510,-430" fill="#b8a888" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    <rect x={-510} y={-452} width={1020} height={34} fill="#cbbd9c" stroke={INK} strokeWidth={6} />
    {[-380, -228, -76, 76, 228, 380].map((cx) => (
      <g key={cx}>
        <rect x={cx - 34} y={-400} width={68} height={400} fill="#f4ecd8" stroke={INK} strokeWidth={6} />
        <rect x={cx - 46} y={-420} width={92} height={26} fill="#cbbd9c" stroke={INK} strokeWidth={5} />
      </g>
    ))}
    <rect x={-70} y={-210} width={140} height={210} fill="#5b4a38" stroke={INK} strokeWidth={7} />
    {[-304, -152, 152, 304].map((cx) => (
      <rect key={cx} x={cx - 42} y={-360} width={84} height={110} fill="#9fd4ee" stroke={INK} strokeWidth={6} />
    ))}
    <rect x={-6} y={-700} width={12} height={130} fill="#8a8a96" />
    <path d="M6,-700 q 74,18 128,0 l 0,64 q -54,18 -128,0 Z" fill="#c73a4a" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
  </g>
);
const Park: React.FC<{ f: number; id: string; sunset?: boolean; embassy?: boolean }> = ({ f, id, sunset, embassy = true }) => (
  <g>
    <Sky id={id} top={sunset ? "#3a4a7d" : "#2f8fd2"} mid={sunset ? "#e87a4d" : "#7ec8f2"} bot={sunset ? "#ffd98a" : "#dff4ff"} />
    <Sun warm={sunset} x={sunset ? 850 : 900} y={sunset ? 500 : 235} />
    <Cloud x={220} y={220} s={0.9} /><Cloud x={610} y={140} s={0.6} />
    {embassy && <Embassy />}
    <rect x={0} y={G - 230} width={VW} height={VH - G + 230} fill={sunset ? "#4e8a48" : "#57b866"} />
    <path d={`M0,${G - 230} L1080,${G - 230} L1080,${G - 140} Q 540,${G - 200} 0,${G - 140} Z`} fill={sunset ? "#5da355" : "#6cc978"} />
    {/* jalan setapak taman */}
    <path d={`M-40,${G + 210} Q 540,${G + 90} 1120,${G + 210} L1120,${VH} L-40,${VH} Z`} fill="#e3d3ae" />
    <path d={`M-40,${G + 210} Q 540,${G + 90} 1120,${G + 210}`} stroke="#c9b586" strokeWidth={10} fill="none" />
    {Array.from({ length: 34 }, (_, i) => (
      <g key={i}>
        <ellipse cx={hsh(i * 13) * 1080} cy={G - 110 + hsh(i * 7) * 190} rx={26 + hsh(i) * 34} ry={9} fill="#2f8a42" opacity={0.35} />
        {i % 3 === 0 && <circle cx={hsh(i * 17) * 1080} cy={G - 60 + hsh(i * 11) * 170} r={9} fill={["#ff8fb3", "#ffd94d", "#ffffff"][i % 3]} stroke={INK} strokeWidth={3} />}
      </g>
    ))}
    <ParkTree x={92} f={f} s={0.95} />
    <ParkTree x={1006} f={f} s={0.8} />
    <Lamp x={196} s={0.92} />
    <Lamp x={918} s={0.92} />
  </g>
);
const Butterfly: React.FC<{ x: number; y: number; f: number }> = ({ x, y, f }) => {
  const flap = Math.abs(Math.sin(f / 3.2)) * 0.75 + 0.25;
  return (
    <g transform={`translate(${x + Math.sin(f / 17) * 46} ${y + Math.sin(f / 11) * 30})`}>
      <g transform={`scale(${flap} 1)`}>
        <ellipse cx={-34} cy={-14} rx={38} ry={26} fill="#ff8fb3" stroke={INK} strokeWidth={5} transform="rotate(-28)" />
        <ellipse cx={34} cy={-14} rx={38} ry={26} fill="#ffb3c2" stroke={INK} strokeWidth={5} transform="rotate(28)" />
        <ellipse cx={-28} cy={20} rx={28} ry={19} fill="#c99df2" stroke={INK} strokeWidth={5} transform="rotate(24)" />
        <ellipse cx={28} cy={20} rx={28} ry={19} fill="#c99df2" stroke={INK} strokeWidth={5} transform="rotate(-24)" />
      </g>
      <ellipse cx={0} cy={0} rx={11} ry={34} fill="#3a2a4a" stroke={INK} strokeWidth={4} />
      <path d="M-4,-30 q -20,-24 -34,-26 M4,-30 q 20,-24 34,-26" stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />
    </g>
  );
};
// laboratorium 1960-an: dinding, papan, rak botol, meja, lampu gantung (cahaya bermotif)
const Lab: React.FC<{ f: number; id: string; board?: string; boardSub?: string }> = ({ f, id, board, boardSub }) => (
  <g>
    <Sky id={id} top="#1f5f63" mid="#2a7d7a" bot="#3a9a8a" />
    <rect x={0} y={G - 60} width={VW} height={VH - G + 60} fill="#8a6a4a" />
    <path d={`M0,${G - 60} L1080,${G - 60} L1080,${G + 30} Q 540,${G - 20} 0,${G + 30} Z`} fill="#a07c55" />
    {Array.from({ length: 8 }, (_, i) => (
      <path key={i} d={`M${i * 150 - 40},${VH} L${i * 120 + 60},${G - 40}`} stroke="#75552f" strokeWidth={7} opacity={0.5} />
    ))}
    {/* jendela */}
    <g transform="translate(856 430)">
      <rect x={-150} y={-210} width={300} height={420} rx={18} fill="#bfe6f7" stroke="#f4ecd8" strokeWidth={22} />
      <rect x={-150} y={-210} width={300} height={420} rx={18} fill="none" stroke={INK} strokeWidth={7} />
      <path d="M0,-210 L0,210 M-150,0 L150,0" stroke="#f4ecd8" strokeWidth={16} />
      <circle cx={76} cy={-120} r={44} fill="#ffd94d" stroke={INK} strokeWidth={5} />
      <ellipse cx={-70} cy={-90} rx={64} ry={24} fill="#fff" opacity={0.9} />
    </g>
    {/* papan tulis */}
    <g transform="translate(360 500)">
      <rect x={-330} y={-250} width={660} height={500} rx={24} fill="#23443c" stroke="#8a6a4a" strokeWidth={26} />
      <rect x={-330} y={-250} width={660} height={500} rx={24} fill="none" stroke={INK} strokeWidth={7} />
      {board && <text x={0} y={-90} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={92} fill="#eaf6ff">{board}</text>}
      {boardSub && <text x={0} y={6} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={800} fontSize={56} fill="#ffd94d">{boardSub}</text>}
      <g stroke="#cfe8dd" strokeWidth={8} strokeLinecap="round" opacity={0.8}>
        <path d="M-250,110 q 90,-34 180,0 q 90,34 180,0" fill="none" />
        <path d="M-250,180 l 140,0 M-70,180 l 190,0" />
      </g>
      {/* sketsa kucing di papan */}
      <g stroke="#eaf6ff" strokeWidth={8} fill="none" strokeLinecap="round" opacity={0.9} transform="translate(196 150)">
        <ellipse cx={0} cy={0} rx={72} ry={44} /><circle cx={76} cy={-34} r={36} />
        <path d="M52,-62 l-8,-34 l30,20 M96,-64 l14,-32 l16,34 M-70,-8 q-44,-30 -30,-74" />
      </g>
    </g>
    {/* rak botol kiri */}
    <g transform="translate(118 980)">
      {[0, 1].map((r) => (
        <g key={r} transform={`translate(0 ${r * 190})`}>
          <rect x={-104} y={52} width={208} height={20} fill="#6e4a2c" stroke={INK} strokeWidth={5} />
          {[-72, -24, 26, 72].map((cx, i) => (
            <g key={cx} transform={`translate(${cx} 52)`}>
              <rect x={-19} y={-88 - (i % 2) * 26} width={38} height={88 + (i % 2) * 26} rx={10}
                fill={["#7dd87d", "#8fd0ff", "#ffb3c2", "#ffd94d"][(i + r) % 4]} stroke={INK} strokeWidth={5} opacity={0.92} />
              <rect x={-9} y={-112 - (i % 2) * 26} width={18} height={28} fill="#c9c9d4" stroke={INK} strokeWidth={4} />
            </g>
          ))}
        </g>
      ))}
    </g>
    {/* lampu gantung + kerucut cahaya */}
    <g>
      <polygon points={`540,300 190,${G} 890,${G}`} fill="#ffe9a8" opacity={0.12} />
      <ellipse cx={540} cy={G} rx={350} ry={40} fill="#ffe9a8" opacity={0.18} />
      <rect x={532} y={0} width={16} height={210} fill="#26303a" />
      <polygon points="410,320 670,320 600,205 480,205" fill="#2e6e4e" stroke="#fff" strokeWidth={14} strokeLinejoin="round" />
      <polygon points="410,320 670,320 600,205 480,205" fill="#2e6e4e" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
      <circle cx={540} cy={330} r={34} fill="#fff3b0" stroke={INK} strokeWidth={6} />
    </g>
    {/* meja lab ter-anchor */}
    <g transform={`translate(540 ${G + 120})`}>
      <ellipse cx={0} cy={16} rx={460} ry={26} fill="#000" opacity={0.2} />
      <rect x={-470} y={-150} width={940} height={52} rx={16} fill="#c9d4d8" stroke="#fff" strokeWidth={14} />
      <rect x={-470} y={-150} width={940} height={52} rx={16} fill="#c9d4d8" stroke={INK} strokeWidth={7} />
      <rect x={-420} y={-98} width={56} height={118} fill="#8a9aa2" stroke={INK} strokeWidth={6} />
      <rect x={364} y={-98} width={56} height={118} fill="#8a9aa2" stroke={INK} strokeWidth={6} />
    </g>
  </g>
);
const Sign: React.FC<{ x: number; y: number; text: string; sub?: string; s?: number; tone?: string }> =
  ({ x, y, text, sub, s = 1, tone = "#3a2a18" }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-330} y={-110} width={660} height={sub ? 250 : 190} rx={30} fill="#f7ead0" stroke="#fff" strokeWidth={18} />
      <rect x={-330} y={-110} width={660} height={sub ? 250 : 190} rx={30} fill="#f7ead0" stroke={INK} strokeWidth={8} />
      <text x={0} y={sub ? 6 : 34} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={88} fill={tone}>{text}</text>
      {sub && <text x={0} y={92} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={800} fontSize={54} fill="#8a5a28">{sub}</text>}
    </g>
  );
const QMark: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <circle r={68} fill="#ffd94d" stroke="#fff" strokeWidth={14} />
    <circle r={68} fill="#ffd94d" stroke={INK} strokeWidth={7} />
    <text x={0} y={36} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={96} fill="#3a2a18">?</text>
  </g>
);
const Taxi: React.FC<{ x: number; y: number; f: number }> = ({ x, y, f }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx={0} cy={12} rx={380} ry={28} fill="#000" opacity={0.24} />
    <path d="M-380,-90 Q -390,-210 -280,-226 L-170,-226 Q -110,-360 40,-364 L170,-364 Q 300,-356 352,-226 L392,-210 Q 430,-196 424,-90 L414,-40 L-368,-40 Z"
      fill="#ffc61a" stroke="#fff" strokeWidth={18} strokeLinejoin="round" />
    <path d="M-380,-90 Q -390,-210 -280,-226 L-170,-226 Q -110,-360 40,-364 L170,-364 Q 300,-356 352,-226 L392,-210 Q 430,-196 424,-90 L414,-40 L-368,-40 Z"
      fill="#ffc61a" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
    <path d="M-128,-238 Q -84,-332 36,-336 L36,-238 Z M64,-336 L158,-336 Q 252,-330 296,-238 L64,-238 Z"
      fill="#bfe6f7" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    <rect x={-30} y={-428} width={170} height={62} rx={16} fill="#fff7ec" stroke="#fff" strokeWidth={12} />
    <rect x={-30} y={-428} width={170} height={62} rx={16} fill="#fff7ec" stroke={INK} strokeWidth={7} />
    <text x={55} y={-384} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={46} fill="#3a2a18">TAKSI</text>
    <g fill="#26303a">
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={i} x={-360 + i * 80} y={-132} width={40} height={34} opacity={i % 2 ? 1 : 0.25} />
      ))}
    </g>
    <circle cx={398} cy={-150} r={24} fill="#fff3b0" stroke={INK} strokeWidth={6} />
    {[-238, 252].map((wx) => (
      <g key={wx} transform={`translate(${wx} -52)`}>
        <circle r={70} fill="#26262e" stroke="#fff" strokeWidth={14} />
        <circle r={70} fill="#26262e" stroke={INK} strokeWidth={7} />
        <g transform={`rotate(${(f * 16) % 360})`} stroke="#c9c9d4" strokeWidth={12} strokeLinecap="round">
          <path d="M-46,0 L46,0 M0,-46 L0,46 M-33,-33 L33,33 M33,-33 L-33,33" />
        </g>
        <circle r={19} fill="#8a8a96" stroke={INK} strokeWidth={6} />
      </g>
    ))}
  </g>
);

const AGENT = { shirt: "#2c3a5e", pants: "#26303a", hat: "none" as const };
const SCI = { shirt: "#eef4f2", pants: "#4a5a6e", hat: "none" as const };
const OFFICIAL = { shirt: "#5e2c3a", pants: "#3a2a3a", hat: "none" as const };
const bounds = CUES.map((c) => Math.max(0, c - 6));
const shot = (i: number, render: ShotDef["render"]): ShotDef => ({
  from: i === 0 ? 0 : bounds[i], to: i === CUES.length - 1 ? FILM_FRAMES : bounds[i + 1], render,
});
// sub-cut di tengah baris (cut ±2-3 dtk, kamera tetap diam per shot)
const sub = (i: number, a: number, b: number, render: ShotDef["render"]): ShotDef => {
  const from = i === 0 ? 0 : bounds[i];
  const to = i === CUES.length - 1 ? FILM_FRAMES : bounds[i + 1];
  return { from: Math.round(lerp(from, to, a)), to: Math.round(lerp(from, to, b)), render };
};

const shots: ShotDef[] = [
  // 1 hook + kartu Washington, 1960-an
  shot(0, (f) => (
    <g>
      <Park f={f} id="s1" />
      <Bench x={800} y={G + 30} s={0.78} />
      <Cat x={470} y={G + 96} s={1.12} mood="smug" blink={blinkAt(f, 1)} look={[8, 0]} device sit tailPhase={f} />
      <Human x={872} y={G + 26} s={0.62} facing={-1} {...AGENT} mood="surprised" blink={blinkAt(f, 3)} look={[-10, 4]} armL={-96} elbowL={-50} />
      <g transform={`translate(540 300) scale(${pop(f, 4)})`}>
        <rect x={-440} y={-92} width={880} height={184} rx={34} fill="#1d1626" stroke="#fff" strokeWidth={16} />
        <rect x={-440} y={-92} width={880} height={184} rx={34} fill="none" stroke={INK} strokeWidth={6} />
        <text x={0} y={36} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={76} fill="#ffd94d">Washington, 1960-an</text>
      </g>
      <Dust f={f} /><Vig id="s1" />
    </g>
  )),
  // 2a ide ditertawakan (beat diremehkan)
  sub(1, 0, 0.52, (f) => (
    <g>
      <Lab f={f} id="s2a" board="IDE: KUCING?" />
      <Human x={250} y={G + 96} s={0.92} {...AGENT} mood="happy" blink={blinkAt(f, 5)} look={[10, 0]} armR={118} elbowR={-96} />
      <Human x={830} y={G + 96} s={0.92} facing={-1} {...OFFICIAL} mood="happy" blink={blinkAt(f, 7)} look={[-10, 0]} armL={-118} elbowL={-96} moustache />
      <Cat x={540} y={G + 116} s={0.66} mood="worried" blink={blinkAt(f, 9)} look={[0, -6]} tailPhase={f} />
      {[360, 720].map((hx, i) => (
        <g key={hx} transform={`translate(${hx} ${G - 760 + Math.sin(f / 7 + i * 3) * 14}) scale(${pop(f, 16 + i * 14)})`}>
          <rect x={-128} y={-62} width={256} height={124} rx={44} fill="#fff" stroke={INK} strokeWidth={7} />
          <text x={0} y={30} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={72} fill="#3a2a18">HA HA!</text>
        </g>
      ))}
      <Dust f={f} tone="#cfe8dd" /><Vig id="s2a" />
    </g>
  )),
  // 2b ilmuwan tetap yakin
  sub(1, 0.52, 1, (f) => (
    <g>
      <Lab f={f} id="s2b" board="1960-an" boardSub="PERANG DINGIN" />
      <Human x={360} y={G + 96} s={1.0} {...SCI} mood="determined" blink={blinkAt(f, 11)} look={[10, -4]} armR={132} elbowR={-84} />
      <Cat x={720} y={G + 110} s={0.82} mood="happy" blink={blinkAt(f, 13)} look={[-8, -4]} device sit tailPhase={f} />
      <g transform={`translate(540 ${G - 720}) scale(${pop(f, 8)})`}>
        <circle r={56} fill="#ffd94d" stroke="#fff" strokeWidth={13} />
        <circle r={56} fill="#ffd94d" stroke={INK} strokeWidth={7} />
        <path d="M-16,28 q 16,16 32,0 l-4,22 l-24,0 Z" fill="#8a8a96" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <g stroke="#ffd94d" strokeWidth={9} strokeLinecap="round"><path d="M-78,-34 l-26,-24 M0,-86 l0,-38 M78,-34 l26,-24" /></g>
      </g>
      <Dust f={f} tone="#cfe8dd" /><Vig id="s2b" />
    </g>
  )),
  // 3a mikrofon telinga
  sub(2, 0, 0.5, (f) => (
    <g>
      <Lab f={f} id="s3a" board="MIKROFON" boardSub="di telinga" />
      <Cat x={430} y={G + 110} s={1.18} mood="surprised" blink={blinkAt(f, 15)} look={[-8, -6]} device sit tailPhase={f} />
      <g transform={`translate(406 ${G - 598}) scale(${pop(f, 20)})`}>
        <circle r={86} fill="#ffd94d" opacity={0.14} /><circle r={86} fill="none" stroke="#ffd94d" strokeWidth={13} />
      </g>
      <Human x={918} y={G + 96} s={0.8} facing={-1} {...SCI} mood="determined" blink={blinkAt(f, 17)} look={[-10, 2]} armL={-104} elbowL={-24} />
      <Dust f={f} tone="#cfe8dd" /><Vig id="s3a" />
    </g>
  )),
  // 3b pemancar dasar tengkorak
  sub(2, 0.5, 1, (f) => (
    <g>
      <Lab f={f} id="s3b" board="PEMANCAR" boardSub="radio kecil" />
      <Cat x={500} y={G + 110} s={1.1} facing={-1} mood="neutral" blink={blinkAt(f, 19)} look={[-6, 0]} device sit tailPhase={f} />
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M ${236 - i * 8},${G - 640 - i * 66} q ${-70 - i * 26},${80 + i * 30} 0,${170 + i * 62}`}
          stroke="#ffd94d" strokeWidth={11} fill="none" strokeLinecap="round" opacity={0.35 + 0.3 * Math.abs(Math.sin(f / 9 - i))} />
      ))}
      <Human x={920} y={G + 96} s={0.78} facing={-1} {...AGENT} mood="happy" blink={blinkAt(f, 21)} look={[-10, -4]} armL={-128} elbowL={-70} />
      <Dust f={f} tone="#cfe8dd" /><Vig id="s3b" />
    </g>
  )),
  // 4 antena di bulu
  shot(3, (f) => (
    <g>
      <Lab f={f} id="s4" board="ANTENA" boardSub="di antara bulu" />
      <Cat x={520} y={G + 110} s={1.12} mood="smug" blink={blinkAt(f, 23)} look={[8, -4]} device sit tailPhase={f} />
      {[0, 1, 2, 3].map((i) => {
        const sx = 300 + i * 130, sy = G - 330 - Math.sin(i * 1.2) * 60;
        const tw = 0.5 + 0.5 * Math.sin(f / 6 + i * 2);
        return (
          <g key={i} transform={`translate(${sx} ${sy}) scale(${0.7 + tw * 0.6})`} opacity={0.45 + tw * 0.55}>
            <polygon points="0,-34 9,-9 34,0 9,9 0,34 -9,9 -34,0 -9,-9" fill="#ffd94d" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          </g>
        );
      })}
      <Dust f={f} tone="#cfe8dd" /><Vig id="s4" />
    </g>
  )),
  // 5 dekati pejabat Soviet di bangku
  shot(4, (f) => {
    const x = lerp(150, 430, eio(ramp(f, 6, 110)));
    return (
      <g>
        <Park f={f} id="s5" />
        <Bench x={770} y={G + 30} s={0.95} />
        <Human x={640} y={G - 78} s={0.72} {...OFFICIAL} mood="happy" blink={blinkAt(f, 25)} look={[10, 0]} armR={84} elbowR={-64} moustache />
        <Human x={900} y={G - 78} s={0.72} facing={-1} {...OFFICIAL} mood="neutral" blink={blinkAt(f, 27)} look={[-10, 0]} armL={-84} elbowL={-64} />
        {[0, 1, 2].map((i) => (
          <circle key={i} cx={716 + i * 54} cy={G - 640 + Math.sin(f / 10 + i * 2) * 12} r={15 - i * 2} fill="#fff" stroke={INK} strokeWidth={5} opacity={0.92} />
        ))}
        <Cat x={x} y={G + 116} s={0.8} walk={f / 4.6} mood="determined" blink={blinkAt(f, 29)} look={[10, -4]} device tailPhase={f} />
        <Dust f={f} /><Vig id="s5" />
      </g>
    );
  }),
  // 6a bosan: kupu-kupu
  sub(5, 0, 0.5, (f) => (
    <g>
      <Park f={f} id="s6a" />
      <Bench x={240} y={G + 26} s={0.8} />
      <Cat x={500} y={G + 104} s={1.05} mood="happy" blink={blinkAt(f, 31)} look={[12, -10]} device sit tailPhase={f} />
      <Butterfly x={830} y={G - 620} f={f} />
      <Dust f={f} /><Vig id="s6a" />
    </g>
  )),
  // 6b lapar: jalan ke mangkuk ikan
  sub(5, 0.5, 1, (f) => {
    const x = lerp(320, 680, eio(ramp(f, 0, 66)));
    return (
      <g>
        <Park f={f} id="s6b" />
        <Bench x={230} y={G + 20} s={0.78} />
        <Human x={230} y={G - 88} s={0.64} {...OFFICIAL} mood="worried" blink={blinkAt(f, 33)} look={[10, 6]} moustache />
        <g transform={`translate(940 ${G + 116})`}>
          <ellipse cx={0} cy={10} rx={130} ry={20} fill="#000" opacity={0.2} />
          <path d="M-130,-46 L130,-46 Q 108,34 0,40 Q -108,34 -130,-46 Z" fill="#d63a3a" stroke="#fff" strokeWidth={14} strokeLinejoin="round" />
          <path d="M-130,-46 L130,-46 Q 108,34 0,40 Q -108,34 -130,-46 Z" fill="#d63a3a" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
          <ellipse cx={0} cy={-46} rx={130} ry={26} fill="#f2b879" stroke={INK} strokeWidth={6} />
          <path d="M-58,-62 q 58,-40 116,0 q -58,30 -116,0 Z" fill="#8fd0ff" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          <circle cx={34} cy={-64} r={8} fill={INK} />
          <path d="M-58,-62 l-34,-22 l6,44 Z" fill="#5db8e8" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        </g>
        <Cat x={x} y={G + 116} s={0.9} walk={f / 4.2} mood="happy" blink={blinkAt(f, 35)} look={[12, 8]} device tailPhase={f} />
        <Dust f={f} /><Vig id="s6b" />
      </g>
    );
  }),
  // 7 latihan duduk diam mustahil
  shot(6, (f) => {
    const wander = Math.sin(f / 24) * 95;
    return (
      <g>
        <Lab f={f} id="s7" board="LATIHAN" boardSub="duduk diam?" />
        <ellipse cx={540} cy={G + 118} rx={250} ry={42} fill="none" stroke="#ffd94d" strokeWidth={12} strokeDasharray="26 18" />
        <Cat x={540 + wander} y={G + 110} s={0.92} facing={Math.cos(f / 24) >= 0 ? 1 : -1}
          walk={Math.abs(Math.cos(f / 24)) > 0.25 ? f / 4.4 : 0} mood="smug" blink={blinkAt(f, 37)} look={[8, 4]} device tailPhase={f} />
        <Human x={172} y={G + 96} s={0.84} {...SCI} mood="worried" blink={blinkAt(f, 39)} look={[10, 6]} armL={-118} elbowL={-46} armR={118} elbowR={-46} sweat={0.95} />
        <Human x={918} y={G + 96} s={0.84} facing={-1} {...AGENT} mood="sad" blink={blinkAt(f, 41)} look={[-8, 10]} armL={-36} armR={36} sweat={0.8} />
        <Dust f={f} tone="#cfe8dd" /><Vig id="s7" />
      </g>
    );
  }),
  // 8 klaim 20 juta dolar
  shot(7, (f) => (
    <g>
      <Lab f={f} id="s8" board="BIAYA?" />
      <g transform={`translate(540 ${G - 760}) scale(${pop(f, 40)})`}>
        <Sign x={0} y={0} text="$20 JUTA" sub="menurut mantan perwira" s={1.02} tone="#2e7d4f" />
      </g>
      {[300, 780].map((mx, i) => (
        <g key={mx} transform={`translate(${mx} ${G + 116}) scale(${pop(f, 52 + i * 12)})`}>
          <ellipse cx={0} cy={10} rx={104} ry={18} fill="#000" opacity={0.2} />
          <path d="M-88,0 Q -104,-150 -36,-196 L36,-196 Q 104,-150 88,0 Q 0,26 -88,0 Z" fill="#7dd87d" stroke="#fff" strokeWidth={15} strokeLinejoin="round" />
          <path d="M-88,0 Q -104,-150 -36,-196 L36,-196 Q 104,-150 88,0 Q 0,26 -88,0 Z" fill="#7dd87d" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
          <rect x={-40} y={-226} width={80} height={38} rx={12} fill="#2e7d4f" stroke={INK} strokeWidth={6} />
          <text x={0} y={-62} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={104} fill="#1f5c38">$</text>
        </g>
      ))}
      <Cat x={540} y={G + 116} s={0.62} mood="surprised" blink={blinkAt(f, 43)} look={[0, -12]} device sit tailPhase={f} />
      <Dust f={f} tone="#cfe8dd" /><Vig id="s8" />
    </g>
  )),
  // 9 klaim pribadi, bukan catatan resmi
  shot(8, (f) => (
    <g>
      <Lab f={f} id="s9" board="KLAIM" boardSub="bukan angka resmi" />
      <g transform={`translate(430 ${G - 560}) rotate(-5) scale(${pop(f, 14)})`}>
        <rect x={-250} y={-320} width={500} height={640} rx={24} fill="#fff7ec" stroke="#fff" strokeWidth={16} />
        <rect x={-250} y={-320} width={500} height={640} rx={24} fill="#fff7ec" stroke={INK} strokeWidth={8} />
        <text x={0} y={-190} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={76} fill="#3a2a18">$20 JUTA?</text>
        <g stroke="#b8a888" strokeWidth={11} strokeLinecap="round"><path d="M-180,-100 l360,0 M-180,-28 l360,0 M-180,44 l250,0" /></g>
        <circle cx={110} cy={196} r={92} fill="none" stroke="#c9c9d4" strokeWidth={12} strokeDasharray="18 16" />
        <text x={110} y={222} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={64} fill="#9a9aa6">?</text>
      </g>
      <Human x={852} y={G + 96} s={0.88} facing={-1} {...AGENT} mood="worried" blink={blinkAt(f, 45)} look={[-10, -6]} armL={-118} elbowL={-44} armR={-40} elbowR={-80} />
      <Cat x={300} y={G + 116} s={0.66} mood="neutral" blink={blinkAt(f, 47)} look={[8, -8]} device sit tailPhase={f} />
      <QMark x={700} y={G - 880} s={pop(f, 48)} />
      <Dust f={f} tone="#cfe8dd" /><Vig id="s9" />
    </g>
  )),
  // 10 kisah taksi: LEWAT + tanda tanya, kucing aman di trotoar (tanpa tabrakan)
  shot(9, (f) => {
    const taxiX = lerp(-520, 1620, ramp(f, 20, 104));
    return (
      <g>
        <Park f={f} id="s10" />
        <Bench x={240} y={G - 40} s={0.72} />
        <rect x={0} y={G + 150} width={VW} height={VH - G - 150} fill="#3c4048" />
        <rect x={0} y={G + 118} width={VW} height={44} fill="#c9c9d4" stroke={INK} strokeWidth={5} />
        {Array.from({ length: 6 }, (_, i) => (
          <rect key={i} x={i * 200 - 30} y={G + 330} width={120} height={22} rx={10} fill="#ffd94d" opacity={0.9} />
        ))}
        <Cat x={300} y={G + 118} s={0.86} mood="surprised" blink={blinkAt(f, 49)} look={[12, 0]} device sit tailPhase={f} />
        <Taxi x={taxiX} y={G + 420} f={f} />
        <QMark x={620} y={G - 760} s={pop(f, 66)} />
        <Dust f={f} /><Vig id="s10" />
      </g>
    );
  }),
  // 11 bantahan: selamat, hidup lama
  shot(10, (f) => (
    <g>
      <Park f={f} id="s11" />
      <Bench x={770} y={G + 30} s={0.9} />
      <Human x={770} y={G - 82} s={0.7} {...AGENT} mood="happy" blink={blinkAt(f, 51)} look={[-10, 6]} armL={-104} elbowL={-30} />
      <g transform={`translate(430 ${G + 116})`}>
        <ellipse cx={0} cy={12} rx={300} ry={30} fill="#000" opacity={0.2} />
        <rect x={-300} y={-64} width={600} height={76} rx={38} fill="#c73a6e" stroke="#fff" strokeWidth={15} />
        <rect x={-300} y={-64} width={600} height={76} rx={38} fill="#c73a6e" stroke={INK} strokeWidth={7} />
        <path d="M-300,-26 L300,-26" stroke="#a82c58" strokeWidth={10} />
      </g>
      <Cat x={430} y={G + 92} s={0.98} mood="happy" blink={blinkAt(f, 53)} look={[8, -4]} sit tailPhase={f} />
      <g transform={`translate(760 ${G - 760}) scale(${pop(f, 44) * (1 + Math.sin(f / 9) * 0.06)})`}>
        <path d="M0,58 C -96,-30 -70,-118 0,-72 C 70,-118 96,-30 0,58 Z" fill="#ff6b9a" stroke="#fff" strokeWidth={14} strokeLinejoin="round" />
        <path d="M0,58 C -96,-30 -70,-118 0,-72 C 70,-118 96,-30 0,58 Z" fill="#ff6b9a" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
      </g>
      <Butterfly x={180} y={G - 600} f={f + 60} />
      <Dust f={f} /><Vig id="s11" />
    </g>
  )),
  // 12a dibatalkan 1967
  sub(11, 0, 0.52, (f) => {
    const x = lerp(380, 720, eio(ramp(f, 16, 84)));
    return (
      <g>
        <Lab f={f} id="s12a" board="1967" boardSub="proyek dibatalkan" />
        <g transform={`translate(300 ${G + 116})`}>
          <ellipse cx={0} cy={12} rx={220} ry={24} fill="#000" opacity={0.2} />
          <rect x={-210} y={-260} width={420} height={272} rx={18} fill="#b98a55" stroke="#fff" strokeWidth={15} />
          <rect x={-210} y={-260} width={420} height={272} rx={18} fill="#b98a55" stroke={INK} strokeWidth={8} />
          <path d="M-210,-260 L0,-330 L210,-260 M0,-330 L0,-260" fill="#cfa06a" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
          <path d="M-210,-150 L210,-150" stroke="#8a6238" strokeWidth={12} />
          <text x={0} y={-52} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={58} fill="#5b4028">ACOUSTIC KITTY</text>
        </g>
        <g transform={`translate(800 ${G - 720}) scale(${pop(f, 40)})`}>
          <circle r={62} fill="#e84d4d" stroke="#fff" strokeWidth={14} />
          <circle r={62} fill="#e84d4d" stroke={INK} strokeWidth={7} />
          <path d="M-32,-32 L32,32 M32,-32 L-32,32" stroke="#fff" strokeWidth={23} strokeLinecap="round" />
        </g>
        <Cat x={x} y={G + 116} s={0.86} walk={f > 16 && f < 84 ? f / 4.4 : 0} mood="happy" blink={blinkAt(f, 55)} look={[10, 0]} tailPhase={f} />
        <Dust f={f} tone="#cfe8dd" /><Vig id="s12a" />
      </g>
    );
  }),
  // 12b terbongkar 2001
  sub(11, 0.52, 1, (f) => (
    <g>
      <Lab f={f} id="s12b" board="2001" boardSub="dokumen dibuka" />
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${330 + i * 210} ${G - 520 - (i % 2) * 70}) rotate(${-8 + i * 8}) scale(${pop(f, 12 + i * 14)})`}>
          <rect x={-130} y={-180} width={260} height={360} rx={16} fill="#fff7ec" stroke="#fff" strokeWidth={13} />
          <rect x={-130} y={-180} width={260} height={360} rx={16} fill="#fff7ec" stroke={INK} strokeWidth={7} />
          <g stroke="#b8a888" strokeWidth={10} strokeLinecap="round"><path d="M-88,-110 l176,0 M-88,-52 l176,0 M-88,6 l130,0 M-88,64 l176,0" /></g>
          <circle cx={52} cy={126} r={40} fill="none" stroke="#c73a4a" strokeWidth={9} />
          <text x={52} y={142} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={42} fill="#c73a4a">CIA</text>
        </g>
      ))}
      <Cat x={430} y={G + 110} s={0.92} mood="smug" blink={blinkAt(f, 57)} look={[8, -8]} sit tailPhase={f} />
      <Human x={880} y={G + 96} s={0.84} facing={-1} {...AGENT} mood="surprised" blink={blinkAt(f, 59)} look={[-8, -10]} armL={-126} elbowL={-60} sweat={0.85} />
      <Dust f={f} tone="#cfe8dd" /><Vig id="s12b" />
    </g>
  )),
  // 13 penutup debat senja
  shot(12, (f) => (
    <g>
      <Park f={f} id="s13" sunset />
      <Bench x={250} y={G + 26} s={0.8} />
      <Cat x={500} y={G + 104} s={1.1} mood="smug" blink={blinkAt(f, 61)} look={[10, -6]} sit tailPhase={f} />
      <Butterfly x={850} y={G - 640} f={f + 90} />
      <Human x={170} y={G + 40} s={0.72} {...AGENT} mood="worried" blink={blinkAt(f, 63)} look={[10, 4]} armL={-116} elbowL={-42} armR={116} elbowR={-42} sweat={0.9} />
      <QMark x={850} y={G - 900} s={pop(f, 70)} />
      <Dust f={f} /><Vig id="s13" />
    </g>
  )),
];

export const Film: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: "#7ec8f2" }}>
      <Shots f={f} shots={shots} />
      <Captions f={f} words={WORDS} chunks={CHUNKS} />
    </AbsoluteFill>
  );
};
