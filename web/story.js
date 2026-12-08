// Shot plan for "Ayam Tanpa Kepala yang Tetap Hidup" — REV3, timed to voice_v3.mp3 (50.16 s, 30 fps, 1505 frames).
// Intro (new): f0-128. Old shots shifted +129 (old f0 = new f129). Outro (new): f1244-1504.
// Phrase times v3 (s): 0.00-1.12 "Halo guys, balik lagi!" | 1.45-3.88 "Hari ini gue mau ceritain ayam paling gila sedunia." |
// 4.30-6.59 "Ayam ini hidup delapan belas bulan tanpa kepala." | 7.15-9.49 "Tahun 1945, di Fruita, Colorado," |
// 9.79-11.94 "petani Lloyd Olsen mau motong ayam buat makan malam." | 12.31-13.17 "Kapaknya meleset." |
// 13.57-14.28 "Kepalanya putus," | 14.59-16.49 "tapi ayam itu malah bangun dan jalan lagi." |
// 16.95-18.30 "Olsen pikir dia mati besok pagi." | 18.71-20.04 "Besoknya, ayam itu masih hidup." |
// 20.45-22.07 "Seminggu kemudian, dia masih hidup juga," | 22.35-23.16 "malah coba berkokok." |
// 23.70-24.18 "Rahasianya," | 24.49-26.21 "otak ayam itu adanya di belakang kepala." | 26.62-27.97 "Kapak Olsen motong bagian depan," |
// 28.25-31.20 "tapi batang otaknya yang ngatur napas dan makan tetap utuh." | 31.62-33.72 "Jadi badannya tidak tahu kepalanya sudah tidak ada." |
// 34.23-35.28 "Mike, nama ayam itu," | 35.53-37.35 "jadi bintang sirkus, masuk Guinness," | 37.56-40.61 "dan kotanya sampai sekarang bikin festival tiap tahun buat ngerayain dia." |
// 40.94-41.44 "Gila kan?" | 41.79-44.37 "Ayam tanpa kepala tapi tetap hidup delapan belas bulan." |
// 44.88-46.33 "Kalau kalian suka cerita aneh kayak gini," | 46.62-48.60 "tulis di komentar, jangan lupa like dan subscribe," |
// 48.91-50.16 "sampai ketemu di video berikutnya!"
export const FPS = 30, TOTAL = 1505, DECK = 6;
export const SHOTS = [
  { id: 'intro', a: 0, b: 128, light: 'day' },
  { id: 'hook', a: 129, b: 216, light: 'day' },
  { id: 'farm', a: 217, b: 374, light: 'day' },
  { id: 'axe', a: 375, b: 512, light: 'day' },
  { id: 'morning', a: 513, b: 622, light: 'day' },
  { id: 'week', a: 623, b: 722, light: 'day' },
  { id: 'lab', a: 723, b: 859, light: 'day' },
  { id: 'diagram', a: 860, b: 1044, light: 'night' },
  { id: 'festival', a: 1045, b: 1243, light: 'golden' },
  { id: 'outro', a: 1244, b: 1504, light: 'golden' },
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
  night: { az: 200, el: 32, sky: '#8a9ac8', ground: '#3a4258', hemi: 0.9, sun: '#9db8ff', sunI: 1.6, fog: '#2a3a5e', fogNear: 60, fogFar: 760,
    skyTop: '#1c2f5e', skyHor: '#4a5a8a', sat: 1.0, waterDeep: '#2c4a6c', waterShal: '#4a7a9a', glint: '#cfe8ff', vig: 0.3, shadowExt: 18 },
};
export const lightFor = (S, f) => ({ ...LIGHTS[S.light] });

