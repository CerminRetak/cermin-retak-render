// "Pocong Kuburan" — Stok 50 Ep 2, kartun 2D Remotion, gaya ricksclips.
// Script + VO baru (~/shorts/stok-ep02-pocong-kuburan/): 224 kata, VO 96.62 s, vdc_2561 speed 112.
// Flights follow the paragraph boundaries in voice/words.json.
// Anti-defect by design: NO held props (cangkul menancap DI gundukan tanah, never in a
// hand), NO beams/flashlights, NO mist cards. Night mood comes from LIGHT (moon key +
// warm lamp/windows), never fog cards.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 2940; // 98.0 s @ 30 fps — VO 96.62 s + tail 1.38 s; kata terakhir VO berakhir 96.62 s
export const D0 = 0; // ground level
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per paragraph, back to back, ids 1..8 ----
// F1 hook: cemetery wide, open grave under the moon (0-3.7 s)
// F2 Wakijan stands at the grave edge, the shovel stuck in the dug earth (3.7-21.7 s)
// F3 Wakijan sits on the bench at the grave edge; the pocong drops in beside him (21.7-32.7 s)
// F4 two-shot close: the pocong sits still... until it turns to Wakijan (32.7-54.6 s)
// F5 pocong close-up facing the camera, then vanishes like smoke at dawn (54.6-64.7 s)
// F6 Wakijan reads the wooden grave marker — his own name (64.7-75.5 s)
// F7 morning (golden light): the grave is already filled in, neatly, from the inside (75.5-90.5 s)
// F8 closing: tonight, the bench at the grave edge is occupied again — Wakijan's seat is empty (90.5-98.0 s)
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 112, light: "night", place: "cemetery" },
  { id: 2, a: 112, b: 650, light: "night", place: "grave-wakijan" },
  { id: 3, a: 650, b: 982, light: "night", place: "bench-two" },
  { id: 4, a: 982, b: 1637, light: "night", place: "bench-close" },
  { id: 5, a: 1637, b: 1942, light: "night", place: "pocong-close" },
  { id: 6, a: 1942, b: 2265, light: "night", place: "marker" },
  { id: 7, a: 2265, b: 2714, light: "golden", place: "bench-morning" },
  { id: 8, a: 2714, b: 2940, light: "night", place: "cemetery-bench" },
];
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: golden only for the morning flight (F7) */
export const lightAt = (f: number): Light => ((f >= 2265 && f < 2714) ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id === 7 ? "golden" : "night");

// ---- camera keys: STATIC ricksclips cameras (lock A1/A2).
//  Every flight is ONE static K keyframe with rate 0: the camera NEVER moves inside a flight
//  (no orbit, no drift, no roll, no push-in). Shot changes happen ONLY via the dissolve between
//  flights. Framing is close-up / medium close-up by default (seated character ~40-55% of frame
//  height); the wide is used ONLY for the F1 establishing shot. F8 is a medium shot of the
//  pocong + the empty seat, so the closing cliffhanger reads. */
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [14, 4.5, 22], [0, 5, -6], 38, 0, 0))],
  2: [key(104, K(104, [3.9, 2.0, 1.0], [2.2, 1.0, -2.8], 42, 0, 0))], // reframe 2026-12-10 (QC stills): v1 camera 2.5 m -> standing Wakijan head cut off, ~92% frame; v2 pulls back to ~4.3 m; v3 nudges right so the dug-earth mound + shovel (named in the narration) read in frame
  3: [key(642, K(642, [2.6, 1.9, 0.8], [0, 1.0, -4.0], 44, 0, 0))],
  4: [key(974, K(974, [2.1, 1.7, -0.55], [0.1, 1.15, -4.0], 44, 0, 0))],
  5: [key(1629, K(1629, [2.0, 1.7, -1.2], [0.55, 1.1, -4.0], 44, 0, 0))],
  6: [key(1934, K(1934, [-0.4, 1.9, -0.6], [1.6, 0.9, -4.2], 44, 0, 0))], // reframe 2026-12-10 (QC stills): v1 2.6 m -> head cut off, marker hidden behind body; v2 4.2 m -> marker reads; v3 Wakijan at 0.6 -> half his face out of frame left; v4 5 m -> shelter post hides the marker; v5 = v2 camera + Wakijan at 0.9 (face fully inside) + marker at 1.9
  7: [key(2257, K(2257, [1.2, 1.4, -2.2], [-0.4, 0.7, -4.1], 44, 0, 0))], // reframe 2026-12-10 (QC stills): v1 look [0.8,0.8,-4.0] put seated Wakijan ~95% out of frame left (9:16 is narrow); v2 uses proven base-F6 morning geometry on Wakijan
  8: [key(2706, K(2706, [2.2, 1.8, 0.2], [0.2, 1.0, -4.0], 44, 0, 0))],
};
/** impact kicks: the pocong vanishes (f ~1870, "hilang,"), the name reveal (f ~2200, "sendiri.") */
export const KICKS: [number, number][] = [[1870, 0.5], [2200, 0.4]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8, wides 0-4 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2714) return { cInf: 8 }; // F8 closing medium
  if (f >= 2265) return { cInf: 12 }; // F7 morning close-up
  if (f >= 1942) return { cInf: 12 }; // F6 marker close-up
  if (f >= 1637) return { cInf: 12 }; // F5 pocong close-up
  if (f >= 982) return { cInf: 12 }; // F4 two-shot close
  if (f >= 650) return { cInf: 12 }; // F3 two-shot
  if (f >= 112) return { cInf: 12 }; // F2 Wakijan close-up
  return { cInf: 0 }; // F1 wide
};
