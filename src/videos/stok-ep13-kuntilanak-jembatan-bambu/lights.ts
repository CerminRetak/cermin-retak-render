// Light presets per time of day. The sun is CAMERA-RELATIVE and frozen per shot (world.ts update()):
// az = degrees from the shot camera's forward axis (0 = sun straight ahead = backlight, +90 = screen right,
// 180 = behind camera), el = elevation. lit/shade/lift are LINEAR RGB multipliers for shade.ts (may exceed 1).
// Field names follow lighting.md 9.1 exactly (the CHAR and POST agents read them); values are tuned on renders.
type C3 = [number, number, number];
export type LightPreset = {
  az: number; el: number;
  lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number;      // world two-tone (shade.ts)
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3; // character cards (cast.ts)
  blob: C3; actorShadow: boolean;                                                    // contact blobs / card shadows
  top: string; hor: string; skyCurve: C3; fog: string; fogNear: number; fogFar: number; sunDisc: string; // depth.md 6.5
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;         // three lights (unpatched mats only)
  bias: number; normalBias: number;
};
export const LIGHTS: Record<"day" | "golden" | "night", LightPreset> = {
  day: {
    az: 75, el: 48,
    lit: [1.58, 1.5, 1.33], shade: [0.3, 0.29, 0.36], lift: [0.05, 0.06, 0.11], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [1.0, 0.94, 0.92], charShade: 0.86, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.92, 0.90, 0.96],
    blob: [0.62, 0.58, 0.58], actorShadow: false,
    top: "#3e7fd2", hor: "#b8d0ec", skyCurve: [0.0, 0.5, 0.6], fog: "#b8d0ec", fogNear: 25, fogFar: 300, sunDisc: "#000000",
    sunCol: "#fff3e0", sunI: 2.8, sky: "#dcecff", ground: "#b49a78", hemiI: 0.55,
    bias: -0.00025, normalBias: 0.015,
  },
  golden: { // Ep13 v2: pagi pucat abu-teal (bukan penutup senja/oranye template)
    az: 6, el: 14,
    // BLUE-SHADOW FIX (Ep 6 F8 stills f2600): the old shade [0.15, 0.15, 0.3]
    // (blue 2x red) + lift [0.04, 0.06, 0.17] (blue 4.25x red) painted bright
    // BLUE bands on every shaded vertical face + the table's ground shadow in
    // the golden morning — the same defect class as the night "tiga pita biru"
    // fix (Ajayy 2026-12-10 02:02). A shadow must DARKEN in every channel:
    // shade now near-neutral (blue 1.2x red, inside the 1.4x cap) and lift
    // small + near-neutral (blue 1.4x red). Warmth comes from the sun colour
    // (#ffab5e) + warm sky stops, not from a blue lift.
    lit: [1.02, 0.92, 0.78], shade: [0.20, 0.21, 0.23], lift: [0.035, 0.04, 0.045], lambert: 0.35, sideK: 0.82, term: 0.07,
    charTint: [0.98, 0.94, 0.88], charShade: 0.88, charGrad: 0.1, bodyGrad: 0.25, sideTint: [0.88, 0.90, 0.95],
    blob: [0.75, 0.74, 0.9], actorShadow: true,
    top: "#546e76", hor: "#c9c2a8", skyCurve: [0.05, 0.6, 1.0], fog: "#a8b3a4", fogNear: 50, fogFar: 380, sunDisc: "#e8dcc0",
    sunCol: "#e8d9b0", sunI: 3.2, sky: "#b9c4bc", ground: "#5d6658", hemiI: 0.65,
    bias: -0.0006, normalBias: 0.03,
  },
  night: { // Ep13 v2 anti-template: kunci "night" = DINI HARI MENDUNG teal-abu (bukan malam-amber)
    az: 120, el: 38,
    // SHADOW-COLOUR FIX (Ajayy 2026-12-10 02:02, "tiga pita biru diagonal"): the old lift
    // [0.02, 0.03, 0.07] was ADDITIVE and its blue channel (3.5x the red) DOMINATED the
    // dark albedo*shade term, so shadowed ground measured B=67-98 vs lit grass B=17 —
    // the "shadow" was BRIGHTER and bluer than the lit ground. A shadow must DARKEN the
    // ground in every channel: lift is now small and near-neutral (B only 2x R), and
    // shade is near-neutral too ([0.08, 0.09, 0.11] — blue only 1.22x the red, inside
    // the pre-render checklist's 1.4x blue cap; the coordinator's call, 2026-12-10 02:20:
    // tighten the shade, do NOT loosen the threshold), so shadowed ground is ~0.4x lit
    // in R/G and ~0.5x in B.
    lit: [0.62, 0.78, 0.84], shade: [0.17, 0.20, 0.22], lift: [0.02, 0.028, 0.033], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [0.84, 0.93, 0.98], charShade: 0.84, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.82, 0.90, 0.98],
    blob: [0.3, 0.35, 0.5], actorShadow: false,
    top: "#243d47", hor: "#8aa3a8", skyCurve: [0.0, 0.5, 0.6], fog: "#5d7a80", fogNear: 38, fogFar: 420, sunDisc: "#d8e4e2",
    sunCol: "#b9d2d6", sunI: 1.7, sky: "#6d8a91", ground: "#24352c", hemiI: 0.95,
    bias: -0.00025, normalBias: 0.015,
  },
};

