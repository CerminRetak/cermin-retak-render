// "Pocong Pos Ronda" — kartun 2D Remotion, gaya ricksclips (seperti Kuntilanak).
// Script + VO baru (~/shorts/pocong-pos-ronda/): 119 kata, VO 42.70 s, vdc_2561 speed 140.
// Flights follow the shots re-timed to the word onsets in voice/words.json.
// Anti-defect by design: NO held props (coffee cup + logbook sit ON the bench, never in a
// hand), NO beams/flashlights, NO mist cards. Night mood comes from LIGHT (moon key +
// warm lamp/windows), never fog cards.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 2805; // 93.5 s @ 30 fps — EXTENDED: 44.0 s asli + 49.5 s lanjutan (VO2 48.19 s + tail 1.3 s; kata terakhir VO2 berakhir 92.19 s)
export const D0 = 0; // ground level
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per place, back to back, ids 1..7 ----
// F1 hook: village wide, empty pos ronda under the moon (0-5.6 s)
// F2 Joko's first night: sitting on the bench, cold coffee beside him (5.6-12.4 s)
// F3 the bench creaks — a pocong sits beside him (12.4-18.7 s)
// F4 two-shot: the pocong does not move, only sits... until it turns to Joko (18.7-26.7 s)
// F5 vanish like smoke at the azan (26.7-29.3 s)
// F6 morning (golden light): Joko opens the old logbook (29.3-38.0 s)
// F7 closing: next night, the bench is occupied again — Joko's seat is the empty one (38.0-44.0 s)
// ---- EXTENSION (malam kedua, VO2 48.19 s, frame 1320-2805) ----
// F8 Budi arrives: night 2, walks the path toward the pos ronda, lamp flickers (44.0-56.9 s)
// F9 Budi sits on Joko's empty bench; the pocong is already there (56.9-63.1 s)
// F10 close: Budi stares at the open logbook; his name is already written there (63.1-75.0 s)
// F11 the pocong turns, hops once — high — and vanishes like smoke (75.0-79.9 s)
// F12 morning (golden light): Budi finds one new line — "Malam berikutnya, giliranmu." (79.9-88.9 s)
// F13 closing: tonight, Budi's bench is empty (88.9-93.5 s)
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 168, light: "night", place: "village" },
  { id: 2, a: 168, b: 372, light: "night", place: "bench-joko" },
  { id: 3, a: 372, b: 561, light: "night", place: "bench-two" },
  { id: 4, a: 561, b: 800, light: "night", place: "bench-close" },
  { id: 5, a: 800, b: 880, light: "night", place: "bench-vanish" },
  { id: 6, a: 880, b: 1140, light: "golden", place: "bench-morning" },
  { id: 7, a: 1140, b: 1320, light: "night", place: "village-bench" },
  { id: 8, a: 1320, b: 1707, light: "night", place: "village-walk" },
  { id: 9, a: 1707, b: 1892, light: "night", place: "bench-budi" },
  { id: 10, a: 1892, b: 2251, light: "night", place: "bench-book" },
  { id: 11, a: 2251, b: 2397, light: "night", place: "bench-hop" },
  { id: 12, a: 2397, b: 2668, light: "golden", place: "bench-morning2" },
  { id: 13, a: 2668, b: 2805, light: "night", place: "village-bench2" },
];
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8, 13: 8 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: golden only for the morning flights (F6, F12) */
export const lightAt = (f: number): Light => ((f >= 880 && f < 1140) || (f >= 2397 && f < 2668) ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id === 6 || id === 12 ? "golden" : "night");

