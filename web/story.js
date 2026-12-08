// Shot plan for "Kapal Hantu Flying Dutchman" — timed to voice.mp3 (44.47 s, 30 fps, 1334 frames).
// Phrase times (s): 0.00-0.35 "Halo," | 0.49-1.78 "selamat datang di cerita kali ini." |
// 2.32-5.80 "Pernah dengar kapal hantu yang berlayar ratusan tahun tapi tidak pernah bisa berlabuh?" | 6.27-6.78 "Ini kisahnya." |
// 7.49-8.32 "Abad ke-17," | 8.49-12.18 "Kapten Vanderdecken membawa kapalnya pulang ke Amsterdam melewati Tanjung Harapan." |
// 12.73-14.84 "Badai besar datang, awaknya minta putar balik." | 15.28-16.37 "Tapi sang kapten bersumpah," |
// 16.70-19.85 "dia akan melewati tanjung itu meski harus berlayar sampai hari kiamat." | 20.44-21.23 "Sumpah itu didengar." |
// 21.69-23.29 "Sejak hari itu kapalnya terkutuk," | 23.58-25.71 "berlayar selamanya tanpa pernah bisa berlabuh." |
// 26.31-28.22 "Pelaut yang melihatnya percaya itu pertanda buruk." | 28.73-32.38 "Katanya, awaknya kadang mencoba mengirim surat untuk orang-orang yang sudah lama meninggal." |
// 33.01-36.32 "Ilmuwan bilang itu cuma fatamorgana, pantulan cahaya di atas laut." | 36.82-37.58 "Tapi sampai hari ini," |
// 37.90-39.52 "pelaut tetap merinding mendengar namanya." | 40.11-41.73 "Kalau kalian tahu cerita kapal hantu lain," |
// 41.95-42.55 "tulis di komentar." | 43.04-44.35 "Sampai jumpa di cerita berikutnya!"
export const FPS = 30, TOTAL = 1334, DECK = 6;
export const SHOTS = [
  { id: 's0', a: 0, b: 223, light: 'day' },
  { id: 's1', a: 224, b: 381, light: 'day' },
  { id: 's2', a: 382, b: 457, light: 'storm' },
  { id: 's3', a: 458, b: 612, light: 'storm' },
  { id: 's4', a: 613, b: 788, light: 'night' },
  { id: 's5', a: 789, b: 860, light: 'night' },
  { id: 's6', a: 861, b: 989, light: 'night' },
  { id: 's7', a: 990, b: 1103, light: 'day' },
  { id: 's8', a: 1104, b: 1333, light: 'golden' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));

// ---------- lights ----------
export const LIGHTS = {
  day: { az: 140, el: 46, sky: '#c4d6f2', ground: '#8a8262', hemi: 1.15, sun: '#fff1dc', sunI: 2.5, fog: '#cadcf0', fogNear: 70, fogFar: 900,
    skyTop: '#3f80d4', skyHor: '#c3daf2', sat: 1.1, waterDeep: '#2c6c8c', waterShal: '#5aaec4', glint: '#effaff', vig: 0.2, shadowExt: 18 },
  golden: { az: 8, el: 9, sky: '#9a90c8', ground: '#6a4c40', hemi: 1.0, sun: '#ffb46c', sunI: 2.9, fog: '#f0b88c', fogNear: 60, fogFar: 760,
    skyTop: '#6f6eb0', skyHor: '#ffc27e', sunDisc: '#fff0c8', sunSize: 0.0035, sat: 1.12, gain: '#fff2e2', waterDeep: '#3d5a86', waterShal: '#d99a6e',
    glint: '#ffe2a8', vig: 0.26, shadowExt: 18 },
  storm: { az: 200, el: 30, sky: '#5a6a80', ground: '#3a4048', hemi: 1.25, sun: '#b8c8e0', sunI: 2.1, fog: '#5a6a80', fogNear: 60, fogFar: 600,
    skyTop: '#3a4a68', skyHor: '#7a8aa2', sat: 0.95, waterDeep: '#24485a', waterShal: '#4a7a8a', glint: '#d8ecf2', vig: 0.3, shadowExt: 18 },
  night: { az: 220, el: 25, sky: '#7a8ab8', ground: '#2a3040', hemi: 1.05, sun: '#9db8e8', sunI: 1.7, fog: '#16283a', fogNear: 35, fogFar: 420,
    skyTop: '#0e1e38', skyHor: '#2a4a68', sat: 1.0, waterDeep: '#0e2a38', waterShal: '#1e4a58', glint: '#a8e8d8', vig: 0.32, shadowExt: 18 },
};
export const lightFor = (S, f) => {
  // S8a (shivering sailor) is night; S8b (narrator goodbye) is golden — switch at the f1203 flash
  if (S.id === 's8' && f < 1203) return { ...LIGHTS.night };
  return { ...LIGHTS[S.light] };
};

