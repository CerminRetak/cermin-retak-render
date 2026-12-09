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
export const TOTAL = 3568; // 118.9 s @ 30 fps — CALM RE-RECORD (speed 112): VO 117.65 s + tail 1.3 s; kata terakhir VO berakhir 117.65 s
export const D0 = 0; // ground level
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per place, back to back, ids 1..7 ----
// F1 hook: village wide, empty pos ronda under the moon (0-6.3 s)
// F2 Joko's first night: sitting on the bench, cold coffee beside him (6.3-14.8 s)
// F3 the bench creaks — a pocong sits beside him (14.8-23.3 s)
// F4 two-shot: the pocong does not move, only sits... until it turns to Joko (23.3-33.9 s)
// F5 vanish like smoke at the azan (33.9-37.4 s)
// F6 morning (golden light): Joko opens the old logbook (37.4-48.3 s)
// F7 closing: next night, the bench is occupied again — Joko's seat is the empty one (48.3-55.8 s)
// ---- EXTENSION (malam kedua, VO2 48.19 s, frame 1320-2805) ----
// F8 Budi arrives: night 2, walks the path toward the pos ronda, lamp flickers (55.8-71.7 s)
// F9 Budi sits on Joko's empty bench; the pocong is already there (71.7-79.1 s)
// F10 close: Budi stares at the open logbook; his name is already written there (79.1-95.5 s)
// F11 the pocong turns, hops once — high — and vanishes like smoke (95.5-102.5 s)
// F12 morning (golden light): Budi finds one new line — "Malam berikutnya, giliranmu." (102.5-113.4 s)
// F13 closing: tonight, Budi's bench is empty (113.4-118.9 s)
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 188, light: "night", place: "village" },
  { id: 2, a: 188, b: 445, light: "night", place: "bench-joko" },
  { id: 3, a: 445, b: 700, light: "night", place: "bench-two" },
  { id: 4, a: 700, b: 1018, light: "night", place: "bench-close" },
  { id: 5, a: 1018, b: 1121, light: "night", place: "bench-vanish" },
  { id: 6, a: 1121, b: 1449, light: "golden", place: "bench-morning" },
  { id: 7, a: 1449, b: 1673, light: "night", place: "village-bench" },
  { id: 8, a: 1673, b: 2152, light: "night", place: "village-walk" },
  { id: 9, a: 2152, b: 2373, light: "night", place: "bench-budi" },
  { id: 10, a: 2373, b: 2864, light: "night", place: "bench-book" },
  { id: 11, a: 2864, b: 3074, light: "night", place: "bench-hop" },
  { id: 12, a: 3074, b: 3403, light: "golden", place: "bench-morning2" },
  { id: 13, a: 3403, b: 3568, light: "night", place: "village-bench2" },
];
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8, 13: 8 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: golden only for the morning flights (F6, F12) */
export const lightAt = (f: number): Light => ((f >= 1121 && f < 1449) || (f >= 3074 && f < 3403) ? "golden" : "night");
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
  2: [key(180, K(180, [1.4, 1.5, -1.6], [-0.55, 1.0, -4.0], 42, 0, 0))],
  3: [key(437, K(437, [2.6, 1.9, 0.8], [0, 1.0, -4.0], 44, 0, 0))],
  4: [key(692, K(692, [2.1, 1.7, -0.55], [0.1, 1.15, -4.0], 44, 0, 0))],
  5: [key(1010, K(1010, [2.7, 1.9, 0.9], [0.3, 1.0, -4.0], 44, 0, 0))],
  6: [key(1113, K(1113, [1.2, 1.4, -2.2], [-0.33, 0.7, -4.15], 44, 0, 0))],
  7: [key(1441, K(1441, [2.2, 1.8, 0.2], [0.2, 1.0, -4.0], 44, 0, 0))],
  // ---- EXTENSION (F8-F13): Budi walks in, sits, reads the book, pocong hops + vanishes, morning, closing ----
  // F8: straight down the path (camera ON the path behind Budi) — he walks away from the camera,
  // centred the whole way, the road's perspective leading to the hut. A side camera put him
  // half out of frame (his path runs in depth, not across the frame).
  8: [key(1665, K(1665, [0.5, 2.0, 7.5], [0.4, 1.0, -4.0], 44, 0, 0))],
  9: [key(2144, K(2144, [2.6, 1.9, 0.8], [0, 1.0, -4.0], 44, 0, 0))],
  10: [key(2365, K(2365, [1.4, 1.45, -2.05], [-0.3, 0.85, -4.15], 44, 0, 0))],
  11: [key(2856, K(2856, [2.7, 1.9, 0.9], [0.3, 1.0, -4.0], 44, 0, 0))],
  12: [key(3066, K(3066, [1.2, 1.4, -2.2], [-0.33, 0.7, -4.15], 44, 0, 0))],
  13: [key(3395, K(3395, [2.2, 1.8, 0.2], [0.2, 1.0, -4.0], 44, 0, 0))],
};
/** impact kicks: bench creaks (f ~351), pocong turns to Joko (f ~945), vanish (f ~1026), pocong hops (f ~2978) */
export const KICKS: [number, number][] = [[351, 0.4], [945, 0.3], [1026, 0.7], [2978, 0.5]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8, wides 0-4 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 3568) return { cInf: 0 }; // F13 closing wide
  if (f >= 3074) return { cInf: 12 }; // F12 morning close-up
  if (f >= 2864) return { cInf: 8 }; // F11 hop + vanish
  if (f >= 2373) return { cInf: 12 }; // F10 book close-up
  if (f >= 2152) return { cInf: 12 }; // F9 Budi two-shot
  if (f >= 1673) return { cInf: 4 }; // F8 arrival wide
  if (f >= 445 && f < 1018) return { cInf: 12 }; // bench two-shot / close-up
  if (f >= 1018 && f < 1121) return { cInf: 8 }; // vanish
  if (f >= 1121 && f < 1449) return { cInf: 12 }; // logbook close-up
  if (f >= 188 && f < 445) return { cInf: 8 }; // Joko medium
  if (f >= 134 && f < 188) return { cInf: 4 };
  return { cInf: 0 };
};
