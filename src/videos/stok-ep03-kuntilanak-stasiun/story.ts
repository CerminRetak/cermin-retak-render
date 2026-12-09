// "Kuntilanak Stasiun Tua" — Stok 50 Ep 3, kartun 2D Remotion, gaya ricksclips.
// Script + VO baru (~/shorts/stok-ep03-kuntilanak-stasiun/): 236 kata, VO 99.60 s, vdc_2561 speed 112.
// Flights follow the paragraph boundaries in voice/words.json.
// Anti-defect by design: NO held props (karcis tergeletak DI ATAS bangku, never in a
// hand), NO beams/flashlights, NO mist cards. Night mood comes from LIGHT (moon key +
// warm lamp/windows), never fog cards. Kuntilanak rig = Ep 1/2 (gaun putih, rambut
// hitam panjang, mata besar) verified against locks C14/C15: mode sit + hideArms +
// hideLegs, her ONLY arms are the two thick lap arms drawn in the veil block.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 3030; // 101.0 s @ 30 fps — VO 99.60 s + tail 1.40 s; kata terakhir VO berakhir 99.60 s
export const D0 = 0; // ground level
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per paragraph, back to back, ids 1..8 ----
// F1 hook: old station wide, platform + rails + schedule board under the moon (0-4.3 s)
// F2 Darno stands on the platform, waiting for the last train (4.3-20.5 s)
// F3 the train stops anyway at half past eleven, its door opens by itself (20.5-36.3 s)
// F4 two-shot close: the kuntilanak sits on the bench at the platform end (36.3-51.0 s)
// F5 kuntilanak close-up facing the camera, then turns slowly toward Darno (51.0-65.7 s)
// F6 Darno reads the schedule board — his own name is on it (65.7-80.8 s)
// F7 morning (golden light): the platform is empty, a punched ticket lies on the bench (80.8-93.0 s)
// F8 closing: tonight the bench at the platform end is occupied again — the keeper's seat is empty (93.0-101.0 s)
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 129, light: "night", place: "station" },
  { id: 2, a: 129, b: 614, light: "night", place: "platform-darno" },
  { id: 3, a: 614, b: 1088, light: "night", place: "train-arrives" },
  { id: 4, a: 1088, b: 1529, light: "night", place: "bench-two" },
  { id: 5, a: 1529, b: 1972, light: "night", place: "kuntilanak-close" },
  { id: 6, a: 1972, b: 2424, light: "night", place: "schedule-board" },
  { id: 7, a: 2424, b: 2791, light: "golden", place: "bench-morning" },
  { id: 8, a: 2791, b: 3030, light: "night", place: "platform-bench" },
];
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: golden only for the morning flight (F7) */
export const lightAt = (f: number): Light => ((f >= 2424 && f < 2791) ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id === 7 ? "golden" : "night");

// ---- camera keys: STATIC ricksclips cameras (lock A1/A2).
//  Every flight is ONE static K keyframe with rate 0: the camera NEVER moves inside a flight
//  (no orbit, no drift, no roll, no push-in). Shot changes happen ONLY via the dissolve between
//  flights. Framing is close-up / medium close-up by default (seated character ~40-55% of frame
//  height); the wide is used ONLY for the F1 establishing shot. F8 is a medium shot of the
//  kuntilanak + the empty seat, so the closing cliffhanger reads. */
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [14, 4.5, 22], [0, 4, -6], 38, 0, 0))],
  2: [key(121, K(121, [3.4, 1.9, 0.6], [1.2, 1.1, -3.4], 42, 0, 0))],
  3: [key(606, K(606, [-3.6, 1.9, -7.0], [-3.6, 1.2, -1.2], 44, 0, 0))], // reframe (QC stills): platform side, ~5.8 m back — car body + open door + Darno at right edge all read
  4: [key(1080, K(1080, [2.6, 1.9, 0.8], [0, 1.0, -4.0], 44, 0, 0))],
  5: [key(1521, K(1521, [2.0, 1.7, -1.2], [0.55, 1.1, -4.0], 44, 0, 0))],
  6: [key(1964, K(1964, [-0.8, 1.9, -0.4], [0.9, 1.0, -4.6], 44, 0, 0))],
  7: [key(2416, K(2416, [1.8, 1.8, 0.2], [0.1, 0.7, -4.1], 44, 0, 0))], // reframe (QC stills): v1 camera [1.2,1.4,-2.2] put the punched ticket (x 0.96) 30° off-axis — outside the narrow 9:16 frame; v2 pulls back so Darno AND the ticket both read
  8: [key(2783, K(2783, [2.2, 1.8, 0.2], [0.2, 1.0, -4.0], 44, 0, 0))],
};
/** impact kicks: the train door opens by itself ("Pintunya", f ~879), the name reveal ("sendiri.", f ~2403) */
export const KICKS: [number, number][] = [[879, 0.5], [2403, 0.4]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8, wides 0-4 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2791) return { cInf: 8 }; // F8 closing medium
  if (f >= 2424) return { cInf: 12 }; // F7 morning close-up
  if (f >= 1972) return { cInf: 12 }; // F6 board close-up
  if (f >= 1529) return { cInf: 12 }; // F5 kuntilanak close-up
  if (f >= 1088) return { cInf: 12 }; // F4 two-shot close
  if (f >= 614) return { cInf: 12 }; // F3 train + Darno
  if (f >= 129) return { cInf: 12 }; // F2 Darno close-up
  return { cInf: 0 }; // F1 wide
};