// ---------- cameras ----------
// keys: { f, pos, look, fov, roll }. Smootherstep glides between keys; every hold creeps.
// S8 has a hard cut at f1203 (two keys 1 frame apart) covered by the 6-frame flash.
const CAMS = {
  s0: [
    { f: 0, pos: [2.6, 7.8, 4.5], look: [0.2, 6.85, 0.2], fov: 34 },
    { f: 223, pos: [2.4, 7.75, 4.3], look: [0.2, 6.85, 0.2], fov: 33 },
  ],
  s1: [
    { f: 224, pos: [-18, 11, 16], look: [8, 6.5, -6], fov: 46 },
    { f: 381, pos: [-17, 10.5, 15], look: [8, 6.5, -6], fov: 45 },
  ],
  s2: [
    { f: 382, pos: [5.5, 8.2, 5.5], look: [0.5, 7, 0.3], fov: 40 },
    { f: 457, pos: [5.2, 8.1, 5.2], look: [0.5, 7, 0.3], fov: 39 },
  ],
  s3: [
    { f: 458, pos: [0.6, 7.45, 3.2], look: [-2.0, 7.0, 0.2], fov: 32 },
    { f: 612, pos: [0.4, 7.4, 3.0], look: [-2.0, 7.0, 0.2], fov: 31 },
  ],
  s4: [
    { f: 613, pos: [-14, 9, 6], look: [-32, 8, -16], fov: 46 },
    { f: 788, pos: [-22, 8.6, 1], look: [-33, 7.8, -18], fov: 42 },
  ],
  s5: [
    { f: 789, pos: [12, 7.6, 6], look: [5.5, 6.9, 0.8], fov: 42 },
    { f: 860, pos: [11.8, 7.55, 5.8], look: [5.5, 6.9, 0.8], fov: 41 },
  ],
  s6: [
    { f: 861, pos: [-27, 8.4, 0], look: [-33.5, 7.5, -18], fov: 40 },
    { f: 989, pos: [-27.5, 8.3, -0.5], look: [-33.5, 7.5, -18], fov: 39 },
  ],
  s7: [
    { f: 990, pos: [4.5, 7.8, 7.5], look: [0.6, 7.2, -0.15], fov: 46 },
    { f: 1103, pos: [4.3, 7.75, 7.3], look: [0.6, 7.2, -0.15], fov: 45 },
  ],
  s8: [
    { f: 1104, pos: [8.6, 7.5, 3.8], look: [5.5, 6.9, 0.3], fov: 36 },
    { f: 1202, pos: [8.5, 7.45, 3.7], look: [5.5, 6.9, 0.3], fov: 35 },
    { f: 1203, pos: [2.6, 7.6, 4.4], look: [0, 6.9, 0.2], fov: 34 },
    { f: 1268, pos: [5.5, 8.5, 6.5], look: [0, 6.9, 0], fov: 36 },
    { f: 1333, pos: [19, 12.5, 17], look: [0, 6.8, 0], fov: 49 },
  ],
};
const KICKS = [{ f: 501, a: 0.05 }, { f: 613, a: 0.04 }, { f: 1203, a: 0.03 }];
const FLASHES = [
  [224, 6, 0.85], [382, 6, 0.85], [458, 6, 0.85], [501, 6, 0.95], [420, 4, 0.6],
  [613, 6, 0.85], [789, 6, 0.85], [861, 6, 0.85], [990, 6, 0.85], [1104, 6, 0.85], [1203, 6, 0.9],
];
export const camAt = (f) => {
  const S = shotAt(f), K = CAMS[S.id];
  let c;
  if (f <= K[0].f) c = { ...K[0] };
  else if (f >= K[K.length - 1].f) c = { ...K[K.length - 1] };
  else for (let i = 0; i < K.length - 1; i++) if (f >= K[i].f && f <= K[i + 1].f) {
    const t = smooth((f - K[i].f) / (K[i + 1].f - K[i].f)), a = K[i], b = K[i + 1];
    c = { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: lerp(a.roll || 0, b.roll || 0, t) };
  }
  for (const k of KICKS) { const d = f - k.f; if (d >= 0 && d < 7) { const s = (d % 2 ? -1 : 1) * k.a * (1 - d / 7); c.look = [c.look[0], c.look[1] + s * 3, c.look[2] + s * 2]; c.roll = (c.roll || 0) + s * 20; } }
  c.flash = 0;
  for (const [a, n, v] of FLASHES) if (f >= a && f < a + n) c.flash = (1 - (f - a) / n) * v;
  if (S.id === 's0' || S.id === 's3' || S.id === 's5' || S.id === 's7') c.shadowAt = [0, 6, 0];
  if (S.id === 's4' || S.id === 's6') c.shadowAt = [-34, 6, -18];
  return c;
};

