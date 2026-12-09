// "Pocong Pos Ronda" — kartun 2D Remotion, gaya ricksclips (seperti Kuntilanak).
// Script + VO baru (~/shorts/pocong-pos-ronda/): 119 kata, VO 42.70 s, vdc_2561 speed 140.
// Flights follow the shots re-timed to the word onsets in voice/words.json.
// Anti-defect by design: NO held props (coffee cup + logbook sit ON the bench, never in a
// hand), NO beams/flashlights, NO mist cards. Night mood comes from LIGHT (moon key +
// warm lamp/windows), never fog cards.
import { FPS, V3, key, KC, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 1320; // 44.0 s @ 30 fps (last word ends 42.70 s)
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
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 168, light: "night", place: "village" },
  { id: 2, a: 168, b: 372, light: "night", place: "bench-joko" },
  { id: 3, a: 372, b: 561, light: "night", place: "bench-two" },
  { id: 4, a: 561, b: 800, light: "night", place: "bench-close" },
  { id: 5, a: 800, b: 880, light: "night", place: "bench-vanish" },
  { id: 6, a: 880, b: 1140, light: "golden", place: "bench-morning" },
  { id: 7, a: 1140, b: 1320, light: "night", place: "village-bench" },
];
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: golden only for the morning flight */
export const lightAt = (f: number): Light => (f >= 880 && f < 1140 ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id === 6 ? "golden" : "night");

// ---- camera keys: one per voice beat, on the word; KC carriers never stop ----
// Pos ronda hut centre (0, 0, -6), bench at z = -4.3 (seat y 0.30), Joko x = -0.55, pocong x = +0.55.
// Houses at (-15,-17), (13,-19), (21,-11). Path along x = 0.5, z +6 .. -8.
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [
    key(0, KC(0, [14, 4.5, 22], [0, 2.5, -6], 40, 0, 6, 0.004)),
    key(120, KC(120, [9, 3.5, 14], [0, 2.5, -6], 44, 0, 6, 0.006), 24),
  ],
  2: [
    key(160, KC(160, [3.2, 1.7, 2.2], [-0.55, 1.05, -4.3], 42, 0, 3, 0.005)),
    key(280, KC(280, [2.4, 1.6, 0.2], [-0.55, 1.1, -4.3], 46, 0, 3, 0.006), 18),
  ],
  3: [
    key(364, KC(364, [4.8, 1.9, 3.2], [0, 1.15, -4.3], 42, 0, 3, 0.005)),
    key(470, KC(470, [3.4, 1.8, 1.0], [0, 1.2, -4.3], 46, 0, 3, 0.006), 24),
  ],
  4: [
    key(553, KC(553, [3.0, 1.7, 1.4], [0, 1.2, -4.3], 44, 0, 3, 0.005)),
    key(680, KC(680, [2.0, 1.6, -0.2], [0.1, 1.2, -4.3], 48, 0, 3, 0.006), 24),
  ],
  5: [
    key(792, KC(792, [3.6, 1.8, 1.8], [0.55, 1.1, -4.3], 44, 0, 3, 0.005)),
    key(840, KC(840, [3.0, 1.7, 0.8], [0.55, 1.0, -4.3], 46, 0, 3, 0.006), 20),
  ],
  6: [
    key(872, KC(872, [2.6, 1.6, -0.3], [0, 0.7, -4.3], 44, 0, 3, 0.005)),
    key(1010, KC(1010, [1.8, 1.4, -1.2], [-0.1, 0.65, -4.3], 48, 0, 3, 0.006), 20),
  ],
  7: [
    key(1132, KC(1132, [12, 3.5, 20], [0, 2, -6], 38, 0, 6, 0.004)),
    key(1240, KC(1240, [16, 4.5, 26], [0, 2.5, -6], 36, 0, 6, 0.004), 30),
  ],
};
/** impact kicks: bench creaks (f ~297), pocong turns to Joko (f ~745), vanish (f ~806) */
export const KICKS: [number, number][] = [[297, 0.4], [745, 0.3], [806, 0.7]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8, wides 0-4 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 372 && f < 800) return { cInf: 12 }; // bench two-shot / close-up
  if (f >= 800 && f < 880) return { cInf: 8 }; // vanish
  if (f >= 880 && f < 1140) return { cInf: 12 }; // logbook close-up
  if (f >= 168 && f < 372) return { cInf: 8 }; // Joko medium
  if (f >= 120 && f < 168) return { cInf: 4 };
  return { cInf: 0 };
};
