// "Siluman Ular Warung Nasi Goreng" — Stok 50 Ep 10, kartun 2D Remotion, gaya ricksclips.
// Script + VO baru (~/shorts/stok-ep10-siluman-ular-warung-nasi-goreng/): 218 kata, VO 94.16 s, vdc_2561 speed 112.
// Flights follow the paragraph boundaries in voice/words.json.
// Anti-defect by design: NO held props (the plate of nasi goreng sits ON THE GROUND
// in front of the cart, never in a hand; coins never shown), NO beams/flashlights,
// NO mist cards. Night mood comes from LIGHT (moon key + warm cart lamp), never fog.
// Siluman rig = beautiful woman, long black hair to the waist + two big dark eyes (C15)
// + exactly two thick arms (C14, hideArms — same sit-veil pattern as pocong v2 / wewe).
// THE TAIL appears in ONE far shot only (F4, from behind, down the dark alley) —
// it is a 3D ground coil in world.ts, never drawn in any other flight.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 2867; // 95.6 s @ 30 fps — VO 94.16 s + tail 1.41 s; kata terakhir VO berakhir 94.16 s
export const D0 = 0; // ground level
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per paragraph, back to back, ids 1..8 ----
// F1 hook: wide roadside at night, the nasi goreng cart under the moon (0-3.5 s)
// F2 she arrives — the beautiful woman with long hair buys one portion, pays extra,
// smiles, her big eyes staring at Bang Udin for a long time (3.5-26.6 s)
// F3 the cart in detail: big wok, blue flame, the yellow lamp swaying in the night
// wind; other buyers come and go, but she always comes last, when the street is empty (26.6-39.7 s)
// F4 that night Udin follows her down the dark alley; he peeks from behind the wall —
// and her feet are not feet: a long scaly tail coils on the ground (39.7-61.6 s)
// F5 Udin does not scream; he walks home and does not sleep all night (61.6-67.8 s)
// F6 morning (golden light): a portion of nasi goreng waits in front of the cart,
// still warm, its side dish unknown — but it tastes like his mother's cooking (67.8-86.8 s)
// F7 morning (golden): the cart sells out before dawn, people queue before he lights the fire (86.8-92.7 s)
// F8 closing: she never came again. Or… not yet. The cart stands empty at night (92.7-95.6 s)
/** blink profile per flight (C16 — kedip lebih kentara di close-up):
 *  "close" = close-up/medium shot — wajah besar di frame, kedip LEBIH LAMA (7 frame) dan LEBIH
 *  SERING (tiap ~1,2 dtk) supaya terbaca; "wide" = establishing — wajah kecil,
 *  kedip tetap halus seperti dulu (4 frame, tiap ~1,7 dtk). F1 (wide) adalah satu-satunya
 *  wide; semua shot lain close-up per lock A2. */
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 106, light: "night", place: "gerobak-wide", blink: "wide" },
  { id: 2, a: 106, b: 799, light: "night", place: "siluman-datang", blink: "close" },
  { id: 3, a: 799, b: 1190, light: "night", place: "gerobak-detail", blink: "close" },
  { id: 4, a: 1190, b: 1847, light: "night", place: "gang-ekor", blink: "close" },
  { id: 5, a: 1847, b: 2033, light: "night", place: "pulang-tak-tidur", blink: "close" },
  { id: 6, a: 2033, b: 2603, light: "golden", place: "pagi-porsi", blink: "close" },
  { id: 7, a: 2603, b: 2781, light: "golden", place: "laris-antre", blink: "close" },
  { id: 8, a: 2781, b: 2867, light: "night", place: "belum-datang", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: golden only for the two morning flights (F6-F7) */
export const lightAt = (f: number): Light => ((f >= 2033 && f < 2781) ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id === 6 || id === 7 ? "golden" : "night");

// ---- camera keys: STATIC ricksclips cameras (lock A1/A2).
//  Every flight is ONE static K keyframe with rate 0: the camera NEVER moves inside a flight
//  (no orbit, no drift, no roll, no push-in). Shot changes happen ONLY via the dissolve between
//  flights. Framing is close-up / medium close-up by default (seated character ~40-55% of frame
//  height, standing character 50-70%); the wide is used ONLY for the F1 establishing shot.
//  9:16 is NARROW: two characters fit only by DEPTH-STACKING near the look axis (Ep 4 F5
//  pattern), never side-by-side at close range. Cart centre: counter front z -5.5, Udin
//  behind it at z -6.9; the alley is a second minimal set at x ~-14 (walls x -16 / -12,
//  she stands at the far end z -8.5, Udin peeks from behind the right wall corner). */
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [3, 2.6, 13], [-1.5, 1.5, -6], 46, 0, 0))], // Ep 7 v3 proven: moon in frame, cart ~4 deg off-axis
  2: [key(98, K(98, [0.3, 1.5, -1.8], [0.4, 1.0, -5.6], 46, 0, 0))], // depth-stack two-shot: she fg (z -5.2), Udin bg behind the cart (z -6.9)
  3: [key(791, K(791, [1.5, 2.4, 3.0], [0, 1.0, -6.0], 50, 0, 0))], // cart MEDIUM (not close-up): wok+flame+lamp+buyers+she far down the road — 9:16 is too narrow for a close-up + people at the sides
  4: [key(1182, K(1182, [-13.6, 1.7, 2.0], [-13.9, 1.9, -8.5], 46, 0, 0))], // down the alley: camera back + looking up so Udin (right edge) is in frame AND the tail sits BELOW the caption band (look y 1.9 puts the coil at ~73%)
  5: [key(1839, K(1839, [0.5, 1.7, 2], [0.5, 1.0, -4], 46, 0, 0))], // Udin walks home alone on the road at night
  6: [key(2025, K(2025, [0.4, 1.5, -1.6], [0.2, 0.9, -5.2], 46, 0, 0))], // morning: Udin frozen behind the cart, the warm portion on the ground in front
  7: [key(2595, K(2595, [1.2, 2.0, 2.0], [0.6, 1.0, -5.0], 46, 0, 0))], // morning: the queue in front of the cart, Udin relieved behind it — camera pulled back so the queue fits the narrow 9:16 frame
  8: [key(2773, K(2773, [2.5, 1.8, 4], [0, 1.2, -6], 46, 0, 0))], // closing: the cart at night, Udin beside it, the road empty
};
/** impact kicks: the tail reveal ("bukan kaki", f 1588), the morning portion reveal ("ia terdiam", f 2130) */
export const KICKS: [number, number][] = [[1588, 0.5], [2130, 0.4]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8, wides 0-4 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2781) return { cInf: 12 }; // F8 closing medium
  if (f >= 2603) return { cInf: 12 }; // F7 queue
  if (f >= 2033) return { cInf: 12 }; // F6 morning portion
  if (f >= 1847) return { cInf: 12 }; // F5 walk home
  if (f >= 1190) return { cInf: 12 }; // F4 alley
  if (f >= 799) return { cInf: 12 }; // F3 cart detail
  if (f >= 106) return { cInf: 12 }; // F2 she arrives
  return { cInf: 0 }; // F1 wide
};
