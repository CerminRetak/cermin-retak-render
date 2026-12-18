// Pilot Edukasi Sains v2 — revisi referensi ricksclips GURWO (ACC Ajayy 2026-12-18 20:22 WIB).
// Kamera edukasi BOLEH meluncur satu jalur tanpa cut; lock horor (kamera diam) TIDAK diubah.
// Satu dunia teras sore padat bertekstur, cahaya matahari samping + bayangan searah,
// parallax 3 lapis, zoom masuk kaki cicak (lamellae/setae/spatulae di dalam dunia).
// 155 kata, VO avocado_v2:vdc_2561 speed 115 = 69,37 dtk + SFX/musik, total 2130 frame (71 dtk).
// JAKA terkunci: merah #a83a2e, tali kuning #e8c832, topi #7a241c, mata besar, outline putih, 2+2.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Captions } from "./CaptionLayer";

export const PILOT_EDUKASI_CICAK_V2_FRAMES = 2130;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const seg = (f: number, a: number, b: number) => smooth((f - a) / (b - a));
const blink = (f: number) => (f % 42) >= 36 ? 0.12 : 1;
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const INK = "#263238";
const ol = { stroke: "#ffffff", strokeWidth: 12, paintOrder: "stroke" as const, strokeLinejoin: "round" as const };
const SHADOW = "#6e3418"; // bayangan hangat, selalu jatuh ke kiri-bawah (matahari kanan-atas)

/* ---------- kamera: satu jalur meluncur, kunci di kata kunci VO ---------- */
// [frame, cx, cy, zoom] dunia 2160x3400, viewport 1080x1920
const CAM: [number, number, number, number][] = [
  [0, 880, 1240, 1.22],    // hook: close-up cicak jalan di langit-langit (ekor utuh)
  [72, 1000, 1240, 1.18],  // "jatuh?" kamera mengikuti cicak
  [160, 1020, 2020, 0.86], // turun: cicak atas + Jaka heran, caption di torso
  [245, 1000, 2080, 0.92], // Jaka menempelkan telapak
  [355, 1020, 2120, 0.98], // meluncur
  [440, 1080, 2080, 0.8],  // bukan lem/pengisap/lengket (ikon + Jaka + cicak muat)
  [545, 1180, 1620, 1.05], // naik lagi ke cicak
  [650, 1420, 1180, 2.0],  // push-in lamellae
  [765, 1430, 1160, 2.9],  // setae
  [905, 1430, 1150, 3.4],  // spatulae rapat
  [1055, 1420, 1160, 3.1], // van der Waals
  [1170, 1320, 1240, 1.7], // kuat: gelantung satu kaki
  [1315, 1300, 1280, 1.5], // tokek satu jari cukup
  [1405, 1420, 1160, 2.4], // kupas selotip
  [1505, 1380, 1200, 1.8],
  [1585, 1450, 1240, 1.2], // cicak berlari, kamera mengikuti (ekor utuh)
  [1670, 1020, 2020, 0.88],// turun ke Jaka lagi
  [1770, 1000, 2100, 1.0], // tangan kasar
  [1905, 1040, 2000, 0.78],// pull-back
  [2130, 1060, 1820, 0.62],// wide penutup
];
const camAt = (f: number) => {
  let i = 0;
  while (i < CAM.length - 2 && f > CAM[i + 1][0]) i++;
  const [f0, x0, y0, z0] = CAM[i], [f1, x1, y1, z1] = CAM[i + 1];
  const t = smooth((f - f0) / Math.max(1, f1 - f0));
  return { cx: lerp(x0, x1, t), cy: lerp(y0, y1, t), z: lerp(z0, z1, t) };
};

/* ---------- JAKA — PERSIS close-up referensi Ajayy (jakafix2, 2026-12-18) ----------
   Kepala BULAT BESAR hampir selebar badan (rx136 ry140, tinggi kepala ≈ torso),
   topi dome merah-coklat mengikuti lengkung kepala, garis hitam dahi lurus tegas,
   dua mata putih bulat BESAR nempel berdekatan di tengah (r47 di ±46), pupil
   hitam bulat di tengah mata, TANPA hidung/telinga/pipi/alis, mulut O merah
   gelap BESAR oval vertikal (rx29 ry39) rapat tepat di bawah mata.
   Badan bean membulat sempit (lebih sempit dari kepala, dasar membulat),
   tali silang kuning pucat, kancing emas kecil, lengan stik marun SANGAT tipis
   (stroke 17) menempel sisi badan, kaki stik navy tipis (stroke 19),
   outline sticker putih tebal + garis tinta hitam di dalam. */
type JakaProps = { x: number; y: number; s?: number; f: number; armL?: number; armR?: number;
  sit?: boolean; hideArmR?: boolean; mouth?: "o" | "smile" | "think" | "wow"; lookX?: number; lookY?: number; tilt?: number };
