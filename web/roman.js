FACE.snore = { eye: ["dash", "dash"], brow: [0, -1], mouth: "o" };
FACE.stubborn = { eye: ["lid", "lid"], brow: [4, -3], mouth: "frown" };
FACE.squint = { eye: ["slit", "slit"], brow: [3, -2], mouth: "dash" };

// ---------------- Roman-era cast (our own designs), built on the Pen / blob / face helpers above ----------------
const STEEL = "#aeb6bf", BRASS = "#d9a845", LEATHER = "#7a4a2a";
export const OUTFITS = {
  legion: { tunic: "#b8322f", cape: "#8f2228", skin: SKIN, helmet: true, armor: true, spear: true, shield: true },
  old: { tunic: "#9c4a3c", cape: "#6e3330", skin: "#f3d6bb", helmet: "old", armor: true, spear: true, shield: false, beard: "#f4f1ea", brows: "#f4f1ea" },
  toga: { tunic: "#f1ead8", skin: "#f5c9a0", toga: "#6b3c8f", hair: "#3b2a20", stout: true },
  civA: { tunic: "#4f7fb8", skin: "#f5c9a0", hair: "#5a3b2a" },
  civB: { tunic: "#d9a441", skin: SKIN, hair: "#2b211c", dress: "#c25a7a" },
  civC: { tunic: "#5d8a3a", skin: "#c99067", hair: "#1e1714", stout: true },
  workA: { tunic: "#8a5d3b", skin: "#f5c9a0", cap: "#c2733a", apron: "#d8c9a6" },
  workB: { tunic: "#3f6a6f", skin: "#ecd0b6", cap: "#5b4a8a", moustache: "#4a3020" },
  farmer: { tunic: "#b8322f", skin: "#f5c9a0", cap: "#d9b96a", apron: "#4a6a8a", moustache: "#4a3020", hair: "#5a3b2a", axe: true },
  sciA: { tunic: "#e8e8e8", skin: "#f5c9a0", hair: "#8a8a8a", apron: "#f4f4f4" },
  sciB: { tunic: "#e8e8e8", skin: "#c99067", hair: "#2b211c", moustache: "#2b211c" },
};

/** galea: iron bowl, brass brow band, cheek guards, transverse red crest */
const galea = (p, H, cx, hc, light, thick, ow, old, u) => {
  const crest = old ? "#8d4b3f" : "#d2372f", bowl = old ? "#8f8a7e" : STEEL;
  // crest (behind the bowl top)
  const cy0 = hc - H.b * 0.98;
  const cr = ellPts(cx, cy0, 0.66 * 2 * H.a, 0.42 * 2 * H.b, 180, 360, 0, 40);
  cr.push([cx + 0.66 * 2 * H.a * 0.98, cy0 + 4 * u], [cx - 0.66 * 2 * H.a * 0.98, cy0 + 4 * u]);
  const crP = [...ellPts(cx, cy0 + 2 * u, 0.62 * 2 * H.a, 0.36 * 2 * H.b, 180, 360, 0, 40)];
  p.shadedFill(crP, crest, mul(crest, [0.7, 0.62, 0.7]), light, 0.62 * 2 * H.a, 0.3);
  p.clip(crP, () => { for (let i = -9; i <= 9; i++) p.stroke([[cx + i * 7.4 * u, cy0], [cx + i * 9.4 * u, cy0 - 0.62 * H.b * Math.cos(i / 11)]], 1.4 * u, mul(crest, [0.62, 0.55, 0.62])); });
  if (old) p.clip(crP, () => { for (let i = 0; i < 6; i++) p.ell(cx + (i - 3) * 22 * u, cy0 - 18 * u - (i % 2) * 10 * u, 9 * u, 5 * u, "#6f6a5e", 0); });
  p.inkRing(crP, ow * 0.85, thick);
  p.poly(rrect(cx - 10 * u, cy0 - 6 * u, cx + 10 * u, cy0 + 6 * u, 3 * u), BRASS, 2 * u);
  // bowl: upper head cap
  const bandY = hc - H.b * 0.42;
  const bp = ellPts(cx, bandY, H.a * 1.05, H.b * 0.66, 180, 360, 0, 48);
  p.shadedFill(bp, bowl, mul(bowl, [0.62, 0.64, 0.72]), light, H.a, 0.4);
  p.clip(bp, () => {
    p.stroke(ellPts(cx - 20 * u, bandY - 0.3 * H.b, 0.25 * H.a, 0.18 * H.b, 200, 300, 0, 16), 4 * u, "#ffffff55");
    if (old) for (let i = 0; i < 9; i++) p.ell(cx + Math.sin(i * 2.3) * 0.8 * H.a, bandY - (0.08 + 0.5 * ((i * 0.37) % 1)) * H.b, (3 + (i % 3) * 2) * u, (2 + (i % 2)) * u, "#8a4b22", 0);
  });
  p.inkRing(bp, ow * 0.9, thick);
  p.band([[cx - H.a * 1.04, bandY], [cx + H.a * 1.04, bandY]], old ? "#a88a4a" : BRASS, 7 * u, 1.8 * u, "round");
  for (const s of [-1, 1]) p.dot(cx + s * 0.55 * H.a, bandY, 2.2 * u, "#fff3c4");
};
const cheeks = (p, H, cx, hc, light, ow, old, u) => {
  const bowl = old ? "#8f8a7e" : STEEL;
  for (const s of [-1, 1]) {
    const x0 = cx + s * 0.78 * H.a, x1 = cx + s * 1.07 * H.a, y0 = hc - H.b * 0.42, y1 = hc + H.b * 0.48;
    const pts = [[x0, y0], [x1, y0], [x1 - s * 0.04 * H.a, y1 - 0.1 * H.b], [x0 + s * 0.06 * H.a, y1], [x0 - s * 0.05 * H.a, (y0 + y1) / 2]];
    p.shadedFill(pts, bowl, mul(bowl, [0.62, 0.64, 0.72]), light, 0.2 * H.a, 0.3);
    p.poly(pts, null, ow * 0.8);
    p.dot((x0 + x1) / 2, (y0 + y1) / 2 - 0.05 * H.b, 2.2 * u, BRASS);
  }
};
const cobweb = (p, cx, cy, r, u) => {
  const g = p.g; g.save(); g.globalAlpha = 0.8;
  for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.05 + 0.9 * i / 6); p.stroke([[cx, cy], [cx + Math.cos(a) * r, cy + Math.sin(a) * r]], 1.1 * u, "#f2f2f2"); }
  for (let k = 1; k <= 4; k++) { const rr = r * k / 4.3, pts = []; for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.05 + 0.9 * i / 6); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); } p.stroke(pts, 1 * u, "#f2f2f2"); }
  g.restore();
};

