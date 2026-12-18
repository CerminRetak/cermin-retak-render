// "Kuntilanak Jembatan Bambu" — Stok 50 Ep 13, kartun 2D Remotion, gaya ricksclips.
// Script + VO baru (~/shorts/stok-ep13-kuntilanak-jembatan-bambu/): 216 kata, VO 97.51 s, vdc_2561 speed 112.
// Flights follow the paragraph boundaries in voice/words.json (P7 "Jaka menahan napas."
// digabung ke F6 — satu beat dengan P6 — supaya tidak ada flight 54 frame).
// Anti-defect by design: NO held props (cangkul disandarkan statis di ujung jembatan,
// TIDAK PERNAH di tangan/bahu Jaka; TIDAK ADA sisir di tangan — kuntilanak menyisir
// dengan gestur jari saja, lock C2); NO beams/flashlights; NO fog cards. Night mood
// comes from LIGHT (moon key + warm house window), never fog. Parit KERING: bidang
// tanah retak gelap (bukan shader air) — sandal jepit mengapung DI ATAS tanah retak
// itu paradoks visual yang harus terbaca jelas. Kuntilanak rig = gaun putih, rambut
// panjang sampai papan, dua mata besar gelap (C15) + tepat 2 lengan (C14, hideArms —
// pola pocong v2 / siluman Ep 10) + kaki menggantung di atas parit (digambar di veil).
// 9:16 NARROW (lesson Ep 10): horizontal half-FOV cuma ~13,4° di fov 46 — semua
// penempatan orang di sisi jalan DIHITUNG yaw-nya terhadap sumbu look, bukan ditebak.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 2967; // 98.9 s @ 30 fps — VO 97.51 s + ekor 1.39 s; kata terakhir VO berakhir 97.51 s
export const D0 = 0; // ground level
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per paragraph, back to back, ids 1..13 ----
// F1 hook: wide roadside at night, the bamboo bridge under a low full moon (0-4.0 s)
// F2 Jaka the farmer walks home late from the fields, along the empty dirt road toward the bridge (4.0-12.6 s)
// F3 the low full moon, its light falling on the weathered bamboo planks (12.6-18.6 s)
// F4 mid-bridge, someone sits: a woman in a white dress, legs dangling over the ditch, long hair down to the planks (18.6-29.0 s)
// F5 she combs her hair with her fingers, very slowly. Srek... Srek... Srek... Then she laughs softly, without turning (29.0-37.5 s)
// F6 Jaka stops. Her heart pounds. She recognises the laugh — from the house next door, before it stood empty. She holds her breath (37.5-48.9 s)
// F7 the woman turns... Under her long hair, two big eyes stare at Jaka. Silent... Waiting... (48.9-56.4 s)
// F8 then she slowly raises one arm, pointing down under the bridge (56.4-62.4 s)
// F9 Jaka dares to look down. Below, floating, is the flip-flop she lost a week ago (62.4-70.1 s)
// F10 but the ditch is dry. No water at all. The sandal floats above cracked earth (70.1-76.6 s)
// F11 Jaka wants to run. But her legs will not move. The woman smiles, then fades slowly, like smoke in the night wind (76.6-85.9 s)
// F12 morning (golden light): the sandal is in front of Jaka's door. Paired... with a sandal she does not know (85.9-92.7 s)
// F13 closing: and beside it, wet footprints leading toward the bridge (92.7-98.9 s)
/** blink profile per flight (C16 — kedip lebih kentara di close-up):
 *  "close" = close-up/medium shot — wajah besar di frame, kedip LEBIH LAMA (7 frame) dan LEBIH
 *  SERING (tiap ~1,2 dtk) supaya terbaca; "wide" = establishing — wajah kecil,
 *  kedip tetap halus seperti dulu (4 frame, tiap ~1,7 dtk). F1 (wide) adalah satu-satunya
 *  wide; semua shot lain close-up per lock A2. */
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 125, light: "night", place: "jembatan-wide", blink: "wide" },
  { id: 2, a: 125, b: 357, light: "night", place: "sari-pulang", blink: "close" },
  { id: 3, a: 357, b: 517, light: "night", place: "bulan-papan", blink: "close" },
  { id: 4, a: 517, b: 824, light: "night", place: "kuntilanak-duduk", blink: "close" },
  { id: 5, a: 824, b: 1064, light: "night", place: "menyisir-tertawa", blink: "close" },
  { id: 6, a: 1064, b: 1410, light: "night", place: "sari-berhenti", blink: "close" },
  { id: 7, a: 1410, b: 1645, light: "night", place: "menoleh-mata-besar", blink: "close" },
  { id: 8, a: 1645, b: 1825, light: "night", place: "menunjuk-bawah", blink: "close" },
  { id: 9, a: 1825, b: 2066, light: "night", place: "sari-menunduk", blink: "close" },
  { id: 10, a: 2066, b: 2274, light: "night", place: "parit-kering", blink: "close" },
  { id: 11, a: 2274, b: 2576, light: "night", place: "ingin-lari-menghilang", blink: "close" },
  { id: 12, a: 2576, b: 2793, light: "golden", place: "pagi-sandal-pintu", blink: "close" },
  { id: 13, a: 2793, b: 2967, light: "golden", place: "jejak-basah", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8, 13: 8 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: golden only for the two morning flights (F12-F13) */
export const lightAt = (f: number): Light => ((f >= 2576) ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id === 12 || id === 13 ? "golden" : "night");

// ---- camera keys: STATIC ricksclips cameras (lock A1/A2).
//  Every flight is ONE static K keyframe with rate 0: the camera NEVER moves inside a flight
//  (no orbit, no drift, no roll, no push-in). Shot changes happen ONLY via the dissolve between
//  flights. Framing is close-up / medium close-up by default (standing character 50-70% of
//  frame height); the wide is used ONLY for the F1 establishing shot.
//  Layout: dirt road along z (PATH_X 0.5); bamboo bridge deck at y 0.6 spanning z -7.5..-4.5,
//  ditch band (dry cracked earth) at y 0.03, z -7..-5; kuntilanak sits at (0.0, -6.0) on the
//  deck edge, legs dangling toward the ditch floor; Jaka's house at (-6.5, -11.5), door facing
//  the road; the sandal floats at (0.2, 0.3, -4.8) just under the bridge's near edge. */
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [4.3, 0.8, 1.7], [-0.5, 1.0, -6], 48, 0, 0))], // v2 WIDE DIAGONAL: jembatan melintang diagonal, parit kering retak foreground, rumpun bambu framing kanan, langit mendung teal-abu (tanpa bulan)
  2: [key(117, K(117, [-1.15, 1.6, 2.2], [0.55, 0.95, -4.5], 46, 0, 0))], // v2 OVER-SHOULDER-ish: tokoh utama seragam merah+topi foreground kiri berjalan menjauh ke jembatan diagonal kanan; jarak 3,2-6,2 m
  3: [key(349, K(349, [2.7, 0.28, -1.9], [-0.75, 0.95, -6], 50, 0, 0))], // v2 LOW ANGLE dari dasar parit: tanah retak foreground bawah, papan lapuk + pagar miring menjulang, Jaka kecil di ramp kiri
  4: [key(509, K(509, [3.2, 0.5, -1.7], [0.0, 0.55, -6], 50, 0, 0))], // v2 low 3/4 dari parit (sightline kaki tetap lewat bukaan samping) // 3/4 view from the RIGHT (x 3.0): the ONLY clean sightline to her dangling legs — they enter through the deck's SIDE opening (ray crosses x 1.25 at z -4.62, PAST the ramp; crosses the slab side below y 0.52). Every FRONTAL camera fails: the ray to the legs pierces the near ramp (v2 lesson — the ramp's 22 deg slope is steeper than any front sightline to an under-deck point, so the ray always crosses the ramp's top surface near z -4.2; the deck slab hides the rest). Moon top-right of frame.
  5: [key(816, K(816, [-0.55, 0.85, -2.9], [0.3, 0.8, -6], 46, 0, 0))], // v2 close-up offset kanan (bukan center): menyisir, bambu background kiri
  6: [key(1056, K(1056, [-1.7, 1.55, -0.4], [0.25, 0.85, -5.6], 46, 0, 0))], // v2 OVER-SHOULDER Jaka foreground kiri, kuntilanak duduk di jembatan background kanan-tengah
  7: [key(1402, K(1402, [0.75, 1.5, -3.1], [-0.25, 0.95, -6], 46, 0, 0))], // v2 close-up offset kiri: menoleh, dua mata besar (C15), pagar diagonal kanan
  8: [key(1637, K(1637, [2.0, 0.35, -2.0], [0.0, 0.55, -6], 46, 0, 0))], // SINGLE shot, LOW worm's-eye (y 0.35) from the right-front: the ONLY clean sightline to the pointing hand — the ray to it (y 0.24) goes UNDER the near ramp (0.085 m clear at z -4.0), while every higher camera grazes the ramp's top face (3 mm) or hides the hand behind the support post / Jaka. Look y 0.55 (not 0.7) so the hand sits at ~48% height, clear of the caption at ~60% (v3c: the hand hid behind "itu mengangkat"). NO Jaka — her reaction is F9.
  9: [key(1817, K(1817, [4.0, 1.6, 2.0], [0.0, 0.6, -5.5], 46, 0, 0))], // REACTION shot from a FAR 3/4 right (v3: the close frontal put Jaka at -14.3 deg — half out of frame — and Jaka + ghost on one axis always overlap from the front). From here Jaka is -10.7 deg left, the kuntilanak +1.5 deg — both faces clear, 2.9 deg gap. The sandal is NOT in this shot (frontal ray pierces the near ramp) — revealed in F10.
  10: [key(2058, K(2058, [1.8, 0.45, -4.2], [0.2, 0.3, -4.8], 46, 0, 0))], // CLOSE low side view (1.6 m from the sandal): the sandal floats over cracked earth, the deck's underside above. v3's high side camera [3.0,1.7,-4.6] pierced the deck top at z -4.76 (only planks); the v3c low side [3.0,0.5,-4.0] reached under the deck but the sandal read as a thin dark edge-on line (flat sole + dark teal on dark ditch). Now: the sandal is bright teal + tilted 50 deg so its top faces this camera, and the ditch band runs past the deck edge (z -7..-3.5) so cracked earth is under it. Ray to the sandal goes under the deck side (y 0.40 < 0.52 at x 1.3) and over the ramp; support post (1.1,-4.8) is +20 deg off-axis, out of frame.
  11: [key(2266, K(2266, [3.5, 1.35, -2.4], [0.2, 0.9, -5.4], 46, 0, 0))], // v2 side diagonal: Jaka membeku sendirian di deck, pagar miring melintang — hantu sudah hilang
  12: [key(2568, K(2568, [-3.4, 1.35, -4.0], [-5.9, 0.75, -8.7], 46, 0, 0))], // v2 pagi pucat offset: Jaka + sandal berpasangan di pintu, pohon pisang framing
  13: [key(2785, K(2785, [-4.5, 1.8, -10.0], [-1.0, 0.2, -6.0], 50, 0, 0))], // morning: camera by the house, looking ALONG the footprint trail toward the bridge — v3's camera [0.8,2.0,-3.0] looked at the bridge, so the deck filled the foreground and the railing crossed Jaka's face; the footprints (trail x -5.5..0.2) were out of frame left. From here the trail runs diagonally across the frame, Jaka stands ON it, bridge in the background right.
};
/** impact kicks: the turn + two big eyes ("dua mata besar menatap Jaka", f 1540), the floating-sandal paradox reveal ("Sandal itu mengapung di atas tanah yang retak", f 2212) */
export const KICKS: [number, number][] = [[1540, 0.5], [2212, 0.4]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8, wides 0-4 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2793) return { cInf: 12 }; // F13 footprints
  if (f >= 2576) return { cInf: 12 }; // F12 morning sandals
  if (f >= 2274) return { cInf: 12 }; // F11 frozen
  if (f >= 2066) return { cInf: 8 }; // F10 ditch medium
  if (f >= 1825) return { cInf: 12 }; // F9 leaning
  if (f >= 1645) return { cInf: 12 }; // F8 pointing
  if (f >= 1410) return { cInf: 12 }; // F7 turn
  if (f >= 1064) return { cInf: 12 }; // F6 Jaka stops
  if (f >= 824) return { cInf: 12 }; // F5 combing
  if (f >= 517) return { cInf: 12 }; // F4 sitting
  if (f >= 357) return { cInf: 8 }; // F3 planks medium
  if (f >= 125) return { cInf: 12 }; // F2 walk
  return { cInf: 0 }; // F1 wide
};