const Jaka: React.FC<JakaProps> = ({ x, y, s = 1, f, armL = 18, armR = -18, sit = false, hideArmR = false, mouth = "smile", lookX = 0, lookY = 0, tilt = 0 }) => {
  const bob = Math.sin(f / 9) * 4, bl = blink(f);
  const W = { stroke: "#ffffff", strokeWidth: 20, paintOrder: "stroke" as const, strokeLinejoin: "round" as const };
  const arm = (side: 1 | -1, ang: number) => (
    <g transform={`translate(${side * 94} -366) rotate(${ang})`}>
      <path d={`M0 0 Q${side * 16} 92 ${side * 9} 186`} fill="none" stroke="#ffffff" strokeWidth={39} strokeLinecap="round" />
      <path d={`M0 0 Q${side * 16} 92 ${side * 9} 186`} fill="none" stroke="#5e1f1a" strokeWidth={17} strokeLinecap="round" />
      <circle cx={side * 9} cy={194} r={13} fill="#f3d9b8" stroke="#1d1d22" strokeWidth={5} />
    </g>
  );
  const leg = (side: 1 | -1) => sit ? (
    <g>
      <path d={`M${side * 46} -176 L${side * 104} -100 L${side * 104} -20`} fill="none" stroke="#ffffff" strokeWidth={41} strokeLinecap="round" strokeLinejoin="round" />
      <path d={`M${side * 46} -176 L${side * 104} -100 L${side * 104} -20`} fill="none" stroke="#23283d" strokeWidth={19} strokeLinecap="round" strokeLinejoin="round" />
      <path d={`M${side * 104} -14 h${side * 42}`} stroke="#ffffff" strokeWidth={32} strokeLinecap="round" />
      <path d={`M${side * 104} -14 h${side * 38}`} stroke="#23283d" strokeWidth={14} strokeLinecap="round" />
    </g>
  ) : (
    <g>
      <path d={`M${side * 42} -178 L${side * 52} -22`} fill="none" stroke="#ffffff" strokeWidth={41} strokeLinecap="round" />
      <path d={`M${side * 42} -178 L${side * 52} -22`} fill="none" stroke="#23283d" strokeWidth={19} strokeLinecap="round" />
      <path d={`M${side * 52} -14 h${side * 40}`} stroke="#ffffff" strokeWidth={32} strokeLinecap="round" />
      <path d={`M${side * 52} -14 h${side * 36}`} stroke="#23283d" strokeWidth={14} strokeLinecap="round" />
    </g>
  );
  const bean = "M-86 -386 Q0 -410 86 -386 Q106 -282 82 -188 Q0 -140 -82 -188 Q-106 -282 -86 -386Z";
  return (
    <g transform={`translate(${x} ${y + bob}) scale(${s})`}>
      <ellipse cx={-36} cy={18} rx={190} ry={30} fill={SHADOW} opacity={0.3} />
      {leg(-1)}{leg(1)}
      {arm(-1, armL)}{!hideArmR && arm(1, armR)}
      {/* badan bean membulat sempit, dasar membulat */}
      <path d={bean} fill="#b33124" {...W} />
      <path d={bean} fill="none" stroke="#1d1d22" strokeWidth={7} />
      {/* tali silang kuning pucat + kancing emas kecil */}
      <path d="M-72 -392 L72 -206" stroke="#e8d27a" strokeWidth={19} strokeLinecap="round" />
      <path d="M72 -392 L-72 -206" stroke="#e8d27a" strokeWidth={19} strokeLinecap="round" />
      <circle cx={0} cy={-352} r={8} fill="#e8c45a" />
      <circle cx={0} cy={-228} r={8} fill="#e8c45a" />
      <circle cx={0} cy={-290} r={13} fill="#ffffff" stroke="#1d1d22" strokeWidth={5} />
      {/* kepala bulat besar + wajah persis close-up referensi */}
      <g transform={`translate(0 -498) rotate(${tilt})`}>
        <ellipse cx={0} cy={0} rx={136} ry={140} fill="#f3d9b8" {...W} />
        <ellipse cx={0} cy={0} rx={136} ry={140} fill="none" stroke="#1d1d22" strokeWidth={7} />
        {/* topi dome merah-coklat mengikuti lengkung kepala, tanpa brim/knob */}
        <path d="M-133 -52 Q-128 -128 0 -139 Q128 -128 133 -52Z" fill="#8a2f1d" />
        <path d="M-133 -52 Q-128 -128 0 -139 Q128 -128 133 -52" fill="none" stroke="#1d1d22" strokeWidth={7} />
        {/* garis hitam dahi lurus tegas di bawah topi */}
        <path d="M-133 -52 L133 -52 L131 -36 L-131 -36Z" fill="#1d1d22" />
        {/* dua mata putih bulat besar nempel berdekatan di tengah */}
        {[-46, 46].map((ex) => (
          <g key={ex} transform={`translate(${ex} 20) scale(1 ${bl})`}>
            <circle cx={0} cy={0} r={47} fill="#ffffff" stroke="#1d1d22" strokeWidth={7} />
            <circle cx={lookX * 0.7} cy={lookY * 0.5} r={18} fill="#1d1d22" />
          </g>
        ))}
        {/* mulut O merah gelap besar oval vertikal rapat di bawah mata, tanpa hidung */}
        {mouth === "o" && <ellipse cx={0} cy={90} rx={29} ry={39} fill="#7a1f1f" stroke="#1d1d22" strokeWidth={6} />}
        {mouth === "wow" && <ellipse cx={0} cy={90} rx={33} ry={41} fill="#7a1f1f" stroke="#1d1d22" strokeWidth={6} />}
        {mouth === "smile" && <path d="M-32 84 Q0 112 32 84" fill="none" stroke="#1d1d22" strokeWidth={8} strokeLinecap="round" />}
        {mouth === "think" && <path d="M-30 94 q10 -11 20 0 q10 11 20 0 q10 -11 20 0" fill="none" stroke="#1d1d22" strokeWidth={7} strokeLinecap="round" />}
      </g>
    </g>
  );
};

/* ---------- label dunia ---------- */
const Tag: React.FC<{ x: number; y: number; text: string; pop: number; fs?: number }> = ({ x, y, text, pop, fs = 52 }) => {
  const w = text.length * fs * 0.62 + fs * 1.2;
  if (pop <= 0.01) return null;
  return <g transform={`translate(${x} ${y}) scale(${0.6 + 0.4 * pop})`} opacity={pop}>
    <rect x={-w / 2} y={-fs * 0.88} width={w} height={fs * 1.76} rx={fs * 0.88} fill="#ffd23f" stroke={INK} strokeWidth={fs * 0.13} />
    <text textAnchor="middle" dy={fs * 0.34} fontFamily="Arial Rounded MT Bold, Arial, sans-serif" fontWeight={900} fontSize={fs} fill={INK}>{text}</text>
  </g>;
};

