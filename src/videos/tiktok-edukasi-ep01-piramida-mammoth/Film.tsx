import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Figure, Shots, ShotDef, Captions, blinkAt, ramp, pop, clamp01, lerp, mix, VW, VH, INK } from "./kit";
import { WORDS, CHUNKS, VOICE_END } from "./words";

// Ep 1 "Piramida dan Mammoth" — visual only (audio premixed in voice/voice.mp3).
// Line cue frames: 12 99 172 330 457 557 692 810 913 1063 1193 1289 1429 · voice end 1563
export const FILM_FRAMES = 1629;
const G = 1520;
const hsh = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mod = (a: number, n: number) => ((a % n) + n) % n;

const Bg: React.FC<{ id: string; top: string; mid: string; bot: string }> = ({ id, top, mid, bot }) => (
  <g>
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={top} /><stop offset="55%" stopColor={mid} /><stop offset="100%" stopColor={bot} />
      </linearGradient>
      <radialGradient id={id + "v"} cx="50%" cy="42%" r="75%">
        <stop offset="62%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="0.38" />
      </radialGradient>
    </defs>
    <rect width={VW} height={VH} fill={`url(#${id})`} />
  </g>
);
const Vig: React.FC<{ id: string }> = ({ id }) => <rect width={VW} height={VH} fill={`url(#${id}v)`} pointerEvents="none" />;
const Particles: React.FC<{ f: number; color?: string; n?: number; snow?: boolean }> = ({ f, color = "#fff3d6", n = 34, snow }) => (
  <g fill={color}>
    {Array.from({ length: n }, (_, i) => {
      const x = mod(hsh(i * 3 + 1) * 1180 + f * (snow ? 1.1 + (i % 4) * 0.35 : 0.45 + (i % 5) * 0.14), 1180) - 50;
      const y = snow ? mod(hsh(i * 7) * 1600 + f * (1.6 + (i % 3) * 0.7), 1650) + 60
        : 240 + mod(hsh(i * 7) * 1150 + Math.sin(f / 38 + i) * 24, 1180);
      return <circle key={i} cx={x} cy={y} r={snow ? 2.6 + (i % 3) * 1.3 : 1.7 + (i % 3)} opacity={0.16 + (i % 4) * 0.07} />;
    })}
  </g>
);
// one motivated light: cone + pool
const Cone: React.FC<{ x: number; y: number; w: number; h: number; color?: string; op?: number; tilt?: number }> = ({ x, y, w, h, color = "#ffe9a8", op = 0.16, tilt = 0 }) => (
  <g>
    <polygon points={`${x},${y} ${x - w / 2 + tilt},${y + h} ${x + w / 2 + tilt},${y + h}`} fill={color} opacity={op} />
    <ellipse cx={x + tilt} cy={y + h} rx={w / 2} ry={34} fill={color} opacity={op + 0.1} />
  </g>
);
const Sun: React.FC<{ x: number; y: number; r?: number; color?: string }> = ({ x, y, r = 74, color = "#ffd94d" }) => (
  <g>
    <circle cx={x} cy={y} r={r * 1.9} fill={color} opacity={0.18} /><circle cx={x} cy={y} r={r * 1.35} fill={color} opacity={0.22} />
    <circle cx={x} cy={y} r={r} fill={color} stroke={INK} strokeWidth={6} />
    <circle cx={x - r * 0.3} cy={y - r * 0.25} r={r * 0.16} fill="#fff3b0" opacity={0.8} />
  </g>
);
const Moon: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g><circle cx={x} cy={y} r={120} fill="#dfe8ff" opacity={0.16} /><circle cx={x} cy={y} r={56} fill="#eef1f8" stroke={INK} strokeWidth={6} />
    <circle cx={x - 18} cy={y - 12} r={10} fill="#c9d2e6" /><circle cx={x + 16} cy={y + 18} r={7} fill="#c9d2e6" /></g>
);
const Pyramid: React.FC<{ x: number; y: number; w: number; h: number; tone?: string }> = ({ x, y, w, h, tone = "#e3b96a" }) => (
  <g stroke={INK} strokeWidth={6} strokeLinejoin="round">
    <polygon points={`${x - w / 2},${y} ${x},${y - h} ${x + w / 2},${y}`} fill={tone} />
    <polygon points={`${x},${y - h} ${x + w / 2},${y} ${x},${y}`} fill={mix(tone, "#000000", 0.22)} />
    {[0.22, 0.45, 0.68].map((t) => (
      <path key={t} d={`M ${x - (w / 2) * (1 - t)},${y - h * t} L ${x + (w / 2) * (1 - t)},${y - h * t}`} stroke="#000" strokeWidth={3.5} opacity={0.28} fill="none" />
    ))}
    <polygon points={`${x - w * 0.09},${y - h * 0.82} ${x},${y - h} ${x + w * 0.09},${y - h * 0.82}`} fill="#f7e3ac" />
  </g>
);
const Palm: React.FC<{ x: number; y: number; s?: number; f: number }> = ({ x, y, s = 1, f }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} strokeLinecap="round">
    <path d="M0,0 Q26,-150 8,-290" stroke="#7a5230" strokeWidth={26} fill="none" />
    <path d="M0,0 Q26,-150 8,-290" stroke={INK} strokeWidth={4} fill="none" opacity={0.5} />
    <g stroke="#2e7d4f" strokeWidth={15} fill="none">
      {[-150, -95, -40, 25, 80, 135].map((a, i) => {
        const sw = Math.sin(f / 22 + i) * 7, r = (a * Math.PI) / 180;
        return <path key={i} d={`M8,-290 Q ${8 + Math.sin(r) * 95},${-290 - Math.cos(r) * 60 + sw} ${8 + Math.sin(r) * 175},${-290 - Math.cos(r) * 30 + 62 + sw}`} />;
      })}
    </g>
    <circle cx={-6} cy={-278} r={17} fill="#8a5a34" stroke={INK} strokeWidth={4} /><circle cx={24} cy={-272} r={15} fill="#8a5a34" stroke={INK} strokeWidth={4} />
  </g>
);
const Pine: React.FC<{ x: number; y: number; s?: number; tone?: string }> = ({ x, y, s = 1, tone = "#1d3a4a" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-9} y={-70} width={18} height={70} fill="#3a2a20" />
    {[0, 1, 2].map((i) => (
      <polygon key={i} points={`${-78 + i * 18},${-60 - i * 78} ${78 - i * 18},${-60 - i * 78} 0,${-190 - i * 78}`} fill={tone} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    ))}
    <path d="M-40,-238 L0,-306 L40,-238 Q0,-222 -40,-238Z" fill="#eef4fb" opacity={0.9} />
  </g>
);
// Mammoth facing right; walk phase advances => legs swing, body bobs. Origin = ground centre.
const Mammoth: React.FC<{ x: number; y: number; s?: number; phase?: number; tone?: string; op?: number; flip?: boolean; sad?: boolean }> =
  ({ x, y, s = 1, phase = 0, tone = "#7a4a2e", op = 1, flip, sad }) => {
    const bob = Math.abs(Math.sin(phase)) * 7;
    const leg = (lx: number, ph: number, dark: boolean) => {
      const sw = Math.sin(ph) * 30, lift = Math.max(0, Math.cos(ph)) * 15;
      return (
        <g key={lx}>
          <path d={`M ${lx},-150 L ${lx + sw * 0.5},-78 L ${lx + sw},${-14 - lift}`} stroke={dark ? mix(tone, "#000000", 0.3) : tone} strokeWidth={44} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx={lx + sw + 6} cy={-10 - lift} rx={30} ry={13} fill={dark ? mix(tone, "#000000", 0.38) : mix(tone, "#000000", 0.15)} stroke={INK} strokeWidth={4} />
        </g>
      );
    };
    const trunkSway = Math.sin(phase * 0.7) * 12;
    return (
      <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`} opacity={op}>
        <ellipse cx={0} cy={4} rx={215} ry={20} fill="#000" opacity={0.2} />
        {leg(-118, phase + Math.PI, true)}{leg(96, phase, true)}
        {/* tail */}
        <path d={`M -205,${-255 - bob} q -34,70 -16,140`} stroke={mix(tone, "#000000", 0.25)} strokeWidth={17} fill="none" strokeLinecap="round" />
        {/* body with shoulder hump + shaggy skirt */}
        <path d={`M -215,${-215 - bob} Q -225,${-330 - bob} -95,${-352 - bob} Q 30,${-392 - bob} 118,${-338 - bob} Q 215,${-300 - bob} 205,${-205 - bob}
          l -26,34 l -24,-26 l -26,34 l -24,-26 l -26,34 l -24,-26 l -26,34 l -24,-26 l -26,34 l -24,-26 l -26,34 l -24,-26 l -30,30 Z`}
          fill={tone} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
        <path d={`M -190,${-300 - bob} Q -60,${-368 - bob} 90,${-330 - bob}`} stroke={mix(tone, "#ffffff", 0.25)} strokeWidth={9} fill="none" strokeLinecap="round" opacity={0.7} />
        <g stroke={mix(tone, "#000000", 0.3)} strokeWidth={5} strokeLinecap="round" opacity={0.65}>
          {[-160, -105, -50, 5, 60, 115].map((fx) => <path key={fx} d={`M ${fx},${-300 - bob} q 8,52 -4,96`} fill="none" />)}
        </g>
        {leg(-82, phase, false)}{leg(132, phase + Math.PI, false)}
        {/* head */}
        <circle cx={196} cy={-288 - bob} r={92} fill={tone} stroke={INK} strokeWidth={7} />
        <path d={`M 118,${-338 - bob} Q 196,${-392 - bob} 272,${-330 - bob} Q 210,${-356 - bob} 160,${-348 - bob} Q 128,${-344 - bob} 118,${-338 - bob}Z`} fill={mix(tone, "#000000", 0.28)} />
        <ellipse cx={152} cy={-282 - bob} rx={34} ry={46} fill={mix(tone, "#000000", 0.22)} stroke={INK} strokeWidth={5} />
        {/* trunk */}
        <path d={`M 262,${-262 - bob} q 58,40 44,128 q -8,58 ${-38 + trunkSway},86`} stroke={tone} strokeWidth={46} fill="none" strokeLinecap="round" />
        <path d={`M 262,${-262 - bob} q 58,40 44,128 q -8,58 ${-38 + trunkSway},86`} stroke={INK} strokeWidth={4} fill="none" opacity={0.35} />
        {/* tusk */}
        <path d={`M 238,${-212 - bob} q 96,26 128,-52 q -56,44 -118,18 Z`} fill="#f6ecd4" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        {/* eye + brow */}
        <circle cx={216} cy={-300 - bob} r={11} fill={INK} /><circle cx={220} cy={-304 - bob} r={3.6} fill="#fff" />
        <path d={sad ? `M 192,${-330 - bob} L 240,${-318 - bob}` : `M 192,${-326 - bob} L 240,${-330 - bob}`} stroke={INK} strokeWidth={7} strokeLinecap="round" />
        <ellipse cx={246} cy={-246 - bob} rx={17} ry={11} fill="#e8a0a0" opacity={0.35} />
      </g>
    );
  };
const Breath: React.FC<{ x: number; y: number; f: number }> = ({ x, y, f }) => (
  <g fill="#eaf2ff">
    {[0, 1, 2].map((i) => {
      const t = mod(f + i * 17, 51) / 51;
      return <circle key={i} cx={x + t * 95} cy={y - t * 34} r={9 + t * 26} opacity={0.4 * (1 - t)} />;
    })}
  </g>
);
const BigText: React.FC<{ x: number; y: number; text: string; f: number; at: number; size?: number; color?: string }> =
  ({ x, y, text, f, at, size = 118, color = "#ffffff" }) => {
    const k = pop(f, at, 12); if (k <= 0) return null;
    return (
      <g transform={`translate(${x} ${y}) scale(${k})`}>
        <text textAnchor="middle" fontFamily="Inter, Arial, sans-serif" fontWeight={900} fontSize={size} fill={color}
          stroke={INK} strokeWidth={size / 9} paintOrder="stroke" letterSpacing={2}>{text}</text>
      </g>
    );
  };
// Egyptian worker: figure + nemes headdress flaps + white kilt band
const Worker: React.FC<{ x: number; y: number; s?: number; f: number; armR?: number; armL?: number; mood?: any; look?: [number, number]; walk?: number; sweat?: number }> =
  ({ x, y, s = 0.92, f, armR, armL, mood = "neutral", look, walk, sweat }) => (
    <g>
      <Figure x={x} y={y} s={s} coat="#d9a441" coatDark="#a8742a" hair="none" mood={mood} look={look} blink={blinkAt(f, 3)}
        armR={armR} armL={armL} walk={walk} sweat={sweat} />
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <path d="M-64,-392 Q0,-438 64,-392 L58,-318 L34,-330 L36,-386 Q0,-404 -36,-386 L-34,-330 L-58,-318 Z" fill="#2456a6" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <path d="M-62,-368 L-38,-368 M38,-368 L62,-368 M-60,-342 L-36,-342 M36,-342 L60,-342" stroke="#f2c14e" strokeWidth={8} />
        <circle cx={0} cy={-408} r={11} fill="#f2c14e" stroke={INK} strokeWidth={4} />
        <path d="M-56,-168 L56,-168 L50,-118 L-50,-118 Z" fill="#f6ecd4" stroke={INK} strokeWidth={5} strokeLinejoin="round" opacity={0.95} />
      </g>
    </g>
  );
const Desert: React.FC<{ f: number; scroll?: number }> = ({ f, scroll = 0 }) => (
  <g>
    <Bg id="desert" top="#3f9be0" mid="#a8dcf2" bot="#f7dc9e" />
    <Sun x={872} y={300} /><Cone x={872} y={340} w={760} h={1080} tilt={-190} op={0.1} />
    <g fill="#ffffff" opacity={0.85}>
      {[0, 1].map((i) => { const cx = mod(220 + i * 560 - f * 0.5, 1400) - 160; return (
        <g key={i}><ellipse cx={cx} cy={250 + i * 130} rx={130} ry={34} /><ellipse cx={cx + 80} cy={232 + i * 130} rx={88} ry={30} /></g>); })}
    </g>
    {/* far dunes parallax */}
    <path d={`M0,1240 Q ${300 - mod(scroll * 0.3, 600)},1130 ${620 - mod(scroll * 0.3, 600)},1230 T 1400,1210 L1080,1920 L0,1920Z`} fill="#eec987" />
    <path d="M0,1420 Q360,1300 720,1410 T1280,1390 L1080,1920 L0,1920Z" fill="#e2b96e" />
    <rect y={G} width={VW} height={VH - G} fill="#d9ab5c" />
    <g stroke="#b98c44" strokeWidth={5} strokeLinecap="round" opacity={0.7}>
      {[0, 1, 2, 3].map((i) => <path key={i} d={`M ${60 + i * 260 - mod(scroll, 260)},${1585 + (i % 2) * 90} q 70,-16 150,0`} fill="none" />)}
    </g>
  </g>
);
const Tundra: React.FC<{ f: number; scroll?: number; night?: boolean }> = ({ f, scroll = 0, night }) => (
  <g>
    <Bg id={night ? "tundraN" : "tundra"} top={night ? "#101c3d" : "#2c4a7c"} mid={night ? "#27406e" : "#7d9cc4"} bot={night ? "#5d7ba6" : "#d9b48c"} />
    {night ? <Moon x={850} y={300} /> : <Sun x={850} y={520} r={66} color="#ffb35c" />}
    <Cone x={850} y={night ? 350 : 570} w={680} h={980} tilt={-170} color={night ? "#cfe0ff" : "#ffc98a"} op={0.1} />
    <g fill="#ffffff">
      {Array.from({ length: night ? 60 : 14 }, (_, i) => (
        <circle key={i} cx={hsh(i * 3) * VW} cy={60 + hsh(i * 5) * 620} r={i % 9 === 0 ? 2.6 : 1.6} opacity={0.3 + hsh(i) * 0.6} />
      ))}
    </g>
    {/* far snowy mountains, parallax opposite travel */}
    <g transform={`translate(${-mod(scroll * 0.25, 540)} 0)`}>
      {[0, 1, 2].map((u) => (
        <g key={u} transform={`translate(${u * 540} 0)`}>
          <polygon points="0,1280 180,880 330,1120 450,940 540,1280" fill={night ? "#33497a" : "#5d7ba6"} />
          <polygon points="128,980 180,880 232,980 196,958 180,986 158,956" fill="#eef4fb" />
          <polygon points="408,1018 450,940 492,1018 464,1000 450,1024 432,1000" fill="#eef4fb" />
        </g>
      ))}
    </g>
    <path d="M0,1400 Q340,1290 700,1390 T1200,1370 L1080,1920 L0,1920Z" fill={night ? "#b9cbe4" : "#e8eef6"} />
    <rect y={G} width={VW} height={VH - G} fill={night ? "#a9bedd" : "#dde8f4"} />
    <g transform={`translate(${-mod(scroll * 0.6, 620)} 0)`}>
      {[0, 1, 2].map((u) => (
        <g key={u} transform={`translate(${u * 620} 0)`}>
          <Pine x={90} y={1465} s={0.85} tone={night ? "#16283c" : "#274b5e"} />
          <Pine x={520} y={1490} s={0.62} tone={night ? "#16283c" : "#274b5e"} />
          <ellipse cx={300} cy={1496} rx={66} ry={20} fill="#ffffff" opacity={0.75} />
        </g>
      ))}
    </g>
  </g>
);
const MapScene: React.FC<{ f: number; p: number; rise?: boolean }> = ({ f, p, rise }) => {
  const waterY = rise ? lerp(1460, 1180, ramp(p, 0.15, 0.9)) : 1330;
  return (
    <g>
      <Bg id="map" top="#173a5e" mid="#1f5a86" bot="#2b7fae" />
      <Cone x={540} y={180} w={900} h={1250} op={0.07} color="#bfe6ff" />
      <g stroke="#ffffff" strokeWidth={3} opacity={0.14}>
        {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M0,${420 + i * 260} Q540,${380 + i * 260} 1080,${420 + i * 260}`} fill="none" />)}
      </g>
      {/* mainland Siberia (bottom) */}
      <path d="M-40,1920 L-40,1560 Q220,1460 470,1540 Q760,1630 1120,1520 L1120,1920Z" fill="#cfe0d8" stroke={INK} strokeWidth={6} />
      <text x={540} y={1760} textAnchor="middle" fontFamily="Inter, Arial" fontWeight={900} fontSize={86} fill="#24506e" letterSpacing={8}>SIBERIA</text>
      {/* Wrangel island (top) */}
      <path d="M250,980 Q300,760 540,730 Q800,760 840,970 Q790,1140 540,1160 Q300,1140 250,980Z" fill="#eef4fb" stroke={INK} strokeWidth={7} />
      <path d="M330,950 Q420,830 560,820 Q720,840 760,950 Q640,1040 480,1030 Q360,1020 330,950Z" fill="#d7e6f4" />
      <Pine x={420} y={1000} s={0.55} /><Pine x={660} y={1010} s={0.45} />
      <Mammoth x={540} y={1055} s={0.42} phase={f * 0.16} />
      <BigText x={540} y={640} text="PULAU WRANGEL" f={f} at={8} size={82} color="#ffe9a8" />
      {/* pin */}
      <g transform={`translate(540 ${700 - Math.abs(Math.sin(f / 9)) * 16})`}>
        <path d="M0,0 C-34,-44 -30,-92 0,-92 C30,-92 34,-44 0,0Z" fill="#e04a3a" stroke={INK} strokeWidth={5} />
        <circle cy={-62} r={15} fill="#fff" stroke={INK} strokeWidth={4} />
      </g>
      {/* rising sea band between island and mainland */}
      <rect x={0} y={waterY} width={VW} height={Math.max(0, 1560 - waterY)} fill="#3fa7d6" opacity={0.55} />
      <path d={`M0,${waterY} Q180,${waterY - 26} 360,${waterY} T720,${waterY} T1080,${waterY}`} stroke="#bfeaff" strokeWidth={9} fill="none" strokeLinecap="round" />
      <g stroke="#dff4ff" strokeWidth={6} strokeLinecap="round" opacity={0.8}>
        {[0, 1, 2].map((i) => <path key={i} d={`M ${140 + i * 330 + Math.sin(f / 12 + i) * 18},${waterY + 90 + i * 55} q 55,-18 115,0`} fill="none" />)}
      </g>
      <Particles f={f} color="#dff4ff" n={22} />
      <Vig id="map" />
    </g>
  );
};