// ---- camera keys: one per voice beat, on the word; KC carriers never stop ----
// Pos ronda hut centre (0, 0, -6), bench at z = -4.3 (seat y 0.30), Joko x = -0.55, pocong x = +0.55.
// Houses at (-15,-17), (13,-19), (21,-11). Path along x = 0.5, z +6 .. -8.
/** STATIC ricksclips cameras (Ajayy 2026-12-09 23:31: "muter" — the KC carrier orbited every shot).
 *  Every flight is ONE static K keyframe with rate 0: the camera NEVER moves inside a flight
 *  (no orbit, no drift, no roll, no push-in). Shot changes happen ONLY via the dissolve between
 *  flights — ricksclips grammar is static shot, cut/dissolve, static shot.
 *  Framing is close-up / medium close-up by default (seated character ~40-55% of frame height);
 *  the wide is used ONLY for the F1 establishing shot. F7/F13 are medium two-shot framings
 *  (pocong + the empty seat) instead of wides, so the closing cliffhanger reads on the bench. */
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [14, 4.5, 22], [0, 5, -6], 38, 0, 0))],
  2: [key(160, K(160, [1.4, 1.5, -1.6], [-0.2, 1.0, -4.3], 42, 0, 0))],
  3: [key(364, K(364, [2.6, 1.9, 0.8], [0, 1.0, -4.3], 44, 0, 0))],
  4: [key(553, K(553, [1.8, 1.6, -1.0], [0.1, 1.1, -4.3], 44, 0, 0))],
  5: [key(792, K(792, [2.4, 1.8, 0.4], [0.55, 1.0, -4.3], 44, 0, 0))],
  6: [key(872, K(872, [1.2, 1.4, -2.2], [-0.2, 0.7, -4.3], 44, 0, 0))],
  7: [key(1132, K(1132, [2.2, 1.8, 0.2], [0.2, 1.0, -4.3], 44, 0, 0))],
  // ---- EXTENSION (F8-F13): Budi walks in, sits, reads the book, pocong hops + vanishes, morning, closing ----
  // F8: straight down the path (camera ON the path behind Budi) — he walks away from the camera,
  // centred the whole way, the road's perspective leading to the hut. A side camera put him
  // half out of frame (his path runs in depth, not across the frame).
  8: [key(1312, K(1312, [0.5, 2.0, 7.5], [0.4, 1.0, -4.0], 44, 0, 0))],
  9: [key(1699, K(1699, [2.6, 1.9, 0.8], [0, 1.0, -4.3], 44, 0, 0))],
  10: [key(1884, K(1884, [1.2, 1.3, -2.4], [-0.1, 0.7, -4.3], 44, 0, 0))],
  11: [key(2243, K(2243, [2.4, 1.8, 0.4], [0.55, 1.0, -4.3], 44, 0, 0))],
  12: [key(2389, K(2389, [1.2, 1.4, -2.2], [-0.2, 0.7, -4.3], 44, 0, 0))],
  13: [key(2660, K(2660, [2.2, 1.8, 0.2], [0.2, 1.0, -4.3], 44, 0, 0))],
};
/** impact kicks: bench creaks (f ~297), pocong turns to Joko (f ~745), vanish (f ~806), pocong hops (f ~2330) */
export const KICKS: [number, number][] = [[297, 0.4], [745, 0.3], [806, 0.7], [2330, 0.5]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8, wides 0-4 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2668) return { cInf: 0 }; // F13 closing wide
  if (f >= 2397) return { cInf: 12 }; // F12 morning close-up
  if (f >= 2251) return { cInf: 8 }; // F11 hop + vanish
  if (f >= 1892) return { cInf: 12 }; // F10 book close-up
  if (f >= 1707) return { cInf: 12 }; // F9 Budi two-shot
  if (f >= 1320) return { cInf: 4 }; // F8 arrival wide
  if (f >= 372 && f < 800) return { cInf: 12 }; // bench two-shot / close-up
  if (f >= 800 && f < 880) return { cInf: 8 }; // vanish
  if (f >= 880 && f < 1140) return { cInf: 12 }; // logbook close-up
  if (f >= 168 && f < 372) return { cInf: 8 }; // Joko medium
  if (f >= 120 && f < 168) return { cInf: 4 };
  return { cInf: 0 };
};