/* ---------- lapis jauh: langit sore ---------- */
const FarLayer: React.FC<{ f: number }> = ({ f }) => (
  <g>
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#7ec8e3" /><stop offset="0.45" stopColor="#bfe3d9" />
        <stop offset="0.75" stopColor="#ffe3ae" /><stop offset="1" stopColor="#ffc98f" />
      </linearGradient>
      <radialGradient id="sunglow">
        <stop offset="0" stopColor="#fff3b0" stopOpacity="0.95" />
        <stop offset="0.35" stopColor="#ffd23f" stopOpacity="0.55" />
        <stop offset="1" stopColor="#ffb703" stopOpacity="0" />
      </radialGradient>
    </defs>
    <rect x={-700} y={-500} width={3560} height={4400} fill="url(#sky)" />
    <circle cx={1880} cy={560} r={620} fill="url(#sunglow)" />
    <circle cx={1880} cy={560} r={118} fill="#ffd23f" stroke="#fff7ae" strokeWidth={16} />
    {[[320, 300, 1.1], [900, 190, 0.8], [1500, 330, 0.65]].map(([x, y, s], i) => (
      <g key={i} transform={`translate(${x + Math.sin(f / 110 + i * 2) * 26} ${y}) scale(${s})`} fill="#ffffff" opacity={0.92}>
        <ellipse rx={150} ry={58} /><ellipse cx={-88} cy={20} rx={92} ry={44} /><ellipse cx={90} cy={20} rx={98} ry={46} />
        <ellipse cx={30} cy={34} rx={120} ry={34} fill="#ffd9b0" opacity={0.7} />
      </g>
    ))}
    {/* atap tetangga + pohon jauh */}
    <path d="M-500 1180 L120 880 L760 1180Z" fill="#b85c38" opacity={0.85} />
    <path d="M1500 1150 L2050 860 L2620 1150Z" fill="#a8502f" opacity={0.85} />
    {Array.from({ length: 14 }, (_, i) => (
      <circle key={i} cx={-380 + i * 215 + rnd(i) * 70} cy={1120 + rnd(i + 30) * 90} r={95 + rnd(i + 60) * 70}
        fill={i % 2 ? "#3e7d4e" : "#4c9455"} opacity={0.9} />
    ))}
    {Array.from({ length: 5 }, (_, i) => {
      const bx = 260 + i * 330 + Math.sin(f / 40 + i) * 18, by = 430 + (i % 3) * 70 + Math.cos(f / 30 + i) * 9;
      return <path key={i} d={`M${bx - 34} ${by} Q${bx - 12} ${by - 22} ${bx} ${by} Q${bx + 12} ${by - 22} ${bx + 34} ${by}`}
        fill="none" stroke="#5b4636" strokeWidth={7} strokeLinecap="round" />;
    })}
  </g>
);

