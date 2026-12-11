// "Jangan Potong Kuku Malam Hari" — Stok 50 Ep 37, kartun 2D Remotion, ricksclips.
// Script + VO buffer (~/shorts/stok-ep37-jangan-potong-kuku-malam-hari/): 227 kata,
// VO 98,39 s. Flights = batas 15 paragraf words.json.
// Anti-defect: GUNTING TIDAK DIGAMBAR (tangan di pangkuan, potongan kuku statis di
// lantai), TANPA prop dipegang TANPA pengecualian, api = titik cahaya antar-shot
// (posisi berubah antar flight, BUKAN beam/cone), rambut api flat mengecil F13,
// sesajen statis + uap tipis boleh, C1 TANPA kabut, kamera DIAM per shot,
// NO_DOF (cInf 0 semua flight). Leak = rig Ep 8 (2 mata besar + tepat 2 lengan).
// Anti-template: hutan BAMBU + pondok bambu; waktu senja (F1-F4) -> malam
// (F5-F13) -> pagi (F14-F15), bukan malam default.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 2992; // 99,73 s @30fps; kata terakhir VO berakhir 98,386 s
export const D0 = 0;
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 127, light: "golden", place: "hook-senja", blink: "close" },
  { id: 2, a: 127, b: 322, light: "golden", place: "cari-bambu", blink: "close" },
  { id: 3, a: 322, b: 532, light: "golden", place: "potong-kuku", blink: "close" },
  { id: 4, a: 532, b: 780, light: "golden", place: "pesan-orang-tua", blink: "close" },
  { id: 5, a: 780, b: 923, light: "night", place: "berbaring", blink: "close" },
  { id: 6, a: 923, b: 1130, light: "night", place: "api-jauh", blink: "close" },
  { id: 7, a: 1130, b: 1305, light: "night", place: "api-dekat", blink: "close" },
  { id: 8, a: 1305, b: 1463, light: "night", place: "api-membesar", blink: "close" },
  { id: 9, a: 1463, b: 1714, light: "night", place: "leak-muncul", blink: "close" },
  { id: 10, a: 1714, b: 1940, light: "night", place: "mundur-dinding", blink: "close" },
  { id: 11, a: 1940, b: 2209, light: "night", place: "mengerti", blink: "close" },
  { id: 12, a: 2209, b: 2380, light: "night", place: "kembalikan-tanah", blink: "close" },
  { id: 13, a: 2380, b: 2577, light: "night", place: "api-padam", blink: "close" },
  { id: 14, a: 2577, b: 2789, light: "golden", place: "pagi-sesajen", blink: "close" },
  { id: 15, a: 2789, b: 2992, light: "golden", place: "sesajen-hangat", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8, 13: 8, 14: 8, 15: 8 };
export const timeline = makeTimeline(FLIGHTS, XFADE);
export const lightAt = (f: number): Light => (f < 780 || f >= 2577 ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id <= 4 || id >= 14 ? "golden" : "night");

// Layout: pondok bambu tengah-belakang (lantai y=0, z -5,4..-3,4, x -1,7..1,7),
// Wayan duduk lantai pondok (-0,45,-3,85), potongan kuku statis (0,3,-3,3),
// leak berdiri depan pondok (0,95,-2,55), rumpun bambu kedua sisi + belakang
// mengerucut ke satu vanishing point di tengah belakang pondok, jalan tanah tengah.
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [0.85, 1.55, 0.35], [-0.15, 1.1, -4.0], 46, 0, 0))],
  2: [key(127, K(127, [0.6, 1.55, 0.7], [-0.2, 1.1, -3.9], 46, 0, 0))],
  3: [key(322, K(322, [0.7, 1.45, 0.1], [-0.2, 1.0, -3.95], 44, 0, 0))],
  4: [key(532, K(532, [-1.0, 1.5, 0.2], [-0.3, 1.05, -4.0], 44, 0, 0))],
  5: [key(780, K(780, [0.85, 1.5, 0.25], [-0.35, 1.05, -4.0], 44, 0, 0))],
  6: [key(923, K(923, [-0.4, 1.5, 0.6], [0.1, 1.15, -4.2], 46, 0, 0))],
  7: [key(1130, K(1130, [0.7, 1.5, 0.45], [-0.05, 1.1, -4.0], 46, 0, 0))],
  8: [key(1305, K(1305, [-0.8, 1.5, 0.5], [0.05, 1.1, -3.8], 46, 0, 0))],
  9: [key(1463, K(1463, [0.15, 1.55, 0.9], [0.15, 1.1, -3.4], 46, 0, 0))],
  10: [key(1714, K(1714, [0.1, 1.55, 1.15], [0.0, 1.05, -3.6], 46, 0, 0))],
  11: [key(1940, K(1940, [-0.35, 1.5, 0.8], [0.0, 1.05, -3.6], 46, 0, 0))],
  12: [key(2209, K(2209, [0.85, 1.4, 0.7], [0.05, 0.9, -2.9], 46, 0, 0))],
  13: [key(2380, K(2380, [0.1, 1.5, 0.8], [0.2, 1.1, -3.4], 46, 0, 0))],
  14: [key(2577, K(2577, [0.8, 1.5, 0.3], [-0.15, 1.05, -3.95], 44, 0, 0))],
  15: [key(2789, K(2789, [0.6, 1.4, -0.2], [-0.1, 0.95, -3.85], 44, 0, 0))],
};
export const KICKS: [number, number][] = [[1480, 0.5]];
export const rig = makeCameraRig(CAMS, KICKS);
/** NO_DOF: cInf 0 di semua flight (brief Ep 37) */
export const dofAt = (_f: number): { cInf: number; focus?: (f: number) => V3 } => ({ cInf: 0 });