// ---------- cameras ----------
const MIKE = [-1, DECK, 0];
const CAMS = {
  intro: [
    { f: 0, pos: [3.5, 7.6, 4.8], look: [0, 6.8, 0], fov: 40 },
    { f: 128, pos: [3.3, 7.55, 4.6], look: [0, 6.8, 0], fov: 39 },
  ],
  hook: [
    { f: 129, pos: [-1, 7.3, 2.4], look: [-1, 6.6, 0], fov: 30 },
    { f: 216, pos: [-1, 7.25, 2.3], look: [-1, 6.6, 0], fov: 29.5 },
  ],
  farm: [
    { f: 217, pos: [13, 10, 13], look: [-3, 6.5, -0.5], fov: 46 },
    { f: 374, pos: [11.5, 9.6, 12], look: [-3, 6.5, -0.5], fov: 45 },
  ],
  axe: [
    { f: 375, pos: [4.8, 8.1, 5.1], look: [0.1, 6.9, 0.3], fov: 42 },
    { f: 512, pos: [4.6, 8.05, 5.0], look: [0.1, 6.9, 0.3], fov: 41 },
  ],
  morning: [
    { f: 513, pos: [-4.8, 7.7, 4.2], look: [-1, 6.6, 0.3], fov: 38 },
    { f: 622, pos: [-4.6, 7.65, 4.1], look: [-1, 6.6, 0.3], fov: 37 },
  ],
  week: [
    { f: 623, pos: [-5.6, 7.9, 6.6], look: [-1.7, 6.8, 0.4], fov: 42 },
    { f: 722, pos: [-5.4, 7.85, 6.5], look: [-1.7, 6.8, 0.4], fov: 41 },
  ],
  lab: [
    { f: 723, pos: [53.5, 8.6, 7.5], look: [60.8, 7.0, -1.5], fov: 42 },
    { f: 859, pos: [54.5, 8.55, 7.2], look: [60.8, 7.0, -1.5], fov: 41 },
  ],
  diagram: [
    { f: 860, pos: [25.5, 7.8, 4.2], look: [30, 7.6, -1.8], fov: 34 },
    { f: 1044, pos: [26.2, 7.75, 4.0], look: [30, 7.6, -1.8], fov: 33 },
  ],
  festival: [
    { f: 1045, pos: [-46, 10.5, 5], look: [-60, 8.2, -4], fov: 48 },
    { f: 1124, pos: [-48, 10.2, 4.5], look: [-60, 8.3, -4], fov: 46 },
    { f: 1243, pos: [-50, 9.8, 4], look: [-61, 8.4, -4.5], fov: 44, roll: 3 },
  ],
  outro: [
    { f: 1244, pos: [-50, 9.8, 4], look: [-61, 8.4, -4.5], fov: 44 },
    { f: 1504, pos: [-42, 11.5, 9], look: [-60, 8, -4], fov: 48 },
  ],
};
const KICKS = [{ f: 409, a: 0.06 }, { f: 1126, a: 0.05 }];
const FLASHES = [[409, 6, 0.9], [513, 6, 0.85], [623, 6, 0.85], [723, 6, 0.85], [860, 6, 0.85], [1045, 6, 0.85]];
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
  if (S.id === 'axe') c.shadowAt = [0.5, 6, 0];
  if (S.id === 'lab') c.shadowAt = [60, 6, -2];
  if (S.id === 'festival') c.shadowAt = [-60, 6, -3];
  if (S.id === 'outro') c.shadowAt = [-60, 6, -3];
  return c;
};

// ---------- lens ----------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const S = shotAt(f), C = camAt(f);
  switch (S.id) {
    case 'intro': return { focus: dist(C.pos, [0, 6.8, 0]), cinf: 10 };
    case 'hook': return { focus: dist(C.pos, [-1, 6.6, 0]), cinf: 12 };
    case 'farm': return { focus: 25, cinf: 0 };
    case 'axe': return { focus: dist(C.pos, [0.2, 6.9, 0.3]), cinf: 6 };
    case 'morning': return { focus: dist(C.pos, [-0.5, 6.7, 0]), cinf: 11 };
    case 'week': return { focus: dist(C.pos, [-0.8, 6.9, 0]), cinf: 10 };
    case 'lab': return { focus: dist(C.pos, [60, 7, -2]), cinf: 9 };
    case 'diagram': return { focus: dist(C.pos, [30, 7.8, -2]), cinf: 8 };
    case 'festival': return { focus: dist(C.pos, [-60, 8.2, -4]), cinf: lerp(0, 8, smooth(ramp(f, 1124, 1243))) };
    case 'outro': return { focus: dist(C.pos, [-60, 8.2, -4]), cinf: 4 };
  }
  return { focus: 10, cinf: 0 };
};

// ---------- world state ----------
export const worldAt = (f) => ({});

// ---------- actors (2D cards) ----------
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const R = (T, who, o, pos, extra = {}) => ({ key: who + JSON.stringify(o), draw: (p) => T.romanFront(p, who, o), x: pos[0], y: pos[1], z: pos[2], ...extra });
const C = (T, o, pos, extra = {}) => ({ key: 'mike' + JSON.stringify(o), draw: (p) => T.chickenFront(p, o), x: pos[0], y: pos[1], z: pos[2], s: 0.7, ...extra });
const CB = (T, o, pos, extra = {}) => ({ key: 'mikeBack' + JSON.stringify(o), draw: (p) => T.chickenBack(p, o), x: pos[0], y: pos[1], z: pos[2], s: 0.7, ...extra });
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
const idle = (f, seed = 1) => ({ bob: 0.006 * Math.sin((f + seed * 11) * 0.11), tilt: 1.2 * Math.sin((f + seed * 7) * 0.05), headTilt: 1.5 * Math.sin((f + seed * 5) * 0.037 + 1) });