/* ---------- rumah teras padat ---------- */
const Plant: React.FC<{ x: number; y: number; s?: number; f: number; pot?: string }> = ({ x, y, s = 1, f, pot = "#c75b39" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={-52} cy={128} rx={120} ry={22} fill={SHADOW} opacity={0.28} />
    {[-58, -30, 0, 30, 58].map((a, i) => (
      <path key={a} d={`M0 0 Q${a * 1.6 + Math.sin(f / 11 + i) * 8} -130 ${a * 2.2} -215`} fill="none"
        stroke={i % 2 ? "#2f7d4e" : "#43a35e"} strokeWidth={27} strokeLinecap="round" />))}
    <path d="M-76 0 L76 0 L56 124 L-56 124Z" fill="#e07a4f" {...ol} />
    <path d="M-76 0 L76 0 L70 44 L-70 44Z" fill={pot} opacity={0.55} />
    <rect x={-86} y={-26} width={172} height={36} rx={13} fill={pot} {...ol} />
  </g>
);

const House: React.FC<{ f: number }> = ({ f }) => (
  <g>
    {/* dinding bertekstur */}
    <rect x={120} y={1040} width={1920} height={1620} fill="#f7e3bc" />
    {Array.from({ length: 13 }, (_, i) => (
      <line key={i} x1={120} y1={1160 + i * 124} x2={2040} y2={1160 + i * 124} stroke="#ecd3a4" strokeWidth={7} />
    ))}
    {Array.from({ length: 130 }, (_, i) => (
      <circle key={i} cx={150 + rnd(i * 3 + 1) * 1860} cy={1070 + rnd(i * 3 + 2) * 1560} r={3 + rnd(i) * 6}
        fill={i % 3 ? "#e8cf9f" : "#dcbd85"} opacity={0.75} />
    ))}
    <rect x={120} y={1040} width={1920} height={1620} fill="none" stroke="#d9b87c" strokeWidth={10} />
    {/* bayangan besar matahari samping di dinding (kiri lebih teduh) */}
    <path d="M120 1040 L980 1040 L620 2660 L120 2660Z" fill="#8a4a1e" opacity={0.13} />
    <path d="M1560 1040 L2040 1040 L2040 2660 L1760 2660Z" fill="#fff0c0" opacity={0.35} />

    {/* genteng bertekstur */}
    <path d="M-60 800 L1080 300 L2220 800 L2220 905 L-60 905Z" fill="#c75b39" />
    {Array.from({ length: 5 }, (_, r) => Array.from({ length: 15 }, (_, i) => {
      const x = -30 + i * 152 + (r % 2) * 76, y = 845 - r * 92;
      return <path key={`${r}-${i}`} d={`M${x} ${y} Q${x + 66} ${y - 74} ${x + 132} ${y}`} fill="none"
        stroke={r % 2 ? "#a84a2c" : "#e07a4f"} strokeWidth={30} />;
    }))}
    <path d="M-60 800 L1080 300 L2220 800" fill="none" stroke="#8a3a20" strokeWidth={26} />
    <rect x={-60} y={880} width={2280} height={64} fill="#7a4a2b" />
    {Array.from({ length: 22 }, (_, i) => (
      <line key={i} x1={i * 104} y1={884} x2={i * 104 - 26} y2={940} stroke="#5f3820" strokeWidth={8} opacity={0.7} />
    ))}

    {/* langit-langit kayu (cicak di sini) */}
    <rect x={120} y={944} width={1920} height={150} fill="#e9c98d" />
    {Array.from({ length: 5 }, (_, i) => (
      <line key={i} x1={120} y1={974 + i * 30} x2={2040} y2={974 + i * 30} stroke="#cfa963" strokeWidth={6} />
    ))}
    {Array.from({ length: 26 }, (_, i) => (
      <path key={i} d={`M${180 + i * 74} ${960 + rnd(i) * 110} q60 ${rnd(i + 9) * 14 - 7} 130 0`} fill="none"
        stroke="#b98d4e" strokeWidth={4} opacity={0.65} />
    ))}
    <rect x={120} y={1084} width={1920} height={26} fill="#a06a42" />
    {/* lampu gantung */}
    <g transform="translate(430 944)">
      <line x1={0} y1={0} x2={0} y2={92} stroke={INK} strokeWidth={8} />
      <path d="M-72 168 L0 84 L72 168Z" fill="#e8a33d" {...ol} />
      <circle cy={182} r={30} fill="#fff3b0" {...ol} />
    </g>

    {/* jendela kiri + tirai + bayangan */}
    <g>
      <rect x={238} y={1288} width={430} height={560} rx={22} fill={SHADOW} opacity={0.22} />
      <rect x={268} y={1258} width={430} height={560} rx={22} fill="#8fd0e8" stroke="#7a4a2b" strokeWidth={30} />
      <path d="M300 1780 L560 1300 L650 1300 L400 1780Z" fill="#ffffff" opacity={0.4} />
      <line x1={483} y1={1258} x2={483} y2={1818} stroke="#7a4a2b" strokeWidth={20} />
      <line x1={268} y1={1538} x2={698} y2={1538} stroke="#7a4a2b" strokeWidth={20} />
      <path d="M268 1258 h120 v300 q-60 44 -120 0Z" fill="#e4572e" opacity={0.92} />
      <path d="M578 1258 h120 v300 q-60 44 -120 0Z" fill="#e4572e" opacity={0.92} />
      {Array.from({ length: 6 }, (_, i) => <circle key={i} cx={300 + (i % 2) * 340 + (i > 2 ? 34 : 0)} cy={1330 + Math.floor(i / 2) * 86} r={13} fill="#ffd23f" />)}
      <rect x={238} y={1818} width={490} height={40} rx={14} fill="#a06a42" />
      <Plant x={360} y={1748} s={0.52} f={f} /><Plant x={590} y={1752} s={0.46} f={f + 20} pot="#35704a" />
    </g>

    {/* pintu kanan + keset + rak sepatu */}
    <g>
      <rect x={1568} y={1288} width={400} height={1010} rx={22} fill={SHADOW} opacity={0.22} />
      <rect x={1598} y={1258} width={400} height={1010} rx={22} fill="#3f8a5a" stroke="#7a4a2b" strokeWidth={28} />
      {Array.from({ length: 5 }, (_, i) => <line key={i} x1={1660 + i * 72} y1={1280} x2={1660 + i * 72} y2={2246} stroke="#35704a" strokeWidth={9} />)}
      <rect x={1668} y={1340} width={260} height={330} rx={18} fill="#bfe8f5" stroke="#2c5c3c" strokeWidth={16} />
      <path d="M1700 1640 L1880 1370 L1940 1370 L1770 1640Z" fill="#ffffff" opacity={0.45} />
      <circle cx={1936} cy={1800} r={24} fill="#ffd23f" stroke={INK} strokeWidth={6} />
      <rect x={1600} y={2300} width={396} height={54} rx={16} fill="#b85c38" />
      {Array.from({ length: 8 }, (_, i) => <line key={i} x1={1630 + i * 48} y1={2306} x2={1630 + i * 48} y2={2348} stroke="#8a3a20" strokeWidth={8} />)}
    </g>

    {/* jemuran melintang */}
    <path d="M180 1360 Q900 1280 1980 1346" fill="none" stroke={INK} strokeWidth={7} />
    {[
      { x: 820, c: "#ff8fab", p: "dot" }, { x: 1060, c: "#4cc9f0", p: "stripe" },
      { x: 1300, c: "#ffd23f", p: "dot" }, { x: 1510, c: "#95d5b2", p: "stripe" },
    ].map((cl, i) => {
      const sw = Math.sin(f / 12 + i * 1.8) * 4;
      return <g key={i} transform={`translate(${cl.x} ${1326 - Math.abs(i - 1.5) * 8}) rotate(${sw})`}>
        <path d="M-86 6 L86 6 L72 196 Q0 222 -72 196Z" fill={cl.c} {...ol} />
        <path d="M-86 6 L86 6 L80 60 L-80 60Z" fill="#000000" opacity={0.08} />
        {cl.p === "dot"
          ? Array.from({ length: 8 }, (_, j) => <circle key={j} cx={-52 + (j % 3) * 52} cy={86 + Math.floor(j / 3) * 52} r={12} fill="#ffffff" opacity={0.85} />)
          : Array.from({ length: 4 }, (_, j) => <line key={j} x1={-78} y1={84 + j * 38} x2={78} y2={84 + j * 38} stroke="#ffffff" strokeWidth={13} opacity={0.8} />)}
        <rect x={-70} y={-18} width={20} height={36} rx={7} fill="#e8a33d" /><rect x={50} y={-18} width={20} height={36} rx={7} fill="#e8a33d" />
      </g>;
    })}

    {/* prop dinding: jam, kalender, foto */}
    <g transform="translate(860 1680)">
      <circle cx={-16} cy={18} r={86} fill={SHADOW} opacity={0.22} />
      <circle r={86} fill="#ffffff" stroke="#7a4a2b" strokeWidth={16} />
      {Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6;
        return <line key={i} x1={Math.cos(a) * 62} y1={Math.sin(a) * 62} x2={Math.cos(a) * 74} y2={Math.sin(a) * 74} stroke={INK} strokeWidth={7} />; })}
      <line x1={0} y1={0} x2={34} y2={-40} stroke={INK} strokeWidth={11} strokeLinecap="round" />
      <line x1={0} y1={0} x2={-52} y2={16} stroke="#e4572e" strokeWidth={9} strokeLinecap="round" />
    </g>
    <g transform="translate(1130 1660) rotate(-3)">
      <rect x={-92} y={-118} width={184} height={236} rx={14} fill="#ffffff" stroke="#c9a86a" strokeWidth={8} />
      <rect x={-92} y={-118} width={184} height={58} rx={14} fill="#e4572e" />
      {Array.from({ length: 4 }, (_, r) => Array.from({ length: 5 }, (_, c) => (
        <rect key={`${r}-${c}`} x={-70 + c * 32} y={-38 + r * 38} width={22} height={24} rx={5}
          fill={r === 2 && c === 3 ? "#ffd23f" : "#e8ddc8"} />
      )))}
    </g>

    {/* lantai ubin + bayangan panjang */}
    <rect x={-200} y={2660} width={2560} height={760} fill="#e8b07d" />
    {Array.from({ length: 6 }, (_, i) => <line key={i} x1={-200} y1={2760 + i * 118} x2={2360} y2={2760 + i * 118} stroke="#cf9457" strokeWidth={9} />)}
    {Array.from({ length: 11 }, (_, i) => <line key={i} x1={i * 230 - 60} y1={2660} x2={i * 230 - 260} y2={3420} stroke="#cf9457" strokeWidth={9} />)}
    <path d="M120 2660 L760 2660 L360 3420 L-200 3420Z" fill="#8a4a1e" opacity={0.16} />
    <path d="M1500 2660 L2040 2660 L2360 3420 L1760 3420Z" fill="#fff0c0" opacity={0.3} />

    {/* perabot: kursi Jaka, meja + teh, rak sepatu, sapu, galon */}
    <g>
      <ellipse cx={700} cy={3072} rx={330} ry={44} fill={SHADOW} opacity={0.3} />
      <rect x={520} y={2560} width={44} height={470} rx={18} fill="#8a5a3b" />
      <rect x={876} y={2560} width={44} height={470} rx={18} fill="#8a5a3b" />
      {[2620, 2740, 2860].map((y) => <rect key={y} x={520} y={y} width={400} height={40} rx={18} fill="#a06a42" />)}
      <rect x={492} y={2946} width={456} height={52} rx={20} fill="#8a5a3b" {...ol} />
      <rect x={530} y={2998} width={42} height={170} fill="#7a4a2b" /><rect x={868} y={2998} width={42} height={170} fill="#7a4a2b" />
    </g>
    <g>
      <ellipse cx={1180} cy={3090} rx={270} ry={38} fill={SHADOW} opacity={0.28} />
      <rect x={990} y={2870} width={420} height={46} rx={20} fill="#a06a42" {...ol} />
      <rect x={1030} y={2916} width={40} height={220} fill="#7a4a2b" /><rect x={1330} y={2916} width={40} height={220} fill="#7a4a2b" />
      <g transform="translate(1120 2870)">
        <path d="M-52 -64 h104 l-12 64 h-80Z" fill="#ffffff" {...ol} />
        <path d="M52 -48 q44 8 0 40" fill="none" stroke={INK} strokeWidth={9} />
        <path d="M-20 -84 q14 -26 0 -48 M18 -84 q14 -26 0 -48" fill="none" stroke="#ffffff" strokeWidth={9} strokeLinecap="round" opacity={0.85} />
      </g>
      <rect x={1246} y={2810} width={118} height={60} rx={10} fill="#4cc9f0" {...ol} transform="rotate(-6 1305 2840)" />
    </g>
    <g transform="translate(330 2920)">
      <ellipse cx={-40} cy={220} rx={190} ry={30} fill={SHADOW} opacity={0.28} />
      {[0, 96, 192].map((y) => <rect key={y} x={-170} y={y} width={340} height={30} rx={12} fill="#8a5a3b" />)}
      {[-160, 140].map((x) => <rect key={x} x={x} y={0} width={30} height={222} fill="#7a4a2b" />)}
      {[["#e4572e", -110, 96], ["#4cc9f0", 30, 96], ["#ffd23f", -60, 192]].map(([c, x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <path d="M-58 0 q6 -44 52 -46 l58 22 q34 8 30 24Z" fill={c as string} {...ol} />
          <rect x={-58} y={-8} width={140} height={14} rx={7} fill="#ffffff" />
        </g>
      ))}
    </g>
    <g transform="translate(1900 2660) rotate(14)">
      <rect x={-13} y={0} width={26} height={330} rx={12} fill="#a06a42" />
      <path d="M-58 330 L58 330 L86 486 Q0 520 -86 486Z" fill="#e8c832" {...ol} />
      {Array.from({ length: 7 }, (_, i) => <line key={i} x1={-60 + i * 20} y1={344} x2={-72 + i * 24} y2={492} stroke="#c9a227" strokeWidth={7} />)}
    </g>
    <g transform="translate(2060 2950)">
      <ellipse cx={-36} cy={196} rx={120} ry={26} fill={SHADOW} opacity={0.28} />
      <path d="M-78 190 v-190 q0 -70 78 -70 q78 0 78 70 v190Z" fill="#7ec8e3" opacity={0.85} {...ol} />
      <rect x={-34} y={-118} width={68} height={54} rx={12} fill="#4c9ec4" {...ol} />
      {[40, 100, 160].map((y) => <line key={y} x1={-74} y1={y} x2={74} y2={y} stroke="#4c9ec4" strokeWidth={10} opacity={0.7} />)}
    </g>
    <Plant x={210} y={2980} s={1.25} f={f} />
    <Plant x={1720} y={3010} s={1.05} f={f + 40} pot="#35704a" />
    <Plant x={1480} y={3060} s={0.8} f={f + 70} />
    {/* tiang teras */}
    {[150, 1970].map((x) => (
      <g key={x}>
        <rect x={x} y={944} width={76} height={1720} fill="#a06a42" />
        <rect x={x + 52} y={944} width={24} height={1720} fill="#ffc98f" opacity={0.75} />
        <rect x={x - 14} y={944} width={104} height={52} rx={12} fill="#7a4a2b" />
        <rect x={x - 14} y={2612} width={104} height={52} rx={12} fill="#7a4a2b" />
      </g>
    ))}
  </g>
);

