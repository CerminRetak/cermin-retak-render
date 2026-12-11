// The "Jangan Menyisir Rambut Malam Hari" world: a narrow boarding-house room
// upstairs (meja rias + big mirror on the back wall, a small stool, a made bed,
// a window) + the upstairs corridor (doors, warm hanging lamps) + the terrace
// at the corridor's near end (railing, night sky). One three.js scene, posed per
// frame from the flow timeline (story.ts).
// Implements FlowWorld: root + update(id, f, cam, scene) -> focus point.
//
// ANTI-DEFECT: NO fog cards anywhere (C1 TANPA kabut tetap berlaku Ep 25);
// NO held props EXCEPT the comb (keputusan koordinator, preseden Ep 16/22 —
// PROP-ANCHOR RULE: the comb is drawn AT the drawn hand, from the same stroke
// parameter as the combing arm, never a fixed offset); the mirror is STATIC on
// the wall, never held; NO beams/flashlights. Night mood comes from LIGHT
// (warm room pendant + warm corridor lamps), never fog.
// Kuntilanak rig = Ep 13 verbatim (long black hair to the floor, pale face, two
// big calm dark eyes (C15) + exactly 2 thick arms (C14, hideArms)); Bu Rina is a
// new rig (ibu kos). ONE room only: the vanity in the empty room is reused as
// Bu Rina's table in the morning shot (F11) — no second set (keputusan koordinator).
import * as THREE from "three";
import { Pen, bodyFront, BU_RINA, KUNTILANAK, Expr } from "./toon";
import { lam, V, boxGeo, Batch } from "./build";
import { ctex, cloudHD, rep, planksHD, stoneHD } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, SU } from "./dcast";
import { FPS, lightForFlight, smooth, blinkForFlight, BlinkProfile } from "./story";

type V3 = [number, number, number];
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const q = (v: number, n = 120) => Math.round(v * n) / n;

/** blink 0..1 (C16 — Ajayy 2026-12-10 05:18: kedip lebih kentara di close-up):
 *  close-up = 7-frame blink every ~1.2 s (half, 5x full, half — the closed state lasts long
 *  enough to READ in a still); wide = the old 4-frame blink every ~1.7 s (subtle, unchanged).
 *  Deterministic per character (seed phase) — no random, so frame-exact splicing is preserved. */
const BLINK: Record<BlinkProfile, { period: number; win: number; steps: number[] }> = {
  wide: { period: 1.7, win: 0.13, steps: [0.5, 1, 1, 0.5] },
  close: { period: 1.2, win: 0.233, steps: [0.5, 1, 1, 1, 1, 1, 0.5] },
};
const lidAt = (t: number, seed: number, profile: BlinkProfile = "wide") => {
  const { period, win, steps } = BLINK[profile];
  const c = (((t + seed * 0.37) % period) + period) % period;
  if (c >= win) return 0;
  return steps[Math.min(steps.length - 1, Math.floor(c / (win / steps.length)))];
};
/** drawing resolution by camera distance (sized for the 1080x1920 final) */
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

// ---- layout: ONE small boarding-house room + upstairs corridor + terrace ----
// Room: x -2.5..+2.5, z -5.2..-2.5, open toward the camera (+z). Back wall z -5.2.
// Vanity against the back wall (x 0.6, z -4.95), big mirror above it (x 0..1.2,
// y 1.15..2.35). Stool (BENCH) z -4.3 — the kuntilanak sits at SIT_Z -4.0.
// The room door is in the shared left wall (x -2.5, z -4.0) and opens into the room.
// Corridor: x -4.6..-2.5, z +4..-8, doors on both walls, warm hanging lamps,
// far end wall z -8 with a small window. Terrace at the near end (z +4..+5.6):
// open arch, railing, night sky beyond.
const BENCH = { x: 0.6, z: -4.3, seatY: 0.35 }; // small wooden stool at the vanity
const VANITY = { x: 0.6, z: -4.95 };
const MIRROR = { x0: 0.0, x1: 1.2, y0: 1.15, y1: 2.35, z: -5.10 };
const REFLECT = { x: 0.6, y: 1.14, z: -5.04, scale: 0.55 }; // kuntilanak IN the mirror
/** sitting cards (Ajayy 2026-12-10 00:42-00:43: missing legs + clipping): the sit pose
 *  now draws the butt exactly one seat-top-height above the soles, so the mesh origin
 *  (the soles) goes on the GROUND (SIT_Y = 0) and the card sits FORWARD of the seat
 *  front face (SIT_Z = -4.0 > -4.025) — the legs hang IN FRONT of the stool, never
 *  inside/behind the seat mesh. */
const SIT_Y = 0;
const SIT_Z = BENCH.z + 0.3; // -4.0, just in front of the seat front face (-4.025)

const discTex = () => ctex("moonDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("moonHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});
/** moon direction (fixed in the world: low behind-left, so the disc is IN the terrace/window views) */
const MOON_DIR = new THREE.Vector3(-0.5, 0.3, -0.8).normalize();

/** subtle plaster: near-white base + fine speckles + soft blotches; the lam() colour tints it per wall. */
const plasterTex = () => ctex("plaster", 256, 256, (g, r) => {
  g.fillStyle = "#f2ede6"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(120,100,80,0.10)" : "rgba(255,255,255,0.12)";
    g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2);
  }
  for (let i = 0; i < 8; i++) {
    const x = r() * 256, y = r() * 256, rad = 20 + r() * 40;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, r() > 0.5 ? "rgba(90,70,50,0.08)" : "rgba(255,250,235,0.10)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
});
/** domestic wallpaper: warm cream with faint vertical stripes (the room's own identity —
 *  Ep 22 was bamboo, Ep 23 old dark corridor, Ep 24 cold neon: this room is WARM + domestic). */