const shots: ShotDef[] = [
  // 1 hook: pyramid + mammoth shadow in one frame, camera near-still
  { from: 0, to: 95, z0: 1, z1: 1.035, fx: 540, fy: 1050, render: (f) => (
    <g><Desert f={f} />
      <Pyramid x={400} y={G} w={820} h={660} />
      <Pyramid x={905} y={G} w={330} h={245} tone="#d9ad5e" />
      {/* mammoth shadow crossing the dune behind */}
      <Mammoth x={880 - f * 1.5} y={1478} s={0.78} phase={f * 0.15} tone="#4a3a63" op={0.55} flip />
      <Palm x={105} y={G + 6} s={0.95} f={f} />
      <Worker x={300} y={G + 30} s={1.02} f={f} mood="surprised" look={[9, -3]} armR={52} armL={-38} sweat={0.7} />
      <Particles f={f} /><Vig id="desert" /></g>) },
  // 2 bukan di Mesir: mammoth in snow shakes head, pyramid sign crossed out
  { from: 95, to: 168, render: (f) => (
    <g><Tundra f={f} scroll={f * 2} />
      <g transform={`translate(215 1180) rotate(${Math.sin(f / 7) * 3})`}>
        <rect x={-9} y={0} width={18} height={330} fill="#5d4030" stroke={INK} strokeWidth={4} />
        <rect x={-118} y={-150} width={236} height={170} rx={16} fill="#f6ecd4" stroke={INK} strokeWidth={6} />
        <Pyramid x={0} y={-18} w={170} h={112} />
        <path d="M-96,-128 L96,-2 M96,-128 L-96,-2" stroke="#e04a3a" strokeWidth={17} strokeLinecap="round" />
      </g>
      <Mammoth x={650 + Math.sin(f / 6) * 7} y={G + 10} s={1.02} phase={0} />
      <Breath x={930} y={1185} f={f} />
      <Particles f={f} snow color="#ffffff" /><Vig id="tundra" /></g>) },
  // 3 Giza 2560 SM: workers haul a block (walking right, parallax left)
  { from: 168, to: 326, render: (f) => (
    <g><Desert f={f} scroll={f * 3.2} />
      <Pyramid x={760} y={G} w={640} h={500} />
      <path d={`M ${118 + Math.sin(f / 5) * 4},${G - 8} L 760,${G - 8}`} stroke="#8a6a34" strokeWidth={7} strokeDasharray="26 18" />
      {/* stone block on rollers */}
      <g transform={`translate(${430 + Math.sin(f / 5) * 5} ${G})`}>
        <rect x={-105} y={-168} width={210} height={140} rx={10} fill="#cbb287" stroke={INK} strokeWidth={7} />
        <path d="M-105,-98 L105,-98 M-35,-168 L-35,-28 M38,-168 L38,-28" stroke="#000" strokeWidth={4} opacity={0.3} />
        {[-70, 0, 70].map((rx) => <circle key={rx} cx={rx} cy={-16} r={17} fill="#7a5230" stroke={INK} strokeWidth={4} />)}
      </g>
      <path d={`M 535,${G - 130} L 640,${G - 235}`} stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <Worker x={665} y={G + 24} s={0.95} f={f} walk={f * 0.34} mood="worried" look={[6, 2]} armR={68} armL={58} sweat={0.9} />
      <Worker x={240} y={G + 40} s={1.0} f={f + 30} walk={f * 0.34 + 2} mood="worried" look={[6, 2]} armR={-64} armL={-72} sweat={0.8} />
      <BigText x={540} y={430} text="2560 SM" f={f} at={62} size={150} color="#ffe9a8" />
      <Particles f={f} /><Vig id="desert" /></g>) },
  // 4 mammoth walks Wrangel tundra at dusk, rightward, bg parallax left
  { from: 326, to: 453, render: (f) => (
    <g><Tundra f={f} scroll={f * 4.2} />
      <Mammoth x={520} y={G + 16} s={1.12} phase={f * 0.21} />
      <Breath x={855} y={1140} f={f} />
      <Pine x={mod(1150 - f * 6.5, 1350) - 130} y={1560} s={1.15} tone="#1d3a4a" />
      <Particles f={f} snow color="#ffffff" /><Vig id="tundra" /></g>) },
  // 5 map: Wrangel north of Siberia
  { from: 453, to: 553, render: (f, p) => <MapScene f={f} p={p} /> },
  // 6 mainland mammoths nearly extinct: silhouettes fade
  { from: 553, to: 688, render: (f, p) => (
    <g><Tundra f={f} scroll={f * 1.2} night />
      <Mammoth x={300} y={G - 30} s={0.8} phase={0} tone="#2c3a5e" op={lerp(0.75, 0.06, ramp(p, 0.1, 0.85))} sad />
      <Mammoth x={790} y={G - 6} s={0.95} phase={0} tone="#33497a" op={lerp(0.85, 0.1, ramp(p, 0.25, 0.95))} sad flip />
      {/* one survivor looks back */}
      <Mammoth x={545} y={G + 26} s={1.05} phase={f * 0.1} sad />
      <Breath x={858} y={1155} f={f} />
      <Particles f={f} snow color="#ffffff" /><Vig id="tundraN" /></g>) },
  // 7 small group survives on Wrangel
  { from: 688, to: 806, render: (f) => (
    <g><Tundra f={f} scroll={f * 3} night />
      <Mammoth x={360} y={G + 4} s={0.95} phase={f * 0.19} />
      <Mammoth x={745} y={G + 34} s={0.62} phase={f * 0.26 + 2} tone="#8a5a38" />
      <Mammoth x={935} y={G + 18} s={0.48} phase={f * 0.3 + 4} tone="#96683f" />
      <Breath x={640} y={1180} f={f} />
      <Particles f={f} snow color="#ffffff" /><Vig id="tundraN" /></g>) },
  // 8 sea level rises, island cut off
  { from: 806, to: 909, render: (f, p) => <MapScene f={f} p={p} rise /> },
  // 9 researcher digs mammoth bones under work lamp
  { from: 909, to: 1059, render: (f) => {
    const dig = Math.sin(f / 6) * 16;
    return (
    <g><Tundra f={f} night />
      {/* excavation pit */}
      <path d={`M120,${G + 60} L960,${G + 60} L880,${G + 215} L200,${G + 215}Z`} fill="#6e5638" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      <path d={`M170,${G + 118} L910,${G + 118}`} stroke="#543f28" strokeWidth={6} />
      {/* rib bones + tusk in the pit */}
      <g stroke="#f6ecd4" strokeWidth={17} fill="none" strokeLinecap="round">
        {[0, 1, 2, 3].map((i) => <path key={i} d={`M ${430 + i * 78},${G + 150} q 12,-118 66,-138`} />)}
      </g>
      <path d={`M 700,${G + 168} q 130,-8 168,-96 q -84,58 -158,62Z`} fill="#f6ecd4" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      <ellipse cx={390} cy={G + 158} rx={58} ry={40} fill="#efe3c8" stroke={INK} strokeWidth={5} />
      <circle cx={408} cy={G + 148} r={11} fill={INK} />
      {/* work lamp = motivated light */}
      <g><path d={`M150,${G + 60} L205,${G - 330} L330,${G - 330}`} stroke={INK} strokeWidth={13} fill="none" strokeLinecap="round" />
        <polygon points={`292,${G - 378} 372,${G - 378} 352,${G - 300} 312,${G - 300}`} fill="#f2c14e" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <circle cx={332} cy={G - 306} r={21} fill="#fff3b0" /></g>
      <Cone x={332} y={G - 300} w={640} h={430} tilt={190} op={0.2} />
      <Figure x={255} y={G + 66} s={0.98} coat="#2e7d6b" coatDark="#1e5749" mood="surprised" look={[8, 5]} blink={blinkAt(f, 5)}
        armR={58 + dig} armL={34 + dig} elbowR={-18}
        holdR={<g transform="rotate(38)"><rect x={-7} y={-6} width={14} height={150} fill="#8a5a34" stroke={INK} strokeWidth={4} />
          <path d="M-30,142 L30,142 L16,196 L-16,196Z" fill="#9aa6b8" stroke={INK} strokeWidth={5} strokeLinejoin="round" /></g>} />
      <g fill="#8a6a44">{[0, 1, 2].map((i) => { const t = mod(f + i * 9, 27) / 27;
        return <circle key={i} cx={430 + t * 90} cy={G + 60 - Math.sin(t * Math.PI) * 85} r={7 - t * 2} opacity={1 - t} />; })}</g>
      <Particles f={f} snow color="#ffffff" n={24} /><Vig id="tundraN" /></g>); } },
  // 10 extinct ~2000 SM: mammoth fades to bones
  { from: 1059, to: 1189, render: (f, p) => (
    <g><Tundra f={f} night />
      <Mammoth x={540} y={G + 14} s={1.08} phase={0} op={lerp(1, 0.13, ramp(p, 0.15, 0.8))} sad />
      <g opacity={ramp(p, 0.45, 0.95)} stroke="#f6ecd4" strokeWidth={16} fill="none" strokeLinecap="round">
        {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M ${330 + i * 82},${G + 26} q 10,-128 72,-152`} />)}
      </g>
      <BigText x={540} y={440} text="2000 SM" f={f} at={38} size={150} color="#cfe0ff" />
      <Particles f={f} snow color="#ffffff" /><Vig id="tundraN" /></g>) },
  // 11 five centuries after the pyramid stood
  { from: 1189, to: 1285, render: (f) => (
    <g><Desert f={f} />
      <Pyramid x={540} y={G} w={820} h={620} />
      <Palm x={120} y={G + 8} s={1.0} f={f} /><Palm x={960} y={G + 8} s={0.85} f={f + 20} />
      <Worker x={330} y={G + 34} s={0.98} f={f} mood="happy" look={[0, -4]} armR={128} armL={-118} />
      <Worker x={745} y={G + 34} s={0.98} f={f + 40} mood="happy" look={[0, -4]} armR={118} armL={-128} />
      <BigText x={540} y={400} text="5 ABAD" f={f} at={10} size={150} color="#ffe9a8" />
      <Particles f={f} /><Vig id="desert" /></g>) },
  // 12 split-screen: ice age meets pharaoh age, one timeline
  { from: 1285, to: 1425, render: (f, p) => (
    <g>
      <clipPath id="splitL"><rect width={540} height={VH} /></clipPath>
      <clipPath id="splitR"><rect x={540} width={540} height={VH} /></clipPath>
      <g clipPath="url(#splitL)"><Desert f={f} /><Pyramid x={280} y={G} w={520} h={430} /><Palm x={80} y={G + 6} s={0.8} f={f} /></g>
      <g clipPath="url(#splitR)"><Tundra f={f} scroll={f * 3} night /><Mammoth x={800} y={G + 10} s={0.82} phase={f * 0.2} /></g>
      <rect x={532} y={0} width={16} height={VH} fill={INK} />
      {/* shared timeline */}
      <g opacity={ramp(p, 0.2, 0.5)}>
        <rect x={90} y={560} width={900} height={16} rx={8} fill="#ffffff" stroke={INK} strokeWidth={4} />
        <circle cx={300} cy={568} r={24} fill="#f2c14e" stroke={INK} strokeWidth={5} />
        <circle cx={780} cy={568} r={24} fill="#7db8e8" stroke={INK} strokeWidth={5} />
        <text x={300} y={505} textAnchor="middle" fontFamily="Inter, Arial" fontWeight={900} fontSize={64} fill="#fff" stroke={INK} strokeWidth={8} paintOrder="stroke">2560 SM</text>
        <text x={780} y={505} textAnchor="middle" fontFamily="Inter, Arial" fontWeight={900} fontSize={64} fill="#fff" stroke={INK} strokeWidth={8} paintOrder="stroke">2000 SM</text>
      </g>
      <Particles f={f} snow color="#ffffff" n={20} /><Vig id="desert" /></g>) },
  // 13 closing question
  { from: 1425, to: FILM_FRAMES, z0: 1.02, z1: 1.09, fx: 540, fy: 1000, render: (f) => (
    <g><Tundra f={f} night />
      <Pyramid x={215} y={G} w={380} h={290} tone="#c9a35e" />
      <Mammoth x={745} y={G + 12} s={0.9} phase={f * 0.14} />
      <Breath x={1015} y={1205} f={f} />
      <Figure x={415} y={G + 44} s={1.05} coat="#7a4fd0" coatDark="#56349c" mood="surprised" look={[0, -6]} blink={blinkAt(f, 2)}
        armR={96 + Math.sin(f / 8) * 7} armL={-96 - Math.sin(f / 8) * 7} elbowR={38} elbowL={-38} />
      <BigText x={540} y={470} text="?" f={f} at={16} size={300} color="#ffe9a8" />
      <Particles f={f} snow color="#ffffff" /><Vig id="tundraN" /></g>) },
];

export const Film: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: "#101c3d" }}>
      <Shots f={f} shots={shots} />
      <Captions f={f} words={WORDS} chunks={CHUNKS} hide={f > VOICE_END + 18} />
    </AbsoluteFill>
  );
};