/* ---------- cicak + kaki macro di dalam dunia ---------- */
const cicakPos = (f: number) => {
  // jalan hook -> diam -> gelantung -> kupas -> lari -> diam penutup
  let x = lerp(900, 1210, seg(f, 0, 235));
  x = lerp(x, 1560, seg(f, 1505, 1640));
  const hang = seg(f, 1140, 1230) * (1 - seg(f, 1330, 1420));
  const swing = Math.sin(f / 9) * 9 * hang;
  const run = seg(f, 1505, 1540) * (1 - seg(f, 1610, 1660));
  const wave = seg(f, 1960, 2020);
  return { x, y: 1212, hang, swing, run, wave };
};

const Cicak: React.FC<{ f: number }> = ({ f }) => {
  const p = cicakPos(f);
  const bl = blink(f + 17);
  const walk = f < 235 || p.run > 0.3 ? 1 : 0;
  const padX = p.x + 212, padY = p.y - 82; // bantalan jari depan nempel langit-langit = target macro
  const setaeGrow = 0.45 + 0.55 * seg(f, 644, 770);
  const spatPop = seg(f, 754, 905);
  const molPop = seg(f, 913, 1030);
  const peel = seg(f, 1371, 1500);
  const leg = (lx: number, ly: number, dir: number, ph: number, raised = 0) => {
    const sw = walk ? Math.sin(f / 3.2 + ph) * 15 : 0;
    const ex = lx + dir * (raised ? 40 : 86), ey = ly + (raised ? -104 * raised : dir * 4) + sw;
    return (
      <g key={`${lx}-${dir}`}>
        <path d={`M${lx} ${ly} Q${lx + dir * 58} ${ly - 28 + sw} ${ex} ${ey}`} fill="none" stroke="#2f9e73" strokeWidth={30} strokeLinecap="round" />
        {[-34, -17, 0, 17, 34].map((a) => {
          const r = (a + (dir > 0 ? 0 : 180)) * Math.PI / 180;
          const tx = ex + Math.cos(r) * 42, ty = ey + Math.sin(r) * 42 + (raised ? -10 : 8);
          return <g key={a}><path d={`M${ex} ${ey} L${tx} ${ty}`} stroke="#2f9e73" strokeWidth={13} strokeLinecap="round" />
            <ellipse cx={tx} cy={ty} rx={15} ry={10} fill="#8fe3bb" stroke="#ffffff" strokeWidth={5} transform={`rotate(${a} ${tx} ${ty})`} /></g>;
        })}
      </g>
    );
  };
  return (
    <g>
      {/* bayangan cicak di langit-langit, geser kiri-bawah searah cahaya */}
      <ellipse cx={p.x - 66} cy={p.y + 52} rx={250} ry={52} fill={SHADOW} opacity={0.24} />
      <g transform={`translate(${padX} ${padY}) rotate(${p.swing + p.hang * 38}) translate(${-padX} ${-padY})`}>
        <g transform={`translate(${p.x} ${p.y}) scale(1 -1)`}>
          <path d={`M-150 6 Q-300 ${26 + Math.sin(f / 7) * 5} -392 ${-34 + Math.sin(f / 7) * 8}`} fill="none" stroke="#35b48a" strokeWidth={34} strokeLinecap="round" />
          {leg(-96, -34, -1, 0)}{leg(-96, 38, -1, 2.4)}{leg(96, 38, 1, 1.2)}
          {leg(96, -34, 1, 3.6, p.wave)}
          <ellipse cx={0} cy={0} rx={168} ry={76} fill="#35b48a" {...ol} />
          <ellipse cx={6} cy={30} rx={128} ry={42} fill="#d9f6df" />
          <path d="M-140 -52 A168 76 0 0 1 130 -58" fill="none" stroke="#ffc98f" strokeWidth={13} strokeLinecap="round" opacity={0.85} />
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
        {/* kaki belakang menuju bantalan macro */}
        <path d={`M${p.x + 96} ${p.y - 30} Q${p.x + 180} ${p.y - 88} ${padX - 44} ${padY + 18}`}
          fill="none" stroke="#2f9e73" strokeWidth={34} strokeLinecap="round" />
      </g>
      {/* BANTALAN MACRO: lamellae + setae + spatulae digambar di dunia, zoom yang mengungkap */}
      <g transform={`translate(${padX} ${padY}) scale(0.72)`}>
        <ellipse cx={-26} cy={34} rx={196} ry={128} fill={SHADOW} opacity={0.22} />
        <ellipse rx={156} ry={104} fill="#2f9e73" {...ol} />
        <ellipse rx={136} ry={86} fill="#5fd3a1" />
        {/* lamellae: lapisan bantalan, terkelupas berurutan saat peel */}
        {Array.from({ length: 6 }, (_, i) => {
          const lift = Math.max(0, peel * 1.5 - i * 0.14);
          const yy = -64 + i * 26 - lift * 66;
          return <path key={i} d={`M-124 ${yy} Q0 ${yy + 38 - lift * 30} 124 ${yy - lift * 26}`}
            fill="none" stroke={i % 2 ? "#8fe3bb" : "#d9f6df"} strokeWidth={21} strokeLinecap="round" opacity={0.95} />;
        })}
        {/* setae: hutan rambut mikroskopis */}
        {Array.from({ length: 96 }, (_, i) => {
          const bx = -126 + rnd(i * 7 + 1) * 252, by = -72 + rnd(i * 7 + 2) * 144;
          const len = (30 + rnd(i * 7 + 3) * 34) * setaeGrow;
          const dx = (rnd(i * 7 + 4) - 0.5) * 26, dy = -len;
          return <g key={i}>
            <path d={`M${bx} ${by} Q${bx + dx * 0.4} ${by + dy * 0.6} ${bx + dx} ${by + dy}`}
              fill="none" stroke={i % 3 ? "#eafff2" : "#ffd23f"} strokeWidth={3.4} strokeLinecap="round" opacity={0.9} />
            {spatPop > 0.05 && <ellipse cx={bx + dx} cy={by + dy} rx={9 * spatPop} ry={4.6 * spatPop}
              fill="#ffd23f" stroke="#ffffff" strokeWidth={1.6} transform={`rotate(${-24 + rnd(i) * 48} ${bx + dx} ${by + dy})`} />}
          </g>;
        })}
        {/* molekul + gaya tarik van der Waals */}
        {molPop > 0.05 && Array.from({ length: 30 }, (_, i) => {
          const x = -132 + rnd(i * 5 + 2) * 264, y = -104 - rnd(i * 5 + 3) * 44;
          const pulse = 0.5 + 0.5 * Math.sin(f / 5 + i * 2.1);
          return <g key={i} opacity={molPop}>
            <line x1={x} y1={y} x2={x} y2={y + 34 + pulse * 26} stroke="#e4572e" strokeWidth={4} opacity={0.35 + pulse * 0.6} />
            <circle cx={x} cy={y} r={8 + pulse * 4} fill="#4cc9f0" stroke="#ffffff" strokeWidth={3} />
          </g>;
        })}
        {molPop > 0.05 && <SparkleRing f={f} pop={molPop} />}
      </g>
    </g>
  );
};
const SparkleRing: React.FC<{ f: number; pop: number }> = ({ f, pop }) => (
  <g opacity={pop}>{Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2, x = Math.cos(a) * 225, y = Math.sin(a) * 158;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(f / 6 + i * 1.7));
    return <path key={i} d={`M${x} ${y - 20 * tw} L${x + 6 * tw} ${y - 6 * tw} L${x + 20 * tw} ${y} L${x + 6 * tw} ${y + 6 * tw} L${x} ${y + 20 * tw} L${x - 6 * tw} ${y + 6 * tw} L${x - 20 * tw} ${y} L${x - 6 * tw} ${y - 6 * tw}Z`} fill="#ffb703" opacity={tw} />;
  })}</g>
);

