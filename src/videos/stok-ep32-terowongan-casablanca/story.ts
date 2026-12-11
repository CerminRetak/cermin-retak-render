// "Terowongan Casablanca" — Stok 50 Ep 32, kartun 2D Remotion, gaya ricksclips.
// Script + VO buffer (~/shorts/stok-ep32-terowongan-casablanca/): 228 kata, VO 101.21 s, vdc_2561 speed 112.
// Flights follow the paragraph boundaries in words.json (13 paragraf).
// Anti-defect by design: NO held props at all (C2 — TANPA pengecualian Ep 32),
// NO beams (C3 — lampu terowongan = pool cahaya statis di dinding/aspal),
// NO fog/mist (C1). Salam hanya narasi: Andi angkat tangan menyapa (wave),
// kecelakaan anak = narasi ingatan, TANPA flashback visual. Jejak kaki kecil =
// marka statis di aspal (F12/F13 saja).
// Anti-template: Ep 28 lobi losmen, Ep 30 tambak/pohon, Ep 31 kuburan —
// Ep 32 BERBEDA: TEROWONGAN jalan raya (lengkung beton berulang ke satu
// vanishing point, aspal + marka tengah, trotoar tepi, lampu dinding kuning
// berderet, gardu pos di mulut kiri). Malam di dalam terowongan (kuning
// sodium) vs pagi di mulut terowongan (F12/F13 golden).
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 3080; // 102.67 s @ 30 fps — ceil((101.207 + 1.44) x 30); kata terakhir VO berakhir 101.207 s
export const D0 = 0; // ground level
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per paragraph, back to back, ids 1..13 ----
// F1 hook: perempuan bergaun putih berjalan di tepi terowongan (0-3.4 s)
// F2 Andi penjaga duduk di gardu mulut terowongan, lampu kuning (3.4-10.8 s)
// F3 tengah malam: lampu kuning redup, jalan sepi, kendaraan lewat sesekali
// F4 perempuan itu datang, gaun putih, berjalan pelan di bawah lampu kuning
// F5 ia berjalan di tepi, menoleh ke dinding/aspal, seperti mencari yang hilang
// F6 lewat depan gardu, menoleh + salam (narasi); Andi menunduk pura-pura periksa lampu
// F7 Andi tidak menunduk: berdiri, angkat tangan membalas salam (narasi)
// F8 perempuan berhenti, dua mata besar sedih menatap Andi
// F9 Andi mengerti: ia mencari anaknya (narasi ingatan, TANPA flashback)
// F10 ia hanya mencari + menunggu seseorang menjawab salamnya
// F11 sejak itu tak berjalan lagi; Andi menjaga gardu sendirian, tenang
// F12 PAGI: cahaya masuk mulut terowongan; jejak kaki kecil di aspal mengarah keluar
// F13 tak ada anak masuk semalam; jejak kaki kecil masih ada, mengarah keluar
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 103, light: "night", place: "hook-tepi", blink: "close" },
  { id: 2, a: 103, b: 325, light: "night", place: "andi-gardu", blink: "close" },
  { id: 3, a: 325, b: 522, light: "night", place: "tengah-malam", blink: "wide" },
  { id: 4, a: 522, b: 779, light: "night", place: "perempuan-datang", blink: "close" },
  { id: 5, a: 779, b: 1027, light: "night", place: "mencari", blink: "close" },
  { id: 6, a: 1027, b: 1354, light: "night", place: "salam-menunduk", blink: "close" },
  { id: 7, a: 1354, b: 1539, light: "night", place: "balas-salam", blink: "close" },
  { id: 8, a: 1539, b: 1799, light: "night", place: "berhenti-sedih", blink: "close" },
  { id: 9, a: 1799, b: 2126, light: "night", place: "andi-mengerti", blink: "close" },
  { id: 10, a: 2126, b: 2375, light: "night", place: "menunggu-salam", blink: "close" },
  { id: 11, a: 2375, b: 2639, light: "night", place: "tenang-sendiri", blink: "close" },
  { id: 12, a: 2639, b: 2820, light: "golden", place: "pagi-jejak", blink: "wide" },
  { id: 13, a: 2820, b: 3080, light: "golden", place: "jejak-keluar", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8, 13: 8 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: golden only for the two morning flights (F12 + F13) */
export const lightAt = (f: number): Light => (f >= 2639 ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id >= 12 ? "golden" : "night");

// ---- camera keys: STATIC ricksclips cameras (lock A1/A2), one K rate-0 key per flight.
//  Layout terowongan: jalan tengah x -1.6..1.6, trotoar tepi x +-1.6..3.0,
//  dinding x +-3.15, lengkung beton z -2.5/-5/-7.5/-10/-12.5 (vanishing point
//  tengah), lampu dinding kuning y 2.45 z -3/-6/-9/-12 kedua sisi, gardu pos
//  kiri x -2.85..-1.75 z -4.3..-3.3, bangku Andi (-1.85, -3.05), tepi jalan
//  perempuan x 1.85.
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [0.9, 1.5, -0.6], [1.5, 1.2, -4.4], 44, 0, 0))], // hook: perempuan di tepi terowongan
  2: [key(103, K(103, [-0.6, 1.45, -0.4], [-1.85, 1.05, -3.3], 44, 0, 0))], // Andi duduk di gardu
  3: [key(325, K(325, [0, 1.7, 1.2], [0, 1.25, -6], 46, 0, 0))], // tengah malam: terowongan sepi, kendaraan lewat
  4: [key(522, K(522, [0.4, 1.5, -0.8], [1.6, 1.2, -4.8], 44, 0, 0))], // perempuan datang di bawah lampu kuning
  5: [key(779, K(779, [0.7, 1.45, -1.2], [1.85, 1.1, -4.2], 44, 0, 0))], // mencari: menoleh dinding/aspal
  6: [key(1027, K(1027, [-0.78, 1.65, 2.4], [-0.78, 1.1, -3.8], 46, 0, 0))], // salam: Andi menunduk, perempuan lewat
  7: [key(1354, K(1354, [-0.5, 1.5, -0.2], [-1.55, 1.25, -3.2], 44, 0, 0))], // Andi berdiri angkat tangan
  8: [key(1539, K(1539, [0.75, 1.5, -1.0], [1.55, 1.25, -4.0], 44, 0, 0))], // perempuan berhenti, mata besar sedih
  9: [key(1799, K(1799, [-0.05, 1.55, 1.5], [-0.05, 1.2, -3.9], 46, 0, 0))], // Andi mengerti (two-shot, tanpa flashback)
  10: [key(2126, K(2126, [0.9, 1.45, -1.4], [1.6, 1.2, -4.3], 44, 0, 0))], // menunggu salam dijawab
  11: [key(2375, K(2375, [-0.7, 1.55, 0.4], [-1.45, 1.15, -3.5], 44, 0, 0))], // tenang: Andi sendiri di gardu
  12: [key(2639, K(2639, [0.5, 1.35, 0.6], [0.3, 0.8, -4.5], 46, 0, 0))], // PAGI: jejak kaki kecil di aspal
  13: [key(2820, K(2820, [-0.1, 1.45, 1.1], [-0.1, 0.95, -3.6], 44, 0, 0))], // PAGI: Andi + jejak mengarah keluar
};
/** impact kick: perempuan berhenti pertama kali (f ~1560) */
export const KICKS: [number, number][] = [[1560, 0.5]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2820) return { cInf: 8 }; // F13 pagi Andi + jejak
  if (f >= 2639) return { cInf: 8 }; // F12 pagi jejak
  if (f >= 2375) return { cInf: 8 }; // F11 Andi sendiri
  if (f >= 2126) return { cInf: 12 }; // F10 perempuan close-up
  if (f >= 1799) return { cInf: 8 }; // F9 two-shot
  if (f >= 1539) return { cInf: 12 }; // F8 mata besar sedih
  if (f >= 1354) return { cInf: 12 }; // F7 balas salam
  if (f >= 1027) return { cInf: 8 }; // F6 two-shot salam
  if (f >= 779) return { cInf: 12 }; // F5 mencari
  if (f >= 522) return { cInf: 8 }; // F4 perempuan datang
  if (f >= 325) return { cInf: 8 }; // F3 terowongan sepi
  if (f >= 103) return { cInf: 12 }; // F2 Andi di gardu
  return { cInf: 8 }; // F1 hook
};
