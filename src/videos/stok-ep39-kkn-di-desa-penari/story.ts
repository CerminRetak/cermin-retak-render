// "KKN di Desa Penari" — Stok 50 Ep 39, kartun 2D Remotion, ricksclips.
// Script + VO buffer (~/shorts/stok-ep39-kkn-di-desa-penari/): 222 kata,
// VO 98,81 s. Hook: "Mereka bernyanyi di mata air keramat. Desa itu melarangnya."
// Anti-defect: SATU manusia Rani (teman + kepala desa hanya narasi, tidak
// digambar); penari tepat 2 mata besar + tepat 2 lengan, selendang STATIS
// terhampar di bahu/badan (tidak dipegang, tidak melayang); pose tari berubah
// ANTAR-SHOT saja; pagi selendang terlipat statis di tas tari di tanah;
// TANPA prop dipegang tanpa pengecualian, TANPA beam, C1 TANPA kabut,
// kamera DIAM per shot, NO_DOF. Anti-template: mata air keramat + batu +
// pohon besar + jalan setapak; malam hook -> pagi/senja -> malam -> subuh/pagi.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";
export { FPS };
export type { V3 };
export const TOTAL = 3008; // 100,27 s @30fps; VO berakhir 98,81 s
export const D0 = 0;
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 124, light: "night", place: "hook-mata-air", blink: "close" },
  { id: 2, a: 124, b: 239, light: "golden", place: "rani-datang-kkn", blink: "close" },
  { id: 3, a: 239, b: 449, light: "golden", place: "peringatan-keramat", blink: "close" },
  { id: 4, a: 449, b: 652, light: "night", place: "larangan-magrib", blink: "close" },
  { id: 5, a: 652, b: 926, light: "night", place: "pulang-larut", blink: "close" },
  { id: 6, a: 926, b: 1091, light: "night", place: "bersenandung", blink: "close" },
  { id: 7, a: 1091, b: 1218, light: "night", place: "tertawa-keras", blink: "close" },
  { id: 8, a: 1218, b: 1330, light: "night", place: "serangga-berhenti", blink: "close" },
  { id: 9, a: 1330, b: 1445, light: "night", place: "air-lingkaran", blink: "close" },
  { id: 10, a: 1445, b: 1573, light: "night", place: "penari-muncul", blink: "close" },
  { id: 11, a: 1573, b: 1694, light: "night", place: "menari-tanpa-musik", blink: "close" },
  { id: 12, a: 1694, b: 1835, light: "night", place: "menunjuk-rani", blink: "close" },
  { id: 13, a: 1835, b: 1961, light: "night", place: "kaki-tertanam", blink: "close" },
  { id: 14, a: 1961, b: 2070, light: "night", place: "berbisik", blink: "close" },
  { id: 15, a: 2070, b: 2212, light: "night", place: "tarian-belum-selesai", blink: "close" },
  { id: 16, a: 2212, b: 2381, light: "night", place: "mengikuti-gerakan", blink: "close" },
  { id: 17, a: 2381, b: 2525, light: "golden", place: "azan-subuh-senyum", blink: "close" },
  { id: 18, a: 2525, b: 2623, light: "golden", place: "menghilang-pohon", blink: "close" },
  { id: 19, a: 2623, b: 2732, light: "golden", place: "pagi-buka-tas", blink: "close" },
  { id: 20, a: 2732, b: 2880, light: "golden", place: "pagi-posko-tas", blink: "close" },
  { id: 21, a: 2880, b: 3008, light: "golden", place: "selendang-di-tas", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile => FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = Object.fromEntries(FLIGHTS.slice(1).map((f) => [f.id, 8]));
export const timeline = makeTimeline(FLIGHTS, XFADE);
export const lightAt = (f: number): Light => (f >= 124 && f < 449) || f >= 2381 ? "golden" : "night";
export const lightForFlight = (id: number): Light => (id === 2 || id === 3 || id >= 17 ? "golden" : "night");
// Layout: mata air elips tengah (0,-4.6), Rani tepi kiri (-0.85,-3.55),
// penari tepi kanan/balik pohon besar (1.05,-4.15), jalan setapak tengah
// mengerucut ke vanishing point belakang, posko kecil kiri-belakang pagi.
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [0.55, 1.55, 0.15], [-0.25, 1.08, -3.9], 46, 0, 0))],
  2: [key(124, K(124, [0.65, 1.55, 0.45], [-0.35, 1.1, -3.9], 46, 0, 0))],
  3: [key(239, K(239, [-0.75, 1.5, 0.25], [-0.1, 1.05, -4.0], 46, 0, 0))],
  4: [key(449, K(449, [0.75, 1.5, 0.3], [-0.25, 1.05, -3.95], 46, 0, 0))],
  5: [key(652, K(652, [0.45, 1.55, 0.75], [-0.3, 1.08, -3.85], 46, 0, 0))],
  6: [key(926, K(926, [0.7, 1.5, 0.1], [-0.4, 1.05, -3.8], 44, 0, 0))],
  7: [key(1091, K(1091, [-0.85, 1.5, 0.35], [-0.25, 1.05, -3.85], 44, 0, 0))],
  8: [key(1218, K(1218, [0.6, 1.55, 0.35], [-0.2, 1.05, -3.9], 46, 0, 0))],
  9: [key(1330, K(1330, [0.15, 1.75, 0.55], [0.0, 0.75, -4.15], 46, 0, 0))],
  10: [key(1445, K(1445, [-0.05, 1.55, 0.85], [0.12, 1.1, -4.0], 46, 0, 0))],
  11: [key(1573, K(1573, [0.05, 1.55, 0.85], [0.15, 1.08, -3.9], 46, 0, 0))],
  12: [key(1694, K(1694, [0.0, 1.55, 0.75], [0.1, 1.08, -3.85], 46, 0, 0))],
  13: [key(1835, K(1835, [0.75, 1.5, 0.25], [-0.35, 1.05, -3.8], 44, 0, 0))],
  14: [key(1961, K(1961, [0.1, 1.55, 0.45], [0.05, 1.12, -3.75], 44, 0, 0))],
  15: [key(2070, K(2070, [-0.15, 1.55, 0.7], [0.15, 1.08, -3.9], 46, 0, 0))],
  16: [key(2212, K(2212, [0.0, 1.55, 0.95], [0.1, 1.05, -3.85], 46, 0, 0))],
  17: [key(2381, K(2381, [-0.35, 1.55, 0.75], [0.0, 1.05, -3.85], 46, 0, 0))],
  18: [key(2525, K(2525, [0.0, 1.55, 0.8], [0.15, 1.08, -3.9], 46, 0, 0))],
  19: [key(2623, K(2623, [-0.1, 1.55, 0.85], [0.15, 1.08, -4.0], 46, 0, 0))],
  20: [key(2732, K(2732, [0.7, 1.5, 0.35], [-0.3, 0.98, -3.85], 46, 0, 0))],
  21: [key(2880, K(2880, [0.55, 1.42, 0.05], [-0.25, 0.92, -3.8], 44, 0, 0))],
};
export const KICKS: [number, number][] = [[1460, 0.5]];
export const rig = makeCameraRig(CAMS, KICKS);
export const dofAt = (_f: number): { cInf: number; focus?: (f: number) => V3 } => ({ cInf: 0 });