/* ---------- ikon bukan lem + telapak Jaka ---------- */
const CrossIcons: React.FC<{ f: number }> = ({ f }) => {
  const items = [
    { k: "lem", at: 411, x: 1170, y: 1920 }, { k: "pengisap", at: 429, x: 1460, y: 1920 },
    { k: "cairan", at: 473, x: 1315, y: 2230 },
  ];
  return <g>{items.map(({ k, at, x, y }) => {
    const on = seg(f, at - 4, at + 14) * (1 - seg(f, 545, 600));
    if (on <= 0.01) return null;
    return <g key={k} transform={`translate(${x} ${y}) scale(${0.55 + 0.45 * on})`} opacity={on}>
      <circle cx={-18} cy={22} r={118} fill={SHADOW} opacity={0.22} />
      <circle r={118} fill="#ffffff" stroke={INK} strokeWidth={9} />
      {k === "lem" && <g><rect x={-44} y={-60} width={88} height={134} rx={20} fill="#ffd23f" {...ol} /><path d="M-32 -60 L0 -106 L32 -60Z" fill="#e4572e" {...ol} /><text textAnchor="middle" dy={28} fontSize={46} fontWeight={900} fill={INK} fontFamily="Arial">LEM</text></g>}
      {k === "pengisap" && <g><rect x={-14} y={-108} width={28} height={108} rx={13} fill="#8a5a3b" /><path d="M-78 66 Q0 -36 78 66 Q0 36 -78 66Z" fill="#e4572e" {...ol} /></g>}
      {k === "cairan" && <path d="M0 -100 Q70 -6 70 40 Q70 98 0 98 Q-70 98 -70 40 Q-70 -6 0 -100Z" fill="#4cc9f0" {...ol} />}
      <line x1={-86} y1={-86} x2={86} y2={86} stroke="#e4572e" strokeWidth={25} strokeLinecap="round" />
      <line x1={86} y1={-86} x2={-86} y2={86} stroke="#e4572e" strokeWidth={25} strokeLinecap="round" />
    </g>;
  })}</g>;
};

