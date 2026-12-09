// "Tuyul Angkringan" — Stok 50 Ep 1, kartun 2D Remotion, gaya ricksclips.
// Script + VO baru (~/shorts/stok-ep01-tuyul-angkringan/): 213 kata, VO 95.19 s, vdc_2561 speed 112.
// Flights follow the sentence boundaries in voice/words.json.
// Anti-defect by design: NO held props (koin + susu duduk DI ATAS bangku/meja, never in a
// hand), NO beams/flashlights, NO mist cards. Night mood comes from LIGHT (moon key +
// warm lamp/windows), never fog cards.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 2895; // 96.5 s @ 30 fps — VO 95.19 s + tail 1.31 s; kata terakhir VO berakhir 95.19 s
export const D0 = 0; // ground level
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per place, back to back, ids 1..8 ----
// F1 hook: village wide, angkringan cart under the moon (0-4.4 s)
// F2 Slamet at the cart, counting the money can (4.4-20.0 s)
// F3 Slamet sits on the bench, pretending to sleep, waiting (20.0-37.2 s)
// F4 the tuyul appears on the bench end, stealing coins — "Kring. Kring." (37.2-51.0 s)
// F5 a glass of milk on the cart; the tuyul drinks, smiles (51.0-63.6 s)
// F6 the cart is never empty — Slamet smiles behind the cart, tuyul watches from the bench (63.6-81.6 s)
// F7 morning (golden light): the can is FULL of gold coins; small footprints on the path (81.6-92.0 s)
// F8 closing: tonight, the cart stands empty — footprints lead to it (92.0-96.5 s)
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 132, light: "night", place: "village" },
  { id: 2, a: 132, b: 600, light: "night", place: "cart-slamet" },
  { id: 3, a: 600, b: 1116, light: "night", place: "bench-slamet" },
  { id: 4, a: 1116, b: 1530, light: "night", place: "bench-two" },
  { id: 5, a: 1530, b: 1908, light: "night", place: "cart-milk" },
  { id: 6, a: 1908, b: 2448, light: "night", place: "cart-busy" },
  { id: 7, a: 2448, b: 2760, light: "golden", place: "bench-morning" },
  { id: 8, a: 2760, b: 2895, light: "night", place: "village-cart" },
];
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: golden only for the morning flight (F7) */
export const lightAt = (f: number): Light => ((f >= 2448 && f < 2760) ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id === 7 ? "golden" : "night");

// ---- camera keys: STATIC ricksclips cameras (lock A1/A2).
//  Every flight is ONE static K keyframe with rate 0: the camera NEVER moves inside a flight
//  (no orbit, no drift, no roll, no push-in). Shot changes happen ONLY via the dissolve between
//  flights. Framing is close-up / medium close-up by default (seated character ~40-55% of frame
//  height); the wide is used ONLY for the F1 establishing shot. F8 is a medium shot of the
//  empty cart + footprints, so the closing cliffhanger reads. */
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [7, 2.8, 13], [0, 2.2, -6], 40, 0, 0))],
  2: [key(124, K(124, [-0.2, 1.5, -2.6], [-1.4, 1.0, -5.8], 42, 0, 0))],
  3: [key(592, K(592, [1.4, 1.5, -1.6], [-0.55, 1.0, -4.0], 42, 0, 0))],
  4: [key(1108, K(1108, [2.6, 1.9, 0.8], [0, 1.0, -4.0], 44, 0, 0))],
  5: [key(1522, K(1522, [1.6, 1.7, -3.4], [0.4, 1.2, -5.6], 44, 0, 0))],
  6: [key(1900, K(1900, [2.0, 2.2, 0.4], [-0.3, 1.0, -4.8], 44, 0, 0))], // reframe 2026-12-10 (QC stills): v1 tuyul ~95% out of frame; v2 caption crossed his EYES; v3 (F4-like geometry) eyes clear but caption still crossed his chin/mouth — v4 raises the camera 1.9→2.2 so the whole face sits above the caption band
  7: [key(2440, K(2440, [1.2, 1.4, -2.2], [-0.33, 0.7, -4.15], 44, 0, 0))],
  8: [key(2752, K(2752, [2.2, 1.8, 0.2], [0.2, 1.0, -4.0], 44, 0, 0))],
};
/** impact kicks: the "Kring" coin sound (f ~1237), the gold-coins reveal (f ~2642) */
export const KICKS: [number, number][] = [[1237, 0.4], [2642, 0.3]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8, wides 0-4 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2760) return { cInf: 8 }; // F8 closing medium
  if (f >= 2448) return { cInf: 12 }; // F7 morning close-up
  if (f >= 1908) return { cInf: 8 }; // F6 busy medium
  if (f >= 1530) return { cInf: 12 }; // F5 milk close-up
  if (f >= 1116) return { cInf: 12 }; // F4 two-shot
  if (f >= 600) return { cInf: 8 }; // F3 Slamet medium
  if (f >= 132) return { cInf: 12 }; // F2 cart close-up
  return { cInf: 0 };
};
