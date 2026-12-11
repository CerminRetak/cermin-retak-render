// "Orang Bunian Hutan Larangan" — Stok 50 Ep 22, kartun 2D Remotion, gaya ricksclips.
// Script + VO buffer (~/shorts/stok-ep22-orang-bunian-hutan-larangan/): 212 kata, VO 98.62 s, vdc_2561 speed 112.
// Flights follow the paragraph boundaries in words.json (13 paragraf).
// Anti-defect by design: NO held props EXCEPT the old staff (F11/F12 only — coordinator
// decision, preseden sisir emas Ep 16; the staff is drawn IN the character canvas at the
// drawn hand's endpoint — prop "staff" in toon.ts, PROP-ANCHOR RULE), NO beams/flashlights,
// NO fog cards (C1 TANPA kabut tetap berlaku Ep 22 — lihat tracker). Night mood comes from
// LIGHT (moon key + warm windows), never fog cards. The village has NO crowd: one row of
// small houses with warm windows + thin chimney smoke, and the ONLY visible inhabitant is
// the orang bunian. Slamet ages via a STATIC change (SLAMET_TUA: grey hair) + the young
// bamboo becoming an old staff — no morphing, no dialogue, no eating scene.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 3001; // 100.03 s @ 30 fps — VO 98.62 s + tail 1.41 s; kata terakhir VO berakhir 98.62 s
export const D0 = 0; // ground level
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per paragraph, back to back, ids 1..13 ----
// F1 hook: wide hutan bambu + desa bunian di kejauhan, jendela hangat (0-3.4 s)
// F2 Slamet masuk hutan larangan saat senja, mencari bambu muda (3.4-11.7 s)
// F3 jalan pulang hilang, gelap menutup jalan setapak (11.7-19.0 s)
// F4 sosok kecil pucat di antara rumpun bambu, mata besar, melambai (19.0-31.0 s)
// F5 Slamet mengikutinya, bambu terbuka, desa di baliknya (31.0-36.1 s)
// F6 deret rumah kecil, jendela menyala hangat satu per satu, asap dapur (36.1-45.5 s)
// F7 sosok kecil mengangguk — semalam saja, besok diantar pulang (45.5-50.9 s)
// F8 Slamet duduk di beranda rumah paling ujung, tertidur di tikar pandan (50.9-61.2 s)
// F9 PAGI: desa sepi, lampu padam, pintu terbuka semua (61.2-69.4 s)
// F10 PAGI: bambu muda sudah berubah — tongkat tua di samping pintu (69.4-77.1 s)
// F11 PAGI: Slamet memegang tongkat itu, tangannya berkerut, rambut memutih (77.1-84.8 s)
// F12 PAGI: semalam di desa itu sama dengan setahun di rumah (84.8-88.6 s)
// F13 malam: dari balik bambu, sosok kecil itu masih menatapnya, menunggu (88.6-100.0 s)
/** blink profile per flight (C16 — kedip lebih kentara di close-up):
 *  "close" = close-up/medium shot — wajah besar di frame, kedip LEBIH LAMA (7 frame) dan LEBIH
 *  SERING (tiap ~1,2 dtk) supaya terbaca; "wide" = establishing — wajah kecil,
 *  kedip tetap halus seperti dulu (4 frame, tiap ~1,7 dtk). F1 (desa wide) satu-satunya
 *  wide; semua shot lain adalah keluarga close-up per lock A2. */
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 101, light: "night", place: "desa-wide", blink: "wide" },
  { id: 2, a: 101, b: 351, light: "night", place: "masuk-hutan", blink: "close" },
  { id: 3, a: 351, b: 570, light: "night", place: "jalan-hilang", blink: "close" },
  { id: 4, a: 570, b: 930, light: "night", place: "sosok-kecil", blink: "close" },
  { id: 5, a: 930, b: 1084, light: "night", place: "desa-terbuka", blink: "close" },
  { id: 6, a: 1084, b: 1364, light: "night", place: "jendela-menyala", blink: "close" },
  { id: 7, a: 1364, b: 1528, light: "night", place: "mengangguk", blink: "close" },
  { id: 8, a: 1528, b: 1835, light: "night", place: "beranda-tidur", blink: "close" },
  { id: 9, a: 1835, b: 2081, light: "golden", place: "pagi-sepi", blink: "close" },
  { id: 10, a: 2081, b: 2317, light: "golden", place: "tongkat-tua", blink: "close" },
  { id: 11, a: 2317, b: 2545, light: "golden", place: "memegang-tongkat", blink: "close" },
  { id: 12, a: 2545, b: 2659, light: "golden", place: "setahun", blink: "close" },
  { id: 13, a: 2659, b: 3001, light: "night", place: "masih-menatap", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8, 13: 8 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: golden only for the four morning flights (F9-F12) */
export const lightAt = (f: number): Light => (f >= 1835 && f < 2659 ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id >= 9 && id <= 12 ? "golden" : "night");

// ---- camera keys: STATIC ricksclips cameras (lock A1/A2).
//  Every flight is ONE static K keyframe with rate 0: the camera NEVER moves inside a flight
//  (no orbit, no drift, no roll, no push-in). Shot changes happen ONLY via the dissolve between
//  flights. Framing is close-up / medium close-up by default (seated character ~40-55% of frame
//  height, standing character 50-70%); the wide is used ONLY for the F1 establishing shot.
//  Layout: dirt path ends at the village (z -8..-11); end house at (0, -6.8) with veranda +
//  bamboo bench z = -4.3 (seat y 0.30); Slamet sits at x -0.3; bunian stands at (1.2, 0, -4.6)
//  scale 0.72; bamboo clusters flank the path (x +/-4..7) + behind the houses. */
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [6, 2.2, 11], [0.5, 1.8, -7.5], 46, 0, 0))], // v2 (QC f40/f90): v1 too far — houses small, bottom 40% empty grass
  2: [key(101, K(101, [2.6, 1.6, 0.2], [-0.6, 1.1, -3.5], 46, 0, 0))], // v3 (QC batch 2): v2 still read as "house wall" — pull back + widen so the left bamboo cluster enters the frame left of Slamet
  3: [key(351, K(351, [2.5, 1.6, 0.1], [-0.7, 1.15, -3.8], 46, 0, 0))], // v3 (same as F2)
  4: [key(570, K(570, [2.2, 1.8, 0.8], [0.3, 1.2, -4.3], 46, 0, 0))], // v3 (QC batch 2): v2 cut the bunian off at the right edge — the two are 1.9 m apart, too wide for 9:16 at 5 m; v3 brings them together (Slamet -0.2, bunian 0.9) so both fit
  5: [key(930, K(930, [4.0, 1.7, 6], [0, 1.5, -8], 44, 0, 0))], // v2 (QC f980): v1 too far — Slamet ~15% + 35% dead foreground
  6: [key(1084, K(1084, [-3.0, 1.9, -1.0], [-1.0, 1.4, -7.5], 46, 0, 0))], // v2 (QC f1150): v1 aimed at the end house's roof/side — no windows in frame; v2 shoots the left houses (H1+H0 windows light one by one)
  7: [key(1364, K(1364, [2.6, 1.6, -1.2], [1.0, 1.0, -4.6], 42, 0, 0))],
  8: [key(1528, K(1528, [2.3, 1.6, -0.2], [0.5, 1.0, -4.5], 50, 0, 0))], // v3 (QC batch 2): v2 still cut the door + young bamboo (13.8 deg off-axis vs 13.4 half-fov) — v3 widens to fov 50 and looks right so door, bamboo AND Slamet all fit
  9: [key(1835, K(1835, [2.0, 1.9, 0.4], [-0.6, 0.9, -5.0], 46, 0, 0))], // v2 (QC f1900): v1 cut Slamet off at the left edge (12 deg off-axis vs 13.4 half-fov)
  10: [key(2081, K(2081, [2.0, 1.45, -1.5], [1.15, 0.95, -5.35], 42, 0, 0))], // v5 (QC batch 4): v4 (2.9 m, fov 38) STILL cut the knob — the leaning top sits 22° off-axis vs 19° half-fov, and the look x 0.85 missed the staff's mid-line (x 1.24). v5 pulls back to ~4.0 m + recentres the look on the staff mid-line so the WHOLE staff (base to knob, 1.95 m) fits with margin
  11: [key(2317, K(2317, [1.9, 1.55, -0.6], [-0.2, 1.1, -4.2], 42, 0, 0))],
  12: [key(2545, K(2545, [2.4, 1.6, -0.6], [-0.2, 1.1, -4.2], 44, 0, 0))],
  13: [key(2659, K(2659, [0.5, 1.7, -1.0], [2.0, 1.0, -5.2], 42, 0, 0))], // v3 (QC batch 2): v2's sightline ran straight down the foreground culm (2.8,-2.6) — the bunian was a white sliver behind a giant green pole; v3 shoots from the LEFT so the culm is out of frame and the mid-cluster culms frame him instead
};
/** impact kicks: the bunian's big eyes ("besar," f ~690), Slamet's wrinkled hand ("berkerut" f ~2400) */
export const KICKS: [number, number][] = [[690, 0.5], [2400, 0.5]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8, wides 0-4 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2659) return { cInf: 12 }; // F13 closing: the bunian's eyes behind the bamboo
  if (f >= 2545) return { cInf: 12 }; // F12 old Slamet with the staff
  if (f >= 2317) return { cInf: 12 }; // F11 holding the staff
  if (f >= 2081) return { cInf: 12 }; // F10 old-staff close-up
  if (f >= 1835) return { cInf: 8 }; // F9 morning medium
  if (f >= 1528) return { cInf: 12 }; // F8 veranda close-up
  if (f >= 1364) return { cInf: 12 }; // F7 bunian nod close-up
  if (f >= 1084) return { cInf: 8 }; // F6 village medium
  if (f >= 930) return { cInf: 4 }; // F5 village reveal wide-medium
  if (f >= 570) return { cInf: 12 }; // F4 bunian two-shot
  if (f >= 351) return { cInf: 12 }; // F3 Slamet close-up
  if (f >= 101) return { cInf: 12 }; // F2 Slamet in the forest
  return { cInf: 0 }; // F1 wide
};