/* telapak menempel dinding lalu meluncur (beat menempelkan/meluncur + kasar) */
const PalmSlide: React.FC<{ f: number }> = ({ f }) => {
  const on1 = seg(f, 235, 262) * (1 - seg(f, 380, 420));
  const slide1 = seg(f, 322, 372) * 300;
  const on2 = seg(f, 1643, 1680) * (1 - seg(f, 1830, 1880));
  const slide2 = seg(f, 1690, 1760) * 240;
  const draw = (on: number, slide: number, kasar: boolean) => on <= 0.01 ? null : (
    <g opacity={on}>
      <path d={`M848 2590 Q1040 ${2380 + slide * 0.5} 1140 ${2050 + slide}`} fill="none" stroke="#a83a2e" strokeWidth={92} strokeLinecap="round" />
      <g transform={`translate(1140 ${1930 + slide})`}>
        <ellipse cx={-24} cy={30} rx={104} ry={128} fill={SHADOW} opacity={0.2} />
        <ellipse rx={98} ry={124} fill="#f6c08d" {...ol} />
        {[-68, -23, 23, 68].map((dx) => <rect key={dx} x={dx - 20} y={-230} width={40} height={124} rx={20} fill="#f6c08d" {...ol} />)}
        {kasar && Array.from({ length: 26 }, (_, i) => (
          <circle key={i} cx={-78 + rnd(i * 3) * 156} cy={-96 + rnd(i * 3 + 1) * 200} r={10 + rnd(i) * 13} fill="#e8a06c" opacity={0.9} />
        ))}
        {slide > 30 && [-54, 0, 54].map((dx) => (
          <line key={dx} x1={dx} y1={-286} x2={dx} y2={-224} stroke="#4cc9f0" strokeWidth={14} strokeLinecap="round" opacity={0.85} />
        ))}
      </g>
    </g>
  );
  return <g>{draw(on1, slide1, false)}{draw(on2, slide2, true)}</g>;
};