export const actorsAt = (f, T) => {
  const S = shotAt(f), out = [];
  const tint = S.light === 'golden' ? '#ffe2c8' : S.light === 'night' ? '#c8d4f2' : '#ffffff';
  const lloyd = (o, pos, extra = {}) => out.push(R(T, 'farmer', { seed: 5, blink: blinkAt(f, 5), ...idle(f, 5), ...o }, pos, { tint, ...extra }));
  const mike = (o, pos, extra = {}) => out.push(C(T, { seed: 7, ...o }, pos, { ...extra }));
  const mikeB = (o, pos, extra = {}) => out.push(CB(T, { seed: 7, ...o }, pos, { ...extra }));
  const crowd = () => {
    out.push(R(T, 'civA', { seed: 61, L: 'wave', R: 'belly', expr: 'grin', facing: -1, blink: blinkAt(f, 61), ...idle(f, 61) }, [-58, DECK, 1.5], { tint }));
    out.push(R(T, 'civB', { seed: 62, L: 'up', R: 'hang', expr: 'laugh', facing: 1, blink: blinkAt(f, 62), ...idle(f, 62) }, [-60.5, DECK, 2.2], { tint }));
    out.push(R(T, 'civC', { seed: 63, L: 'belly', R: 'wave', expr: 'grin', facing: -1, blink: blinkAt(f, 63), ...idle(f, 63) }, [-63, DECK, 1.8], { tint }));
    out.push(R(T, 'workA', { seed: 64, L: 'wave', R: 'hang', expr: 'grin', facing: 1, blink: blinkAt(f, 64), ...idle(f, 64) }, [-56, DECK, 0.5], { tint }));
    out.push(R(T, 'workB', { seed: 65, L: 'up', R: 'up', expr: 'grin', facing: -1, blink: blinkAt(f, 65), ...idle(f, 65) }, [-65, DECK, 2.8], { tint }));
  };
  switch (S.id) {
    case 'intro': {
      // Narrator greeting: Lloyd waves at the viewer, Mike pecks in the barnyard foreground
      lloyd({ R: 'wave', L: 'hang', expr: 'grin', wv: q(Math.sin(f * 0.5), 1) }, [1.0, DECK, 0.6]);
      mike({ pose: 'peck', bob: q(0.5 + 0.5 * Math.sin(f * 0.45), 2) }, [-0.8, DECK, 0]);
      break;
    }
    case 'hook': {
      // Mike pecks at grain: rhythmic bob
      mike({ pose: 'peck', bob: q(0.5 + 0.5 * Math.sin(f * 0.45), 2) }, [-1, DECK, 0], { s: 0.8 });
      break;
    }
    case 'farm': {
      // Mike walks left across the yard; Lloyd walks in from the right with the axe at his side
      const mx = -4 + (f - 217) * 0.019;
      mike({ pose: 'walk', step: q(((f - 217) * 0.03) % 1, 2) }, [mx, DECK, 0.5]);
      const lx = 6 - (f - 217) * 0.024;
      lloyd({ R: 'hang', L: 'hang', expr: 'neutral', step: q(((f - 217) * 0.03) % 1, 2) }, [lx, DECK, 1.5]);
      break;
    }
    case 'axe': {
      // Lloyd raises the axe (up), swings down at 401-411, then stares in shock.
      // The axe flashes white at the cut (f 409-414, handled by camAt flash).
      const cut = f >= 409;
      const rPose = f < 397 ? 'up' : f < 413 ? 'point' : 'hang';
      const rTilt = f < 397 ? -6 : f < 413 ? 8 : 0;
      lloyd({ R: rPose, L: 'hang', expr: cut ? 'shock' : 'stern', headTilt: rTilt, tilt: q(rTilt * 0.4, 1) }, [1.0, DECK, 0.6]);
      // Mike: pecking before the cut, standing headless FROM BEHIND after (tail fan, no face)
      if (!cut) mike({ pose: 'peck', bob: q(0.5 + 0.5 * Math.sin(f * 0.45), 2) }, [-0.8, DECK, 0]);
      else mikeB({ pose: 'stand', tilt: q(2 * Math.sin(f * 0.1), 1) }, [-0.8, DECK, 0]);
      break;
    }
    case 'morning': {
      // Next morning: Lloyd leans over Mike with the dish; Mike alive, pecking at grain
      lloyd({ R: 'reach', L: 'hang', expr: 'smile', headTilt: 8, tilt: 5 }, [-2.2, DECK, 1.2]);
      mike({ pose: 'peck', bob: q(0.5 + 0.5 * Math.sin(f * 0.4), 2) }, [-0.5, DECK, 0]);
      break;
    }
    case 'week': {
      // A week later: Mike rears up, wings out, trying to crow; Lloyd amazed, hands on cheeks
      // (palms drawn on the face, Lloyd slightly larger + closer so the pose reads)
      mike({ pose: 'crow', bob: q(0.3 + 0.3 * Math.sin(f * 0.5), 2) }, [-0.8, DECK, 0]);
      lloyd({ R: 'cheek', L: 'cheek', expr: 'shock', headTilt: -6 }, [-2.6, DECK, 1.4], { s: 1.12 });
      break;
    }
    case 'lab': {
      // Two scientists lean over the table; one points at the jar; Mike stands on the table
      out.push(R(T, 'sciA', { seed: 51, L: 'point', R: 'hang', expr: 'neutral', blink: blinkAt(f, 51), ...idle(f, 51) }, [58.2, DECK, 0.6], { tint }));
      out.push(R(T, 'sciB', { seed: 52, L: 'temple', R: 'hang', expr: 'neutral', blink: blinkAt(f, 52), ...idle(f, 52) }, [62.5, DECK, -0.5], { tint }));
      mike({ pose: 'stand' }, [60.9, DECK + 1.12, -1.6], { s: 0.75 });
      break;
    }
    case 'diagram': {
      // Big chalkboard card + scientist pointing at the brain stem; highlight grows 867-954
      const cut = q(ramp(f, 867, 954), 2);
      out.push({ key: 'board' + cut, draw: (p) => T.diagramBoard(p, { cut }), x: 30.5, y: DECK, z: -2, s: 1.5, tint });
      out.push(R(T, 'sciA', { seed: 51, L: 'hang', R: 'point', expr: 'neutral', blink: blinkAt(f, 51), ...idle(f, 51) }, [29.2, DECK, -1.2], { tint }));
      break;
    }
    case 'festival': {
      // Crowd in front of the stage, Mike on stage in front of the MIKE banner; Lloyd waves FROM THE STAGE DECK
      // (rev3 fix: Lloyd stands ON the deck at DECK+1 so his whole body shows above the stage front)
      mike({ pose: f > 1124 ? 'crow' : 'stand' }, [-61, DECK + 1, -3.5], { s: 0.95 });
      lloyd({ R: 'wave', L: 'hang', expr: 'grin', wv: q(Math.sin(f * 0.5), 1) }, [-59, DECK + 1, -3]);
      crowd();
      break;
    }
    case 'outro': {
      // Goodbye: Mike + Lloyd on the stage deck waving, crowd cheering, confetti falling, slow pull-back
      mike({ pose: 'stand' }, [-61, DECK + 1, -3.5], { s: 0.95 });
      lloyd({ R: 'wave', L: 'hang', expr: 'grin', wv: q(Math.sin(f * 0.5), 1) }, [-59, DECK + 1, -3]);
      crowd();
      break;
    }
  }
  return out;
};

