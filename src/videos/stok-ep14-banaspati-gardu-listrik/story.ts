// "Banaspati Gardu Listrik" — Stok 50 Ep 14, kartun 2D Remotion, gaya ricksclips.
// Script + VO baru (~/shorts/stok-ep14-banaspati-gardu-listrik/): 230 kata, VO 101.92 s, vdc_2561 speed 112.
// Flights follow the paragraph boundaries in voice/words.json (14 paragraphs, 14 flights).
// Anti-defect by design: NO held props (Jaka carries NO tools/flashlight — lock C2; the
// door, cables and handprint are STATIC set pieces, never in a hand); NO beams/flashlights;
// NO fog cards. Night mood comes from LIGHT (moon key + warm village windows + the RED
// GLOW pulsing from the gardu door crack), never fog. The red light is a GLOW (additive
// sprite/plane), never mist (C1). The banaspati rig is NEW: a human-shaped FIRE figure —
// flat flame shapes + glow, NEVER particles; readable face = two big GLOWING eyes +
// exactly 2 flame arms (C14/C15, hideArms — pola pocong v2 / leak Ep 8), always facing
// camera in close-up (C15). The "waving hand" in the cliffhanger is a STATIC burnt
// handprint on the door — NOT a moving hand. One main location (gardu at the village
// end + dark road); the morning plays in the SAME location — no second set (unlike Ep 7).
// 9:16 NARROW (lesson Ep 10): horizontal half-FOV cuma ~13,4° di fov 46 — semua
// penempatan orang di sisi jalan DIHITUNG yaw-nya terhadap sumbu look, bukan ditebak.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 3109; // 103.63 s @ 30 fps — VO v2 Jaka 102.21 s + ekor 1.42 s (anti-template 2026-12-20)
export const D0 = 0; // ground level
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per paragraph, back to back, ids 1..14 ----
// F1 hook: wide at night — the gardu at the village end under a low full moon, red glow in the door crack (0-3.9 s)
// F2 Jaka the electrician has been called three times; three times he went home before opening the door (3.9-12.3 s)
// F3 tonight he came anyway. Alone. Only the moon keeps him company (12.3-17.6 s)
// F4 the village lights are out, the road dark, and from the gardu door crack a red light pulses... like a heartbeat (17.6-25.4 s)
// F5 Jaka holds his breath, then opens the gardu door... very slowly (25.4-30.0 s)
// F6 inside, among burnt cables, stands a human-shaped figure of fire (30.0-35.7 s)
// F7 its face is clearly readable. Two big burning eyes stare at Jaka... and its two arms of fire rise, pointing at one broken cable (35.7-45.1 s)
// F8 Jaka wants to run. But his legs will not move. The figure does not attack. It just stands there, still... guarding (45.1-53.7 s)
// F9 then Jaka understands... and his hair stands on end. The cable did not break from burning. It was cut... on purpose (53.7-62.1 s)
// F10 twenty years ago the gardu keeper died electrocuted in this same place. Since that night he cuts dangerous cables... so village children will not play near the gardu (62.1-73.7 s)
// F11 Jaka bows. Thank you, he says softly. The fire figure nods... then goes out, like embers running out of wind (73.7-82.0 s)
// F12 morning (golden light): the gardu works normally. The village lights are on again, as if nothing ever happened (82.0-88.7 s)
// F13 Jaka sighs, then closes the gardu door... tight (88.7-95.1 s)
// F14 but on the gardu door there is a burnt handprint. Five fingers... very clear. And that hand... is waving (95.1-103.3 s)
/** blink profile per flight (C16 — kedip lebih kentara di close-up):
 *  "close" = close-up/medium shot — wajah besar di frame, kedip LEBIH LAMA (7 frame) dan LEBIH
 *  SERING (tiap ~1,2 dtk) supaya terbaca; "wide" = establishing — wajah kecil,
 *  kedip tetap halus seperti dulu (4 frame, tiap ~1,7 dtk). F1 (wide) adalah satu-satunya
 *  wide; semua shot lain close-up per lock A2. */
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 113, light: "night", place: "gardu-wide", blink: "wide" },
  { id: 2, a: 113, b: 352, light: "night", place: "jaka-datang", blink: "close" },
  { id: 3, a: 352, b: 524, light: "night", place: "hujan-menemani", blink: "close" },
  { id: 4, a: 524, b: 782, light: "night", place: "cahaya-merah", blink: "close" },
  { id: 5, a: 782, b: 917, light: "night", place: "buka-pintu", blink: "close" },
  { id: 6, a: 917, b: 1079, light: "night", place: "sosok-api", blink: "close" },
  { id: 7, a: 1079, b: 1360, light: "night", place: "mata-menunjuk", blink: "close" },
  { id: 8, a: 1360, b: 1613, light: "night", place: "jaka-beku", blink: "close" },
  { id: 9, a: 1613, b: 1862, light: "night", place: "jaka-mengerti", blink: "close" },
  { id: 10, a: 1862, b: 2193, light: "night", place: "penjaga-dulu", blink: "close" },
  { id: 11, a: 2193, b: 2448, light: "night", place: "mengangguk-padam", blink: "close" },
  { id: 12, a: 2448, b: 2687, light: "golden", place: "pagi-normal", blink: "close" },
  { id: 13, a: 2687, b: 2837, light: "golden", place: "tutup-pintu", blink: "close" },
  { id: 14, a: 2837, b: 3109, light: "golden", place: "bekas-tangan", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8, 13: 8, 14: 8 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: golden only for the three morning flights (F12-F14) */
export const lightAt = (f: number): Light => ((f >= 2448) ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id === 12 || id === 13 || id === 14 ? "golden" : "night");

// ---- camera keys: STATIC ricksclips cameras (lock A1/A2).
//  Every flight is ONE static K keyframe with rate 0: the camera NEVER moves inside a flight
//  (no orbit, no drift, no roll, no push-in). Shot changes happen ONLY via the dissolve between
//  flights. Framing is close-up / medium close-up by default (standing character 50-70% of
//  frame height); the wide is used ONLY for the F1 establishing shot.
//  Layout: dirt road along z (PATH_X 0.5); the GARDU box stands at (0, -6.0), front face
//  z -5.4, door hinged left (x -0.55) opening outward; the electricity pole stands at
//  (2.8, -7.5) with static cables to the gardu roof; the broken cable hangs with its cut
//  end at (0.9, 2.2, -5.9); Jaka approaches along the road from z +1.0 to the door. */
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [2.6, 4.6, 7.5], [-0.4, 0.9, -6], 46, 0, 0))], // v2 HIGH ANGLE dari kabel: gardu+tiang+genangan dari atas, kabel foreground melintang, hujan deras
  2: [key(105, K(105, [0.5, 1.7, 3.5], [0.5, 1.0, -4], 46, 0, 0))], // Jaka walks AWAY down the road toward the gardu (Ep 13 F2 pattern, camera pulled back — v1 had him giant at f200)
  3: [key(344, K(344, [-1.8, 1.6, 0.8], [0.1, 1.0, -4.8], 46, 0, 0))], // v2 side framing: Jaka kiri-tengah di genangan, pagar kawat + gardu neon bg (fix still: Jaka keluar frame)
  4: [key(516, K(516, [0.3, 1.6, -0.4], [-0.04, 1.15, -5.2], 46, 0, 0))], // v2 framing celah pintu offset kanan: Jaka kiri + celah merah kanan (fix still)
  5: [key(773, K(773, [0.0, 1.6, -0.4], [-0.04, 1.15, -5.2], 46, 0, 0))], // Jaka at the door, opening it slowly (same framing as F4 v2 — v1 had NO Jaka in frame)
  6: [key(909, K(909, [-0.5, 1.6, -1.0], [-0.55, 1.2, -5.4], 46, 0, 0))], // reveal v2: two-shot, Jaka left foreground + banaspati in the doorway (v1 had NO Jaka in frame)
  7: [key(1071, K(1071, [0.4, 1.75, -2.6], [0.25, 1.55, -6.0], 46, 0, 0))], // close-up v3: pulled back — v2 was so close the caption covered the eyes and the figure was cut off
  8: [key(1352, K(1352, [-0.6, 1.6, -1.0], [-0.6, 1.2, -5.35], 46, 0, 0))], // two-shot v2: Jaka left + guarding banaspati (v1 had NO Jaka in frame)
  9: [key(1605, K(1605, [0.3, 1.7, -2.2], [-0.3, 1.3, -4.6], 46, 0, 0))], // Jaka close-up realising, banaspati small behind right
  10: [key(1854, K(1854, [0.4, 1.75, -2.6], [0.25, 1.55, -6.0], 46, 0, 0))], // banaspati close-up, backstory beat (same framing as F7 v3, different beat)
  11: [key(2185, K(2185, [-0.45, 1.6, -1.0], [-0.45, 1.2, -5.35], 46, 0, 0))], // two-shot v2: Jaka bows left, banaspati nods then fades (v1 had only a sliver of Jaka at the left edge)
  12: [key(2440, K(2440, [-3.2, 2.4, 8.5], [0.6, 1.6, -6.5], 46, 0, 0))], // v2 wide pagi gardu+tiang+trafo, hujan berhenti, genangan sisa
  13: [key(2678, K(2678, [0.0, 1.6, -0.4], [-0.04, 1.15, -5.2], 46, 0, 0))], // Jaka closing the door (same framing as F4/F5 v2, golden — v1 looked INTO the dark interior, no Jaka)
  14: [key(2831, K(2831, [0.0, 1.45, -4.0], [0.05, 1.35, -5.34], 46, 0, 0))], // close-up v2: closer (1.3 m) — v1 had the small print lost in a flat olive field
};
/** impact kicks: the hook explosion ("Gardu itu meledak", f 100), the pointing reveal
 *  ("menunjuk satu kabel yang putus", f ~1180) */
export const KICKS: [number, number][] = [[100, 0.5], [1310, 0.4]]; // v2: "menunjuk" ~43.68s
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8, wides 0-4 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2837) return { cInf: 12 }; // F14 handprint
  if (f >= 2687) return { cInf: 12 }; // F13 closing
  if (f >= 2448) return { cInf: 0 }; // F12 morning wide
  if (f >= 2193) return { cInf: 12 }; // F11 nod + fade
  if (f >= 1862) return { cInf: 12 }; // F10 backstory
  if (f >= 1613) return { cInf: 12 }; // F9 realisation
  if (f >= 1360) return { cInf: 12 }; // F8 frozen
  if (f >= 1079) return { cInf: 12 }; // F7 pointing
  if (f >= 917) return { cInf: 12 }; // F6 reveal
  if (f >= 782) return { cInf: 12 }; // F5 opening
  if (f >= 524) return { cInf: 12 }; // F4 red glow
  if (f >= 352) return { cInf: 8 }; // F3 moon medium
  if (f >= 113) return { cInf: 12 }; // F2 walk
  return { cInf: 0 }; // F1 wide
};
