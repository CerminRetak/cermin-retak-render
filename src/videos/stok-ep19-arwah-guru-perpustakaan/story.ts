// "Arwah Guru Perpustakaan" — Stok 50 Ep 19, kartun 2D Remotion, gaya ricksclips.
// Script + VO buffer (~/shorts/stok-ep19-arwah-guru-perpustakaan/): 229 kata, VO 95.30 s, vdc_2561 speed 112.
// Flights follow the paragraph boundaries in voice/words.json.
// Anti-defect by design: NO held props (books sit STATIC on shelves / table / floor, lock C2 —
// nobody ever holds a book; "Ratna mengembalikan buku ke rak" was REMOVED from the script),
// NO beams, NO mist cards (C1 — the Ep 18 fog test was a ONE-episode exception, NOT the rule).
// Night mood comes from LIGHT (warm reading lamp + cool fill), never fog cards.
// Book text MUST be readable (Ep 15 paper pattern: MeshBasicMaterial, high-contrast cream vs dark ink):
// spine "absensi", page "buku absensi, tahun 1998", names faded + "RATNA — LULUS" in FRESH ink.
// P13: top shelf EMPTY (the book is open on the table — never show a book on the shelf in this shot).
// P14: book back on the top shelf, shelf LOCKED (grille + padlock, static).
// Outro F14 is NOT a static tableau: Ratna sways + blinks and the lamp glow breathes (Ep 16 lesson).
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 2902; // 96.73 s @ 30 fps — VO 95.30 s + ekor 1.43 s; kata terakhir VO berakhir 95.30 s
export const D0 = 0; // ground level
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per paragraph, back to back, ids 1..14 ----
// F1 hook: wide interior perpustakaan — rak buku, buku tergeletak di lantai (0-2.9 s)
// F2 Ratna lembur menyusun buku, lampu baca redup, rak berderet (2.9-11.5 s)
// F3 tiap malam satu buku jatuh dari rak paling atas. Debuk. (11.5-18.6 s)
// F4 pagi: buku tergeletak di lantai, rak kembali penuh (18.6-26.7 s)
// F5 malam ini Ratna menunggu di meja baca, menatap rak paling atas (26.7-32.8 s)
// F6 lewat tengah malam rak berderit. Krek. Buku miring, lalu jatuh. Debuk. (32.8-38.8 s)
// F7 di samping rak berdiri sosok guru tua berkacamata, dua mata besar lembut (38.8-44.3 s)
// F8 guru mengangkat dua lengannya, menunjuk buku di lantai (44.3-49.6 s)
// F9 Ratna mendekat pelan. Punggung buku: absensi. (49.6-56.3 s)
// F10 di atas meja baca ia membuka buku. Halaman pertama: buku absensi, tahun 1998. (56.3-65.0 s)
// F11 membalik halaman demi halaman. Nama-nama lama. Lalu namanya sendiri. (65.0-73.5 s)
// F12 di samping namanya: LULUS — tinta segar. (73.5-80.7 s)
// F13 Ratna menoleh: guru sudah tidak ada. Rak paling atas kini kosong. (80.7-87.6 s)
// F14 pagi: buku sudah tersusun rapi di rak paling atas. Di rak yang terkunci. (87.6-96.7 s)
/** blink profile per flight (C16 — kedip lebih kentara di close-up):
 *  "close" = close-up/medium shot — wajah besar di frame, kedip LEBIH LAMA (7 frame) dan LEBIH
 *  SERING (tiap ~1,2 dtk) supaya terbaca; "wide" = establishing — wajah kecil,
 *  kedip tetap halus seperti dulu (4 frame, tiap ~1,7 dtk). F1 (interior wide) satu-satunya
 *  wide; semua shot rak/meja/buku adalah keluarga close-up per lock A2. */
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 87, light: "night", place: "perpus-wide", blink: "wide" },
  { id: 2, a: 87, b: 345, light: "night", place: "ratna-lembur", blink: "close" },
  { id: 3, a: 345, b: 559, light: "night", place: "buku-jatuh", blink: "close" },
  { id: 4, a: 559, b: 801, light: "golden", place: "pagi-buku-lantai", blink: "close" },
  { id: 5, a: 801, b: 985, light: "night", place: "ratna-menunggu", blink: "close" },
  { id: 6, a: 985, b: 1164, light: "night", place: "rak-berderit", blink: "close" },
  { id: 7, a: 1164, b: 1330, light: "night", place: "guru-muncul", blink: "close" },
  { id: 8, a: 1330, b: 1488, light: "night", place: "guru-menunjuk", blink: "close" },
  { id: 9, a: 1488, b: 1690, light: "night", place: "ratna-mendekat", blink: "close" },
  { id: 10, a: 1690, b: 1950, light: "night", place: "buku-terbuka", blink: "close" },
  { id: 11, a: 1950, b: 2205, light: "night", place: "membalik-halaman", blink: "close" },
  { id: 12, a: 2205, b: 2420, light: "night", place: "lulus", blink: "close" },
  { id: 13, a: 2420, b: 2627, light: "night", place: "rak-kosong", blink: "close" },
  { id: 14, a: 2627, b: 2902, light: "golden", place: "pagi-rak-terkunci", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8, 13: 8, 14: 8 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: golden only for the two morning flights (F4, F14) */
export const lightAt = (f: number): Light => ((f >= 559 && f < 801) || f >= 2627 ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id === 4 || id === 14 ? "golden" : "night");

// ---- camera keys: STATIC ricksclips cameras (lock A1/A2).
//  Every flight is ONE static K keyframe with rate 0: the camera NEVER moves inside a flight
//  (no orbit, no drift, no roll, no push-in). Shot changes happen ONLY via the dissolve between
//  flights. Framing is close-up / medium close-up by default (seated character ~40-55% of frame
//  height, standing character 50-70%); the wide is used ONLY for the F1 establishing shot.
//  Layout: back wall z -7.5, shelf unit x -2.2..2.2 z -7.4..-6.9 (top shelf y ~2.2),
//  reading table (0, -5.5, top y 0.78), bench (0, -4.3), floor book (0.5, -6.2),
//  guru stands (1.55, -6.55) beside the shelf. */
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [0, 1.7, 0.8], [0, 1.3, -7], 50, 0, 0))], // wide hook: whole library interior — shelves + table + bench + book on the floor (v2: v1 too far — shelf small, top half empty dark void)
  2: [key(79, K(79, [1.8, 1.7, -3.2], [-0.6, 1.4, -6.8], 48, 0, 0))], // Ratna at the shelf, arranging books
  3: [key(337, K(337, [0.3, 1.9, -3.4], [0.2, 1.5, -7.1], 50, 0, 0))], // top shelf + floor in frame: the book tilts, then falls. Debuk. (v2 framing kept: v3's high camera cut the top row and the floor book reads as a dark sliver at the bottom in night light — the fall is told by the empty slot + Debuk, and F4 shows the book on the floor in the morning)
  4: [key(551, K(551, [0.2, 1.5, -1.6], [0.4, 0.6, -5.6], 50, 0, 0))], // morning: Ratna by the floor book, shelf full again (v2 camera kept — v3 shifted her to the left edge; the fix is her placement, not the camera)
  5: [key(793, K(793, [0.6, 1.7, -1.6], [-0.3, 1.1, -4.2], 46, 0, 0))], // Ratna sits at the reading table, staring at the top shelf
  6: [key(977, K(977, [0.2, 1.9, -3.6], [0.1, 1.5, -7.1], 50, 0, 0))], // top shelf + floor in frame: Krek, the book leans, then falls. Debuk. (same v2 framing as F3)
  7: [key(1156, K(1156, [1.55, 1.7, -3.6], [1.55, 1.45, -6.55], 44, 0, 0))], // GURU close-up facing camera (C15): old teacher, glasses, two big soft eyes
  8: [key(1322, K(1322, [1.2, 1.6, -2.6], [1.4, 0.9, -6.2], 48, 0, 0))], // two-shot: guru pointing both arms at the book on the floor
  9: [key(1480, K(1480, [1.3, 0.35, -4.6], [1.3, 0.05, -6.0], 44, 0, 0))], // floor book close-up LOW, head-on to the spine: "absensi" must read (v2: v1 shot from above — spine edge-on, unreadable, Ratna a sliver at the edge)
  10: [key(1682, K(1682, [0, 1.3, -4.0], [0, 0.8, -5.5], 44, 0, 0))], // open book on the reading table: "buku absensi, tahun 1998" (v2: closer, so the page text reads)
  11: [key(1942, K(1942, [0, 1.4, -3.8], [0, 0.85, -5.5], 44, 0, 0))], // flipping pages: faded old names, then her own name
  12: [key(2197, K(2197, [0, 1.3, -4.2], [0, 0.82, -5.5], 40, 0, 0))], // page close-up: "RATNA — LULUS" in fresh ink
  13: [key(2412, K(2412, [-0.5, 1.7, -2.0], [0, 1.9, -7.1], 48, 0, 0))], // Ratna looks at the shelf: guru gone, top shelf EMPTY
  14: [key(2619, K(2619, [0, 1.8, -2.4], [0, 1.8, -7.1], 46, 0, 0))], // morning: book back on the top shelf, shelf LOCKED (grille + padlock)
};
/** impact kicks: "Debuk." F3 (f ~472), "Krek." F6 (f ~1071), "Debuk." F6 (f ~1150) */
export const KICKS: [number, number][] = [[472, 0.4], [1071, 0.4], [1150, 0.4]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8, wides 0-4 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2627) return { cInf: 12 }; // F14 locked shelf, morning
  if (f >= 2420) return { cInf: 12 }; // F13 empty shelf
  if (f >= 2205) return { cInf: 12 }; // F12 LULUS page close-up
  if (f >= 1950) return { cInf: 12 }; // F11 flipping pages
  if (f >= 1690) return { cInf: 12 }; // F10 open book
  if (f >= 1488) return { cInf: 12 }; // F9 floor book close-up
  if (f >= 1330) return { cInf: 12 }; // F8 guru pointing
  if (f >= 1164) return { cInf: 12 }; // F7 guru close-up
  if (f >= 985) return { cInf: 12 }; // F6 shelf creaks
  if (f >= 801) return { cInf: 12 }; // F5 Ratna waiting
  if (f >= 559) return { cInf: 12 }; // F4 morning
  if (f >= 345) return { cInf: 12 }; // F3 book falls
  if (f >= 87) return { cInf: 12 }; // F2 Ratna at the shelf
  return { cInf: 0 }; // F1 wide
};