/** front-facing Roman-era character. opts: expr, blink, look, facing, seed, L/R arm poses, tilt, headTilt, bob, nohelmet, light */
export const romanFront = (p, key, opts = {}) => {
  const O = typeof key === "string" ? OUTFITS[key] : key;
  const { expr = "neutral", blink = 0, look = 0, facing = 0, seed = 3, L = "hang", R = O.spear ? "spear" : "hang", tilt = 0, headTilt = 0,
    bob = 0, nohelmet = false, light = rad(-120), web = false, step = 0 } = opts;
  const lid = lidOf(blink), skin = O.skin ?? SKIN;
  const H = headBlob(seed, 118, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const torsoL = O.stout ? 1.12 : 1.08, legsL = 1.38, sole = 975;
  const torsoBot = sole - legsL * HH - bob * HH, chin = torsoBot - torsoL * HH, hc = chin - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u, cx = 300;
  const legCol = mix(O.tunic, INK, 0.62), armCol = mix(O.tunic, INK, 0.5);
  const helmet = !!O.helmet && !nohelmet, old = O.helmet === "old";
  p.rot = null;
  // ---- cape behind everything ----
  if (O.cape) {
    const cp = [[cx - 0.48 * W, chin + 0.08 * HH], [cx + 0.48 * W, chin + 0.08 * HH], [cx + 0.62 * W, sole - 0.55 * HH], [cx + 0.2 * W, sole - 0.45 * HH], [cx - 0.2 * W, sole - 0.5 * HH], [cx - 0.62 * W, sole - 0.55 * HH]];
    p.gradFill(cp, O.cape, mul(O.cape, [0.6, 0.6, 0.7]), light); p.inkRing(cp, ow * 0.8, thick);
  }
  // ---- legs ----
  const dress = !!O.dress;
  for (const side of [-1, 1]) {
    const up = Math.max(0, Math.sin(Math.PI * 2 * (step + (side > 0 ? 0.5 : 0)))) * 30 * (step ? 1 : 0);
    const hx = cx + side * 16 * u, fx = cx + side * 22 * u, fy = sole - 4 * u - up;
    p.stroke(curve([hx, hipY], [(hx + fx) / 2 + side * 2 * u, (hipY + fy) / 2], [fx, fy]), 5.8 * u, legCol);
    const sandal = O.helmet ? LEATHER : "#5a3b2a";
    p.stroke([[fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u]], 7.5 * u + 3, INK);
    p.stroke([[fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u]], 7.5 * u, sandal);
    if (O.helmet) for (let k = 1; k <= 3; k++) p.stroke([[fx - 4 * u, fy - k * 0.07 * HH], [fx + 4 * u, fy - k * 0.07 * HH - 2 * u]], 2 * u, LEATHER);
  }
  // ---- upper body ----
  p.rot = tilt ? [rad(tilt), cx, hipY] : null;
  const T = { a: (0.4 * W) / 1.06 * (O.stout ? 1.12 : 1), b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: O.stout ? 0.17 : 0.12, asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = cx + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const S = (side) => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const arm = (side, pose) => {
    const s = S(side), X = (k) => tcx + side * (T.a * 1.1 + k * u);
    switch (pose) {
      case "spear": return { pts: [s, [X(6), s[1] + 0.42 * HH], [X(10), s[1] + 0.2 * HH]], front: false };
      case "point": return { pts: [s, [X(28), s[1] - 0.02 * HH], [X(62), s[1] - 0.1 * HH]], front: false, finger: true };
      case "up": return { pts: [s, [X(14), s[1] - 0.3 * HH], [X(22), s[1] - 0.75 * HH]], front: false };
      case "wave": return { pts: [s, [X(16), s[1] - 0.2 * HH], [X(30 + 10 * Math.sin(opts.wv || 0)), s[1] - 0.62 * HH]], front: false };
      case "hip": return { pts: [s, [X(22), s[1] + 0.3 * HH], [tcx + side * T.a * 0.95, torsoBot - 0.3 * HH]], front: false };
      case "belly": return { pts: [s, [X(8), s[1] + 0.45 * HH], [tcx + side * 0.25 * T.a, torsoBot - 0.35 * HH]], front: true };
      case "temple": return { pts: [s, [X(26), s[1] + 0.05 * HH], [cx + side * (H.a + 16 * u), hc - 0.1 * HH]], front: false, swirl: true };
      case "lift": return { pts: [s, [X(20), s[1] - 0.25 * HH], [X(4), s[1] - 0.82 * HH]], front: false };
      case "shield": return { pts: [s, [X(4), s[1] + 0.4 * HH], [tcx + side * 0.6 * T.a, torsoBot - 0.1 * HH]], front: true };
      case "cross": return { pts: [s, [X(2), s[1] + 0.38 * HH], [tcx - side * 0.45 * T.a, s[1] + 0.32 * HH]], front: true };
      case "reach": { const lf = (opts.lift || 0) * 0.62 * HH; return { pts: [s, [X(42), s[1] - 0.12 * HH - lf * 0.6], [X(82), s[1] - 0.5 * HH - lf]], front: false }; }
      case "cheek": return { pts: [s, [X(26), s[1] - 0.14 * HH], [cx + side * 0.55 * H.a, hc + 0.32 * H.b]], front: false, hand: true };
      case "thumb": return { pts: [s, [X(20), s[1] + 0.12 * HH], [X(44), s[1] - 0.12 * HH]], front: false, thumb: true };
      default: return { pts: [s, [X(4), s[1] + 0.48 * HH], [X(3), chin + 1.04 * HH]], front: false };
    }
  };
  const arms = [arm(-1, L), arm(1, R)];
  const drawArm = (a) => {
    p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, armCol);
    const [hx, hy] = a.pts[2];
    if (a.hand) return; // palm is drawn after the head, so it sits visibly ON the cheek
    p.dot(hx, hy, 5.5 * u);
    if (a.finger) { const dx = a.pts[2][0] - a.pts[1][0], dy = a.pts[2][1] - a.pts[1][1], l = Math.hypot(dx, dy); p.stroke([[hx, hy], [hx + dx / l * 14 * u, hy + dy / l * 14 * u]], 2.6 * u); }
    if (a.thumb) p.stroke([[hx, hy], [hx + Math.sign(hx - cx) * 6 * u, hy - 12 * u]], 2.6 * u);
  };
  // spear behind
  if (O.spear && R === "spear") {
    const [hx, hy] = arms[1].pts[2], s0 = [hx + 2 * u, sole - 2 * u], s1 = [hx - 3 * u, 70];
    p.band([s0, s1], old ? "#6d5236" : "#8a5a34", 4.2 * u, 1.4 * u, "round");
    const tip = [[s1[0] - 7 * u, s1[1] + 6 * u], [s1[0], s1[1] - 34 * u], [s1[0] + 7 * u, s1[1] + 6 * u], [s1[0], s1[1] + 14 * u]];
    p.poly(tip, old ? "#8b7c6a" : "#c9cfd6", 2 * u);
    if (web) cobweb(p, s1[0] - 2 * u, s1[1] + 60 * u, 70 * u, u);
  }
  // axe in the right hand (follows any arm pose: 'up' = raised, 'point' = swung down).
  // Not drawn when the right hand is on the cheek — the handle would cross the face.
  if (O.axe && R !== "cheek") {
    const [hx, hy] = arms[1].pts[2], [ex, ey] = arms[1].pts[1];
    const dx = hx - ex, dy = hy - ey, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
    const top = [hx + ux * 95 * u, hy + uy * 95 * u], bot = [hx - ux * 34 * u, hy - uy * 34 * u];
    p.band([bot, top], "#8a5a34", 4.5 * u, 1.4 * u, "round");
    const px = -uy, py = ux;
    const head = [[top[0] + px * 30 * u, top[1] + py * 30 * u], [top[0] + px * 34 * u, top[1] + py * 4 * u], [top[0] + px * 6 * u, top[1] + py * 2 * u], [top[0] - px * 2 * u, top[1] - py * 2 * u]];
    p.poly(head, "#c9cfd6", 2 * u);
    p.stroke([[top[0] + px * 30 * u, top[1] + py * 30 * u], [top[0] + px * 34 * u, top[1] + py * 4 * u]], 2 * u, "#ffffff88");
  }
  for (const a of arms) if (!a.front) drawArm(a);
  // torso
  if (dress) {
    const D = { a: 0.5 * W * 0.98, b: 0.5 * ((sole - 0.35 * HH) - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(cx, sole - 0.35 * HH - D.b, D);
    p.gradFill(dp, O.dress, mul(O.dress, SH_CLOTH), light); p.inkRing(dp, ow, thick);
  }
  // skirt / pteruges below the torso
  if (!dress) {
    const sk = [[tcx - 0.92 * T.a, torsoBot - 0.2 * HH], [tcx + 0.92 * T.a, torsoBot - 0.2 * HH], [tcx + 1.0 * T.a, torsoBot + 0.3 * HH], [tcx - 1.0 * T.a, torsoBot + 0.3 * HH]];
    p.gradFill(sk, O.tunic, mul(O.tunic, SH_CLOTH), light); p.poly(sk, null, ow * 0.8);
    if (O.armor) for (let i = -3; i <= 3; i++) { const x = tcx + i * 0.27 * T.a, st = [[x - 9 * u, torsoBot - 0.05 * HH], [x + 9 * u, torsoBot - 0.05 * HH], [x + 9 * u, torsoBot + 0.22 * HH], [x - 9 * u, torsoBot + 0.22 * HH]]; p.poly(st, old ? "#5e4632" : LEATHER, 1.6 * u); }
  }
  p.gradFill(tp, O.tunic, mul(O.tunic, SH_CLOTH), light);
  p.clip(tp, () => {
    if (O.armor) {
      const top = chin - 0.1 * HH, bot = torsoBot - 0.25 * HH, n = 5;
      for (let i = 0; i < n; i++) {
        const y0 = top + (bot - top) * i / n, y1 = top + (bot - top) * (i + 1) / n;
        const c = old ? (i % 2 ? "#8d8679" : "#9a9384") : (i % 2 ? "#a7b0ba" : "#bcc4cc");
        p.poly([[tcx - 1.5 * T.a, y0], [tcx + 1.5 * T.a, y0 + 3 * u], [tcx + 1.5 * T.a, y1 + 3 * u], [tcx - 1.5 * T.a, y1]], c, 1.8 * u);
      }
      p.band([[tcx - 1.4 * T.a, torsoBot - 0.2 * HH], [tcx + 1.4 * T.a, torsoBot - 0.2 * HH]], LEATHER, 0.08 * HH, 1.5 * u);
      for (let i = -2; i <= 2; i++) p.dot(tcx + i * 0.3 * T.a, torsoBot - 0.2 * HH, 2.4 * u, BRASS);
      if (old) for (let i = 0; i < 5; i++) p.ell(tcx + Math.sin(i * 1.7) * 0.7 * T.a, top + (bot - top) * ((i * 0.31) % 1), 6 * u, 3 * u, "#8a4b22", 0);
    } else {
      p.band([[tcx - 1.4 * T.a, torsoBot - 0.24 * HH], [tcx + 1.4 * T.a, torsoBot - 0.24 * HH]], O.apron ? "#5a3b2a" : "#e2c27a", 0.05 * HH, 1.2 * u);
      if (O.toga) p.band([[tcx - 1.0 * T.a, chin - 0.1 * HH], [tcx + 1.1 * T.a, torsoBot - 0.1 * HH]], O.toga, 0.16 * HH, 1.6 * u);
      if (O.apron) p.poly([[tcx - 0.55 * T.a, torsoBot - 0.2 * HH], [tcx + 0.55 * T.a, torsoBot - 0.2 * HH], [tcx + 0.6 * T.a, torsoBot + 0.2 * HH], [tcx - 0.6 * T.a, torsoBot + 0.2 * HH]], O.apron, 1.6 * u);
      p.stroke([[tcx - 0.2 * T.a, chin + 0.02 * HH], [tcx, chin + 0.16 * HH], [tcx + 0.2 * T.a, chin + 0.02 * HH]], 2 * u);
    }
  });
  p.inkRing(tp, ow, thick);
  if (O.armor) for (const s of [-1, 1]) { // shoulder plates
    const sp = ellPts(tcx + s * 0.72 * T.a, chin + 0.1 * HH, 0.42 * T.a, 0.13 * HH, 180, 360, s * 8, 20);
    p.poly(sp, old ? "#9a9384" : "#c5ccd3", 1.8 * u);
  }
  if (O.moss) {/* reserved */}
  for (const a of arms) if (a.front) drawArm(a);
  // shield in front, held by the left hand
  if (O.shield && L === "shield") {
    const sx = tcx - 0.55 * T.a, sy = torsoBot + 0.05 * HH, sw = 0.36 * W, sh = 0.78 * HH;
    const sp = rrect(sx - sw, sy - sh, sx + sw, sy + sh, 8 * u);
    p.gradFill(sp, "#c0302c", "#7d1d22", light);
    p.clip(sp, () => {
      p.band([[sx - sw, sy], [sx + sw, sy]], BRASS, 6 * u, 1.2 * u);
      p.band([[sx, sy - sh], [sx, sy + sh]], BRASS, 6 * u, 1.2 * u);
      for (const s of [-1, 1]) { p.stroke([[sx + s * 12 * u, sy - 14 * u], [sx + s * 34 * u, sy - 46 * u], [sx + s * 22 * u, sy - 44 * u], [sx + s * 46 * u, sy - 74 * u]], 3.5 * u, BRASS); p.stroke([[sx + s * 12 * u, sy + 14 * u], [sx + s * 34 * u, sy + 46 * u], [sx + s * 22 * u, sy + 44 * u], [sx + s * 46 * u, sy + 74 * u]], 3.5 * u, BRASS); }
      p.stroke(ellPts(sx - sw * 0.5, sy - sh * 0.7, sw * 0.3, sh * 0.1, 200, 320, 0, 10), 3 * u, "#ffffff44");
    });
    p.ell(sx, sy, 13 * u, 13 * u, "#e6c068", 2.2 * u);
    p.inkRing(sp, ow, thick);
  }
  // ---- head ----
  const [cpx, cpy] = rotAbout([cx, chin], rad(tilt), [cx, hipY]);
  const Ah = tilt + headTilt;
  p.rot = Ah ? [rad(Ah), cx, chin, cpx - cx, cpy - chin] : null;
  if (helmet) galea(p, H, cx, hc, light, thick, ow, old, u);
  const hp = blobPts(cx, hc, H);
  if (O.hair && !helmet) { const hb = blobPts(cx, hc - 0.03 * HH, { ...H, a: H.a * 1.04, b: H.b * 1.05 }); p.poly(hb, O.hair, 0); }
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  if (helmet) {
    const bandY = hc - H.b * 0.42, bp = ellPts(cx, bandY, H.a * 1.05, H.b * 0.66, 180, 360, 0, 48);
    p.shadedFill(bp, old ? "#8f8a7e" : STEEL, mul(old ? "#8f8a7e" : STEEL, [0.62, 0.64, 0.72]), light, H.a, 0.4);
    p.clip(bp, () => { p.stroke(ellPts(cx - 20 * u, bandY - 0.3 * H.b, 0.25 * H.a, 0.18 * H.b, 200, 300, 0, 16), 5 * u, "#ffffff66");
      if (old) for (let i = 0; i < 9; i++) p.ell(cx + Math.sin(i * 2.3) * 0.8 * H.a, bandY - (0.08 + 0.5 * ((i * 0.37) % 1)) * H.b, (4 + (i % 3) * 2) * u, (2.5 + (i % 2)) * u, "#8a4b22", 0); });
    p.poly(bp, null, ow * 0.9);
    p.band([[cx - H.a * 1.05, bandY], [cx + H.a * 1.05, bandY]], old ? "#a88a4a" : BRASS, 7 * u, 1.8 * u, "round");
    p.poly(rrect(cx - 4 * u, bandY - 0.55 * H.b, cx + 4 * u, bandY - 3 * u, 2 * u), old ? "#a88a4a" : BRASS, 1.5 * u);
    cheeks(p, H, cx, hc, light, ow, old, u);
  } else if (O.cap) hatOn(p, { hat: "cap", cap: O.cap, jacket: O.tunic }, hp, H, cx, hc, light, seed, facing, false);
  else if (O.hair) hatOn(p, { hat: "hair", hair: O.hair, jacket: O.tunic }, hp, H, cx, hc, light, seed, facing, false);
  else if (O.helmet && nohelmet) { // bald old head with white side tufts
    for (const s of [-1, 1]) p.ell(cx + s * 0.9 * H.a, hc - 0.1 * H.b, 0.22 * H.a, 0.3 * H.b, "#f4f1ea", 3 * u);
  }
  if (O.beard) {
    const bd = blobPts(cx + 6 * u * facing, hc + 0.85 * H.b, { a: 0.62 * H.a, b: 0.75 * H.b, nTop: 2.4, nBot: 1.6, egg: -0.35, asym: 0, rot: 0, noise: 0.02, seed: seed + 4 });
    p.shadedFill(bd, O.beard, mul(O.beard, [0.86, 0.86, 0.92]), light, 0.6 * H.a, 0.3);
    p.clip(bd, () => { for (let i = -3; i <= 3; i++) p.stroke([[cx + i * 9 * u, hc + 0.45 * H.b], [cx + i * 7 * u, hc + 1.35 * H.b]], 1.2 * u, "#c9c4bb"); });
    p.inkRing(bd, ow * 0.8, thick);
  }
  faceFront(p, cx, hc, W, expr, facing, look, lid, helmet, skin, O.beard ? O.beard : O.moustache, !!O.stout);
  if (O.brows) for (const s of [-1, 1]) p.ell(cx + 7 * u * facing + s * 14 * u, hc - 20 * u, 11 * u, 5 * u, O.brows, 2 * u);
  if (O.beard) { // re-draw the mouth over the beard for open mouths
    if (expr === "shock" || expr === "snore") p.ell(cx + 8 * u * facing, hc + 22 * u, 6 * u, 7 * u, "#5a1e28", 2 * u);
  }
  // hands on cheeks: drawn AFTER the head so the palms sit visibly ON the face
  // (drawn with the arms they would be hidden behind the head blob).
  for (const a of arms) if (a.hand) {
    const [hx, hy] = a.pts[2], out = hx > cx ? 1 : -1;
    p.ell(hx, hy, 13 * u, 17 * u, skin, 2.2 * u); // palm pressed on the lower cheek
    for (let k = -1; k <= 1; k++) { // fingers up the cheek, ink-outlined so they read on skin
      const fx0 = hx + k * 6 * u, fy0 = hy - 10 * u, fx1 = hx + k * 7 * u, fy1 = hy - 26 * u;
      p.stroke([[fx0, fy0], [fx1, fy1]], 5.5 * u, INK);
      p.stroke([[fx0, fy0], [fx1, fy1]], 3 * u, skin);
    }
    p.stroke([[hx + out * 9 * u, hy - 4 * u], [hx + out * 15 * u, hy - 14 * u]], 4.5 * u, INK);
    p.stroke([[hx + out * 9 * u, hy - 4 * u], [hx + out * 15 * u, hy - 14 * u]], 2.4 * u, skin); // thumb
  }
  p.rot = null;
  if (arms.some((a) => a.swirl)) { // cuckoo swirl next to the temple
    const a = arms.find((x) => x.swirl), [hx, hy] = a.pts[2], ph = opts.swirl || 0, pts = [];
    for (let i = 0; i < 40; i++) { const t = i / 40 * Math.PI * 4 + ph, r = (4 + i * 0.7) * u; pts.push([hx + Math.cos(t) * r, hy - 40 * u + Math.sin(t) * r]); }
    p.stroke(pts, 3 * u, "#ffffff"); p.stroke(pts, 1.4 * u, INK);
  }
};

/** loose helmet prop card (lifted off the old soldier) */
export const helmetCard = (p) => {
  const H = headBlob(3, 118, 0), u = 2 * H.a / 100, hc = 560, light = rad(-120), thick = thickAngle(light), ow = 5 * u;
  galea(p, H, 300, hc, light, thick, ow, true, u);
  const bandY = hc - H.b * 0.42, bp = ellPts(300, bandY, H.a * 1.05, H.b * 0.66, 180, 360, 0, 48);
  // dark inside visible from below
  p.ell(300, bandY, H.a * 1.05, 0.12 * H.b, "#2a221e", 0);
  p.shadedFill(bp, "#8f8a7e", mul("#8f8a7e", [0.62, 0.64, 0.72]), light, H.a, 0.4);
  p.clip(bp, () => { for (let i = 0; i < 9; i++) p.ell(300 + Math.sin(i * 2.3) * 0.8 * H.a, bandY - (0.08 + 0.5 * ((i * 0.37) % 1)) * H.b, (4 + (i % 3) * 2) * u, (2.5 + (i % 2)) * u, "#8a4b22", 0); });
  p.poly(bp, null, ow * 0.9);
  p.band([[300 - H.a * 1.05, bandY], [300 + H.a * 1.05, bandY]], "#a88a4a", 7 * u, 1.8 * u, "round");
  cheeks(p, H, 300, hc, light, ow, true, u);
};

/** ZZZ for the sleeping guard */
export const fxZ = (p, t) => {
  const g = p.g; g.save(); g.font = "900 120px Arial Black, Arial"; g.lineJoin = "round";
  for (let i = 0; i < 3; i++) {
    const k = (t + i / 3) % 1, x = 220 + i * 70 + Math.sin(k * 6) * 20, y = 700 - k * 500, s = 0.5 + k * 0.7;
    g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = Math.min(1, (1 - k) * 2.5);
    g.lineWidth = 16; g.strokeStyle = INK; g.strokeText("Z", 0, 0); g.fillStyle = "#ffffff"; g.fillText("Z", 0, 0); g.restore();
  }
  g.restore();
};
/** falling leaf */
export const fxLeaf = (p, col) => { p.poly([[300, 380], [420, 470], [300, 620], [180, 470]], col, 14); p.stroke([[300, 400], [300, 600]], 8); };
/** paper confetti: small coloured paper rectangles falling + tumbling (k 0..1 fall cycle) */
export const fxConfetti = (p, k, seed = 0) => {
  const g = p.g, cols = ["#e84a4a", "#e8c96a", "#5a9a4a", "#4a7ab8", "#c25a7a", "#f2e8c8"];
  for (let j = 0; j < 12; j++) {
    const ph = ((j * 0.618 + seed * 0.33) % 1);
    const y = 70 + (((k + ph) % 1) * 780);
    const x = 70 + ((j * 137 + seed * 211) % 460) + Math.sin((k + ph) * 9 + j) * 26;
    const rot = j * 1.7 + seed * 0.9 + k * 5;
    g.save(); g.translate(x, y); g.rotate(rot);
    g.fillStyle = cols[(j + seed) % cols.length];
    g.fillRect(-22, -13, 44, 26);
    g.lineWidth = 3; g.strokeStyle = INK; g.strokeRect(-22, -13, 44, 26);
    g.restore();
  }
};
/** dust cloud puff (k 0..1 growth) */
export const fxDust = (p, k, col = "#e8dcc4") => {
  const g = p.g; g.save(); g.globalAlpha = Math.max(0, 1 - k * k);
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, r = 90 + 150 * k; p.ell(300 + Math.cos(a) * r, 520 + Math.sin(a) * r * 0.6, 120 + 60 * k, 100 + 50 * k, col, 12); }
  p.ell(300, 520, 170 + 110 * k, 140 + 80 * k, col, 0);
  g.restore();
};
export const fxDrip = (p) => p.ell(300, 500, 40, 64, "#9fd4ff", 10);
export const fxWood = (p, seed) => { p.poly([[200, 420], [400, 400], [420, 560], [230, 600]], "#5b3d22", 14); p.stroke([[240, 450], [380, 440]], 6, "#3a2614"); p.ell(330, 520, 26, 18, "#4d7a32", 0); };

export const headCenter = (seed = 3) => { const H = headBlob(seed, 118, 0), HH = 2 * H.b; return 975 - 1.38 * HH - 1.08 * HH - H.b; };

// ---------------- Mike the headless chicken (our own design) ----------------
// Drawn on the 600x1000 design canvas, soles at y=975. Body ~355px tall (~0.8 m at s=1).
// Headless by design: a clean feathered neck stump, never blood or gore.
// opts: pose 'peck'|'stand'|'crow'|'walk', seed, step (walk phase 0..1), tilt, bob, facing.
export const chickenFront = (p, opts = {}) => {
  const { pose = "stand", seed = 5, step = 0, tilt = 0, bob = 0 } = opts;
  const light = rad(-120), thick = thickAngle(light), ow = 10, cx = 300;
  const FEATHER = "#ffffff", FEATHER_D = "#e8e2d4", LEG = "#e8912d", STUMP = "#e8a0a0";
  const by = 830 - bob * 100; // body centre y
  const rot = tilt + (pose === "peck" ? 16 : pose === "crow" ? -14 : 0);
  p.rot = rot ? [rad(rot), cx, by] : null;
  // tail fan: 5 feathers fanning up-left from the back, drawn behind the body.
  // This is the read that says "chicken, not egg": a big raised feather fan, not 3 thin spikes.
  for (let i = -2; i <= 2; i++) {
    const a = rad([-168, -152, -136, -120, -104][i + 2]);
    const L = 122 - Math.abs(i) * 11;
    const bx = cx - 92, byy = by - 24;
    const tx = bx + Math.cos(a) * L, ty = byy + Math.sin(a) * L;
    const px = -Math.sin(a), py = Math.cos(a);
    const col = i === 0 ? FEATHER : FEATHER_D;
    p.poly([[bx - px * 13, byy - py * 13], [tx - px * 6, ty - py * 6], [tx + px * 6, ty + py * 6], [bx + px * 13, byy + py * 13]], col, 3);
  }
  // legs (orange, 3-toed feet at the soles)
  for (const s of [-1, 1]) {
    const up = pose === "walk" ? Math.max(0, Math.sin(Math.PI * 2 * (step + (s > 0 ? 0.5 : 0)))) * 26 : 0;
    const hx = cx + s * 42, fx = cx + s * 48, fy = 975 - up;
    p.stroke([[hx, by + 78], [fx, fy - 6]], 9, LEG);
    p.stroke([[fx - 16, fy], [fx + 20, fy]], 7, LEG);
    p.stroke([[fx, fy], [fx - 14, fy - 12]], 5, LEG);
    p.stroke([[fx, fy], [fx + 16, fy - 10]], 5, LEG);
  }
  // body: LONG horizontal teardrop, not a vertical egg. Fat rounded chest at the
  // front (right, asym), tapering back toward the raised tail (left), tilted so
  // the tail end sits high and the breast dips forward.
  const body = blobPts(cx, by, { a: 148, b: 76, nTop: 2.2, nBot: 2.6, egg: 0.05, asym: 0.14, rot: rad(6), noise: 0.01, seed: seed + 2 });
  p.shadedFill(body, FEATHER, mul(FEATHER, [0.86, 0.86, 0.9]), light, 148, 0.35);
  p.clip(body, () => {
    // feather scallops
    for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) {
      const fx = cx - 110 + k * 44 + (r % 2) * 20, fy = by - 48 + r * 30;
      p.stroke(ellPts(fx, fy, 20, 10, 0, 180, 0, 10), 2.5, "#d8d2c2");
    }
    // breast curve: one big arc on the chest so the front reads as a breast, not an egg wall
    p.stroke(ellPts(cx + 98, by + 2, 52, 60, -70, 80, 0, 14), 3, "#d8d2c2");
  });
  p.inkRing(body, ow, thick);
  // folded wing: a FLAT leaf lying along the flank (long, low, feather-lined),
  // merged with the body — never a separate round grey patch.
  const wing = blobPts(cx + 52, by + 34, { a: 82, b: 30, nTop: 2.0, nBot: 2.4, egg: 0.1, asym: 0, rot: rad(pose === "crow" ? -38 : -18), noise: 0.01, seed: seed + 3 });
  p.shadedFill(wing, FEATHER_D, mul(FEATHER_D, [0.82, 0.82, 0.86]), light, 82, 0.3);
  p.clip(wing, () => {
    for (let i = 0; i < 3; i++) p.stroke(ellPts(cx + 22 + i * 32, by + 30, 26, 12, 180, 360, -18, 8), 2.5, "#c9c2b0");
  });
  p.inkRing(wing, ow * 0.8, thick);
  if (pose === "crow") { // far wing thrown up (flattened too)
    const wing2 = blobPts(cx - 78, by - 18, { a: 64, b: 26, nTop: 2.0, nBot: 2.4, egg: 0.1, asym: 0, rot: rad(48), noise: 0.01, seed: seed + 4 });
    p.shadedFill(wing2, FEATHER_D, mul(FEATHER_D, [0.82, 0.82, 0.86]), light, 64, 0.3);
    p.inkRing(wing2, ow * 0.8, thick);
  }
  // neck stump: short clean neck, rounded pale cap, feather tufts around the base. No blood.
  const nx = cx + 24, ny = by - 88;
  p.poly(rrect(nx - 26, ny - 26, nx + 26, ny + 30, 12), FEATHER, 3);
  p.ell(nx, ny - 26, 26, 12, STUMP, 3);
  for (let i = -2; i <= 2; i++) p.ell(nx + i * 12, ny + 22, 9, 6, FEATHER_D, 0);
  p.rot = null;
};

// ---------------- Mike seen from BEHIND (post-axe) ----------------
// Same canvas/soles as chickenFront, but the back read: big tail fan up the
// centre, folded wings on BOTH sides, feathered neck stub peeking above the
// body with tufts — no beak, no face, no pink stump cap facing the camera.
// opts: pose 'stand'|'crow'|'walk', seed, step, tilt, bob.
export const chickenBack = (p, opts = {}) => {
  const { pose = "stand", seed = 5, step = 0, tilt = 0, bob = 0 } = opts;
  const light = rad(-120), thick = thickAngle(light), ow = 10, cx = 300;
  const FEATHER = "#ffffff", FEATHER_D = "#e8e2d4", LEG = "#e8912d";
  const by = 830 - bob * 100; // body centre y
  const rot = tilt + (pose === "crow" ? -14 : 0);
  p.rot = rot ? [rad(rot), cx, by] : null;
  // legs (orange, 3-toed feet at the soles)
  for (const s of [-1, 1]) {
    const up = pose === "walk" ? Math.max(0, Math.sin(Math.PI * 2 * (step + (s > 0 ? 0.5 : 0)))) * 26 : 0;
    const hx = cx + s * 42, fx = cx + s * 48, fy = 975 - up;
    p.stroke([[hx, by + 78], [fx, fy - 6]], 9, LEG);
    p.stroke([[fx - 16, fy], [fx + 20, fy]], 7, LEG);
    p.stroke([[fx, fy], [fx - 14, fy - 12]], 5, LEG);
    p.stroke([[fx, fy], [fx + 16, fy - 10]], 5, LEG);
  }
  // neck stub from behind: short feathered column rising behind the body top.
  // Drawn before the body so only its tufted top peeks above the back.
  p.poly(rrect(cx - 24, by - 122, cx + 24, by - 60, 12), FEATHER, 3);
  // body: same horizontal teardrop as the front view, symmetric, shoulders wide
  // (egg -0.12) tapering down toward the legs — never a vertical egg.
  const body = blobPts(cx, by, { a: 138, b: 80, nTop: 2.2, nBot: 2.6, egg: -0.12, asym: 0, rot: 0, noise: 0.01, seed: seed + 2 });
  p.shadedFill(body, FEATHER, mul(FEATHER, [0.86, 0.86, 0.9]), light, 118, 0.35);
  p.clip(body, () => {
    // feather scallops across the back
    for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) {
      const fx = cx - 80 + k * 40 + (r % 2) * 18, fy = by - 55 + r * 32;
      p.stroke(ellPts(fx, fy, 20, 10, 0, 180, 0, 10), 2.5, "#d8d2c2");
    }
  });
  p.inkRing(body, ow, thick);
  // tail fan: the dominant back-view feature, 5 feathers fanning up the centre
  for (let i = -2; i <= 2; i++) {
    const tipX = cx + i * 38, tipY = by - 168 + Math.abs(i) * 20, baseX = cx + i * 16;
    const col = i === 0 ? FEATHER : FEATHER_D;
    p.poly([[baseX - 13, by - 52], [tipX - 11, tipY + 22], [tipX, tipY], [tipX + 11, tipY + 22], [baseX + 13, by - 52]], col, 3);
  }
  // folded wings on BOTH sides, flattened (long flat leaves, not round patches)
  for (const s of [-1, 1]) {
    const wing = blobPts(cx + s * 72, by + 16, { a: 70, b: 28, nTop: 2.0, nBot: 2.4, egg: 0.1, asym: 0, rot: rad(s * 16), noise: 0.01, seed: seed + 3 });
    p.shadedFill(wing, FEATHER_D, mul(FEATHER_D, [0.82, 0.82, 0.86]), light, 70, 0.3);
    p.inkRing(wing, ow * 0.8, thick);
  }
  if (pose === "crow") { // both wings thrown up (flattened too)
    for (const s of [-1, 1]) {
      const wing2 = blobPts(cx + s * 84, by - 22, { a: 60, b: 24, nTop: 2.0, nBot: 2.4, egg: 0.1, asym: 0, rot: rad(s * 48), noise: 0.01, seed: seed + 4 });
      p.shadedFill(wing2, FEATHER_D, mul(FEATHER_D, [0.82, 0.82, 0.86]), light, 60, 0.3);
      p.inkRing(wing2, ow * 0.8, thick);
    }
  }
  // feather tufts crowning the neck stub (no pink cap visible from behind)
  for (let i = -2; i <= 2; i++) p.ell(cx + i * 12, by - 118, 9, 6, FEATHER_D, 0);
  p.rot = null;
};

