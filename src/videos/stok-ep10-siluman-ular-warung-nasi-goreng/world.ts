// The Siluman Ular Warung Nasi Goreng world: a moonlit roadside, Bang Udin's nasi
// goreng cart (wooden body + canopy + swaying yellow lamp, big wok over a blue flame),
// and a second minimal set — a dark alley (two walls, dirt floor) where she stops
// at the far end and her tail coils on the ground. Plus the golden morning, when a
// warm portion waits on the ground in front of the cart and a queue forms.
// One three.js scene, posed per frame from the flow timeline (story.ts).
// Implements FlowWorld: root + update(id, f, cam, scene) -> focus point.
//
// ANTI-DEFECT (lessons from Kuntilanak/Pocong): NO fog cards anywhere; NO held props
// (the plate sits ON THE GROUND, coins are never shown, nobody holds anything);
// NO beams/flashlights, so no NOINK cone risk at all. Night mood comes from LIGHT
// (moon key + warm cart lamp), never fog cards. Siluman rig = long black hair to the
// waist + two big dark eyes (C15) + exactly two thick arms (C14, hideArms — same
// sit-veil pattern as the pocong v2 / wewe). THE TAIL is a 3D ground coil, visible
// in F4 ONLY (one far shot from behind, down the alley) — never in any other flight.
import * as THREE from "three";
import { Pen, bodyFront, UDIN, SILUMAN, townsfolk, Expr } from "./toon";
import { lam, V, boxGeo } from "./build";
import { ctex, grassHD, cloudHD, rep, planksHD, roofHD } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, SU } from "./dcast";
import { dust } from "./pbrkit";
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

// ---- roadside layout: the nasi goreng cart at the road's edge ----
// The cart stands at (0, -6): counter front z -5.5, Udin behind it at z -6.9.
// The alley is a second minimal set at x ~-14: she stops at the far end (-14, -8.5),
// Udin peeks from behind the right wall's corner (-12.6, -3.5).
const CART = { x: 0, z: -6, topY: 1.05 }; // gerobak counter top
const UDIN_CART = { x: -0.2, z: -6.9 }; // Udin standing behind the cart
const SILUMAN_CART = { x: 0.9, z: -5.2 }; // she stands in front of the cart (customer side)
const SILUMAN_ALLEY = { x: -14, z: -8.5 }; // she stops at the far end of the alley
const UDIN_PEEK = { x: -12.6, z: -3.5 }; // Udin peeking from behind the wall corner (v3: deeper in the alley so the pulled-back F4 camera catches him at the right edge)
const PLATE = { x: 0.3, z: -4.6 }; // the warm portion on the ground in front of the cart
/** SIT_Y / SIT_Z (C10 — kept from the base, used for the plate's ground position):
 *  the plate sits ON THE GROUND (SIT_Y = 0), just in front of the cart. */
const BENCH = { x: 0, z: -4.3, seatY: 0.3 };
const SIT_Y = 0;
const SIT_Z = BENCH.z + 0.3; // -4.0, the plate's reference line in front of the cart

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
/** moon direction (fixed in the world: low behind-left, so the disc is IN the wide shots near the top) */
// v3 (Ep 7): azimuth narrowed to -0.35 and elevation to 0.22 so the moon disc sits inside the
// F1 wide (look swung left, az 13.3 deg): moon 10.3 deg off-axis, 17 deg above the look
// axis — fully in frame. The light is the same single moon for the whole roadside (C13).
const MOON_DIR = new THREE.Vector3(-0.35, 0.22, -0.8).normalize();
/** golden-morning sun direction (Ep 4 lesson): LIGHTS.golden.az only feeds the flow/planning
 *  tool, not the live render — the 3D light position comes from this vector. The sun sits
 *  low BEHIND the camera (az ~150, el ~7 deg) so it lights the cart + road warmly
 *  instead of leaving the whole scene in the cart's own shadow (which rendered all-blue). */
const SUN_DIR_GOLDEN = new THREE.Vector3(0.25, 0.12, 0.9).normalize();

/** dirt road texture (Ajayy 2026-12-09: the old flat brown plane read as a floating plank).
 *  512 wide (u across the road) x 1024 long (v along it, tiled x2 over the 20 m path):
 *  warm brown base, soft earth mottling, two darker wheel tracks, pebbles, grass
 *  encroaching at the edges + a dark contact strip where the dirt meets the grass. */
