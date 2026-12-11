// "Jangan Buka Payung di Dalam Rumah" — Stok 50 Ep 28, kartun 2D Remotion, gaya ricksclips.
// Script + VO buffer (~/shorts/stok-ep28-jangan-buka-payung-di-dalam-rumah/): 228 kata, VO 102.09 s, vdc_2561 speed 112.
// Flights follow the paragraph boundaries in words.json (13 paragraf).
// Anti-defect by design: NO held props at all (C2 — TANPA pengecualian Ep 28: payung
// STATIS terbuka di lantai, tidak dipegang siapa pun; arwah berdiri DI BAWAH payung).
// NO beams/flashlights, NO fog cards (C1 TANPA kabut). Night mood from LIGHT
// (lampu meja resepsionis kuning hangat), never fog.
// Yuni rig baru (resepsionis losmen, 1 const outfit); arwah tamu rig veil pola
// kuntilanak/pocong (rambut basah menempel pipi, gaun pucat, dua mata besar tenang
// C15 + tepat 2 lengan C14, hideArms).
// Anti-template: Ep 25 kamar kos sempit + cermin, Ep 26 alun-alun outdoor,
// Ep 27 kamar kolektor — Ep 28 BERBEDA: LOBI losmen kecil (meja resepsionis +
// lampu kuning, PAPAN KUNCI kamar di dinding belakang, pintu masuk kaca, jam
// dinding, sofa tunggu, lantai ubin). Waktu: malam hangat + DUA pagi (F3/F12).
// Papan kunci tampil di shot lobi awal (F1/F2) — payoff F13: gantungan kunci
// kamar tujuh kosong.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 3106; // 103.53 s @ 30 fps — VO 102.09 s + tail 1.44 s; kata terakhir VO berakhir 102.09 s
export const D0 = 0; // ground level
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per paragraph, back to back, ids 1..13 ----
// F1 hook: payung hitam terbuka di tengah lobi, papan kunci di dinding (0-3.9 s)
// F2 Yuni resepsionis jaga malam di balik meja, lampu kuning hangat (3.9-13.8 s)
// F3 PAGI: payung terbuka di tengah lobi, di luar tidak hujan (13.8-21.3 s)
// F4 Yuni menutup + menyandarkan payung di samping pintu (21.3-30.8 s)
// F5 malam ketujuh: Yuni menunggu di balik meja, tinggal satu lampu (30.8-38.5 s)
// F6 tepat jam dua belas: payung terbuka sendiri, pelan (38.5-45.4 s)
// F7 di bawah payung berdiri perempuan pucat, rambut basah, mata besar tenang (45.4-54.0 s)
// F8 ia menatap Yuni, lalu payung, lalu Yuni lagi (54.0-62.2 s)
// F9 Yuni mengerti: payung tamu kamar tujuh yang meninggal kehujanan (62.2-71.5 s)
// F10 ia hanya ingin seseorang menutup payungnya, sekali saja (71.5-77.8 s)
// F11 Yuni berjalan ke tengah lobi, menutup payung; perempuan tersenyum lalu hilang (77.8-87.6 s)
// F12 PAGI: payung tertutup rapi; di buku tamu ada nama baru, kamar tujuh (87.6-97.0 s)
// F13 malam ini Yuni jaga lagi — kunci kamar tujuh sudah tidak ada (97.0-103.5 s)
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 118, light: "night", place: "payung-hook", blink: "close" },
  { id: 2, a: 118, b: 413, light: "night", place: "yuni-meja", blink: "close" },
  { id: 3, a: 413, b: 640, light: "golden", place: "pagi-payung", blink: "close" },
  { id: 4, a: 640, b: 923, light: "night", place: "sandarkan-payung", blink: "close" },
  { id: 5, a: 923, b: 1155, light: "night", place: "menunggu", blink: "close" },
  { id: 6, a: 1155, b: 1361, light: "night", place: "terbuka-sendiri", blink: "close" },
  { id: 7, a: 1361, b: 1621, light: "night", place: "perempuan-pucat", blink: "close" },
  { id: 8, a: 1621, b: 1867, light: "night", place: "saling-menatap", blink: "close" },
  { id: 9, a: 1867, b: 2145, light: "night", place: "yuni-mengerti", blink: "close" },
  { id: 10, a: 2145, b: 2334, light: "night", place: "sekali-saja", blink: "close" },
  { id: 11, a: 2334, b: 2627, light: "night", place: "menutup-payung", blink: "close" },
  { id: 12, a: 2627, b: 2910, light: "golden", place: "buku-tamu", blink: "close" },
  { id: 13, a: 2910, b: 3106, light: "night", place: "kunci-hilang", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8, 13: 8 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: golden only for the two morning flights (F3 + F12) */
export const lightAt = (f: number): Light =>
  (f >= 413 && f < 640) || (f >= 2627 && f < 2910) ? "golden" : "night";
export const lightForFlight = (id: number): Light => (id === 3 || id === 12 ? "golden" : "night");

// ---- camera keys: STATIC ricksclips cameras (lock A1/A2), one K rate-0 key per flight.
//  Layout lobi: dinding belakang z -5.2; meja resepsionis x -2.35..-1.05 z -4.85..-4.25
//  (Yuni di belakangnya z -5.0); papan kunci x -1.05..0.05 y 1.35..2.15 di dinding
//  belakang; jam dinding x 0.75 y 2.25; pintu masuk kaca x 1.5..2.4; payung terbuka
//  tengah lobi x 0.55 z -3.55 (arwah di bawahnya z -3.65); payung tertutup bersandar
//  di samping pintu x 1.32 z -4.9; sofa tunggu kanan x 1.7..2.6 z -3.4..-2.9.
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [0.55, 1.55, -0.1], [0.3, 1.3, -4.2], 44, 0, 0))], // hook: payung terbuka + papan kunci
  2: [key(118, K(118, [-1.7, 1.5, -1.6], [-1.7, 1.25, -4.7], 44, 0, 0))], // Yuni di balik meja + lampu kuning
  3: [key(413, K(413, [1.9, 1.6, -0.9], [0.4, 1.2, -3.8], 44, 0, 0))], // PAGI: Yuni + payung terbuka
  4: [key(640, K(640, [1.7, 1.5, -1.5], [1.05, 1.1, -4.7], 44, 0, 0))], // payung tertutup bersandar di samping pintu
  5: [key(923, K(923, [-0.2, 1.65, 1.3], [-0.55, 1.2, -4.4], 46, 0, 0))], // menunggu: Yuni + payung tertutup tegak, satu lampu
  6: [key(1155, K(1155, [0.55, 1.5, -0.9], [0.55, 1.35, -3.55], 44, 0, 0))], // payung terbuka sendiri (jam dua belas)
  7: [key(1361, K(1361, [0.45, 1.5, -0.7], [0.45, 1.15, -3.6], 44, 0, 0))], // perempuan pucat di bawah payung
  8: [key(1621, K(1621, [-1.35, 1.5, -0.5], [-0.05, 1.2, -3.8], 46, 0, 0))], // saling menatap: arwah + Yuni
  9: [key(1867, K(1867, [-1.7, 1.5, -1.9], [-1.65, 1.3, -4.7], 44, 0, 0))], // Yuni mengerti (close-up meja)
  10: [key(2145, K(2145, [0.45, 1.45, -1.0], [0.45, 1.15, -3.6], 44, 0, 0))], // arwah close-up, senyum tipis
  11: [key(2334, K(2334, [0.0, 1.65, 0.5], [0.0, 1.2, -3.8], 46, 0, 0))], // Yuni menutup payung, arwah hilang
  12: [key(2627, K(2627, [-0.9, 1.55, -1.3], [-1.0, 1.1, -4.6], 44, 0, 0))], // PAGI: buku tamu + payung tertutup
  13: [key(2910, K(2910, [-0.85, 1.55, -1.2], [-0.95, 1.35, -4.9], 44, 0, 0))], // Yuni + papan kunci (kunci tujuh kosong)
};
/** impact kicks: arwah muncul di bawah payung (f ~1330), arwah hilang (f ~2560) */
export const KICKS: [number, number][] = [[1330, 0.5], [2560, 0.5]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2910) return { cInf: 12 }; // F13 Yuni + papan kunci
  if (f >= 2627) return { cInf: 8 }; // F12 pagi medium
  if (f >= 2334) return { cInf: 8 }; // F11 two-shot medium
  if (f >= 2145) return { cInf: 12 }; // F10 arwah close-up
  if (f >= 1867) return { cInf: 12 }; // F9 Yuni close-up
  if (f >= 1621) return { cInf: 8 }; // F8 two-shot medium
  if (f >= 1361) return { cInf: 12 }; // F7 arwah di bawah payung
  if (f >= 1155) return { cInf: 12 }; // F6 payung terbuka sendiri
  if (f >= 923) return { cInf: 8 }; // F5 menunggu medium
  if (f >= 640) return { cInf: 12 }; // F4 sandarkan payung
  if (f >= 413) return { cInf: 8 }; // F3 pagi medium
  if (f >= 118) return { cInf: 12 }; // F2 Yuni di meja
  return { cInf: 8 }; // F1 hook medium (payung + papan kunci)
};