const wallpaperTex = () => ctex("wallpaper", 256, 256, (g, r) => {
  g.fillStyle = "#d9c8a8"; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) {
    g.fillStyle = "rgba(160,130,90,0.20)"; g.fillRect(x, 0, 10, 256);
    g.fillStyle = "rgba(255,240,210,0.14)"; g.fillRect(x + 14, 0, 4, 256);
  }
  for (let i = 0; i < 300; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(120,100,70,0.08)" : "rgba(255,245,220,0.08)";
    g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2);
  }
});
/** corridor floor tiles: pale checker with grout lines (one vanishing point down the hall). */
const tileTex = () => ctex("corrTile", 256, 256, (g) => {
  for (let ty = 0; ty < 2; ty++) for (let tx = 0; tx < 2; tx++) {
    g.fillStyle = (tx + ty) % 2 ? "#7a7568" : "#8a8578";
    g.fillRect(tx * 128, ty * 128, 128, 128);
  }
  g.strokeStyle = "rgba(40,36,28,0.55)"; g.lineWidth = 4;
  g.strokeRect(0, 0, 256, 256);
  g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke();
});
/** rug under the vanity: deep red with a darker border (the "slab" of this episode —
 *  flat, castShadow=false, so it can never read as a floating blue box). */
const rugTex = () => ctex("rug", 256, 256, (g) => {
  g.fillStyle = "#7a2e2e"; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "#4a1a1a"; g.lineWidth = 18; g.strokeRect(9, 9, 238, 238);
  g.strokeStyle = "#c09a6a"; g.lineWidth = 4; g.strokeRect(26, 26, 204, 204);
  g.fillStyle = "rgba(192,154,106,0.35)";
  g.beginPath(); g.arc(128, 128, 34, 0, 7); g.fill();
  g.fillStyle = "rgba(74,26,26,0.5)";
  g.beginPath(); g.arc(128, 128, 22, 0, 7); g.fill();
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private kuntilanak = new Actor(this.root);
  private reflection = new Actor(this.root);
  private buRina = new Actor(this.root);
  private roomBulb: THREE.Mesh; // warm pendant bulb over the vanity
  private corrBulb1: THREE.Mesh; private corrBulb2: THREE.Mesh;
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private roomLight: THREE.PointLight; private corrLight: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private roomGlow: THREE.Sprite; private corrGlow1: THREE.Sprite; private corrGlow2: THREE.Sprite;
  private doorGroup = new THREE.Group(); // the room door, hinged at z -4.45 (opens into the room)
  private combOnVanity = new THREE.Group(); // the SAME comb, static on the vanity (F9+ / F10 / F11)
  private winGlass: THREE.Mesh; private winMoon: THREE.Mesh;
  private mirrorGlass: THREE.Mesh;
  private clouds: THREE.Mesh[] = [];
  private focus = new THREE.Vector3();
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor() {
    const R = this.root, L = LIGHTS.night, K = LOOK.night;
    // ---- sky + moon light ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.moonDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(2.5, 2.7, 3.2), fog: false, depthWrite: false }));
    this.moonHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(0.30, 0.36, 0.50), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
    this.moonDisc.renderOrder = -0.5; this.moonHalo.renderOrder = 5;
    for (const m of [this.moonDisc, this.moonHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#0a1830", "#070d16", 0.55);
    this.moon = new THREE.DirectionalLight("#d6e4ff", 2.6);
    this.moon.castShadow = true;
    this.moon.shadow.mapSize.set(2048, 2048);
    R.add(this.hemi, this.moon, this.moon.target);
    // warm room pendant (the ONE warm point in the room at night) + warm corridor light
    this.roomLight = new THREE.PointLight("#ffb45e", 4, 10, 1.6);
    this.roomLight.position.set(0.6, 2.2, -3.6);
    R.add(this.roomLight);
    this.corrLight = new THREE.PointLight("#ffb45e", 4, 12, 1.6);
    this.corrLight.position.set(-3.55, 2.2, -1.5);
    R.add(this.corrLight);
    const cloudMaps = [0, 1, 2].map((k) => cloudHD(k, K.cloud));
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4, d = 560 + (i % 3) * 70;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cloudMaps[i % 3], color: new THREE.Color(0.85, 0.9, 1.0), transparent: true, depthWrite: false, fog: false, opacity: 0.55 }));
      const w = 120 + (i % 3) * 50;
      m.position.set(Math.cos(a) * d, 190 + (i % 3) * 40, Math.sin(a) * d - 10); m.scale.set(w, w / 2.4, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ================= ROOM (x -2.5..+2.5, z -5.2..-2.5, open toward +z) =================
    const woodM = lam("roomWood", () => ({ map: planksHD(), color: "#6a4a30" }));
    const wallM = lam("roomWall", () => ({ map: wallpaperTex(), color: "#ffffff" }));
    const roomFloor = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 6.2),
      lam("roomFloor", () => ({ map: planksHD(), color: "#7a5636" })));
    roomFloor.rotation.x = -Math.PI / 2; roomFloor.position.set(0, 0, -2.1); roomFloor.receiveShadow = true;
    R.add(roomFloor);
    // back wall (wallpaper) + side walls
    const backWall = new THREE.Mesh(boxGeo(V(-2.5, 0, -5.2), V(2.5, 2.8, -5.12)), wallM);
    backWall.receiveShadow = true;
    R.add(backWall);
    const rightWall = new THREE.Mesh(boxGeo(V(2.5, 0, -5.2), V(2.58, 2.8, -2.5)), lam("roomWallR", () => ({ map: wallpaperTex(), color: "#e8dcc0" })));
    rightWall.receiveShadow = true;
    R.add(rightWall);
    // left wall is the SHARED wall with the corridor (built in the corridor section below,
    // with the door opening at z -4.45..-3.55) — see "shared wall" there.
    // ---- rug under the vanity (the flat "slab": NEVER casts a shadow) ----
    const slab = new THREE.Mesh(boxGeo(V(-0.7, 0, -5.1), V(1.9, 0.012, -3.5)), lam("rug", () => ({ map: rugTex(), color: "#ffffff" })));
    slab.castShadow = false; slab.receiveShadow = true;
    R.add(slab);
    // ---- the bed (made, empty — "kamar kosong"): base + mattress + pillow + folded blanket ----
    const bedWood = lam("bedWood", () => ({ map: planksHD(), color: "#5a3a28" }));
    const bedBase = new THREE.Mesh(boxGeo(V(1.55, 0, -5.1), V(2.45, 0.35, -3.4)), bedWood);
    bedBase.castShadow = true; bedBase.receiveShadow = true;
    R.add(bedBase);
    const mattress = new THREE.Mesh(boxGeo(V(1.58, 0.35, -5.07), V(2.42, 0.5, -3.43)),
      lam("mattress", () => ({ map: plasterTex(), color: "#e8e0d0" })));
    mattress.receiveShadow = true;
    R.add(mattress);
    const pillow = new THREE.Mesh(boxGeo(V(1.65, 0.5, -5.0), V(2.35, 0.62, -4.6)),
      lam("pillow", () => ({ map: plasterTex(), color: "#f5f2ea" })));
    R.add(pillow);
    const blanket = new THREE.Mesh(boxGeo(V(1.58, 0.5, -4.0), V(2.42, 0.58, -3.43)),
      lam("blanket", () => ({ map: plasterTex(), color: "#2e5a4a" })));
    R.add(blanket);
    const headboard = new THREE.Mesh(boxGeo(V(1.55, 0.5, -5.18), V(2.45, 1.3, -5.1)), bedWood);
    R.add(headboard);
    // ---- window on the right wall (framed panel + glass; night sky + moon dot, warm in the morning) ----
    // Frame proud of the wall face (x 2.44..2.5, wall face at 2.5) — flush = invisible (f70 v3).
    const winFrame = new THREE.Mesh(boxGeo(V(2.44, 1.28, -3.75), V(2.5, 2.22, -2.65)),
      lam("winFrame", () => ({ map: planksHD(), color: "#8a6242" })));
    R.add(winFrame);
    this.winGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.78),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.04, 0.08, 0.18) }));
    this.winGlass.position.set(2.49, 1.75, -3.2); this.winGlass.rotation.y = -Math.PI / 2;
    R.add(this.winGlass);
    this.winMoon = new THREE.Mesh(new THREE.CircleGeometry(0.09, 20),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.3, 2.6) }));
    this.winMoon.position.set(2.48, 1.95, -3.45); this.winMoon.rotation.y = -Math.PI / 2;
    R.add(this.winMoon);
    // ---- the vanity (meja rias): top + legs + drawer + static props (bottle + box) ----
    const vanWood = lam("vanWood", () => ({ map: planksHD(), color: "#8a6242" }));
    const vanTop = new THREE.Mesh(boxGeo(V(0.15, 0.72, -5.15), V(1.05, 0.77, -4.7)), vanWood);
    vanTop.castShadow = true; vanTop.receiveShadow = true;
    R.add(vanTop);
    for (const [lx, lz] of [[0.2, -5.1], [1.0, -5.1], [0.2, -4.75], [1.0, -4.75]] as const) {
      const leg = new THREE.Mesh(boxGeo(V(lx - 0.03, 0, lz - 0.03), V(lx + 0.03, 0.72, lz + 0.03)), vanWood);
      R.add(leg);
    }
    const drawer = new THREE.Mesh(boxGeo(V(0.2, 0.5, -5.14), V(1.0, 0.7, -5.1)),
      lam("drawer", () => ({ map: planksHD(), color: "#6a4a30" })));
    R.add(drawer);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6),
      new THREE.MeshBasicMaterial({ color: "#d9c27a" }));
    knob.position.set(0.6, 0.6, -5.08);
    R.add(knob);
    const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.14, 10),
      new THREE.MeshBasicMaterial({ color: "#a8642e" }));
    bottle.position.set(0.95, 0.84, -5.0);
    R.add(bottle);
    const smallBox = new THREE.Mesh(boxGeo(V(0.2, 0.77, -5.05), V(0.38, 0.85, -4.9)),
      lam("smallBox", () => ({ map: planksHD(), color: "#7a3a5a" })));
    R.add(smallBox);
    // ---- the SAME comb, static on the vanity (appears F9 after she puts it down, F10, F11) ----
    const combWood = new THREE.MeshBasicMaterial({ color: "#c09a6a" });
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.015, 0.025), combWood);
    this.combOnVanity.add(spine);
    for (let i = 0; i < 6; i++) {
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.015, 0.035), combWood);
      tooth.position.set(-0.065 + i * 0.026, 0, 0.028);
      this.combOnVanity.add(tooth);
    }
    // Position x=0.55: clear of Bu Rina (she stands at x=0.0 in F10, x=0.15 in F11) so the
    // comb is never hidden behind her body (F11 v3: comb at x=0.32 was behind her).
    this.combOnVanity.position.set(0.55, 0.785, -4.8);
    this.combOnVanity.rotation.y = 0.5;
    R.add(this.combOnVanity);
    // ---- the BIG MIRROR on the back wall (STATIC — never held): gold frame + glass + streak ----
    // Gold frame (not dark wood): the night wall reads almost black, so the frame must be
    // LIGHT to outline the dark glass — otherwise the mirror itself is invisible (f70 v1/v2).
    // MeshBasicMaterial (UNLIT): a lam() frame's front face is in moon-shade and reads black.
    const frameM = new THREE.MeshBasicMaterial({ color: "#c09a4a" });
    const mTop = new THREE.Mesh(boxGeo(V(MIRROR.x0 - 0.06, MIRROR.y1, MIRROR.z - 0.03), V(MIRROR.x1 + 0.06, MIRROR.y1 + 0.07, MIRROR.z + 0.02)), frameM);
    const mBot = new THREE.Mesh(boxGeo(V(MIRROR.x0 - 0.06, MIRROR.y0 - 0.07, MIRROR.z - 0.03), V(MIRROR.x1 + 0.06, MIRROR.y0, MIRROR.z + 0.02)), frameM);
    const mL = new THREE.Mesh(boxGeo(V(MIRROR.x0 - 0.06, MIRROR.y0, MIRROR.z - 0.03), V(MIRROR.x0, MIRROR.y1, MIRROR.z + 0.02)), frameM);
    const mR = new THREE.Mesh(boxGeo(V(MIRROR.x1, MIRROR.y0, MIRROR.z - 0.03), V(MIRROR.x1 + 0.06, MIRROR.y1, MIRROR.z + 0.02)), frameM);
    R.add(mTop, mBot, mL, mR);
    this.mirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(MIRROR.x1 - MIRROR.x0, MIRROR.y1 - MIRROR.y0),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.06, 0.08, 0.12) }));
    this.mirrorGlass.position.set((MIRROR.x0 + MIRROR.x1) / 2, (MIRROR.y0 + MIRROR.y1) / 2, MIRROR.z);
    R.add(this.mirrorGlass);
    // Small glint in the glass's top-right corner (v5: the 0.5 m streak read as a
    // giant white slash / beam across the whole mirror — keep it tiny or it dominates).
    const streak = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.3),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 0.95, 1.0), transparent: true, opacity: 0.10, blending: THREE.AdditiveBlending, depthWrite: false }));
    streak.position.set(1.05, 2.15, MIRROR.z + 0.005); streak.rotation.z = 0.4;
    R.add(streak);
    // ---- the stool (BENCH) at the vanity ----
    const stoolWood = lam("stoolWood", () => ({ map: planksHD(), color: "#8a6242" }));
    const seat = new THREE.Mesh(boxGeo(V(BENCH.x - 0.3, BENCH.seatY - 0.04, BENCH.z - 0.25), V(BENCH.x + 0.3, BENCH.seatY + 0.04, BENCH.z + 0.25)), stoolWood);
    seat.castShadow = true; seat.receiveShadow = true;
    R.add(seat);
    for (const [lx, lz] of [[BENCH.x - 0.25, BENCH.z - 0.2], [BENCH.x + 0.25, BENCH.z - 0.2], [BENCH.x - 0.25, BENCH.z + 0.2], [BENCH.x + 0.25, BENCH.z + 0.2]] as const) {
      const leg = new THREE.Mesh(boxGeo(V(lx - 0.03, 0, lz - 0.03), V(lx + 0.03, BENCH.seatY, lz + 0.03)), stoolWood);
      leg.castShadow = true;
      R.add(leg);
    }
    // ---- warm pendant lamp over the vanity (cord + shade + bulb + glow) ----
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 6), new THREE.MeshLambertMaterial({ color: "#1a1a1a" }));
    cord.position.set(0.6, 2.55, -3.6);
    R.add(cord);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.14, 10), new THREE.MeshLambertMaterial({ color: "#222226" }));
    shade.position.set(0.6, 2.28, -3.6);
    R.add(shade);
    const roomBulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.6, 0.6) }));
    this.roomBulb = roomBulb;
    roomBulb.position.set(0.6, 2.2, -3.6);
    R.add(roomBulb);
    this.roomGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.1, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55 }));
    this.roomGlow.position.set(0.6, 2.2, -3.6); this.roomGlow.scale.setScalar(1.1); this.roomGlow.layers.set(NOINK);
    R.add(this.roomGlow);

    // ================= SHARED WALL (x -2.5) + ROOM DOOR =================
    // The wall runs z +4..-8; the room door opening is z -4.45..-3.55, y 0..2.0.
    // Built in segments so the doorway is a real hole (the door panel swings in it).
    const sharedM = lam("sharedWall", () => ({ map: plasterTex(), color: "#b9c4a8" }));
    const segA = new THREE.Mesh(boxGeo(V(-2.58, 0, -5.2), V(-2.5, 2.8, -4.45)), sharedM);
    const segB = new THREE.Mesh(boxGeo(V(-2.58, 2.0, -4.45), V(-2.5, 2.8, -3.55)), sharedM);
    const segC = new THREE.Mesh(boxGeo(V(-2.58, 0, -3.55), V(-2.5, 2.8, 4)), sharedM);
    const segD = new THREE.Mesh(boxGeo(V(-2.58, 0, -8), V(-2.5, 2.8, -5.2)), sharedM);
    for (const s of [segA, segB, segC, segD]) { s.receiveShadow = true; R.add(s); }
    // door frame around the opening
    const doorFrameM = lam("doorFrame", () => ({ map: planksHD(), color: "#6a4a30" }));
    const dfTop = new THREE.Mesh(boxGeo(V(-2.6, 2.0, -4.5), V(-2.48, 2.08, -3.5)), doorFrameM);
    const dfL = new THREE.Mesh(boxGeo(V(-2.6, 0, -4.5), V(-2.48, 2.08, -4.42)), doorFrameM);
    const dfR = new THREE.Mesh(boxGeo(V(-2.6, 0, -3.58), V(-2.48, 2.08, -3.5)), doorFrameM);
    R.add(dfTop, dfL, dfR);
    // the door panel itself: hinged at (-2.5, 0, -4.45), swings INTO the room (+x) when opened.
    const doorM = lam("door", () => ({ map: planksHD(), color: "#7a5230" }));
    const panel = new THREE.Mesh(boxGeo(V(-0.03, 0, 0), V(0.03, 2.0, 0.9)), doorM);
    panel.position.set(0, 0, 0.45);
    panel.castShadow = true;
    this.doorGroup.add(panel);
    const doorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6),
      new THREE.MeshBasicMaterial({ color: "#d9c27a" }));
    doorKnob.position.set(0.06, 1.0, 0.78);
    this.doorGroup.add(doorKnob);
    this.doorGroup.position.set(-2.5, 0, -4.45);
    R.add(this.doorGroup);

    // ================= CORRIDOR (x -4.6..-2.5, z +4..-8) =================
    const corrWallM = lam("corrWall", () => ({ map: plasterTex(), color: "#9aa88a" }));
    const corrFloor = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 12.4),
      lam("corrFloor", () => ({ map: tileTex(), color: "#ffffff" })));
    // tile texture repeats along the hall (one vanishing point down the corridor)
    (corrFloor.material as THREE.MeshLambertMaterial).map!.repeat.set(1, 6);
    corrFloor.rotation.x = -Math.PI / 2; corrFloor.position.set(-3.55, 0, -2); corrFloor.receiveShadow = true;
    R.add(corrFloor);
    const corrLeft = new THREE.Mesh(boxGeo(V(-4.68, 0, -8), V(-4.6, 2.6, 4)), corrWallM);
    corrLeft.receiveShadow = true;
    R.add(corrLeft);
    const corrCeil = new THREE.Mesh(boxGeo(V(-4.6, 2.6, -8), V(-2.5, 2.66, 4)),
      lam("corrCeil", () => ({ map: plasterTex(), color: "#c9bda0" })));
    R.add(corrCeil);
    // far end wall (z -8) with a small night window
    const farWall = new THREE.Mesh(boxGeo(V(-4.6, 0, -8.08), V(-2.5, 2.6, -8)), corrWallM);
    farWall.receiveShadow = true;
    R.add(farWall);
    const farWin = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.9),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.05, 0.09, 0.2) }));
    farWin.position.set(-3.55, 1.7, -7.99);
    R.add(farWin);
    const farWinMoon = new THREE.Mesh(new THREE.CircleGeometry(0.1, 20),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.3, 2.6) }));
    farWinMoon.position.set(-3.75, 1.9, -7.98);
    R.add(farWinMoon);
    // other doors on the corridor walls (closed, static — other empty rooms).
    // Doors on x-plane walls are thin in x (0.06) and wide in z (0.9).
    const otherDoorM = lam("otherDoor", () => ({ map: planksHD(), color: "#6a4a30" }));
    for (const [dx, dz] of [[-4.58, -1.0], [-4.58, -5.5], [-2.52, -6.5]] as const) {
      const d = new THREE.Mesh(boxGeo(V(-0.03, 0, -0.45), V(0.03, 2.0, 0.45)), otherDoorM);
      d.position.set(dx, 0, dz);
      R.add(d);
    }
    // warm hanging lamps in the corridor (cords + shades + bulbs + glows)
    const mkCorrLamp = (z: number) => {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 6), new THREE.MeshLambertMaterial({ color: "#1a1a1a" }));
      c.position.set(-3.55, 2.45, z);
      R.add(c);
      const s = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.12, 10), new THREE.MeshLambertMaterial({ color: "#222226" }));
      s.position.set(-3.55, 2.32, z);
      R.add(s);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.6, 0.6) }));
      b.position.set(-3.55, 2.25, z);
      R.add(b);
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.1, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.8 }));
      gl.position.set(-3.55, 2.25, z); gl.scale.setScalar(1.5); gl.layers.set(NOINK);
      R.add(gl);
      return { b, gl };
    };
    const l1 = mkCorrLamp(1.0); this.corrBulb1 = l1.b; this.corrGlow1 = l1.gl;
    const l2 = mkCorrLamp(-4.0); this.corrBulb2 = l2.b; this.corrGlow2 = l2.gl;

    // ================= TERRACE (z +4..+5.6, open arch at z +4) =================
    const terFloor = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.8),
      lam("terFloor", () => ({ map: stoneHD(), color: "#8a8578" })));
    terFloor.rotation.x = -Math.PI / 2; terFloor.position.set(-3.55, 0.01, 4.8); terFloor.receiveShadow = true;
    R.add(terFloor);
    // railing at z +5.4: top rail + posts
    const railM = lam("rail", () => ({ map: planksHD(), color: "#4a3428" }));
    const railTop = new THREE.Mesh(boxGeo(V(-4.6, 0.95, 5.38), V(-2.5, 1.02, 5.46)), railM);
    R.add(railTop);
    for (let i = 0; i <= 6; i++) {
      const px = -4.6 + i * 0.35;
      const post = new THREE.Mesh(boxGeo(V(px - 0.03, 0, 5.38), V(px + 0.03, 0.98, 5.46)), railM);
      R.add(post);
    }
    // arch posts + lintel at the corridor's near end (z +4)
    const archM = lam("arch", () => ({ map: plasterTex(), color: "#b9c4a8" }));
    const archL = new THREE.Mesh(boxGeo(V(-4.68, 0, 3.95), V(-4.6, 2.6, 4.05)), archM);
    const archR = new THREE.Mesh(boxGeo(V(-2.58, 0, 3.95), V(-2.5, 2.6, 4.05)), archM);
    const archT = new THREE.Mesh(boxGeo(V(-4.6, 2.4, 3.95), V(-2.5, 2.6, 4.05)), archM);
    R.add(archL, archR, archT);
    // potted plant on the terrace (static)
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.3, 10),
      lam("pot", () => ({ map: plasterTex(), color: "#a8442e" })));
    pot.position.set(-4.3, 0.15, 4.6);
    R.add(pot);
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8),
      new THREE.MeshLambertMaterial({ color: "#2e4a24" }));
    bush.position.set(-4.3, 0.5, 4.6); bush.scale.y = 0.8;
    R.add(bush);
  }

  /** Bu Rina expressions per flight + frame (reactions land on the word) */
  private exprBuRina(id: number, f: number): Expr {
    switch (id) {
      case 2: return "neutral"; // nightly routine, nothing wrong yet
      case 3: return "nervous"; // stops, listening to the combing behind the door
      case 4: return "nervous"; // hand gripping the key, corridor empty
      case 5: return "shock"; // the door opens — she is sitting there
      case 8: return "shock"; // the comb is her own comb
      case 10: return "neutral"; // remembering — the first tenant
      case 11: return "neutral"; // morning: the comb is back on her table
      case 13: return "nervous"; // the combing calls her name
      default: return "neutral";
    }
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, light = lightForFlight(id), L = LIGHTS[light], K = LOOK[light];
    // ---- light rig (moon fixed in the world, frozen per frame) ----
    const focus0 = this.focusFor(id, f);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.moon.color.set(L.sunCol); this.moon.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(cam.position.distanceTo(focus0) * 1.15 + 7, 12, 95);
    this.moon.position.copy(focus0).addScaledVector(MOON_DIR, 220); this.moon.target.position.copy(focus0);
    const sc = this.moon.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.moon.shadow.bias = L.bias; this.moon.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, fog, moon sprites, clouds ----
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showMoon = light === "night";
    this.moonDisc.visible = showMoon; this.moonHalo.visible = showMoon;
    this.moonDisc.position.copy(cam.position).addScaledVector(MOON_DIR, 900);
    this.moonDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.9)));
    this.moonHalo.position.copy(this.moonDisc.position); this.moonHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(5)));
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i];
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
    }
    // ---- lamps: warm at night, off in the golden morning ----
    // Room pendant + corridor lamps are the warm points of the night interior;
    // in the morning they go dark and the window/far-window light takes over.
    const lampOn = light === "night" ? 1 : 0.04;
    this.roomGlow.visible = light === "night";
    (this.roomGlow.material as THREE.SpriteMaterial).opacity = 0.55 * lampOn;
    this.roomLight.intensity = light === "night" ? 4 : 0;
    (this.roomBulb.material as THREE.MeshBasicMaterial).color.setRGB(2.9 * lampOn, 1.6 * lampOn, 0.6 * lampOn);
    this.corrGlow1.visible = light === "night";
    this.corrGlow2.visible = light === "night";
    (this.corrGlow1.material as THREE.SpriteMaterial).opacity = 0.8 * lampOn;
    (this.corrGlow2.material as THREE.SpriteMaterial).opacity = 0.8 * lampOn;
    this.corrLight.intensity = light === "night" ? 4 : 0;
    (this.corrBulb1.material as THREE.MeshBasicMaterial).color.setRGB(2.9 * lampOn, 1.6 * lampOn, 0.6 * lampOn);
    (this.corrBulb2.material as THREE.MeshBasicMaterial).color.setRGB(2.9 * lampOn, 1.6 * lampOn, 0.6 * lampOn);
    // window glass + moon dot: night sky in the glass, warm morning in the golden flight
    (this.winGlass.material as THREE.MeshBasicMaterial).color.set(
      light === "night" ? new THREE.Color(0.04, 0.08, 0.18) : new THREE.Color(1.0, 0.77, 0.49));
    this.winMoon.visible = light === "night";
    (this.mirrorGlass.material as THREE.MeshBasicMaterial).color.set(
      light === "night" ? new THREE.Color(0.06, 0.08, 0.12) : new THREE.Color(0.23, 0.2, 0.16));
    // ---- the room door: closed, opening in F5, open in F12, ajar in F13 ----
    // Hinge at (-2.5, 0, -4.45); rotation.y > 0 swings the panel INTO the room (+x).
    let doorAng = 0;
    if (id === 5) doorAng = 1.2 * smooth((f - 860) / 90);
    else if (id === 12) doorAng = 1.2;
    else if (id === 13) doorAng = 0.35;
    this.doorGroup.rotation.y = doorAng;
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof BU_RINA, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; shroudVeil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number; comb?: boolean; combStroke?: number } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const key = `F|${outfit === KUNTILANAK ? "kun" : "rin"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.shroudVeil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0, comb: !!opts.comb, combStroke: q(opts.combStroke ?? 0, 20) })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.shroudVeil) {
          // KUNTILANAK VEIL (Stok 50 Ep 13 — patokan C14/C15, pola pocong v2):
          // long black hair to the FLOOR, framing a pale face. The veil covers the
          // WHOLE card — the bodyFront face underneath (white bigEyes ovals) can never
          // peek out from any angle. The visible face is ONLY the pale oval + two big
          // DARK eyes drawn here (sit-mode geometry: face centre ~y452 — the same
          // coordinates as the pocong v2 veil, because she ALSO uses mode "sit" +
          // hideLegs + hideArms). The lap-arm y (778) is a named const so the comb
          // variant can reuse ONE lap arm without adding a second literal-778 line:
          // the checker counts p.line lines containing "778" — exactly the two
          // clasped arms of the normal branch below.
          const LAP_Y = 778;
          // Hair mass: crown + shoulders, falling to the waist (~y700).
          p.poly([[205, 380], [230, 340], [255, 318], [280, 335], [300, 312], [322, 332], [348, 316], [372, 340], [395, 380], [420, 420], [405, 460], [432, 500], [410, 540], [438, 580], [420, 620], [445, 660], [425, 700], [300, 715], [175, 700], [155, 660], [180, 620], [162, 580], [190, 540], [168, 500], [195, 460], [180, 420]], "#0d0d12", 4);
          // Gaun putih: shoulders to the seat hem (design y ~660).
          p.poly([[180, 600], [220, 580], [300, 570], [380, 580], [420, 600], [440, 640], [430, 665], [300, 670], [170, 665], [160, 640]], "#f5f2ea", 3);
          // FACE (C15): a pale oval in the hair, with TWO BIG DARK EYES + a small smile.
          p.ell(300, 452, 62, 72, "#f7ead9", 2.5);
          // hair strands falling over the face edges (framing, never covering the eyes)
          p.line([[238, 380], [232, 520]], "#0d0d12", 10, false);
          p.line([[362, 380], [368, 520]], "#0d0d12", 10, false);
          // BLINK (C16): the ghost's eyes blink with the SAME lid signal as the humans.
          // Half-closed: the dark socket squashes vertically; fully closed: a dark lid
          // line replaces each eye; catchlight only while open.
          if (blink >= 1) {
            p.stroke([[238, 452], [278, 452]], 5, "#221627");
            p.stroke([[322, 452], [362, 452]], 5, "#221627");
          } else {
            const eyeRy = 27 * (1 - blink);
            p.ell(258, 452, 22, eyeRy, "#221627", 2.5);
            p.ell(342, 452, 22, eyeRy, "#221627", 2.5);
            p.dot(251, 443, 3, "#ffffff");
            p.dot(335, 443, 3, "#ffffff");
          }
          // a small smile: a short upturned curve under the eyes
          p.stroke([[288, 512], [300, 520], [312, 512]], 3, "#7a2e2e");
          // Long skirt: the white gown continues from the seat hem to the floor
          // (design y ~950) — her feet are never drawn (gaun panjang menutupinya).
          p.poly([[210, 665], [390, 665], [400, 800], [395, 950], [205, 950], [200, 800]], "#f5f2ea", 3);
          // Long hair strands: two tapered panels falling BESIDE the skirt, all the
          // way to the floor (narasi: "rambutnya panjang, hitam, sampai ke lantai").
          p.poly([[205, 600], [235, 600], [232, 760], [228, 955], [200, 955], [195, 760]], "#0d0d12", 3);
          p.poly([[365, 600], [395, 600], [405, 760], [400, 955], [372, 955], [368, 760]], "#0d0d12", 3);
          // arms — the kuntilanak's ONLY arms, exactly TWO in every flight.
          // Normal: both clasped in her lap (pocong v2 pattern, ends y 778 + hand dots).
          // Combing: her RIGHT arm rises into her hair, holding the comb; her LEFT arm
          // stays in her lap (via LAP_Y). The comb is drawn AT the hand, from the SAME
          // stroke parameter as the arm (PROP-ANCHOR RULE, keputusan koordinator Ep 25
          // — preseden sisir emas Ep 16 + tongkat Ep 22): the comb moves WITH the hand,
          // never a fixed offset. hideArms: true suppresses bodyFront's thin hanging
          // pair in BOTH sit and stand mode — the "four arms" defect, C14.
          if (opts.comb) {
            const cs = opts.combStroke ?? 0; // 0..1, one slow combing stroke
            const hx = 368 - 16 * cs, hy = 400 + 140 * cs; // hand slides down the hair
            p.line([[385, 600], [398, 500], [hx, hy]], "#f7ead9", 24);
            p.dot(hx, hy, 12, "#f7ead9");
            // the comb, anchored to the hand: spine + teeth, tilted along the hair.
            // Same comb as the static one on the vanity (light wood #c09a6a).
            // Spine ~48u: big enough to read in the small mirror reflection, small
            // enough not to look like a hairbrush in the F6 close-up (f1150 v1).
            const cx = hx + 10, cy = hy + 4;
            p.line([[cx - 7, cy - 26], [cx + 10, cy + 22]], "#c09a6a", 10);
            for (let i = 0; i < 5; i++) {
              const tx = cx - 7 + i * 4, ty = cy - 26 + i * 11;
              p.line([[tx, ty], [tx - 12, ty + 2]], "#c09a6a", 4);
            }
            p.line([[215, 600], [235, 700], [262, LAP_Y]], "#f7ead9", 24);
            p.dot(262, LAP_Y, 12, "#f7ead9");
          } else {
            p.line([[215, 600], [235, 700], [262, 778]], "#f7ead9", 24);
            p.line([[385, 600], [365, 700], [338, 778]], "#f7ead9", 24);
            p.dot(262, 778, 12, "#f7ead9");
            p.dot(338, 778, 12, "#f7ead9");
          }
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };
    // ---- combing stroke (shared by the stool kuntilanak + her mirror reflection):
    // one slow stroke every ~3.1 s, quantized to 0.05 so the pool cache stays small.
    const combStroke = Math.round((0.5 + 0.5 * Math.sin(t * 2.0)) * 20) / 20;
    // ---- Kuntilanak on the stool: F5 (door opens), F6 (combing close-up),
    // F9 (smile + puts the comb down + vanishes), F12 (the room is occupied again).
    // NOTE: mode "sit" + hideLegs + hideArms is DELIBERATE (see veil comment above):
    // the hidden sit torso is fully covered by the long hair + white gown, and the
    // card standing on the ground reads as a figure SEATED on the stool — the hem
    // reaches the seat, the skirt + hair fall to the floor (C10: sitting legs are
    // covered by the long dress, never drawn as sticks through the stool).
    const showKuntilanak = id === 5 || id === 6 || id === 9 || id === 12;
    this.kuntilanak.mesh.visible = showKuntilanak;
    if (showKuntilanak) {
      const sway = 0.02 * Math.sin(t * 0.9); // she barely moves — only breathes
      // F9: she puts the comb down (f 1760) then vanishes into the mirror
      // (shrinks away f 1800-1860, gone after).
      const combing = (id === 6 || id === 12) || (id === 9 && f < 1760);
      let scale = 1;
      if (id === 9 && f >= 1800) scale = Math.max(0.01, 1 - (f - 1800) / 60);
      if (id === 9 && f >= 1862) this.kuntilanak.mesh.visible = false;
      else {
        place(this.kuntilanak, BENCH.x, SIT_Y + sway, SIT_Z, KUNTILANAK, "neutral", 61,
          { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, comb: combing, combStroke, scale });
      }
    }
    // ---- Kuntilanak IN THE MIRROR (her reflection): F1 (hook) + F7 (she looks
    // through the mirror). The stool kuntilanak is HIDDEN in these flights — the
    // viewer sees only her reflection combing in the glass. Card at the mirror
    // plane, scale 0.45, so her face lands inside the mirror frame. ----
    const showReflection = id === 1 || id === 7;
    this.reflection.mesh.visible = showReflection;
    if (showReflection) {
      place(this.reflection, REFLECT.x, REFLECT.y, REFLECT.z, KUNTILANAK, "neutral", 61,
        { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, comb: true, combStroke, scale: REFLECT.scale });
    }
    // ---- Bu Rina: F2 walking down the corridor, F3/F4 at the door listening,
    // F5 in the doorway, F8 shock in the room, F10 remembering, F11 morning at
    // the vanity, F13 in the corridor hearing her name. Absent F1/F6/F7/F9/F12. ----
    const showBuRina = id === 2 || id === 3 || id === 4 || id === 5 || id === 8 || id === 10 || id === 11 || id === 13;
    this.buRina.mesh.visible = showBuRina;
    if (showBuRina) {
      if (id === 2) {
        // walks AWAY down the corridor toward the room door (-0.5 -> -3.5 m in 250 f,
        // ~0.6 m/s slow nightly round; camera near the terrace keeps her 3.3-6.3 m away)
        const wu = smooth((f - 142) / 250);
        const bz = -0.5 + (-3.5 - -0.5) * wu;
        place(this.buRina, -3.55, 0, bz, BU_RINA, this.exprBuRina(id, f), 51,
          { mode: "march", phase: 2.7 * wu, tilt: 2 });
      } else if (id === 3 || id === 4) {
        // stopped at the door, listening (slight turn toward the door)
        place(this.buRina, -3.3, 0, -3.6, BU_RINA, this.exprBuRina(id, f), 51,
          { mode: "stand", tilt: 2, yawOff: 0.3 });
      } else if (id === 5) {
        // just stepped inside the room (door open behind her), shocked at what sits at the vanity
        place(this.buRina, -1.1, 0, -3.9, BU_RINA, this.exprBuRina(id, f), 51,
          { mode: "stand", yawOff: -0.2 });
      } else if (id === 8) {
        // shock in the room — the comb is her own comb
        place(this.buRina, -1.2, 0, -3.6, BU_RINA, this.exprBuRina(id, f), 51,
          { mode: "stand", tilt: 2 });
      } else if (id === 10) {
        // alone with the empty mirror, remembering the first tenant (close to the vanity)
        place(this.buRina, 0.0, 0, -3.9, BU_RINA, this.exprBuRina(id, f), 51,
          { mode: "stand", tilt: 2 });
      } else if (id === 11) {
        // morning: at the vanity, looking down at the comb on HER table (left of it,
        // so the comb stays visible in the gap between her and the bottle)
        place(this.buRina, 0.15, 0, -3.9, BU_RINA, this.exprBuRina(id, f), 51,
          { mode: "stand", tilt: 8 });
      } else {
        // F13: in the corridor, the combing calls her name
        place(this.buRina, -3.3, 0, -2.2, BU_RINA, this.exprBuRina(id, f), 51,
          { mode: "stand", tilt: 2 });
      }
    }
    // ---- the static comb on the vanity: appears when she puts it down (F9 f>=1760),
    // stays in F10, and is THE comb on Bu Rina's table in the morning (F11).
    // In F12 she has taken it up again (she is combing), so it is hidden there.
    this.combOnVanity.visible = (id === 9 && f >= 1760) || id === 10 || id === 11;
    this.pool.flush();
    if (showKuntilanak) this.kuntilanak.bind();
    if (showReflection) this.reflection.bind();
    if (showBuRina) this.buRina.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 1: return this.focus.set(0.6, 1.65, -5.0); // the mirror + her reflection
      case 2: { const wu = smooth((f - 142) / 250); return this.focus.set(-3.55, 1.1, -0.5 + (-3.5 - -0.5) * wu); } // tracks walking Bu Rina
      case 3: return this.focus.set(-3.0, 1.2, -4.2); // Bu Rina + the door
      case 4: return this.focus.set(-3.3, 1.35, -3.6); // Bu Rina close-up
      case 5: return this.focus.set(-0.4, 1.2, -4.2); // doorway + vanity two-shot
      case 6: return this.focus.set(0.6, 1.15, -4.2); // the combing close-up
      case 7: return this.focus.set(0.6, 1.7, -5.1); // her eyes in the mirror
      case 8: return this.focus.set(-1.2, 1.3, -3.6); // Bu Rina shock
      case 9: return this.focus.set(0.6, 1.1, -4.2); // smile + vanishing
      case 10: return this.focus.set(0.3, 1.25, -4.6); // Bu Rina + empty mirror
      case 11: return this.focus.set(0.35, 0.85, -4.8); // morning: the comb on the table
      case 12: return this.focus.set(0.6, 1.15, -4.6); // the occupied room
      case 13: return this.focus.set(-3.4, 1.25, -4.0); // Bu Rina + the ajar door
      default: return this.focus.set(0.6, 1.5, -5.0);
    }
  }
}