/* ---------- foreground parallax ---------- */
const Foreground: React.FC<{ f: number }> = ({ f }) => (
  <g>
    {Array.from({ length: 9 }, (_, i) => {
      const x = -160 + i * 92, sway = Math.sin(f / 14 + i) * 12;
      return <path key={i} d={`M${x} -240 Q${x + 130 + sway} 60 ${x + 40 + sway} 420 Q${x - 70} 90 ${x} -240Z`}
        fill={i % 2 ? "#2c6e46" : "#357a4e"} opacity={0.96} />;
    })}
    {Array.from({ length: 7 }, (_, i) => {
      const x = 1780 + i * 96, sway = Math.sin(f / 13 + i * 2) * 12;
      return <path key={i} d={`M${x} -260 Q${x - 120 + sway} 40 ${x - 30 + sway} 460 Q${x + 80} 80 ${x} -260Z`}
        fill={i % 2 ? "#2c6e46" : "#3e8a55"} opacity={0.96} />;
    })}
    <g transform="translate(2020 760)">
      <line x1={0} y1={-760} x2={0} y2={0} stroke={INK} strokeWidth={8} />
      <path d="M-96 0 h192 l-30 130 h-132Z" fill="#b85c38" {...ol} />
      {[-70, -35, 0, 35, 70].map((a, i) => (
        <path key={a} d={`M${a} 8 Q${a * 1.7 + Math.sin(f / 10 + i) * 10} 190 ${a * 1.4} 330`} fill="none"
          stroke={i % 2 ? "#2f7d4e" : "#43a35e"} strokeWidth={24} strokeLinecap="round" />
      ))}
    </g>
    {Array.from({ length: 8 }, (_, i) => {
      const x = -120 + i * 130, sway = Math.sin(f / 15 + i * 1.4) * 10;
      return <path key={i} d={`M${x} 3620 Q${x + 110 + sway} 3340 ${x + 30 + sway} 3120 Q${x - 80} 3400 ${x} 3620Z`}
        fill={i % 2 ? "#2c6e46" : "#357a4e"} opacity={0.95} />;
    })}
  </g>
);

/* ---------- adegan utuh ---------- */
export const PilotEdukasiCicakV2: React.FC = () => {
  const f = useCurrentFrame();
  const cam = camAt(f);
  const layer = (par: number) => {
    const cx = 1080 + (cam.cx - 1080) * par, cy = 1700 + (cam.cy - 1700) * par;
    return `translate(540 960) scale(${cam.z}) translate(${-cx} ${-cy})`;
  };
  // pose Jaka per beat
  const heran = f < 380, mikir = f >= 380 && f < 650, takjub = f >= 1050 && f < 1640;
  const waveArm = seg(f, 1934, 1990);
  const armR = waveArm > 0 ? lerp(-40, -138 + Math.sin(f / 4) * 16, waveArm)
    : heran ? -128 : mikir ? -34 : takjub ? -58 : -128;
  const armL = mikir ? 64 : takjub ? 54 : 34;
  const mouth = waveArm > 0.4 || takjub ? "wow" : mikir ? "think" : "o";
  const lookUp = f < 1640 || f > 1900;
  const padX = cicakPos(f).x + 212;
  return (
    <AbsoluteFill style={{ background: "#ffc98f" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <defs>
          <radialGradient id="warmglow" cx="0.92" cy="0.3" r="1.05">
            <stop offset="0" stopColor="#ffd98a" stopOpacity="0.5" />
            <stop offset="0.55" stopColor="#ffb37a" stopOpacity="0.16" />
            <stop offset="1" stopColor="#7a3b1e" stopOpacity="0.22" />
          </radialGradient>
          <radialGradient id="vignette" cx="0.5" cy="0.46" r="0.85">
            <stop offset="0.62" stopColor="#000000" stopOpacity="0" />
            <stop offset="1" stopColor="#4a2410" stopOpacity="0.34" />
          </radialGradient>
        </defs>
        <g transform={layer(0.8)}><FarLayer f={f} /></g>
        <g transform={layer(1)}>
          <House f={f} />
          {/* berkas cahaya sore dari kanan */}
          <path d="M2160 700 L900 2660 L1420 2660 L2160 1300Z" fill="#ffe9a8" opacity={0.2} />
          <path d="M2160 1500 L1250 2660 L1620 2660 L2160 2050Z" fill="#ffe9a8" opacity={0.16} />
          {Array.from({ length: 36 }, (_, i) => {
            const x = 700 + rnd(i * 3 + 1) * 1400 + Math.sin(f / 22 + i) * 16;
            const y = 1000 + ((rnd(i * 3 + 2) * 1600 + f * (0.24 + rnd(i) * 0.3)) % 1600);
            return <circle key={i} cx={x} cy={y} r={3.5 + rnd(i) * 4} fill="#fff3b0" opacity={0.55} />;
          })}
          <Cicak f={f} />
          <CrossIcons f={f} />
          <PalmSlide f={f} />
          <Jaka x={720} y={3072} s={1.34} f={f} sit mouth={mouth as never}
            hideArmR={(f >= 235 && f < 420) || (f >= 1643 && f < 1880)}
            armL={armL} armR={armR} lookX={lookUp ? 12 : 10} lookY={lookUp ? -15 : -6}
            tilt={mikir ? 7 : heran ? -6 : 0} />
          {/* label nempel kata kunci: dirender screen-space di bawah */}
        </g>
        <g transform={layer(1.14)}><Foreground f={f} /></g>
        <rect width={1080} height={1920} fill="url(#warmglow)" />
        <Tag x={540} y={300} text="lamellae" fs={66} pop={seg(f, 584, 604) * (1 - seg(f, 690, 730))} />
        <Tag x={540} y={300} text="setae" fs={66} pop={seg(f, 704, 724) * (1 - seg(f, 820, 860))} />
        <Tag x={540} y={300} text="spatulae" fs={66} pop={seg(f, 838, 858) * (1 - seg(f, 985, 1025))} />
        <Tag x={540} y={300} text="van der Waals" fs={62} pop={seg(f, 1024, 1044) * (1 - seg(f, 1140, 1180))} />
        <Tag x={540} y={300} text="tokek: 1 jari cukup!" fs={58} pop={seg(f, 1266, 1288) * (1 - seg(f, 1360, 1400))} />
        <Tag x={540} y={300} text="dikupas kayak selotip" fs={54} pop={seg(f, 1419, 1441) * (1 - seg(f, 1520, 1560))} />
        <Tag x={540} y={270} text="Sains, bukan sulap!" fs={76} pop={seg(f, 2035, 2060)} />
        {f < 120 && <text x={880} y={520} fontSize={190} fontWeight={900} fill="#e4572e"
          stroke="#ffffff" strokeWidth={16} paintOrder="stroke" fontFamily="Arial, sans-serif"
          transform={`rotate(${Math.sin(f / 5) * 6} 880 520)`}>?</text>}
        <rect width={1080} height={1920} fill="url(#vignette)" />
      </svg>
      <Captions />
    </AbsoluteFill>
  );
};