/** world-only look per light (sky stops by elevation in degrees, river colours, cloud palette). All colours are
 *  ON-SCREEN targets under the current PBR-Neutral tone map; world.ts pre-inverts the tone map (shade.ts untone). */
export type WorldLook = {
  sky: { c: string[]; e: number[] };                         // 5 stops: c[i] at elevation e[i] (deg), smoothstep between
  water: { near: string; mid: string; far: string; crest: string; trough: string; glint: string; shade: C3 };
  bounce: C3;                                                 // shade.ts uBounce: albedo x bounce on shaded faces turned to the lens
  sat: number;                                                // shade.ts uSat: world albedo saturation (1 = as painted)
  cloud: { lit: string; mid: string; shade: string };
};
export const LOOK: Record<"day" | "golden" | "night", WorldLook> = {
  day: {
    // depth.md 2.2: horizon #9fb6e6 just above the skyline, upper sky #5e93d9 at ~20 deg (grade: frame top #5997e2)
    sky: { c: ["#b8d0ec", "#9cbfea", "#6a9fe0", "#4f8cdb", "#3373cc"], e: [0, 3, 8, 16, 40] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0, 0, 0],
    sat: 1.08,
  },
  golden: {
    // sunset, not dusk: #ffd08a horizon, peach/orange through ~10 deg, warm rose at 20, muted warm mauve only near the top
    // (the golden grade adds ~+11/255 blue to shadows/mids, so these lean warm)
    sky: { c: ["#c9c2a8", "#aeb8a4", "#8fa3a0", "#71898f", "#546e76"], e: [0, 4, 10, 20, 40] },
    water: { near: "#1e3a6e", mid: "#355f96", far: "#d4a48e", crest: "#d9a088", trough: "#16294f", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#d8dcc8", mid: "#aeb8a8", shade: "#7d8f8c" },
    bounce: [0.02, 0.02, 0.01],
    sat: 0.95,
  },
  night: {
    // moonlit sea: deep navy sky, teal horizon glow, dark blue water with pale moonlit crests
    // INTENSE NIGHT (Ajayy 2026-12-10 00:46): sky a full stop deeper, horizon colder —
    // the night must feel menacing, not merely dark blue. NO mist (Kuntilanak defect).
    sky: { c: ["#8aa3a8", "#6d8a91", "#4d6a72", "#38535c", "#243d47"], e: [0, 3, 8, 16, 40] },
    water: { near: "#0e2a44", mid: "#0c2238", far: "#0a1a2e", crest: "#7fb2d9", trough: "#06101e", glint: "#cfe4ff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#9db3b5", mid: "#6d878c", shade: "#465e63" },
    bounce: [0, 0.01, 0.01],
    sat: 0.92,
  },
};