// ---------- lens ----------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const S = shotAt(f), C = camAt(f);
  switch (S.id) {
    case 's0': return { focus: dist(C.pos, [0.2, 6.85, 0.2]), cinf: 10 };
    case 's1': return { focus: 30, cinf: 0 };
    case 's2': return { focus: dist(C.pos, [1.5, 7, 0.5]), cinf: 6 };
    case 's3': return { focus: dist(C.pos, [-2.0, 7.0, 0.2]), cinf: 12 };
    case 's4': return { focus: dist(C.pos, [-33, 8, -17]), cinf: 4 };
    case 's5': return { focus: dist(C.pos, [5.5, 6.9, 0.8]), cinf: 10 };
    case 's6': return { focus: dist(C.pos, [-31, 8.5, -13]), cinf: 6 };
    case 's7': return { focus: dist(C.pos, [1.8, 7.3, -1.2]), cinf: 8 };
    case 's8': return f < 1203
      ? { focus: dist(C.pos, [5.5, 6.9, 0.3]), cinf: 10 }
      : { focus: dist(C.pos, [0, 6.9, 0.2]), cinf: lerp(10, 0, smooth(ramp(f, 1203, 1300))) };
  }
  return { focus: 10, cinf: 0 };
};

// ---------- world state ----------
export const worldAt = (f) => {
  // storm ramps in with S2, holds through the oath (S3), dies out as the ghost appears
  const storm = f < 382 ? 0 : f < 410 ? (f - 382) / 28 : f <= 612 ? 1 : f < 660 ? 1 - (f - 612) / 48 : 0;
  // the ghost ship drifts slowly through the fog from the moment it appears
  const ghostX = -34 + Math.max(0, f - 613) * 0.004;
  return { storm, ghostX, helmet: null };
};

// ---------- actors (2D cards) ----------
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const R = (T, who, o, pos, extra = {}) => ({ key: who + JSON.stringify(o), draw: (p) => T.romanFront(p, who, o), x: pos[0], y: pos[1], z: pos[2], ...extra });
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
const idle = (f, seed = 1) => ({ bob: 0.006 * Math.sin((f + seed * 11) * 0.11), tilt: 1.2 * Math.sin((f + seed * 7) * 0.05), headTilt: 1.5 * Math.sin((f + seed * 5) * 0.037 + 1) });
const GHOST_TINT = '#bfe8d8';

