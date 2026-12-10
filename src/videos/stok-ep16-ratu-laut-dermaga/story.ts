// "Ratu Laut Dermaga" — Stok 50 Ep 16, kartun 2D Remotion, gaya ricksclips.
// Script + VO baru (~/shorts/stok-ep16-ratu-laut-dermaga/): 224 kata, VO 104.94 s, vdc_2561 speed 112.
// Flights follow the paragraph boundaries in voice/words.json (12 paragraphs, 12 flights).
// Anti-defect by design: NO held props EXCEPT the golden comb (coordinator decision
// 2026-12-10, the ONE exception to lock C2, only for Ep 16): the comb is drawn IN THE
// SAME veil canvas as the ghost's arm, at the drawn hand's endpoint, so it can never
// float at a fixed offset (PROP-ANCHOR RULE); hand-comb contact is checked in several
// frames per flight in stills QC. If the comb still reads as floating after 2 fixes,
// FALLBACK to a static comb lying on the pier planks. NO beams/flashlights; NO fog
// cards. Night mood comes from LIGHT (moon key + warm pier lamp + warm window on the
// far shore), never fog (C1). The sea is a FLAT DARK plane, NOT a water shader.
// The ratu laut rig is NEW, pola Ep 13 (kuntilanak jembatan): long black hair framing
// a pale face, TWO BIG DARK EYES (C15) + exactly 2 arms (C14, hideArms — pola pocong
// v2), legs folded cross-legged on the planks when she sits at the pier end. She MUST face the
// camera clearly in F3 (combing close-up) and F5 (the turn). The old photo (F11) is
// a MINIMAL second set (one interior wall + framed photo, visible ONLY in F11);
// the photo itself contains the gold comb in the mother's hand (a prop INSIDE the
// photo, safe). One main location (the pier); the morning plays on the SAME pier.
// 9:16 NARROW (lesson Ep 10): horizontal half-FOV cuma ~13,4° di fov 46 — semua
// penempatan orang di sisi dermaga DIHITUNG yaw-nya terhadap sumbu look, bukan ditebak.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 3191; // 106.37 s @ 30 fps — VO 104.94 s + ekor 1.42 s; kata terakhir VO berakhir 104.94 s
export const D0 = 0; // ground level
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per paragraph, back to back, ids 1..12 ----
// F1 hook: wide at night — the pier empty every dawn, the sea flat and dark, the moon (0-4.0 s)
// F2 Beni the fisherman rows home late, his empty boat gliding toward the quiet pier (4.0-13.9 s)
// F3 a long-haired woman sits at the pier end, back to the sea, combing her black hair with a GOLD COMB. Srek... (13.9-27.8 s)
// F4 Beni stops rowing. His heart pounds. That hair... he knows it — his mother's hair, before the sea took her (28.2-40.7 s)
// F5 the woman turns, and under her long hair two big eyes stare at Beni. Silent... Waiting... Then she smiles (41.5-53.0 s)
// F6 she raises one arm, very slowly, and holds the gold comb out toward Beni (53.5-59.1 s)
// F7 Beni holds his breath. That comb... his mother's gold comb, lost at sea with her twenty years ago (59.8-67.3 s)
// F8 she smiles wider, then whispers, her voice like the rising tide: the comb returns, but with one condition... Never go to sea on Friday night (67.8-79.2 s)
// F9 Beni nods. His hands tremble as he takes the comb. Cold... as if just lifted from the sea floor (79.7-86.8 s)
// F10 in the morning Beni's boat is full of fish, almost sinking. And at home, his mother's old photo hangs as usual (87.3-97.3 s)
// F11 but this time... in his mother's hand in the photo there is a gold comb (97.6-101.9 s)
// F12 and tonight... is Friday night. (102.4-106.4 s)
/** blink profile per flight (C16 — kedip lebih kentara di close-up):
 *  "close" = close-up/medium shot — wajah besar di frame, kedip LEBIH LAMA (7 frame) dan LEBIH
 *  SERING (tiap ~1,2 dtk) supaya terbaca; "wide" = establishing — wajah kecil,
 *  kedip tetap halus seperti dulu (4 frame, tiap ~1,7 dtk). F1 + F12 (wide) adalah
 *  satu-satunya wide; semua shot lain close-up per lock A2. */
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 120, light: "night", place: "dermaga-wide", blink: "wide" },
  { id: 2, a: 120, b: 417, light: "night", place: "beni-mendayung", blink: "close" },
  { id: 3, a: 417, b: 846, light: "night", place: "ratu-menyisir", blink: "close" },
  { id: 4, a: 846, b: 1244, light: "night", place: "beni-berhenti", blink: "close" },
  { id: 5, a: 1244, b: 1603, light: "night", place: "ratu-menoleh", blink: "close" },
  { id: 6, a: 1603, b: 1793, light: "night", place: "sisir-diulurkan", blink: "close" },
  { id: 7, a: 1793, b: 2035, light: "night", place: "beni-menahan-napas", blink: "close" },
  { id: 8, a: 2035, b: 2392, light: "night", place: "bisik-syarat", blink: "close" },
  { id: 9, a: 2392, b: 2617, light: "night", place: "beni-menerima", blink: "close" },
  { id: 10, a: 2617, b: 2928, light: "golden", place: "pagi-ikan-penuh", blink: "close" },
  { id: 11, a: 2928, b: 3070, light: "golden", place: "foto-lama", blink: "close" },
  { id: 12, a: 3070, b: 3191, light: "night", place: "malam-jumat", blink: "wide" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: golden only for the two morning flights (F10-F11) */
export const lightAt = (f: number): Light => ((f >= 2617 && f < 3070) ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id === 10 || id === 11 ? "golden" : "night");

// ---- camera keys: STATIC ricksclips cameras (lock A1/A2).
//  Every flight is ONE static K keyframe with rate 0: the camera NEVER moves inside a flight
//  (no orbit, no drift, no roll, no push-in). Shot changes happen ONLY via the dissolve between
//  flights. Framing is close-up / medium close-up by default (standing character 50-70% of
//  frame height); the wide is used ONLY for the F1 establishing shot (F12 is a quiet
//  wide of the same pier, same framing family).
//  Layout: the pier deck runs z -1..-12 (top y 0.45), 3.4 m wide; the SEA is a flat dark
//  plane at y 0 all around it. The RATU sits at the pier END (0, -10.2), facing +z (the
//  land / camera). BENI rows his boat on the pier's right side (x ~1.4, z -4.5..-8.6).
//  The PHOTO WALL stands at z -6.5 and is visible ONLY in F11. */
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [3.5, 2.8, 6], [-0.5, 1.2, -8], 46, 0, 0))], // wide: moon in frame, pier + flat dark sea, empty pier end
  2: [key(112, K(112, [1.8, 1.8, -1.2], [2.4, 1.0, -5.2], 46, 0, 0))], // Beni in his boat v2: camera over the water right of the pier — v1 put the boat behind the deck (Beni read as standing ON the pier)
  3: [key(409, K(409, [0.3, 2.2, -8.2], [0, 0.8, -10.2], 46, 0, 0))], // ratu combing close-up v3: CLOSER + HIGHER — v2 (3 m, low) left her a small head peeking over the deck; only ~0.75 m of a seated figure rises above the planks, so the camera must be ~2 m away
  4: [key(838, K(838, [1.4, 1.7, -5.2], [2.4, 1.1, -8.9], 46, 0, 0))], // Beni stops rowing v2: camera over the water — v1 hid the boat behind the deck
  5: [key(1236, K(1236, [0, 2.0, -8.4], [0, 0.8, -10.2], 46, 0, 0))], // the turn v3: closer + higher like F3 — v2 left her face small and the caption across her smile
  6: [key(1595, K(1595, [-1.2, 1.8, -8.2], [0, 0.9, -10.2], 46, 0, 0))], // OFFER single v3: 3/4 from the left — v2 two-shot IMPOSSIBLE in 9:16 (2.4 m span + character widths = ~40° > 26.8° FOV; both cut half out). Her extended arm + comb reach toward frame-right, where Beni is.
  7: [key(1785, K(1785, [1.2, 1.7, -5.8], [2.4, 1.15, -8.9], 46, 0, 0))], // Beni close-up v2: camera over the water so the boat reads under him
  8: [key(2027, K(2027, [0.2, 1.9, -8.4], [0, 0.85, -10.2], 46, 0, 0))], // ratu whispers v3: closer + higher like F3/F5 — v2 left the caption across her mouth
  9: [key(2384, K(2384, [1.6, 1.7, -6.0], [2.4, 1.15, -8.9], 46, 0, 0))], // Beni nodding single v3: same reason as F6 — the two-shot cannot fit; his trembling reach toward the comb reads in close-up
  10: [key(2609, K(2609, [2.8, 2.4, -0.5], [0.9, 0.7, -6.5], 46, 0, 0))], // morning v3: pulled BACK — v2 (3.5 m) cut Beni half out left (his 1.4 m card = 22° at 3.5 m > 13.4° half-FOV); now Beni + the fish-full boat both fit
  11: [key(2920, K(2920, [0, 1.6, -4.0], [0, 1.6, -6.5], 46, 0, 0))], // the old photo on the wall: mother + a gold comb in her hand
  12: [key(3062, K(3062, [2.5, 2.2, 2.0], [0, 1.0, -8], 46, 0, 0))], // quiet wide: the pier empty again, Friday night
};
/** impact kicks: the comb stroke ("Srek...", f ~500), the turn ("menoleh", f ~1300) */
export const KICKS: [number, number][] = [[500, 0.4], [1300, 0.4]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8, wides 0-4 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 3070) return { cInf: 0 }; // F12 quiet wide
  if (f >= 2928) return { cInf: 12 }; // F11 the photo
  if (f >= 2617) return { cInf: 12 }; // F10 fish-full morning
  if (f >= 2392) return { cInf: 12 }; // F9 receiving
  if (f >= 2035) return { cInf: 12 }; // F8 whisper
  if (f >= 1793) return { cInf: 12 }; // F7 Beni holds his breath
  if (f >= 1603) return { cInf: 12 }; // F6 comb held out
  if (f >= 1244) return { cInf: 12 }; // F5 the turn
  if (f >= 846) return { cInf: 12 }; // F4 Beni stops
  if (f >= 417) return { cInf: 12 }; // F3 combing
  if (f >= 120) return { cInf: 12 }; // F2 rowing
  return { cInf: 0 }; // F1 wide
};