// ---------- 2D effects ----------
const FX = (key, draw, pos, s, extra = {}) => ({ key, draw, x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 5, ...extra });
export const fxAt = (f, T) => {
  const S = shotAt(f), out = [];
  if (S.id === 'hook' && f % 20 < 10) { // peck dust puffs at Mike's feet
    const t = q((f % 20) / 10, 2);
    out.push(FX('peck' + t, (p) => { p.g.translate(150, 700); p.g.scale(1.1, 1.1); T.fxPuff(p, t); }, [-0.7, DECK, 0.3], 0.35));
  }
  if (S.id === 'axe' && f >= 411 && f < 426) { // dust puff where the cut landed
    const t = q((f - 411) / 15, 2);
    out.push(FX('cut' + t, (p) => { p.g.translate(150, 700); p.g.scale(1.1, 1.1); T.fxPuff(p, t); }, [-0.5, DECK, 0.3], 0.6));
  }
  if (S.id === 'week' && f >= 668 && f < 696) { // crow attempt: sound rings from the neck stump (rev4: starts 3f before "malah coba berkokok" f671, was 683)
    const t = q((f - 668) / 28, 2);
    out.push(FX('crow' + t, (p) => T.fxRing(p, t), [-0.8, DECK + 1.1, 0.3], 0.5));
  }
  if (S.id === 'festival' && f >= 1124) { // paper confetti falling over the stage (rev4: starts 3f before phrase 20 f1127, was 1179)
    for (let i = 0; i < 3; i++) {
      const t = q(((f - 1124 + i * 9) % 30) / 30, 2);
      out.push(FX('conf' + i + t, (p) => T.fxConfetti(p, t, i), [-62 + (i - 1) * 3, DECK + 1.5, -4], 0.8));
    }
  }
  if (S.id === 'outro') { // paper confetti keeps falling over the stage through the goodbye
    for (let i = 0; i < 3; i++) {
      const t = q(((f - 1244 + i * 9) % 30) / 30, 2);
      out.push(FX('oconf' + i + t, (p) => T.fxConfetti(p, t, i), [-62 + (i - 1) * 3, DECK + 1.5, -4], 0.8));
    }
  }
  return out;
};