export const actorsAt = (f, T) => {
  const S = shotAt(f), out = [];
  const tint = S.light === 'golden' ? '#ffe2c8' : S.light === 'night' ? '#c8d4f2' : '#ffffff';
  const sailor = (o, pos, extra = {}) => out.push(R(T, 'sailor', { seed: 5, blink: blinkAt(f, 5), ...idle(f, 5), ...o }, pos, { tint, ...extra }));
  const captain = (o, pos, extra = {}) => out.push(R(T, 'captain', { seed: 3, blink: blinkAt(f, 3), ...idle(f, 3), ...o }, pos, { tint, ...extra }));
  const crew = (who, seed, o, pos, extra = {}) => out.push(R(T, who, { seed, blink: blinkAt(f, seed), ...idle(f, seed), ...o }, pos, { tint, ...extra }));
  const ghost = (who, seed, o, pos, extra = {}) => out.push(R(T, who, { seed, blink: blinkAt(f, seed), ...idle(f, seed), ...o }, pos, { tint: GHOST_TINT, ...extra }));
  switch (S.id) {
    case 's0': {
      // Narrator greets the viewer: wave, then points out to sea, then hand to chest for "Ini kisahnya"
      if (f < 60) sailor({ R: 'wave', L: 'hang', expr: 'grin', wv: q(Math.sin(f * 0.5), 1) }, [0, DECK, 0.4]);
      else if (f < 188) sailor({ R: 'point', L: 'hang', expr: 'smile', headTilt: 3 }, [0, DECK, 0.4]);
      else sailor({ R: 'hang', L: 'belly', expr: 'smile', headTilt: 4 }, [0, DECK, 0.4]);
      break;
    }
    case 's1': {
      // Wide of the Dutch ship sailing for the Cape: two crew on deck for scale
      crew('crewA', 11, { R: 'hang', L: 'hang', expr: 'neutral' }, [2, DECK, 0.5]);
      crew('crewB', 12, { R: 'point', L: 'hang', expr: 'neutral' }, [-2, DECK, -0.5]);
      break;
    }
    case 's2': {
      // Storm: crew cling on, ship heels under them
      const heel = q(4 * Math.sin(f * 0.15), 1);
      crew('crewA', 11, { R: 'up', L: 'hang', expr: 'shock', tilt: heel }, [2.2, DECK, 0.8]);
      crew('crewB', 12, { R: 'hang', L: 'belly', expr: 'nervous', tilt: -heel }, [-1.5, DECK, -0.8]);
      break;
    }
    case 's3': {
      // The oath: captain at the wheel raises his arm (f458-500), then points at the Cape (f501-596, flash at 501)
      const oath = f >= 501;
      captain({ R: oath ? 'point' : 'up', L: 'hang', expr: 'stern', headTilt: oath ? 6 : -4, tilt: oath ? 3 : 0 }, [-2.0, DECK, 0.3], { s: 0.95 });
      crew('crewA', 11, { R: 'cheek', L: 'cheek', expr: 'shock' }, [-2.4, DECK, -1.0]);
      crew('crewB', 12, { R: 'hang', L: 'hang', expr: 'shock' }, [-2.2, DECK, 0.8], { s: 0.95 });
      break;
    }
    case 's4': {
      // The cursed ship in the fog: pale ghost crew on its deck (spiral/dazed eyes, ghost tint)
      ghost('ghostA', 21, { R: 'hang', L: 'hang', expr: 'dazed' }, [-36, DECK, -19], { s: 1.1 });
      ghost('ghostB', 22, { R: 'reach', L: 'hang', expr: 'dazed' }, [-31.5, DECK, -21], { s: 1.1 });
      break;
    }
    case 's5': {
      // A sailor on the hero ship's bow spots the ghost ship far off — hands to his face in fear
      sailor({ R: 'cheek', L: 'cheek', expr: 'shock', headTilt: -4 }, [5.5, DECK, 0.8], { s: 0.9 });
      break;
    }
    case 's6': {
      // Ghost crew reach out; the letter (fxAt) drifts from their ship toward the viewer
      ghost('ghostA', 21, { R: 'reach', L: 'hang', expr: 'dazed' }, [-33, DECK, -19.5], { s: 1.1 });
      ghost('ghostB', 22, { R: 'point', L: 'hang', expr: 'dazed' }, [-35.5, DECK, -20.5], { s: 1.1 });
      break;
    }
    case 's7': {
      // The mirage diagram: board card + narrator pointing at it; highlight grows f990-1090
      const cut = q(ramp(f, 990, 1090), 2);
      out.push({ key: 'mirage' + cut, draw: (p) => T.mirageBoard(p, { cut }), x: 1.8, y: DECK, z: -1.2, s: 1.3, tint });
      sailor({ R: 'point', L: 'hang', expr: 'smile', headTilt: 3 }, [-0.6, DECK, 0.9]);
      break;
    }
    case 's8': {
      if (f < 1203) {
        // Shivering sailor: nervous face + fast alternating tilt (the shiver)
        const shiv = f % 2 ? 2 : -2;
        sailor({ R: 'cross', L: 'cross', expr: 'nervous', tilt: shiv, headTilt: shiv }, [5.5, DECK, 0.5], { s: 0.95, tint: '#c8d4f2' });
      } else {
        // Goodbye: narrator + crew wave on deck as the camera pulls back to the wide
        sailor({ R: 'wave', L: 'hang', expr: 'grin', wv: q(Math.sin(f * 0.5), 1) }, [0, DECK, 0.4]);
        crew('crewA', 11, { R: 'wave', L: 'hang', expr: 'grin', wv: q(Math.sin(f * 0.5 + 1), 1) }, [-2.5, DECK, 0.8]);
        crew('crewB', 12, { R: 'hang', L: 'wave', expr: 'grin', wv: q(Math.sin(f * 0.5 + 2), 1) }, [2.5, DECK, -0.6]);
      }
      break;
    }
  }
  return out;
};

