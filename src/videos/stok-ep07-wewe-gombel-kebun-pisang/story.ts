// "Wewe Gombel Kebun Pisang" — Stok 50 Ep 7, kartun 2D Remotion, gaya ricksclips.
// Script + VO baru (~/shorts/stok-ep07-wewe-gombel-kebun-pisang/): 230 kata, VO 98.44 s, vdc_2561 speed 112.
// Flights follow the paragraph boundaries in voice/words.json.
// Anti-defect by design: NO held props (the cloth bundle + doll sit IN her lap / ON the
// pillow, never in a hand), NO beams/flashlights, NO mist cards. Night mood comes from LIGHT
// (moon key + fireflies), never fog cards. Wewe rig = old woman with long hair to the ground
// + two big dark eyes (C15) + exactly two thick arms cradling the bundle in her lap
// (C14, hideArms — same sit-veil pattern as the pocong v2 / genderuwo).
// PENGECUALIAN KOORDINATOR (hanya Ep 7): a second minimal set — a simple bedroom
// (bed + pillow + morning window) — for the morning shot F6 only.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 2990; // 99.7 s @ 30 fps — VO 98.44 s + tail 1.22 s; kata terakhir VO berakhir 98.44 s
export const D0 = 0; // ground level
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per paragraph, back to back, ids 1..6 ----
// F1 hook: wide banana garden at night, Pak Karso walking home on the dirt road (0-3.9 s)
// F2 Karso walks the road between the tall banana clumps; the moon is cold, no one else (3.9-21.8 s)
// F3 at the end of the garden, under the biggest banana clump — someone sits: an old woman,
// long hair to the ground, a cloth bundle in her lap, two big eyes staring at Karso (21.8-42.6 s)
// F4 Karso freezes — he knows that voice, ten years unheard; she does not move, only sits
// cradling the bundle, staring with two big sad eyes (42.6-61.8 s)
// F5 Karso dares to come closer and peeks at the bundle: it is not a child — it is a cloth
// doll, a little doll with a child's face. Little Karso's face. (61.8-76.7 s)
// F6 morning (golden light): Karso wakes at home — the cloth doll is ON HIS PILLOW.
// He stares, then turns to the window, toward the banana garden. (76.7-99.7 s)
/** blink profile per flight (C16 — kedip lebih kentara di close-up):
 *  "close" = close-up/medium shot — wajah besar di frame, kedip LEBIH LAMA (7 frame) dan LEBIH
 *  SERING (tiap ~1,2 dtk) supaya terbaca; "wide" = establishing — wajah kecil,
 *  kedip tetap halus seperti dulu (4 frame, tiap ~1,7 dtk). F1 (kebun wide) adalah satu-satunya
 *  wide; semua shot kebun/kamar adalah keluarga close-up per lock A2. */
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 117, light: "night", place: "kebun-wide", blink: "wide" },
  { id: 2, a: 117, b: 655, light: "night", place: "jalan-karso", blink: "close" },
  { id: 3, a: 655, b: 1279, light: "night", place: "wewe-duduk", blink: "close" },
  { id: 4, a: 1279, b: 1854, light: "night", place: "karso-beku", blink: "close" },
  { id: 5, a: 1854, b: 2302, light: "night", place: "mengintip", blink: "close" },
  { id: 6, a: 2302, b: 2990, light: "golden", place: "kamar-pagi", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: golden only for the morning flight (F6) */
export const lightAt = (f: number): Light => ((f >= 2302 && f < 2990) ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id === 6 ? "golden" : "night");

// ---- camera keys: STATIC ricksclips cameras (lock A1/A2).
//  Every flight is ONE static K keyframe with rate 0: the camera NEVER moves inside a flight
//  (no orbit, no drift, no roll, no push-in). Shot changes happen ONLY via the dissolve between
//  flights. Framing is close-up / medium close-up by default (seated character ~40-55% of frame
//  height, standing character 50-70%); the wide is used ONLY for the F1 establishing shot.
//  9:16 is NARROW: two characters fit only by DEPTH-STACKING near the look axis (Ep 4 F5
//  pattern), never side-by-side at close range. Garden centre: path x 0.5, biggest banana
//  clump + Wewe sitting at (0.6, -5.6); Karso walks the path x 0.5. Bedroom (F6) is a second
//  minimal set at x ~25 (bed z -7.5..-4.0, window in the back wall z -7.6). */
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [3, 2.6, 13], [-1.5, 1.5, -6], 46, 0, 0))], // v3: look swung left so the MOON (az 23.6 deg) sits in the wide — v2 lost it when the camera moved to x 3; Karso stays ~2 deg off-axis
  2: [key(109, K(109, [0.5, 1.8, 10], [0.3, 0.8, -6], 44, 0, 0))], // Ep 4 F2 proven: head stays above the caption band
  3: [key(647, K(647, [1.3, 1.5, -2.2], [1.3, 1.0, -5.8], 46, 0, 0))], // Wewe reveal solo, ~50% frame
  4: [key(1271, K(1271, [0.2, 1.7, 0.2], [0.4, 1.0, -5.0], 50, 0, 0))], // depth-stack two-shot: Karso fg-left, Wewe bg-centre
  5: [key(1846, K(1846, [1.45, 1.35, -1.7], [1.45, 0.85, -4.7], 46, 0, 0))], // v2 (QC f2150): v1 cut Karso's face half off at the right edge — camera moved right so he fits (x 1.6, spans -5 to 10 deg)
  6: [key(2294, K(2294, [25.4, 1.6, -0.9], [25.35, 0.95, -5.2], 46, 0, 0))], // v2 (QC f2500): v1 spread Karso (left edge) + pillow doll (far right, ~25 px) apart — tighter framing, doll ~170 px
};
/** impact kicks: the twist reveal ("bukan anak", f 2080), the morning doll reveal ("ada boneka", f 2445) */
export const KICKS: [number, number][] = [[2080, 0.5], [2445, 0.4]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8, wides 0-4 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2302) return { cInf: 12 }; // F6 bedroom close-up
  if (f >= 1854) return { cInf: 12 }; // F5 peek close-up
  if (f >= 1279) return { cInf: 12 }; // F4 frozen two-shot
  if (f >= 655) return { cInf: 12 }; // F3 Wewe reveal
  if (f >= 117) return { cInf: 12 }; // F2 Karso walking
  return { cInf: 0 }; // F1 wide
};
