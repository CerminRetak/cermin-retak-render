// "Jangan Menyisir Rambut Malam Hari" — Stok 50 Ep 25, kartun 2D Remotion, gaya ricksclips.
// Script + VO buffer (~/shorts/stok-ep25-jangan-menyisir-rambut-malam-hari/): 228 kata, VO 93.19 s, vdc_2561 speed 112.
// Flights follow the paragraph boundaries in voice/words.json (13 paragraf).
// Anti-defect by design: NO held props EXCEPT the comb (keputusan koordinator —
// preseden sisir emas Ep 16 + tongkat Ep 22: sisir BOLEH dipegang HANYA dengan
// PROP-ANCHOR RULE, cek kontak tangan-sisir di BEBERAPA frame per flight di stills;
// fallback = sisir statis di meja rias). Cermin besar STATIS di dinding (bukan prop
// dipegang). NO beams/flashlights, NO fog cards (C1 TANPA kabut tetap berlaku
// Ep 25). Night mood comes from LIGHT (warm room lamp + corridor lamp), never fog.
// Kuntilanak rig = Ep 13 verbatim (gaun putih, rambut hitam panjang sampai lantai,
// dua mata besar tenang (C15) + tepat 2 lengan tebal (C14, hideArms)); Bu Rina rig
// baru (ibu kos). SATU kamar saja: meja rias di kamar kosong dipakai ulang sebagai
// meja Bu Rina di shot pagi (F11) — tidak ada set kedua (keputusan koordinator).
// Anti-template: Ep 22 hutan bambu outdoor, Ep 23 koridor gedung tua gelap, Ep 24
// koridor RS neon dingin — Ep 25 BERBEDA: kamar kos SEMPIT domestik hangat, cermin
// besar, lampu LED/lorong hangat, lorong lantai atas + teras.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 2839; // 94.63 s @ 30 fps — VO 93.19 s + tail 1.44 s; kata terakhir VO berakhir 93.19 s
export const D0 = 0; // ground level
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per paragraph, back to back, ids 1..13 ----
// F1 hook: cermin besar + pantulan kuntilanak menyisir (0-4.7 s)
// F2 Bu Rina berjalan di lorong lantai atas menuju kamar kosong (4.7-13.1 s)
// F3 malam ketujuh: ia berhenti di depan pintu, mendengarkan "srek, srek, srek" (13.1-21.8 s)
// F4 close-up Bu Rina gugup, tangan menggenggam kunci (kunci TIDAK digambar — C2) (21.8-28.4 s)
// F5 pintu terbuka: Bu Rina di ambang pintu + kuntilanak duduk di meja rias (28.4-36.0 s)
// F6 close-up kuntilanak menyisir, rambut sampai lantai, sisir di tangan (36.0-42.9 s)
// F7 lewat cermin: pantulan kuntilanak menatap, dua mata besar tenang (42.9-50.4 s)
// F8 close-up Bu Rina shock — sisir itu sisirnya sendiri (50.4-56.2 s)
// F9 kuntilanak tersenyum, meletakkan sisir di meja rias, menghilang ke cermin (56.2-62.5 s)
// F10 Bu Rina ingat: kos ini dulu rumah perempuan itu — cermin kosong (62.5-70.4 s)
// F11 PAGI: Bu Rina di kamarnya sendiri, sisir sudah ada di atas mejanya (70.4-77.9 s)
// F12 pintu kamar kosong terbuka — di dalam kamar ada yang sudah terisi (77.9-84.9 s)
// F13 malam: dari kamar itu terdengar lagi suara sisir, memanggil nama Bu Rina (84.9-94.6 s)
/** blink profile per flight (C16 — kedip lebih kentara di close-up):
 *  "close" = close-up/medium shot — wajah besar di frame, kedip LEBIH LAMA (7 frame) dan LEBIH
 *  SERING (tiap ~1,2 dtk) supaya terbaca; "wide" = establishing — wajah kecil,
 *  kedip tetap halus seperti dulu (4 frame, tiap ~1,7 dtk). Semua flight Ep 25 adalah
 *  close-up/medium (kamar sempit + lorong), jadi semuanya "close". */
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 142, light: "night", place: "cermin-hook", blink: "close" },
  { id: 2, a: 142, b: 392, light: "night", place: "lorong-jalan", blink: "close" },
  { id: 3, a: 392, b: 654, light: "night", place: "pintu-dengar", blink: "close" },
  { id: 4, a: 654, b: 852, light: "night", place: "rina-gugup", blink: "close" },
  { id: 5, a: 852, b: 1081, light: "night", place: "pintu-terbuka", blink: "close" },
  { id: 6, a: 1081, b: 1287, light: "night", place: "menyisir", blink: "close" },
  { id: 7, a: 1287, b: 1511, light: "night", place: "lewat-cermin", blink: "close" },
  { id: 8, a: 1511, b: 1687, light: "night", place: "rina-shock", blink: "close" },
  { id: 9, a: 1687, b: 1875, light: "night", place: "senyum-hilang", blink: "close" },
  { id: 10, a: 1875, b: 2113, light: "night", place: "rina-ingat", blink: "close" },
  { id: 11, a: 2113, b: 2337, light: "golden", place: "pagi-sisir", blink: "close" },
  { id: 12, a: 2337, b: 2548, light: "night", place: "kamar-terisi", blink: "close" },
  { id: 13, a: 2548, b: 2839, light: "night", place: "memanggil-nama", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8, 13: 8 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: golden only for the morning flight (F11) */
export const lightAt = (f: number): Light => (f >= 2113 && f < 2337 ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id === 11 ? "golden" : "night");

// ---- camera keys: STATIC ricksclips cameras (lock A1/A2).
//  Every flight is ONE static K keyframe with rate 0: the camera NEVER moves inside a flight
//  (no orbit, no drift, no roll, no push-in). Shot changes happen ONLY via the dissolve between
//  flights. Framing is close-up / medium close-up by default (seated character ~40-55% of frame
//  height, standing character 50-70%); no wide establishing — the hook IS the mirror close-up.
//  Layout: kamar kos x -2.5..+2.5, z -5.2..-2.5 (terbuka ke arah kamera); meja rias di dinding
//  belakang (x 0.6, z -4.95), cermin besar di atasnya (x 0..1.2, y 1.15..2.35); bangku kecil
//  (stool) z -4.3, kuntilanak duduk SIT_Z -4.0; pintu kamar di dinding kiri (x -2.5, z -4.0);
//  lorong lantai atas x -4.6..-2.5, z +4..-8, pintu kamar di dinding kanannya (z -4.0);
//  teras di ujung dekat lorong (z +4, terbuka, pagar + langit malam). */
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [0.6, 1.7, -2.2], [0.6, 1.65, -5.0], 44, 0, 0))], // hook: meja rias + cermin, pantulan menyisir (v4: v3 terlalu dekat — bingkai atas cermin di luar frame)
  2: [key(142, K(142, [-3.55, 1.6, 2.8], [-3.55, 1.1, -4.0], 44, 0, 0))], // lorong: Bu Rina berjalan menjauh ke pintu
  3: [key(392, K(392, [-3.5, 1.7, -0.6], [-3.0, 1.2, -4.2], 46, 0, 0))], // berhenti di depan pintu, mendengarkan (v2: v1 terlalu dekat — kaki terpotong tepi bawah)
  4: [key(654, K(654, [-3.4, 1.5, -1.2], [-3.3, 1.3, -3.6], 44, 0, 0))], // close-up Bu Rina gugup (v2: v1 WAY terlalu dekat — wajah memenuhi frame, kepala terpotong)
  5: [key(852, K(852, [0.8, 1.65, 0.5], [-0.4, 1.2, -4.2], 48, 0, 0))], // pintu terbuka: Bu Rina masuk + kuntilanak di meja rias (v2: v1 membidik terlalu kanan — kuntilanak terpotong tepi, Bu Rina di luar frame; kamera dari luar kamar, Bu Rina sudah melangkah masuk)
  6: [key(1081, K(1081, [0.6, 1.35, -1.2], [0.6, 1.15, -4.2], 44, 0, 0))], // close-up kuntilanak menyisir (v3: v2 masih terlalu dekat — caption menyentuh dagu)
  7: [key(1287, K(1287, [0.6, 1.7, -2.6], [0.6, 1.7, -5.1], 42, 0, 0))], // lewat cermin: pantulan menatap (v2: v1 terlalu dekat — bingkai cermin di luar frame)
  8: [key(1511, K(1511, [0.6, 1.5, -1.4], [-1.2, 1.3, -3.6], 42, 0, 0))], // close-up Bu Rina shock (v2: v1 terlalu dekat — wajah memenuhi frame)
  9: [key(1687, K(1687, [0.6, 1.35, -1.6], [0.6, 1.15, -4.2], 42, 0, 0))], // senyum + letak sisir + menghilang (v2: v1 terlalu dekat — wajah memenuhi frame, sisir menempel mata)
  10: [key(1875, K(1875, [0.6, 1.55, -1.2], [0.3, 1.25, -4.6], 46, 0, 0))], // Bu Rina sendiri, cermin kosong (v3: v2 Bu Rina masih setengah di luar frame — lebar badan ~8° tidak dihitung; geser ke x=0.0)
  11: [key(2113, K(2113, [2.0, 1.45, -0.6], [0.35, 0.85, -4.8], 46, 0, 0))], // PAGI: sisir di atas meja (v4: v3 sisir tertutup badan Bu Rina + caption — Bu Rina geser kiri, kamera menunduk supaya meja di bawah caption)
  12: [key(2337, K(2337, [0.2, 1.7, -0.6], [0.6, 1.15, -4.6], 48, 0, 0))], // kamar terisi: kuntilanak kembali menyisir (v2: v1 kuntilanak setengah di luar frame kanan; kamera diagonal terlalu dekat — pintu tidak perlu se-frame, beat pintu sudah di F5/F13)
  13: [key(2548, K(2548, [-3.5, 1.55, 1.0], [-3.4, 1.25, -4.0], 44, 0, 0))], // lorong malam: suara memanggil nama
};
/** impact kicks: pintu terbuka (f ~870), mata lewat cermin (f ~1300), kamar terisi (f ~2400) */
export const KICKS: [number, number][] = [[870, 0.5], [1300, 0.5], [2400, 0.5]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2548) return { cInf: 12 }; // F13 closing: Bu Rina in the corridor
  if (f >= 2337) return { cInf: 8 }; // F12 medium: the occupied room
  if (f >= 2113) return { cInf: 8 }; // F11 morning medium
  if (f >= 1875) return { cInf: 8 }; // F10 medium: Bu Rina + empty mirror
  if (f >= 1687) return { cInf: 12 }; // F9 vanishing close-up
  if (f >= 1511) return { cInf: 12 }; // F8 Bu Rina shock
  if (f >= 1287) return { cInf: 12 }; // F7 mirror stare
  if (f >= 1081) return { cInf: 12 }; // F6 combing close-up
  if (f >= 852) return { cInf: 8 }; // F5 two-shot medium
  if (f >= 654) return { cInf: 12 }; // F4 Bu Rina close-up
  if (f >= 392) return { cInf: 12 }; // F3 listening
  if (f >= 142) return { cInf: 12 }; // F2 corridor walk
  return { cInf: 12 }; // F1 mirror hook
};