// ---------- 2D effects ----------
const FX = (key, draw, pos, s, extra = {}) => ({ key, draw, x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 5, ...extra });
export const fxAt = (f, T) => {
  const S = shotAt(f), out = [];
  if (S.id === 's1') { // foam at the stern waterline as the ship sails
    const t = q(((f - 224) % 24) / 24, 2);
    out.push(FX('wake' + t, (p) => T.fxDust(p, t, '#eef6f8'), [-7.8, -2.0, 0.5], 2));
  }
  if (S.id === 's2' || S.id === 's3') { // slanted rain panels between camera and ship
    for (let i = 0; i < 5; i++) {
      const t = q(((f + i * 7) % 18) / 18, 2);
      out.push(FX('rain' + i + t, (p) => T.fxRain(p, t, i), [-2 + i * 2.5, 6.5, -1 + (i % 2) * 2], 2.2));
    }
  }
  if (S.id === 's3' && f >= 420 && f < 424) { // small lightning mid-storm
    const t = q((f - 420) / 4, 2);
    out.push(FX('boltA' + t, (p) => T.fxBolt(p, t), [2, 11, -8], 3));
  }
  if (S.id === 's3' && f >= 501 && f < 507) { // the oath lightning: bolt above the captain as he swears
    const t = q((f - 501) / 6, 2);
    out.push(FX('boltB' + t, (p) => T.fxBolt(p, t), [-6, 11, -8], 3));
  }
  if (S.id === 's4') { // fog banks drifting around the ghost ship
    for (let i = 0; i < 2; i++) {
      const t = q(((f + i * 13) % 40) / 40, 2);
      out.push(FX('mist' + i + t, (p) => T.fxDust(p, t, '#a8c8c0'), [-30 - i * 8, -1.5, -12 - i * 10], 1.0));
    }
  }
  if (S.id === 's6') { // the ghost letter drifts from the ghost ship toward the viewer
    const t = q((f - 861) / 110, 2);
    const x = lerp(-31, -28, t), y = lerp(8.5, 9.5, t), z = lerp(-12, -6, t);
    out.push(FX('letter' + t, (p) => T.fxLetter(p), [x, y, z], 1.0, { roll: q(Math.sin(f * 0.08) * 0.15, 2) }));
    const mt = q(((f + 9) % 40) / 40, 2);
    out.push(FX('mist6' + mt, (p) => T.fxDust(p, mt, '#a8c8c0'), [-31, -1.5, -14], 1.0));
  }
  return out;
};
