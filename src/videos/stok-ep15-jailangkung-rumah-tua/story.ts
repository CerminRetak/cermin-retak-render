// "Jailangkung Rumah Tua" — Stok 50 Ep 15, kartun 2D Remotion, gaya ricksclips.
// Script + VO baru (~/shorts/stok-ep15-jailangkung-rumah-tua/): 222 kata, VO 106.41 s, vdc_2561 speed 112.
// Flights follow the paragraph boundaries in voice/words.json (14 paragraphs, 14 flights).
// Anti-defect by design: NO held props (Dimas carries NOTHING — the book sits OPEN
// on the bench beside him in F6, the paper lies STATIC on the terrace floor in
// F10/F11, never in a hand — lock C2); NO beams/flashlights; NO fog cards. Night
// mood comes from LIGHT (moon key + warm terrace lamp + warm house windows), never
// fog (C1). The jailangkung rig is NEW: a small WOODEN doll — flat wood shapes,
// NEVER particles; readable face = two big CHARCOAL eyes (C15) + exactly 2 wooden
// arms (C14, hideArms — pola pocong v2 / leak Ep 8), always facing camera in
// close-up (C15). The paper's two lines are in DIFFERENT handwriting (twist: line 2
// is Dimas's own handwriting) — two separate paper textures, line 1 only in F10,
// both lines in F11 (the flip happens across the F10->F11 dissolve). One main
// location (old house terrace); the morning plays in the SAME location — no second
// set. The attic door is IN the same house wall, up the wooden stairs.
// 9:16 NARROW (lesson Ep 10): horizontal half-FOV cuma ~13,4° di fov 46 — semua
// penempatan orang di sisi teras DIHITUNG yaw-nya terhadap sumbu look, bukan ditebak.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 3207; // 106.90 s @ 30 fps — VO baru Jaka 105.49 s + ekor 1.41 s (Ep15 v2 anti-template 2026-12-20)
export const D0 = 0; // ground level
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per paragraph, back to back, ids 1..14 ----
// F1 hook: wide at night — the old house at the village edge, the rocking chair on the terrace, empty (0-5.5 s)
// F2 Dimas the student finds a small wooden doll in the attic, clearing the old owner's things (5.5-15.0 s)
// F3 the doll is a jailangkung. Wooden body, two arms stiff as dry twigs, two big eyes drawn in charcoal (15.0-25.5 s)
// F4 Dimas laughs. Playfully he calls its name, three times, slowly, as in the old stories (25.5-33.9 s)
// F5 that night the old house is very quiet, only crickets from the back garden (33.9-39.4 s)
// F6 Dimas sits on the terrace reading a book, until his eyes grow heavy (39.4-43.8 s)
// F7 as he is about to go in, he stops. On the terrace the rocking chair moves by itself, very slowly. And on it... sits the wooden doll (43.8-53.9 s)
// F8 its two charcoal eyes stare at Dimas. Silent... Then, very slowly, its eyes blink (53.9-61.0 s)
// F9 Dimas steps back one step. The rocking chair stops. The doll does not move again, as before, like an ordinary doll (61.0-68.9 s)
// F10 but on the terrace floor there is a sheet of paper. On it, written in trembling letters: "JANGAN PANGGIL AKU LAGI." (68.9-77.9 s)
// F11 Dimas swallows. He takes the paper, turns it... And under the writing there is a second line. Written in his own handwriting: "Tapi aku sudah memanggilmu." (77.9-89.8 s)
// F12 in the morning the rocking chair is empty. The doll is gone (89.8-93.6 s)
// F13 Dimas goes up to the attic to look for the doll. But the attic door is locked... from the inside (93.6-99.9 s)
// F14 and from behind the door comes the sound of the rocking chair creaking softly. Krek... Krek... Krek... (99.9-107.8 s)
/** blink profile per flight (C16 — kedip lebih kentara di close-up):
 *  "close" = close-up/medium shot — wajah besar di frame, kedip LEBIH LAMA (7 frame) dan LEBIH
 *  SERING (tiap ~1,2 dtk) supaya terbaca; "wide" = establishing — wajah kecil,
 *  kedip tetap halus seperti dulu (4 frame, tiap ~1,7 dtk). F1 (wide) adalah satu-satunya
 *  wide; semua shot lain close-up per lock A2. */
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 161, light: "golden", place: "lemari-mengetuk", blink: "close" },
  { id: 2, a: 161, b: 478, light: "golden", place: "sore-kemarau-sumur", blink: "wide" },
  { id: 3, a: 478, b: 756, light: "golden", place: "loteng-peti", blink: "close" },
  { id: 4, a: 756, b: 1020, light: "golden", place: "boneka-dekat", blink: "close" },
  { id: 5, a: 1020, b: 1233, light: "golden", place: "jaka-memanggil", blink: "close" },
  { id: 6, a: 1233, b: 1449, light: "golden", place: "kunci-lemari", blink: "close" },
  { id: 7, a: 1449, b: 1664, light: "night", place: "malam-sunyi", blink: "close" },
  { id: 8, a: 1664, b: 1924, light: "night", place: "ketukan-lemari", blink: "close" },
  { id: 9, a: 1924, b: 2176, light: "night", place: "kursi-bergoyang", blink: "close" },
  { id: 10, a: 2176, b: 2359, light: "night", place: "mata-mengedip", blink: "close" },
  { id: 11, a: 2359, b: 2600, light: "night", place: "jaka-mundur-kertas", blink: "close" },
  { id: 12, a: 2600, b: 2771, light: "night", place: "baris-kedua", blink: "close" },
  { id: 13, a: 2771, b: 2974, light: "golden", place: "pagi-kering-kosong", blink: "close" },
  { id: 14, a: 2974, b: 3207, light: "golden", place: "krek-loteng", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8, 13: 8, 14: 8 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: golden only for the three morning flights (F12-F14) */
export const lightAt = (f: number): Light => ((f < 1449 || f >= 2771) ? "golden" : "night"); // sore kemarau -> malam amber -> pagi kering
export const lightForFlight = (id: number): Light => (id <= 6 || id >= 13 ? "golden" : "night");

// ---- camera keys: STATIC ricksclips cameras (lock A1/A2).
//  Every flight is ONE static K keyframe with rate 0: the camera NEVER moves inside a flight
//  (no orbit, no drift, no roll, no push-in). Shot changes happen ONLY via the dissolve between
//  flights. Framing is close-up / medium close-up by default (standing character 50-70% of
//  frame height); the wide is used ONLY for the F1 establishing shot (F5 is a quiet
//  wide of the same terrace, same framing family).
//  Layout: terrace floor z -6.4..-2.8 in front of the house wall (z -6.5); the ROCKING
//  CHAIR stands at (0.3, -4.8); the BENCH at (-1.9, -4.3); the CHEST at (1.7, -5.4);
//  the PAPER lies at (0.9, -3.9); the ATTIC DOOR is high in the wall at (1.5, 2.3, -6.45)
//  up the wooden stairs. Dimas walks/stands on the terrace, never behind the wall. */
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [0.15, 1.65, -1.5], [-1.25, 1.1, -5.8], 46, 0, 0))], // HOOK: lemari terkunci bergetar + Jaka shock foreground
  2: [key(153, K(153, [2.4, 2.0, 6.2], [-1.7, 1.55, -5.5], 46, 0, 0))], // wide sore kemarau: rumah kayu + sumur kering kiri + Jaka jalan masuk
  3: [key(470, K(470, [0.6, 1.7, -2.2], [1.3, 1.1, -5.3], 46, 0, 0))], // Jaka membuka peti loteng, boneka di dalamnya
  4: [key(748, K(748, [1.5, 1.4, -4.3], [1.7, 0.85, -5.4], 46, 0, 0))], // boneka close-up: 2 mata arang + 2 lengan ranting
  5: [key(1012, K(1012, [0.2, 1.7, -1.6], [0.2, 1.2, -4.4], 46, 0, 0))], // Jaka tertawa, memanggil tiga kali
  6: [key(1225, K(1225, [-0.3, 1.6, -2.5], [-1.4, 1.1, -5.9], 46, 0, 0))], // boneka di dalam lemari, Jaka mengunci + gembok
  7: [key(1441, K(1441, [-1.1, 1.65, -1.4], [-1.6, 0.9, -4.8], 46, 0, 0))], // Jaka duduk bangku mata berat, lampu minyak, lemari bg
  8: [key(1656, K(1656, [0.15, 1.65, -1.5], [-1.25, 1.1, -5.8], 46, 0, 0))], // ketukan dari lemari (balik hook, malam amber)
  9: [key(1916, K(1916, [-0.3, 1.7, -0.6], [-0.3, 1.1, -4.6], 46, 0, 0))], // kursi goyang sendiri + boneka, Jaka kiri, lemari terkunci bg
  10: [key(2168, K(2168, [0.3, 1.45, -2.9], [0.3, 1.05, -4.8], 46, 0, 0))], // mata arang berkedip close-up
  11: [key(2351, K(2351, [-0.2, 1.7, 0.4], [-0.2, 1.0, -4.2], 46, 0, 0))], // Jaka mundur, kertas di lantai, boneka di kursi
  12: [key(2592, K(2592, [0.5, 1.5, -1.0], [0.55, 0.85, -4.0], 46, 0, 0))], // baris kedua tulisan Jaka + Jaka shock
  13: [key(2763, K(2763, [-0.5, 1.65, 0.1], [-0.6, 1.05, -5.0], 46, 0, 0))], // pagi kering: kursi kosong + lemari tetap terkunci
  14: [key(2966, K(2966, [0.5, 2.2, -0.5], [1.0, 1.4, -6.3], 46, 0, 0))], // pintu loteng + kursi kosong di bawah, krek-krek
};
/** impact kicks: the hook reveal ("Tadi malam, ia di sana", f 100), the blink
 *  ("matanya berkedip", f ~1785) */
export const KICKS: [number, number][] = [[40, 0.5], [1760, 0.45], [2280, 0.4]]; // hook ketukan, tok-tok-tok, mata berkedip
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8, wides 0-4 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 161 && f < 478) return { cInf: 0 }; // F2 wide sore
  return { cInf: 12 };
};