const dirtTex = () => ctex("dirtPath", 512, 1024, (g, r) => {
  g.fillStyle = "#4a3423"; g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 26; i++) { // large soft mottling, darker + lighter earth
    const x = r() * 512, y = r() * 1024, rad = 30 + r() * 90, dark = r() > 0.5;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, dark ? "rgba(46,30,16,0.35)" : "rgba(122,90,55,0.30)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
  for (const cx of [143, 369]) { // two wheel tracks running lengthwise, slightly wavy
    for (const [lw, col] of [[34, "rgba(38,24,12,0.5)"], [12, "rgba(20,12,6,0.35)"]] as const) {
      g.strokeStyle = col; g.lineWidth = lw; g.lineCap = "round"; g.beginPath();
      for (let y = 0; y <= 1024; y += 64) { const x = cx + Math.sin(y * 0.01 + cx) * 8; y === 0 ? g.moveTo(x, y) : g.lineTo(x, y); }
      g.stroke();
    }
  }
  for (let i = 0; i < 500; i++) { // pebbles
    const x = 20 + r() * 472, y = r() * 1024, rad = 1 + r() * 3.5;
    g.fillStyle = r() > 0.5 ? "rgba(190,160,120,0.55)" : "rgba(30,20,10,0.5)";
    g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
  for (let i = 0; i < 260; i++) { // grass encroaching at the edges
    const left = r() > 0.5;
    const x = left ? r() * 46 : 512 - r() * 46, y = r() * 1024;
    g.fillStyle = r() > 0.5 ? "rgba(96,140,60,0.7)" : "rgba(60,96,40,0.7)";
    g.beginPath(); g.arc(x, y, 2 + r() * 4, 0, 7); g.fill();
  }
  for (const [a, b] of [[0, 26], [512, 486]] as const) { // dark contact strip along both edges
    const gr = g.createLinearGradient(a, 0, b, 0);
    gr.addColorStop(0, "rgba(20,14,8,0.55)"); gr.addColorStop(1, "rgba(20,14,8,0)");
    g.fillStyle = gr; g.fillRect(Math.min(a, b), 0, 26, 1024);
  }
});
/** trapezoid dirt path with irregular edges: 3.6 m wide near, 1.6 m far (forced perspective),
 *  7 stations from z +8 to z -12, UV u across / v along (2 texture repeats). */
const PATH_X = 0.5;
const pathGeo = () => {
  const N = 7, z0 = 8, z1 = -12, w0 = 3.6, w1 = 1.6;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  let s = 7 * 9301 + 49297; const rr = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1), z = z0 + (z1 - z0) * u, w = w0 + (w1 - w0) * u;
    const j = (i === 0 || i === N - 1) ? 0 : (rr() - 0.5) * 0.5;
    pos.push(PATH_X - w / 2 + j, 0, z, PATH_X + w / 2 + j * 0.7, 0, z);
    uv.push(0, u * 2, 1, u * 2);
    if (i > 0) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
};
/** subtle plaster: near-white base + fine speckles + soft blotches; the lam() colour tints it per house. */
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

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private udin = new Actor(this.root);
  private siluman = new Actor(this.root);
  private buyer1 = new Actor(this.root);
  private buyer2 = new Actor(this.root);
  private queue1 = new Actor(this.root);
  private queue2 = new Actor(this.root);
  private queue3 = new Actor(this.root);
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private lampSwing = new THREE.Group(); // the hanging lamp (sways gently in the night wind)
  private flameGroup = new THREE.Group(); // wok + blue flame + rice (stove lit at night only)
  private tailCoil = new THREE.Group(); // THE TAIL — F4 only, a scaly coil on the alley floor
  private plateGroup = new THREE.Group(); // the warm portion on the ground (F6 morning only)
  private clouds: THREE.Mesh[] = [];
  private fireflies: ReturnType<typeof dust>;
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
    const cloudMaps = [0, 1, 2, 3].map((k) => cloudHD(k, K.cloud));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4, d = 560 + (i % 3) * 70;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cloudMaps[i % 4], color: new THREE.Color(0.85, 0.9, 1.0), transparent: true, depthWrite: false, fog: false, opacity: 0.55 }));
      const w = 120 + (i % 3) * 50;
      m.position.set(Math.cos(a) * d, 190 + (i % 3) * 40, Math.sin(a) * d - 10); m.scale.set(w, w / 2.4, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- ground: dark night grass + dirt path along the roadside ----
    const gtex = grassHD(); rep(gtex, 160, 160);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600),
      lam("ground", () => ({ map: gtex, color: "#3a4a3a" })));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -10); ground.receiveShadow = true;
    R.add(ground);
    const path = new THREE.Mesh(pathGeo(), lam("path", () => ({ map: dirtTex(), color: "#ffffff" })));
    path.receiveShadow = true;
    R.add(path);

    // ---- the nasi goreng cart: wooden body + counter, 2 poles, canopy roof, hanging lamp ----
    // (Ep 1 angkringan variant: same proven geometry, re-skinned as a nasi goreng cart.)
    // wood grain (planksHD) + roof tiles (roofHD) — flat colours read as cardboard at close-up (Ajayy 23:24).
    const woodM = lam("hutWood", () => ({ map: planksHD(), color: "#b08d63" }));
    const woodDark = lam("hutWoodDark", () => ({ map: planksHD(), color: "#7a5a3c" }));
    const roofM = lam("hutRoof", () => ({ map: roofHD("#2e2018"), color: "#ffffff" }));
    // SHADOW FIX (Ajayy 2026-12-10 02:02, "tiga pita biru diagonal"): the poles do NOT
    // cast shadows — same failure mode as the pos ronda posts (a 2.9 m pole throws a 9 m
    // moon shadow that reads as blue tape). The cart body still casts (short,
    // attached contact shadow), so the cart stays grounded.
    for (const [px, pz] of [[-1.1, -6.4], [1.1, -6.4]] as const) {
      const post = new THREE.Mesh(boxGeo(V(px - 0.07, 0, pz - 0.07), V(px + 0.07, 2.9, pz + 0.07)), woodM);
      post.castShadow = false; post.receiveShadow = true;
      R.add(post);
    }
    // cart body: counter box (top y 1.05) + lower shelf (short, attached shadow).
    // NO back board (Ep 1 lesson: a back board hid the vendor standing behind the cart).
    const cartBody = new THREE.Mesh(boxGeo(V(-1.2, 0.35, -6.5), V(1.2, CART.topY, -5.5)), woodM);
    cartBody.castShadow = true; cartBody.receiveShadow = true;
    R.add(cartBody);
    const cartShelf = new THREE.Mesh(boxGeo(V(-1.0, 0.12, -6.4), V(1.0, 0.35, -5.6)), woodDark);
    cartShelf.castShadow = true;
    R.add(cartShelf);
    // two big cart wheels on the sides (static — the cart never moves)
    for (const s of [-1, 1]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.08, 14),
        new THREE.MeshLambertMaterial({ color: "#4a3426" }));
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(s * 1.24, 0.35, -6.0);
      wheel.castShadow = true;
      R.add(wheel);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 10),
        new THREE.MeshLambertMaterial({ color: "#8a6242" }));
      hub.rotation.z = Math.PI / 2;
      hub.position.set(s * 1.24, 0.35, -6.0);
      R.add(hub);
    }
    // canopy: one slab over the cart (castShadow=false — same rule as the pos ronda roof
    // slabs: its low-moon shadow would land metres away as a floating slab, not a shadow)
    const slab = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.1, 1.9), roofM);
    slab.position.set(0, 3.0, CART.z - 0.1);
    slab.rotation.x = -0.12;
    slab.castShadow = false;
    R.add(slab);
    const ridge = new THREE.Mesh(boxGeo(V(-1.6, 3.02, -6.22), V(1.6, 3.14, -5.98)), woodDark);
    R.add(ridge);
    // hanging lamp under the canopy front edge (warm glow sprite + small lamp mesh).
    // The whole lamp group sways gently in the night wind (F3 narration: "lampu kuning
    // yang bergoyang ditiup angin malam") — a small world sway, NOT a camera move.
    const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.14, 10), new THREE.MeshLambertMaterial({ color: "#222226" }));
    lampCap.position.set(0, 2.50, -5.6);
    this.lampSwing.add(lampCap);
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.45, 0.45) }));
    lampBulb.position.set(0, 2.40, -5.6);
    this.lampSwing.add(lampBulb);
    const lampCord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 6), new THREE.MeshLambertMaterial({ color: "#1a1a1a" }));
    lampCord.position.set(0, 2.78, -5.6);
    this.lampSwing.add(lampCord);
    const lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.05, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.7 }));
    lampGlow.position.set(0, 2.40, -5.6); lampGlow.scale.setScalar(0.9); lampGlow.layers.set(NOINK);
    this.lampSwing.add(lampGlow);
    R.add(this.lampSwing);
    // a stack of clean plates on the counter (static props, never held)
    for (let i = 0; i < 3; i++) {
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.025, 12),
        new THREE.MeshLambertMaterial({ color: "#e8e2d2" }));
      plate.position.set(-0.85, CART.topY + 0.015 + i * 0.028, -6.2);
      plate.castShadow = true;
      R.add(plate);
    }
    // ---- wok + blue flame ----
    // The big wok sits on the counter (right side, centre of the F2/F3 frame, never
    // cut by the left edge); under it, a blue gas flame (cone + glow sprite, both
    // NOINK so the InkPass never draws a black outline around the flame).
    // The wok + rice are ALWAYS visible (the cart keeps its wok in the morning too);
    // only the flame + its glow live in flameGroup (stove lit at night, F1-F3).
    const wok = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
      new THREE.MeshLambertMaterial({ color: "#2e2e34", side: THREE.DoubleSide }));
    wok.position.set(0.5, CART.topY + 0.28, -6.0);
    wok.castShadow = true;
    R.add(wok);
    // rice is unlit (MeshBasicMaterial): inside the dark bowl it must still read orange
    const rice = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8),
      new THREE.MeshBasicMaterial({ color: "#e8a040" }));
    rice.scale.set(1, 0.5, 1);
    rice.position.set(0.5, CART.topY + 0.34, -6.0);
    R.add(rice);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.3, 10),
      new THREE.MeshBasicMaterial({ color: "#3a7aff" }));
    flame.position.set(0.5, CART.topY - 0.08, -6.0);
    flame.layers.set(NOINK);
    this.flameGroup.add(flame);
    const flameGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(0.35, 0.55, 1.6), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.8 }));
    flameGlow.position.set(0.5, CART.topY - 0.05, -6.0); flameGlow.scale.setScalar(0.9); flameGlow.layers.set(NOINK);
    this.flameGroup.add(flameGlow);
    R.add(this.flameGroup);

    // ---- the dark alley (second minimal set, F4 only in frame): two walls + dirt floor ----
    // Walls are short plaster slabs, castShadow=false (a tall wall's low-moon shadow
    // would read as a blue band, the same defect class as the poles/slabs).
    const alleyFloor = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 13),
      lam("alleyFloor", () => ({ map: dirtTex(), color: "#8a7a68" })));
    alleyFloor.rotation.x = -Math.PI / 2; alleyFloor.position.set(-14, 0.02, -4.5); alleyFloor.receiveShadow = true;
    R.add(alleyFloor);
    const wallM = lam("alleyWall", () => ({ map: plasterTex(), color: "#4a4038" }));
    const wallL = new THREE.Mesh(boxGeo(V(-16.3, 0, -10.5), V(-15.7, 3.2, 2)), wallM);
    wallL.castShadow = false; wallL.receiveShadow = true;
    R.add(wallL);
    // the right wall ENDS at z -2 — its corner is what Udin peeks from behind.
    const wallR = new THREE.Mesh(boxGeo(V(-12.0, 0, -2), V(-11.4, 3.2, 4)), wallM);
    wallR.castShadow = false; wallR.receiveShadow = true;
    R.add(wallR);
    // a second right-wall segment far down the alley (depth cue, same material)
    const wallR2 = new THREE.Mesh(boxGeo(V(-12.0, 0, -10.5), V(-11.4, 3.2, -6)), wallM);
    wallR2.castShadow = false; wallR2.receiveShadow = true;
    R.add(wallR2);

    // ---- THE TAIL (F4 ONLY): a long scaly tail coiled on the alley floor ----
    // Two flat coils + a tapering tip lying on the ground, dark green with lighter
    // scale dots. It is a WORLD object (not part of her card), so it reads as a real
    // coil ON the ground from the alley camera — and it exists in NO other flight.
    const tailMat = new THREE.MeshBasicMaterial({ color: "#1e6b38" });
    const tailDark = new THREE.MeshBasicMaterial({ color: "#14532d" });
    const coil1 = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.09, 8, 28), tailMat);
    coil1.rotation.x = -Math.PI / 2; coil1.position.set(-14, 0.07, -7.7);
    this.tailCoil.add(coil1);
    const coil2 = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 8, 24), tailDark);
    coil2.rotation.x = -Math.PI / 2; coil2.position.set(-14, 0.07, -7.7);
    this.tailCoil.add(coil2);
    // the tail rising from under her gaun hem to the coil
    const tailNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.8, 8), tailMat);
    tailNeck.rotation.x = Math.PI / 2 - 0.15;
    tailNeck.position.set(-14, 0.1, -8.15);
    this.tailCoil.add(tailNeck);
    // the tapering tip, pointing toward the camera (toward Udin)
    const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.7, 8), tailDark);
    tailTip.rotation.z = Math.PI / 2; tailTip.rotation.y = 0.6;
    tailTip.position.set(-13.35, 0.07, -7.35);
    this.tailCoil.add(tailTip);
    // lighter scale dots on the outer coil
    const scaleM = new THREE.MeshBasicMaterial({ color: "#7ac74f" });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const dot = new THREE.Mesh(new THREE.CircleGeometry(0.035, 8), scaleM);
      dot.rotation.x = -Math.PI / 2;
      dot.position.set(-14 + Math.cos(a) * 0.55, 0.165, -7.7 + Math.sin(a) * 0.55);
      this.tailCoil.add(dot);
    }
    this.tailCoil.visible = false;
    R.add(this.tailCoil);

    // ---- the warm portion (F6 morning ONLY): a plate ON THE GROUND in front of the cart ----
    // White plate + orange fried-rice mound + two pieces of an unknown side dish
    // (dark red) + green garnish. A static prop on the ground, never held (C2).
    const plateDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.03, 16),
      new THREE.MeshLambertMaterial({ color: "#f2ede0" }));
    plateDisc.position.set(PLATE.x, SIT_Y + 0.02, PLATE.z);
    plateDisc.castShadow = true;
    this.plateGroup.add(plateDisc);
    const riceMound = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8),
      new THREE.MeshLambertMaterial({ color: "#d98a2e" }));
    riceMound.scale.set(1, 0.35, 1);
    riceMound.position.set(PLATE.x, SIT_Y + 0.04, PLATE.z);
    this.plateGroup.add(riceMound);
    // side dishes on the FRONT edge of the plate (camera side) so the mound never hides them
    for (const [dx, dz] of [[0.12, 0.16], [-0.12, 0.14]] as const) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.07),
        new THREE.MeshLambertMaterial({ color: "#6a2a1e" }));
      side.position.set(PLATE.x + dx, SIT_Y + 0.06, PLATE.z + dz);
      this.plateGroup.add(side);
    }
    for (const [dx, dz] of [[-0.12, -0.06], [0.05, -0.13]] as const) {
      const garnish = new THREE.Mesh(new THREE.CircleGeometry(0.025, 8),
        new THREE.MeshBasicMaterial({ color: "#3a7a33" }));
      garnish.rotation.x = -Math.PI / 2;
      garnish.position.set(PLATE.x + dx, SIT_Y + 0.1, PLATE.z + dz);
      this.plateGroup.add(garnish);
    }
    this.plateGroup.visible = false;
    R.add(this.plateGroup);

    // ---- houses at the road's edge: dark, far, one warm window for depth ----
    const makeHouse = (x: number, z: number, ry: number, w: number, h: number, d: number, wall: string, lit: boolean) => {
      const g = new THREE.Group();
      const walls = new THREE.Mesh(boxGeo(V(-w / 2, 0, -d / 2), V(w / 2, h, d / 2)), lam("wall" + wall, () => ({ map: plasterTex(), color: wall })));
      walls.castShadow = true; walls.receiveShadow = true;
      g.add(walls);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.72, 2.2, 4), lam("roof", () => ({ map: roofHD("#2e2018"), color: "#ffffff" })));
      roof.position.set(0, h + 1.1, 0); roof.rotation.y = Math.PI / 4; roof.castShadow = true;
      g.add(roof);
      if (lit) {
        for (const wx of [-w / 4, w / 4]) {
          const win = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.1),
            new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.3, 0.5) }));
          win.position.set(wx, h * 0.5, d / 2 + 0.02);
          g.add(win);
        }
      }
      g.position.set(x, 0, z); g.rotation.y = ry;
      R.add(g);
    };
    makeHouse(-20, -22, 0.15, 6, 3.5, 5, "#6a5a44", true); // far left, OUT of the F4 alley sightline (v2: at (-15,-17) it filled the alley background with lit windows)
    makeHouse(13, -19, -0.2, 5, 3, 4.5, "#5a4a3a", false);
    makeHouse(21, -11, -0.5, 5.5, 3.2, 4.5, "#4a3a30", false);

    // ---- fireflies ----
    this.fireflies = dust(70, [34, 7, 24], "#a8e06a", 4);
    this.fireflies.pts.position.set(0, 3, -6);
    R.add(this.fireflies.pts);
  }

  /** Udin expressions per flight + frame (reactions land on the word) */
  private exprUdin(id: number, f: number): Expr {
    switch (id) {
      case 1: return "neutral"; // the cart under the moon, nothing wrong yet
      case 2: return f < 675 ? "neutral" : "nervous"; // her big eyes stare at him a long time
      case 3: return "neutral"; // cooking at the cart, buyers come and go
      case 4: return f < 1588 ? "nervous" : "shock"; // peeks, then sees: her feet are not feet
      case 5: return "nervous"; // walks home, does not sleep all night
      case 6: return f < 2510 ? "shock" : "relief"; // frozen at the warm portion, then tastes his mother's cooking
      case 7: return "relief"; // the cart sells out before dawn, people queue
      case 8: return "neutral"; // the cart at night, the road empty — or not yet
      default: return "neutral";
    }
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, light = lightForFlight(id), L = LIGHTS[light], K = LOOK[light];
    // ---- light rig (moon fixed in the world at night, golden sun from behind the camera) ----
    const focus0 = this.focusFor(id, f);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.moon.color.set(L.sunCol); this.moon.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(cam.position.distanceTo(focus0) * 1.15 + 7, 12, 95);
    const sunDir = light === "golden" ? SUN_DIR_GOLDEN : MOON_DIR;
    this.moon.position.copy(focus0).addScaledVector(sunDir, 220); this.moon.target.position.copy(focus0);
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
    // ---- fireflies + lamp sway (the yellow lamp swaying in the night wind, F3) ----
    this.fireflies.update(t, 1920);
    this.lampSwing.position.x = 0.08 * Math.sin(t * 1.1);
    // the lamp burns at night only; the stove flame burns F1-F3 only (morning: "sebelum
    // ia sempat menyalakan api" — the fire is not lit yet in F6-F7; closed at night in F8).
    this.lampSwing.visible = light === "night";
    this.flameGroup.visible = id === 1 || id === 2 || id === 3;
    this.tailCoil.visible = id === 4;
    this.plateGroup.visible = id === 6;
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof UDIN, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; shroudVeil?: boolean; backView?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const key = `F|${outfit.jacket}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.shroudVeil, back: !!opts.backView, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0 })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.shroudVeil) {
          // SILUMAN VEIL (Stok 50 Ep 10 — patokan C14/C15 + premis #10, pola pocong v2 / wewe):
          // long black hair to the waist, framing a pale face. The veil covers the WHOLE
          // card — the bodyFront face underneath (white bigEyes ovals) can never peek out
          // from any angle. The visible face is ONLY the two big DARK eyes drawn here
          // (sit-mode geometry: face centre ~y452 — the same coordinates as the pocong
          // v2 veil, because she ALSO uses mode "sit" + hideLegs + hideArms).
          // Hair mass: crown + shoulders, falling to the waist (~y700).
          p.poly([[205, 380], [230, 340], [255, 318], [280, 335], [300, 312], [322, 332], [348, 316], [372, 340], [395, 380], [420, 420], [405, 460], [432, 500], [410, 540], [438, 580], [420, 620], [445, 660], [425, 700], [300, 715], [175, 700], [155, 660], [180, 620], [162, 580], [190, 540], [168, 500], [195, 460], [180, 420]], "#0d0d12", 4);
          // Gaun hijau zamrud gelap: shoulders to the hem on the ground (below the hair).
          p.poly([[180, 600], [220, 580], [300, 570], [380, 580], [420, 600], [440, 700], [430, 800], [440, 900], [420, 965], [300, 975], [180, 965], [160, 900], [170, 800], [160, 700]], "#14532d", 3);
          if (opts.backView) {
            // FROM BEHIND (F4 only): her hair falls over the whole head — no face is
            // visible at all, only hair + the green dress from behind. (The eyes in the
            // front branch below still satisfy the veil check — she HAS a readable face,
            // shown in the F2 close-up.)
            p.poly([[230, 380], [370, 380], [375, 540], [225, 540]], "#0d0d12", 3);
            p.line([[300, 560], [300, 700]], "#0e3d20", 4, false);
          } else {
            // FACE (C15): a pale oval in the hair, with TWO BIG DARK EYES + a small smile.
            p.ell(300, 452, 62, 72, "#f0d5b8", 2.5);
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
          }
          // arms — the siluman's ONLY arms. Drawn THICK (24u) with clear hand dots, so
          // they read as arms, not sticks — upper arm + forearm + hand, both hands
          // clasped in front of her at y 778, exactly the pattern
          // scripts/pre-render-check.py counts. COLOUR: pale skin #f0d5b8 — LIGHTER
          // than the dark green dress, so the arms READ against the body
          // (hideArms: true suppresses bodyFront's thin hanging pair in BOTH sit and
          // stand mode — the "four arms" defect, C14).
          p.line([[215, 600], [235, 700], [262, 778]], "#f0d5b8", 24);
          p.line([[385, 600], [365, 700], [338, 778]], "#f0d5b8", 24);
          p.dot(262, 778, 12, "#f0d5b8");
          p.dot(338, 778, 12, "#f0d5b8");
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };
    // ---- Udin: F1-F3 behind the cart, F4 peeking in the alley, F5 walking home,
    // F6-F7 behind the cart in the morning, F8 beside the cart at night ----
    const showUdin = true;
    this.udin.mesh.visible = showUdin;
    if (id === 1 || id === 2 || id === 3) {
      place(this.udin, UDIN_CART.x, 0, UDIN_CART.z, UDIN, this.exprUdin(id, f), 51,
        { mode: "stand", tilt: id === 3 ? 4 : 2 });
    } else if (id === 4) {
      // peeks from behind the right wall's corner, leaning out toward the alley (tilt 6)
      place(this.udin, UDIN_PEEK.x, 0, UDIN_PEEK.z, UDIN, this.exprUdin(id, f), 51,
        { mode: "stand", tilt: 6, yawOff: -0.3 });
    } else if (id === 5) {
      // walks slowly home on the road (-1.0 m -> -5.5 m in 186 f, ~0.73 m/s — unhurried,
      // sleepless; phase tracks distance so feet match the ground; v3: the walk stays
      // 3+ m from the camera so he never fills the frame)
      const wu = smooth((f - 1847) / 186);
      const bz = -1.0 + (-5.5 - -1.0) * wu;
      place(this.udin, 0.5, 0, bz, UDIN, this.exprUdin(id, f), 51,
        { mode: "stroll", phase: 4 * wu, tilt: 3 });
    } else if (id === 6 || id === 7) {
      place(this.udin, UDIN_CART.x, 0, UDIN_CART.z, UDIN, this.exprUdin(id, f), 51,
        { mode: "stand", tilt: 2 });
    } else {
      // F8: stands beside the cart, looking down the empty road (yawOff 0.4)
      place(this.udin, 0.9, 0, -4.7, UDIN, this.exprUdin(id, f), 51,
        { mode: "stand", tilt: 2, yawOff: 0.4 });
    }
    // ---- Siluman: F2 in front of the cart (close-up reveal, face readable), F3 far
    // down the road (a distant figure approaching, "she always comes last"), F4 from
    // behind at the end of the alley (the tail coil is on the ground at her feet) ----
    // NOTE: mode "sit" + hideLegs + hideArms is DELIBERATE (see veil comment above):
    // the hidden sit torso is fully covered by the long hair + dark green dress, and
    // the card standing on the ground (y=0) reads as a figure in a floor-length dress —
    // the hem reaches the soil, no legs to clip (C10 does not apply to a ghost
    // whose lower body is hair + dress to the ground, like the pocong hem / wewe).
    const showSiluman = id === 2 || id === 3 || id === 4;
    this.siluman.mesh.visible = showSiluman;
    if (showSiluman) {
      const sway = 0.02 * Math.sin(t * 0.9); // she barely moves — only breathes
      if (id === 2) {
        place(this.siluman, SILUMAN_CART.x, sway, SILUMAN_CART.z, SILUMAN, "neutral", 61,
          { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true });
      } else if (id === 3) {
        // a distant figure down the road, approaching the cart (small in frame)
        place(this.siluman, 2.0, sway, -8.0, SILUMAN, "neutral", 61,
          { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true });
      } else {
        // F4: from behind — hair over the head, no face; the tail coils at her feet
        place(this.siluman, SILUMAN_ALLEY.x, sway, SILUMAN_ALLEY.z, SILUMAN, "neutral", 61,
          { mode: "sit", shroudVeil: true, backView: true, hideLegs: true, hideArms: true });
      }
    }
    // ---- Other buyers (F3): two villagers at the cart, coming and going ----
    const showBuyers = id === 3;
    this.buyer1.mesh.visible = showBuyers;
    this.buyer2.mesh.visible = showBuyers;
    if (showBuyers) {
      // v3: the F3 camera is pulled back to [1.5,2.4,3.0] — these two are ~8°/10° off-axis, in frame
      place(this.buyer1, 1.3, 0, -4.8, townsfolk(3), "neutral", 71, { mode: "stand" });
      place(this.buyer2, -1.3, 0, -4.8, townsfolk(4), "neutral", 72, { mode: "stand" });
    }
    // ---- The morning queue (F7): three villagers waiting in front of the cart ----
    const showQueue = id === 7;
    this.queue1.mesh.visible = showQueue;
    this.queue2.mesh.visible = showQueue;
    this.queue3.mesh.visible = showQueue;
    if (showQueue) {
      // v3: F7 camera pulled back to [1.2,2.0,2.0] — the queue zigzags in front of the
      // cart (right / left edge / right edge), Udin visible between them
      place(this.queue1, 1.4, 0, -4.5, townsfolk(0), "neutral", 81, { mode: "stand" });
      place(this.queue2, -1.0, 0, -5.0, townsfolk(1), "neutral", 82, { mode: "stand" });
      place(this.queue3, 2.2, 0, -5.6, townsfolk(2), "neutral", 83, { mode: "stand" });
    }
    this.pool.flush();
    if (showSiluman) this.siluman.bind();
    if (showUdin) this.udin.bind();
    if (showBuyers) { this.buyer1.bind(); this.buyer2.bind(); }
    if (showQueue) { this.queue1.bind(); this.queue2.bind(); this.queue3.bind(); }
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: return this.focus.set(0.4, 1.0, -5.8); // between her (3.4 m) and Udin (5.1 m)
      case 3: return this.focus.set(0, 1.0, -6.0); // the cart: wok + flame + lamp
      case 4: return this.focus.set(-14, 1.0, -7.5); // her + the tail coil at the alley's end
      // F5 (QC lesson Ep 7): the focus must TRACK the walking subject, not sit at a
      // fixed point — a fixed focus washed the walker's face out with DOF blur.
      case 5: { const wu = smooth((f - 1847) / 186); return this.focus.set(0.5, 1.0, -1.0 + (-5.5 - -1.0) * wu); }
      case 6: return this.focus.set(0.2, 0.9, -5.0); // between Udin and the plate on the ground
      case 7: return this.focus.set(0.8, 1.0, -5.0); // the queue in front of the cart
      case 8: return this.focus.set(0, 1.2, -5.5); // the cart at night
      default: return this.focus.set(0.5, 2.0, -6);
    }
  }
}
