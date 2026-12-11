// "Jeruk Purut" — Stok 50 Ep 43 (Legenda lokal), kartun 2D Remotion ricksclips.
// Naskah+VO buffer ~/shorts/stok-ep43-jeruk-purut/: 217 kata, VO 96,44 s,
// voice md5 25e4129fb66356a890084fb19d389b34. TOTAL 2937 (ceil VO+ekor),
// caption berakhir 2904. Hook: "Nisan itu tidak bernama. Tapi ada yang
// datang membacanya tiap malam." Pastor: tepat 2 lengan (satu menggantung,
// satu menggendong kepala di pangkuan — kontak PROP-ANCHOR satu canvas,
// dicek beberapa frame; fallback statis pangkuan), kepala tepat 2 mata besar
// TIDAK berkedip (narasi), tanpa gore (kerah tinggi tertutup). Nisan pagi
// bertulis PASTOR ANTONIUS + nama DARMA setengah tertulis. C1 TANPA kabut,
// tanpa beam (pool lampu = elips tanah), prop lain tanpa pengecualian,
// kamera DIAM, close 40-70%, mata besar, outline putih, flat 2D tekstur
// satu vanishing point, subtitle words, NO_DOF. Anti-template: kuburan tua
// belakang stasiun kecil, malam -> pagi, ambient semua shot incl. outro.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";
export { FPS };
export type { V3 };
export const TOTAL = 2937; // 97,9 s @30fps; VO 96,44 s + ekor
export const D0 = 0;
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 145, light: "night", place: "hook-nisan-blank", blink: "close" },
  { id: 2, a: 145, b: 367, light: "night", place: "darma-porter-jalan", blink: "close" },
  { id: 3, a: 367, b: 568, light: "night", place: "pool-lampu-nisan", blink: "close" },
  { id: 4, a: 568, b: 721, light: "night", place: "pastor-muncul", blink: "close" },
  { id: 5, a: 721, b: 955, light: "night", place: "jubah-dua-lengan-kepala", blink: "close" },
  { id: 6, a: 955, b: 1105, light: "night", place: "wajah-kepala", blink: "close" },
  { id: 7, a: 1105, b: 1241, light: "night", place: "darma-mundur-pagar", blink: "close" },
  { id: 8, a: 1241, b: 1416, light: "night", place: "pastor-menunduk-baca", blink: "close" },
  { id: 9, a: 1416, b: 1779, light: "night", place: "pastor-menunggu", blink: "close" },
  { id: 10, a: 1779, b: 1989, light: "night", place: "malam-berikut-pool", blink: "close" },
  { id: 11, a: 1989, b: 2164, light: "night", place: "ucap-nama", blink: "close" },
  { id: 12, a: 2164, b: 2350, light: "night", place: "pastor-pergi-hilang", blink: "close" },
  { id: 13, a: 2350, b: 2624, light: "golden", place: "pagi-nisan-bernama", blink: "close" },
  { id: 14, a: 2624, b: 2937, light: "golden", place: "pagi-nama-darma", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile => FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = Object.fromEntries(FLIGHTS.slice(1).map((f) => [f.id, 8]));
export const timeline = makeTimeline(FLIGHTS, XFADE);
export const lightAt = (f: number): Light => f >= 2350 ? "golden" : "night";
export const lightForFlight = (id: number): Light => id >= 13 ? "golden" : "night";
// Layout: jalan tanah tengah vanishing point, nisan blank hero kanan-tengah
// (0.55,-4.15), baris nisan tua kiri/kanan, stasiun kecil + peron kiri-
// belakang, tiang lampu stasiun kiri pool elips tanah, pagar kanan-belakang.
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [0.35, 1.5, 0.35], [-0.1, 1.02, -3.9], 46, 0, 0))],
  2: [key(145, K(145, [0.6, 1.55, 0.5], [-0.3, 1.08, -3.9], 46, 0, 0))],
  3: [key(367, K(367, [-0.65, 1.55, 0.4], [0.05, 1.02, -3.95], 46, 0, 0))],
  4: [key(568, K(568, [0.55, 1.52, 0.45], [-0.15, 1.05, -3.9], 46, 0, 0))],
  5: [key(721, K(721, [-0.1, 1.5, 0.55], [0.12, 1.05, -3.85], 46, 0, 0))],
  6: [key(955, K(955, [0.05, 1.42, 0.75], [0.1, 0.95, -3.8], 46, 0, 0))],
  7: [key(1105, K(1105, [-0.55, 1.52, 0.4], [0.0, 1.05, -3.9], 46, 0, 0))],
  8: [key(1241, K(1241, [0.45, 1.5, 0.45], [-0.1, 1.0, -3.9], 46, 0, 0))],
  9: [key(1416, K(1416, [-0.35, 1.52, 0.5], [0.05, 1.05, -3.9], 46, 0, 0))],
  10: [key(1779, K(1779, [0.6, 1.55, 0.5], [-0.2, 1.05, -3.9], 46, 0, 0))],
  11: [key(1989, K(1989, [-0.45, 1.52, 0.45], [0.05, 1.05, -3.9], 46, 0, 0))],
  12: [key(2164, K(2164, [0.3, 1.55, 0.7], [-0.05, 1.05, -3.95], 46, 0, 0))],
  13: [key(2350, K(2350, [0.5, 1.48, 0.4], [-0.15, 0.98, -3.9], 46, 0, 0))],
  14: [key(2624, K(2624, [-0.2, 1.42, 0.55], [0.05, 0.92, -3.85], 46, 0, 0))],

};
export const KICKS: [number, number][] = [[590, 0.5]];
export const rig = makeCameraRig(CAMS, KICKS);
export const dofAt = (_f: number): { cInf: number; focus?: (f: number) => V3 } => ({ cInf: 0 });