// ---------------- chalkboard diagram (chicken head, brain, brain stem) ----------------
// Big board card: dark chalkboard + wooden frame + easel, drawn on the 600x1000 canvas.
// opts: cut (0..1) — how far the axe-cut highlight / brain-stem glow has progressed.
export const diagramBoard = (p, opts = {}) => {
  const { cut = 1 } = opts;
  const light = rad(-120), thick = thickAngle(light), ow = 6;
  // easel legs + tray
  p.stroke([[150, 560], [120, 975]], 14, "#6a4a32");
  p.stroke([[450, 560], [480, 975]], 14, "#6a4a32");
  p.stroke([[140, 560], [460, 560]], 12, "#7a5434");
  // board
  const bd = rrect(70, 90, 530, 560, 10);
  p.gradFill(bd, "#2a3a2e", "#1c2a20", light);
  p.poly(bd, "#8a6a42", 10);
  p.poly(rrect(82, 102, 518, 548, 6), null, 3);
  // chalk chicken-head profile (side view, facing left)
  const g = p.g;
  g.save(); g.strokeStyle = "#f2f2e8"; g.lineWidth = 7; g.lineJoin = "round"; g.lineCap = "round";
  g.beginPath();
  g.moveTo(180, 480); // back of neck
  g.bezierCurveTo(160, 380, 170, 300, 220, 250); // back of head
  g.bezierCurveTo(260, 210, 330, 200, 380, 230); // crown
  g.bezierCurveTo(430, 255, 450, 300, 440, 340); // forehead to beak base
  g.lineTo(480, 360); g.lineTo(440, 385); // beak (closed)
  g.bezierCurveTo(430, 430, 400, 470, 350, 490); // jaw to throat
  g.bezierCurveTo(300, 505, 230, 500, 180, 480);
  g.stroke();
  // brain (pink chalk) at the back of the head — two-lobed, folded, not round
  g.fillStyle = "#e8a0b8";
  g.beginPath(); g.ellipse(232, 296, 46, 40, -0.2, 0, 7); g.ellipse(278, 306, 46, 38, -0.2, 0, 7); g.fill();
  g.strokeStyle = "#c97a96"; g.lineWidth = 3;
  g.beginPath(); g.ellipse(232, 296, 46, 40, -0.2, 0, 7); g.stroke();
  g.beginPath(); g.ellipse(278, 306, 46, 38, -0.2, 0, 7); g.stroke();
  g.beginPath(); g.moveTo(200, 282); g.quadraticCurveTo(250, 262, 300, 288); g.moveTo(200, 312); g.quadraticCurveTo(255, 292, 310, 316); g.moveTo(215, 332); g.quadraticCurveTo(260, 318, 295, 334); g.stroke();
  // brain stem down the neck (glows in as cut progresses)
  g.save(); g.globalAlpha = 0.35 + 0.65 * cut;
  g.strokeStyle = "#f2a0b8"; g.lineWidth = 10;
  g.beginPath(); g.moveTo(255, 345); g.bezierCurveTo(250, 400, 245, 440, 240, 480); g.stroke();
  g.restore();
  // dashed red axe-cut line through the front of the head
  g.save(); g.strokeStyle = "#e84a4a"; g.lineWidth = 5; g.setLineDash([16, 12]);
  g.beginPath(); g.moveTo(345, 195); g.lineTo(330, 505); g.stroke(); g.restore();
  // chalk labels (read left to right, never mirrored)
  g.fillStyle = "#f2f2e8"; g.font = "bold 34px Arial"; g.textAlign = "left";
  g.fillText("OTAK", 130, 170);
  g.font = "bold 30px Arial"; g.fillText("BATANG OTAK", 265, 520);
  g.font = "bold 26px Arial"; g.fillStyle = "#e8a0b8";
  g.fillText("tetap utuh", 310, 445);
  g.restore();
  p.inkRing(bd, ow, thick);
};
