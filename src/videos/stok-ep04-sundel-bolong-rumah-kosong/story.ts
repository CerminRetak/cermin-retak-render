// "Sundel Bolong Rumah Kosong" — Stok 50 Ep 4, kartun 2D Remotion, gaya ricksclips.
// Script + VO baru (~/shorts/stok-ep04-sundel-bolong-rumah-kosong/): 228 kata, VO 104.53 s, vdc_2561 speed 112.
// Flights follow the paragraph boundaries in voice/words.json.
// Anti-defect by design: NO held props (sandals lie ON the terrace, never in a hand),
// NO beams/flashlights, NO mist cards. Night mood comes from LIGHT (moon key +
// warm window/porch lamp), never fog cards. Sundel bolong rig = kuntilanak variant
// (white gown, long black hair, big eyes, exactly 2 thick arms — stand mode, so the
// stand arms are thickened in toon.ts drawArm 5.2u -> 8.5u, C14); the back-hole twist
// (F5) is a dedicated back-view card drawn in world.ts (sundelBack), NOT a billboard turn.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 3176; // 105.9 s @ 30 fps — VO 104.53 s + tail 1.33 s (pola Ep 1-3: +~40 frame;
 // frames30 buffer = 3136 adalah ceil(VO*30), bukan TOTAL akhir; kata terakhir VO berakhir 104.53 s)
export const D0 = 0; // ground level
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per paragraph, back to back, ids 1..9 ----
// F1 hook: housing-complex wide at night — the empty house, its window lit (0-4.1 s)
// F2 Agus walks the dark road toward the empty house (4.1-24.1 s)
// F3 the woman in white stands at the window, waves slowly (24.1-37.7 s)
// F4 two-shot on the terrace: Agus stares; she smiles sadly, turns away (37.7-47.8 s)
// F5 TWIST: her back — the hole in it shows Agus's own bedroom, himself asleep (47.8-59.7 s)
// F6 Agus steps back, runs; behind him the house lamp goes out (59.7-68.7 s)
// F7 Agus at the end of the road, bent over, looks back: the house is dark (68.7-80.4 s)
// F8 morning (golden light): a pair of sandals on the terrace — Agus's sandals (80.4-96.4 s)
// F9 closing: tonight the lamp is on again, the woman still waits at the window (96.4-105.9 s)
/** blink profile per flight (C16 — kedip lebih kentara di close-up):
 *  "close" = close-up/medium shot — wajah besar di frame, kedip 7 frame tiap ~1,2 dtk;
 *  "wide" = establishing / walk shot — wajah kecil, kedip 4 frame tiap ~1,7 dtk.
 *  F1 (wide) + F2 (walk) adalah satu-satunya wide; semua shot lain close-up. */
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 124, light: "night", place: "complex-wide", blink: "wide" },
  { id: 2, a: 124, b: 723, light: "night", place: "road-walk", blink: "wide" },
  { id: 3, a: 723, b: 1132, light: "night", place: "window-woman", blink: "close" },
  { id: 4, a: 1132, b: 1434, light: "night", place: "terrace-two", blink: "close" },
  { id: 5, a: 1434, b: 1792, light: "night", place: "terrace-twist", blink: "close" },
  { id: 6, a: 1792, b: 2062, light: "night", place: "road-run", blink: "close" },
  { id: 7, a: 2062, b: 2412, light: "night", place: "road-end", blink: "close" },
  { id: 8, a: 2412, b: 2893, light: "golden", place: "terrace-morning", blink: "close" },
  { id: 9, a: 2893, b: 3176, light: "night", place: "window-waiting", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: golden only for the morning flight (F8) */
export const lightAt = (f: number): Light => ((f >= 2412 && f < 2893) ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id === 8 ? "golden" : "night");

// ---- camera keys: STATIC ricksclips cameras (lock A1/A2).
//  Every flight is ONE static K keyframe with rate 0: the camera NEVER moves inside a flight
//  (no orbit, no drift, no roll, no push-in). Shot changes happen ONLY via the dissolve between
//  flights. Framing is close-up / medium close-up by default (standing character 50-70% of frame
//  height); the wide is used ONLY for the F1 establishing shot (+ F2 walk, the wide exception).
//  Empty house front wall at z = -8, terrace z -8..-5.2, window centre (0.3, 1.7, -7.97),
//  road along x = 0.5, z +8 .. -12. */
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [10, 4.5, 20], [0, 3, -8], 38, 0, 0))],
  2: [key(116, K(116, [0.5, 1.8, 10], [0.3, 0.8, -6], 44, 0, 0))],
  3: [key(715, K(715, [0.3, 1.6, -3.2], [0.3, 1.1, -7.2], 44, 0, 0))],
  4: [key(1124, K(1124, [0.0, 1.7, -2.0], [0.0, 1.1, -6.5], 44, 0, 0))],
  5: [key(1426, K(1426, [0.0, 1.65, -1.5], [0.1, 1.0, -6.5], 44, 0, 0))],
  6: [key(1784, K(1784, [0.5, 2.0, 9.0], [0.3, 1.0, -5], 44, 0, 0))],
  7: [key(2054, K(2054, [0.5, 1.9, 11.0], [0.3, 1.0, -4], 44, 0, 0))],
  8: [key(2404, K(2404, [1.6, 1.7, -3.0], [0.4, 0.9, -6.2], 44, 0, 0))],
  9: [key(2885, K(2885, [0.3, 1.7, -2.0], [0.3, 1.1, -7.2], 44, 0, 0))],
};
/** impact kicks: the hole reveal ("bolong.", f ~1487), the sandals reveal ("Sandal Agus.", f ~2693) */
export const KICKS: [number, number][] = [[1487, 0.5], [2693, 0.4]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8, wides 0-4 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2893) return { cInf: 12 }; // F9 closing close-up
  if (f >= 2412) return { cInf: 12 }; // F8 morning close-up
  if (f >= 2062) return { cInf: 12 }; // F7 road-end close-up
  if (f >= 1792) return { cInf: 8 }; // F6 run medium
  if (f >= 1434) return { cInf: 12 }; // F5 twist close-up
  if (f >= 1132) return { cInf: 12 }; // F4 terrace two-shot
  if (f >= 723) return { cInf: 12 }; // F3 window close-up
  if (f >= 124) return { cInf: 4 }; // F2 walk wide
  return { cInf: 0 }; // F1 wide
};
