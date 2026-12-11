// "Jangan Makan di Ambang Pintu" — Stok 50 Ep 46 (Pamali), kartun 2D Remotion ricksclips.
// Naskah+VO buffer ~/shorts/stok-ep46-jangan-makan-di-ambang-pintu/: 224 kata, VO 93,51 s,
// voice md5 b136b47c3838614d6fcd6d83a1413820. TOTAL 2850 (VO+ekor 1,49 dtk).
// Hook: "Ia makan di ambang jembatan. Jam dua belas malam."
// Udin penjual gorengan duduk makan di ambang jembatan tengah malam; sundel
// penunggu jembatan berhenti menatap piring (2 mata besar TIDAK berkedip,
// tepat 2 lengan tergantung diam), hanya ingin satu gorengan dimakan dengan
// duduk yang benar; Udin duduk benar di samping gerobak, satu gorengan hilang,
// saat sundel berbalik punggung gaunnya berlubang besar; uang pas basah
// tertinggal di gerobak. Gorengan + uang STATIS di atas gerobak (C2, tanpa
// prop dipegang), duduk benar terlihat (kaki duduk C10, bukan di garis ambang).
// C1 TANPA kabut, tanpa beam (lampu gerobak = pool elips), kamera DIAM,
// close 40-70%, mata besar, outline putih, flat 2D tekstur satu vanishing
// point, subtitle words, NO_DOF. Anti-template: jembatan tua di atas sungai,
// gerobak gorengan, railing + sungai + tepi seberang, malam; ambient semua shot.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";
export { FPS };
export type { V3 };
export const TOTAL = 2850; // 95,0 s @30fps; VO 93,51 s + ekor
export const D0 = 0;
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 145, light: "night", place: "hook-duduk-ambang", blink: "close" },
  { id: 2, a: 145, b: 340, light: "night", place: "udin-gerobak-jembatan-sungai", blink: "wide" },
  { id: 3, a: 340, b: 560, light: "night", place: "duduk-ambang-makan", blink: "close" },
  { id: 4, a: 560, b: 760, light: "night", place: "larangan-orang-tua", blink: "close" },
  { id: 5, a: 760, b: 880, light: "night", place: "langkah-ujung-jembatan", blink: "close" },
  { id: 6, a: 880, b: 1160, light: "night", place: "sundel-dua-mata-dua-lengan", blink: "close" },
  { id: 7, a: 1160, b: 1300, light: "night", place: "menatap-piring-gerobak", blink: "close" },
  { id: 8, a: 1300, b: 1560, light: "night", place: "mengundang-yang-lewat", blink: "close" },
  { id: 9, a: 1560, b: 1760, light: "night", place: "satu-gorengan-duduk-benar", blink: "close" },
  { id: 10, a: 1760, b: 1980, light: "night", place: "udin-duduk-benar-samping-gerobak", blink: "close" },
  { id: 11, a: 1980, b: 2100, light: "night", place: "seberang-gerobak-gorengan-hilang", blink: "close" },
  { id: 12, a: 2100, b: 2240, light: "night", place: "berbalik-lubang-punggung", blink: "close" },
  { id: 13, a: 2240, b: 2560, light: "night", place: "uang-pas-basah-gerobak", blink: "close" },
  { id: 14, a: 2560, b: 2850, light: "night", place: "tiap-jam-dua-belas", blink: "wide" },
];
export const blinkForFlight = (id: number): BlinkProfile => FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = Object.fromEntries(FLIGHTS.slice(1).map((f) => [f.id, 8]));
export const timeline = makeTimeline(FLIGHTS, XFADE);
export const lightAt = (_f: number): Light => "night";
export const lightForFlight = (_id: number): Light => "night";
// Layout: dek jembatan tengah vanishing point, garis ambang batu melintang
// z=-4,55, gerobak gorengan kanan (0,85,-4,75), railing belakang z=-6,3,
// sungai + tepi seberang di belakangnya. Udin duduk (x,0,-4,0), sundel
// berdiri dekat gerobak/railing. Kamera diam per flight, close dominan.
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [0.55, 1.45, 0.45], [0.0, 0.95, -4.2], 46, 0, 0))],
  2: [key(145, K(145, [1.1, 1.9, 1.6], [-0.3, 0.95, -4.6], 48, 0, 0))],
  3: [key(340, K(340, [-0.55, 1.45, 0.3], [0.1, 0.92, -4.25], 46, 0, 0))],
  4: [key(560, K(560, [0.1, 1.4, 0.55], [-0.1, 0.9, -4.2], 46, 0, 0))],
  5: [key(760, K(760, [0.7, 1.55, 0.6], [-0.45, 1.0, -4.7], 47, 0, 0))],
  6: [key(880, K(880, [-0.35, 1.5, 0.75], [-0.7, 1.05, -4.95], 46, 0, 0))],
  7: [key(1160, K(1160, [0.35, 1.5, 0.45], [-0.1, 1.0, -4.75], 46, 0, 0))],
  8: [key(1300, K(1300, [-0.7, 1.5, 0.4], [0.05, 0.95, -4.4], 46, 0, 0))],
  9: [key(1560, K(1560, [0.55, 1.48, 0.35], [-0.35, 1.02, -4.85], 46, 0, 0))],
  10: [key(1760, K(1760, [-0.65, 1.45, 0.55], [-0.05, 0.92, -4.45], 46, 0, 0))],
  11: [key(1980, K(1980, [0.25, 1.5, 0.5], [-0.05, 1.0, -4.8], 46, 0, 0))],
  12: [key(2100, K(2100, [-0.25, 1.5, 0.7], [-0.65, 1.05, -5.1], 46, 0, 0))],
  13: [key(2240, K(2240, [0.75, 1.42, 0.15], [0.45, 0.95, -4.6], 46, 0, 0))],
  14: [key(2560, K(2560, [-1.0, 1.85, 1.4], [0.2, 0.95, -4.7], 48, 0, 0))],
};
export const KICKS: [number, number][] = [[900, 0.5]];
export const rig = makeCameraRig(CAMS, KICKS);
export const dofAt = (_f: number): { cInf: number; focus?: (f: number) => V3 } => ({ cInf: 0 });
