// The Orang Bunian Hutan Larangan world: a bamboo forest at the end of a dirt road,
// and behind it a village that is on no map — a row of small thatch-roofed houses
// with warm windows and thin chimney smoke, where the ONLY visible inhabitant is a
// small pale orang bunian. One three.js scene, posed per frame from the flow timeline
// (story.ts). Implements FlowWorld: root + update(id, f, cam, scene) -> focus point.
//
// ANTI-DEFECT (lessons from Kuntilanak/Pocong): NO fog cards anywhere (C1 TANPA kabut
// tetap berlaku Ep 22 — lihat tracker); NO held props EXCEPT the old staff (F11/F12
// only — coordinator decision, preseden sisir Ep 16; the staff is drawn IN the
// character canvas at the drawn hand's endpoint, prop "staff" in toon.ts); NO
// beams/flashlights, so no NOINK cone risk at all. Night mood comes from LIGHT
// (moon key + warm windows). The bunian rig = veil pattern (pale silhouette + two
// big DARK eyes (C15) + exactly 2 thick arms (C14, hideArms)); Slamet sits on the
// veranda bench BELOW the end house, the bunian stands among the bamboo — never
// covering Slamet. Chimney smoke is a thin LOCALISED column above 2 chimneys only,
// not a screen-wide card.
import * as THREE from "three";
import { Pen, bodyFront, SLAMET, SLAMET_TUA, BUNIAN, Expr } from "./toon";
import { lam, V, boxGeo, Batch } from "./build";
import { ctex, grassHD, cloudHD, rep, planksHD, roofHD, stoneHD } from "./paint";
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

// ---- village layout: dirt path ENDS at the village (z -8); end house at (0, -6.8)
// with a veranda + bamboo bench (z -4.3); the bunian stands among the bamboo at
// (1.2, 0, -4.6), small (scale 0.72) — two separate places, so the ghost NEVER
// covers Slamet in any two-shot. ----
const END_HOUSE = { x: 0, z: -6.8 }; // front wall z -5.5, door at x 0.6
const BUNIAN_POS = { x: 0.9, z: -4.5 }; // the small pale figure among the bamboo — v3 (QC batch 2): was (1.2,-4.6); moved 0.3 m closer to Slamet so the F4 two-shot fits in 9:16 (1.9 m apart was too wide — the bunian got cut off at the right edge)
const BENCH = { x: -0.3, z: -4.3, seatY: 0.3 }; // bamboo bench on the veranda (seat top 0.34)
const SLAMET_X = -0.3; // Slamet's seat on the bench
/** sitting cards (Ajayy 2026-12-10 00:42-00:43: missing legs + clipping): the sit pose
 *  now draws the butt exactly one seat-top-height above the soles, so the mesh origin
 *  (the soles) goes on the GROUND (SIT_Y = 0) and the card sits FORWARD of the seat
 *  front face (SIT_Z = -4.0 > -4.025) — the legs hang IN FRONT of the bench, never
 *  inside/behind the seat mesh. */
const SIT_Y = 0;
const SIT_Z = BENCH.z + 0.3; // -4.0, just in front of the seat front face (-4.025)
/** windows light one by one in F6 (narration: "jendelanya menyala hangat satu per
 *  satu") — frame at which each house's windows switch on (houses indexed left to
 *  right in the row; the end house lights last). */
const WIN_ON = [1330, 1120, 1190, 1260, 1300];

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
const MOON_DIR = new THREE.Vector3(-0.5, 0.3, -0.8).normalize();

/** dirt road texture (Ajayy 2026-12-09: the old flat brown plane read as a floating plank).
 *  512 wide (u across the road) x 1024 long (v along it, tiled x2 over the path):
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
 *  7 stations from z +8 to z -8 — the road ENDS at the village, it does not run through
 *  the houses. UV u across / v along (2 texture repeats). */
const PATH_X = 0.5;
const pathGeo = () => {
  const N = 7, z0 = 8, z1 = -8, w0 = 3.6, w1 = 1.6;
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
/** tree bark: dark base + vertical streaks (used for the distant silhouette trees). */
const barkTex = () => ctex("bark", 256, 512, (g, r) => {
  g.fillStyle = "#1a2416"; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 60; i++) {
    const x = r() * 256, y = r() * 512, len = 40 + r() * 120;
    g.strokeStyle = r() > 0.5 ? "rgba(52,72,40,0.6)" : "rgba(8,12,6,0.6)";
    g.lineWidth = 2 + r() * 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 10, y + len); g.stroke();
  }
});
/** tree canopy: dark green base + leaf-cluster blobs (lighter + darker), reads as foliage at distance. */
const leafTex = () => ctex("leafClust", 256, 256, (g, r) => {
  g.fillStyle = "#16240f"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 130; i++) {
    const x = r() * 256, y = r() * 256, rad = 6 + r() * 18;
    g.fillStyle = r() > 0.5 ? "rgba(46,84,28,0.55)" : "rgba(8,18,6,0.55)";
    g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
  for (let i = 0; i < 40; i++) {
    g.fillStyle = "rgba(120,170,70,0.35)";
    g.beginPath(); g.arc(r() * 256, r() * 256, 2 + r() * 4, 0, 7); g.fill();
  }
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private bunian = new Actor(this.root);
  private slamet = new Actor(this.root);
  private lampBulb: THREE.Mesh; // warm lantern on the veranda post (the ONE warm point at night)
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private lampLight: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private lampGlow: THREE.Sprite;
  private benchGroup = new THREE.Group();
  private youngBamboo: THREE.Group; // bambu muda tersandar di samping pintu (F8, statis)
  private oldStaff: THREE.Group; // tongkat tua tersandar di samping pintu (F9-F10, statis 3D)
  private winMeshes: { mesh: THREE.Mesh; house: number }[] = [];
  private doorPanels: THREE.Mesh[] = [];
  private smoke: { spr: THREE.Sprite; baseY: number; ph: number }[] = [];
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
    // warm lantern light (night flights only; off in the golden mornings)
    // INTENSE NIGHT (Ajayy 2026-12-10 00:46): the lantern is the ONE warm point in a cold
    // night — warmer colour (#ff9e3e), stronger light (8), brighter glow.
    this.lampLight = new THREE.PointLight("#ff9e3e", 8, 14, 1.6);
    this.lampLight.position.set(-1.3, 2.2, -5.4);
    R.add(this.lampLight);
    const cloudMaps = [0, 1, 2, 3].map((k) => cloudHD(k, K.cloud));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4, d = 560 + (i % 3) * 70;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cloudMaps[i % 4], color: new THREE.Color(0.85, 0.9, 1.0), transparent: true, depthWrite: false, fog: false, opacity: 0.55 }));
      const w = 120 + (i % 3) * 50;
      m.position.set(Math.cos(a) * d, 190 + (i % 3) * 40, Math.sin(a) * d - 10); m.scale.set(w, w / 2.4, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- ground: dark night grass + dirt path ENDING at the village ----
    const gtex = grassHD(); rep(gtex, 160, 160);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600),
      lam("ground", () => ({ map: gtex, color: "#3a4a3a" })));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -10); ground.receiveShadow = true;
    R.add(ground);
    const path = new THREE.Mesh(pathGeo(), lam("path", () => ({ map: dirtTex(), color: "#ffffff" })));
    path.receiveShadow = true;
    R.add(path);

    // ---- bamboo grove: culms flank the path + stand behind the houses ----
    // SHADOW (C13): tall culms under a low moon would throw long shadows toward the
    // camera — the same failure mode as the hut posts (Ajayy 2026-12-10 02:02).
    // Culms do NOT cast shadows; the houses + bench still cast (short, attached).
    const bambooM = lam("bamboo", () => ({ color: "#7a8a42" }));
    const bambooNodeM = lam("bambooNode", () => ({ color: "#b8c87a" }));
    const culmBatch = new Batch();
    const nodeBatch = new Batch();
    let bseed = 23;
    const srand = () => { bseed = (bseed * 16807) % 2147483647; return (bseed - 1) / 2147483646; };
    const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 8);
    const addCulm = (x: number, z: number, h: number, r: number, lean: number) => {
      const m = new THREE.Matrix4().makeRotationZ(lean);
      m.scale(new THREE.Vector3(r, h, r));
      m.setPosition(x, h / 2, z);
      culmBatch.add(unitCyl, bambooM, m);
      const nRings = Math.max(2, Math.floor(h / 2.2));
      for (let k = 1; k <= nRings; k++) {
        const y = (k * h) / (nRings + 0.5);
        const nm = new THREE.Matrix4().makeRotationZ(lean);
        nm.scale(new THREE.Vector3(r * 1.18, 0.05, r * 1.18));
        nm.setPosition(x + Math.sin(lean) * y * -1, y, z);
        nodeBatch.add(unitCyl, bambooNodeM, nm);
      }
    };
    for (let i = 0; i < 9; i++) addCulm(-5.6 + srand() * 2.2, -2 - srand() * 10, 8 + srand() * 3, 0.05 + srand() * 0.035, (srand() - 0.5) * 0.06);
    for (let i = 0; i < 9; i++) addCulm(3.6 + srand() * 2.4, -2 - srand() * 10, 8 + srand() * 3, 0.05 + srand() * 0.035, (srand() - 0.5) * 0.06);
    for (let i = 0; i < 6; i++) addCulm(-7 + srand() * 14, -13 - srand() * 2, 9 + srand() * 2, 0.06 + srand() * 0.03, (srand() - 0.5) * 0.05);
    // foreground framing culms (frame edges only — never in front of a face)
    // NOTE (QC batch 2): the culm at (-2.6,-2.2) sat EXACTLY on F6's sightline
    // and blocked 60% of the frame as a giant blurred pole — moved to (-3.8,-1.6).
    addCulm(-3.8, -1.6, 10, 0.07, 0.02);
    addCulm(2.8, -2.6, 10, 0.07, -0.02);
    addCulm(-4.2, -1.8, 9, 0.06, 0.03);
    // mid bamboo wall (QC batch 1: F2/F3 read as "village house wall" — Slamet needs
    // a FOREST backdrop, and the bunian needs a grove to stand in): a row of culms
    // between the veranda and the houses, with a GAP at x 0.3..1.6 so the end-house
    // door + the young bamboo / old staff leaning by it stay clear, and none
    // directly behind Slamet's seated head (x -0.3).
    addCulm(-2.2, -5.2, 9, 0.06, 0.02);
    addCulm(-1.5, -5.7, 10, 0.07, -0.02);
    addCulm(-0.8, -5.5, 9, 0.06, 0.02); // v3: one culm just right of Slamet's head in F2/F3 — bamboo on BOTH sides of him (was: only the left edge)
    addCulm(1.7, -5.7, 9, 0.06, 0.02);
    addCulm(2.5, -5.0, 10, 0.07, -0.02);
    addCulm(2.6, -5.8, 9, 0.06, 0.03);
    const bambooGroup = new THREE.Group();
    culmBatch.build(bambooGroup, false);
    nodeBatch.build(bambooGroup, false);
    R.add(bambooGroup);

    // ---- the village: a row of 5 small thatch-roofed houses ----
    // House 0 = the end house (rumah paling ujung): veranda + bench + door + tikar.
    // Windows are warm at night (lit one by one in F6), dark in the golden mornings.
    // Doors: a dark doorway behind each panel — panels closed at night, hidden
    // (open) in the mornings (F9+: "pintunya terbuka semua").
    const makeHouse = (hi: number, x: number, z: number, ry: number, w: number, h: number, d: number, wall: string, chimney: boolean) => {
      const g = new THREE.Group();
      const walls = new THREE.Mesh(boxGeo(V(-w / 2, 0, -d / 2), V(w / 2, h, d / 2)), lam("wall" + wall + hi, () => ({ map: plasterTex(), color: wall })));
      walls.castShadow = true; walls.receiveShadow = true;
      g.add(walls);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.72, 2.0, 4), lam("roof" + hi, () => ({ map: roofHD("#4a3420"), color: "#ffffff" })));
      roof.position.set(0, h + 1.0, 0); roof.rotation.y = Math.PI / 4; roof.castShadow = true;
      g.add(roof);
      const winMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.3, 0.5) });
      for (const wx of [-w / 4, w / 4]) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.9), winMat);
        win.position.set(wx, h * 0.5, d / 2 + 0.02);
        g.add(win);
        this.winMeshes.push({ mesh: win, house: hi });
      }
      // dark doorway + door panel (panel hides the doorway at night)
      const doorway = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.7),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(0.03, 0.02, 0.015) }));
      doorway.position.set(w / 4 + 0.35, 0.85, d / 2 + 0.015);
      g.add(doorway);
      const panel = new THREE.Mesh(boxGeo(V(-0.36, 0, -0.03), V(0.36, 1.68, 0.03)),
        lam("door" + hi, () => ({ map: planksHD(), color: "#3a2a1e" })));
      panel.position.set(w / 4 + 0.35, 0.85, d / 2 + 0.05);
      g.add(panel);
      this.doorPanels.push(panel);
      if (chimney) {
        // Chimney base embedded INTO the roof slope (QC batch 1: the v1 chimney
        // floated 0.4 m above the slope and read as a black rectangle in the sky).
        const ch = new THREE.Mesh(boxGeo(V(-0.18, 0, -0.18), V(0.18, 0.9, 0.18)),
          lam("chimney" + hi, () => ({ map: stoneHD(), color: "#8a8078" })));
        ch.position.set(w / 6, h + 1.0, -d / 6);
        g.add(ch);
        // thin chimney smoke: 3 soft sprites rising slowly above this chimney,
        // LOCALISED (one column, ~0.5 m wide) — not a screen-wide card.
        for (let k = 0; k < 3; k++) {
          const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(0.55, 0.58, 0.6), transparent: true, opacity: 0.14, depthWrite: false }));
          spr.position.set(x + w / 6, h + 2.2 + k * 0.55, z - d / 6);
          spr.scale.setScalar(0.9 + k * 0.35);
          spr.layers.set(NOINK);
          this.smoke.push({ spr, baseY: h + 2.2 + k * 0.55, ph: k * 0.33 });
          R.add(spr);
        }
      }
      g.position.set(x, 0, z); g.rotation.y = ry;
      R.add(g);
    };
    makeHouse(0, END_HOUSE.x, END_HOUSE.z, 0, 3.4, 2.4, 2.6, "#6a5a44", true);
    makeHouse(1, -3.2, -8.6, 0.06, 3.0, 2.2, 2.4, "#5a4a3a", true);
    makeHouse(2, -6.0, -9.4, -0.05, 3.2, 2.3, 2.5, "#4a3a30", false);
    makeHouse(3, 3.4, -8.8, -0.06, 3.0, 2.2, 2.4, "#5a4632", false);
    makeHouse(4, 6.2, -10, 0.08, 2.8, 2.1, 2.3, "#4a3a30", false);

    // ---- veranda deck (the slab) + tikar pandan + bamboo bench ----
    // Flat (top y 0.06) so sitting cards (SIT_Y = 0) and the bench legs stay planted;
    // castShadow=false (a ground plane has no meaningful shadow — and the pre-render
    // checklist requires this exact line, the "kotak biru" guard from Ep 6's roof slabs).
    const slab = new THREE.Mesh(boxGeo(V(-1.7, 0, -5.5), V(1.7, 0.06, -3.9)), lam("paving", () => ({ map: stoneHD(), color: "#8a8578" })));
    slab.castShadow = false; slab.receiveShadow = true;
    R.add(slab);
    const tikar = new THREE.Mesh(boxGeo(V(0.3, 0.06, -5.1), V(1.5, 0.09, -4.3)), lam("tikar", () => ({ map: planksHD(), color: "#a8a86a" })));
    tikar.castShadow = false; tikar.receiveShadow = true;
    R.add(tikar);
    const benchWood = lam("benchWood", () => ({ map: planksHD(), color: "#c09a6a" }));
    const benchLegM = lam("benchLeg", () => ({ map: planksHD(), color: "#8a6242" }));
    const seat = new THREE.Mesh(boxGeo(V(BENCH.x - 1.2, BENCH.seatY - 0.04, BENCH.z - 0.275), V(BENCH.x + 1.2, BENCH.seatY + 0.04, BENCH.z + 0.275)), benchWood);
    seat.castShadow = true; seat.receiveShadow = true;
    this.benchGroup.add(seat);
    for (const [lx, lz] of [[BENCH.x - 1.0, -4.5], [BENCH.x + 1.0, -4.5], [BENCH.x - 1.0, -4.1], [BENCH.x + 1.0, -4.1]] as const) {
      const leg = new THREE.Mesh(boxGeo(V(lx - 0.045, 0, lz - 0.045), V(lx + 0.045, BENCH.seatY, lz + 0.045)), benchLegM);
      leg.castShadow = true;
      this.benchGroup.add(leg);
    }
    R.add(this.benchGroup);

    // ---- veranda lantern (the ONE warm point at night) + cord + glow ----
    const lampCord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.45, 6), new THREE.MeshLambertMaterial({ color: "#1a1a1a" }));
    lampCord.position.set(-1.3, 2.45, -5.4);
    R.add(lampCord);
    const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.14, 10), new THREE.MeshLambertMaterial({ color: "#222226" }));
    lampCap.position.set(-1.3, 2.28, -5.4);
    R.add(lampCap);
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.45, 0.45) }));
    this.lampBulb = lampBulb;
    lampBulb.position.set(-1.3, 2.18, -5.4);
    R.add(lampBulb);
    this.lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.05, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.9 }));
    this.lampGlow.position.set(-1.3, 2.18, -5.4); this.lampGlow.scale.setScalar(2.4); this.lampGlow.layers.set(NOINK);
    R.add(this.lampGlow);

    // ---- bambu muda tersandar di samping pintu (F8, STATIS — never held) ----
    // Young bamboo: smooth green-yellow culm leaning against the door frame.
    this.youngBamboo = new THREE.Group();
    const yb = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.7, 8), lam("youngBamboo", () => ({ color: "#9ab84a" })));
    yb.position.y = 0.85;
    this.youngBamboo.add(yb);
    for (const ry of [0.5, 0.95, 1.4]) {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.03, 8), lam("youngBambooNode", () => ({ color: "#c8d87a" })));
      ring.position.y = ry;
      this.youngBamboo.add(ring);
    }
    this.youngBamboo.position.set(1.05, 0, -5.35);
    this.youngBamboo.rotation.z = -0.2;
    R.add(this.youngBamboo);

    // ---- tongkat tua tersandar di samping pintu (F9-F10, STATIS 3D) ----
    // Old staff: gnarled brown-grey wood, bent segments + node rings — the SAME
    // colour as the staff Slamet holds in F11/F12 (canvas-drawn). QC batch 1: the
    // flat #6a5238 read as a blue-grey metal pole in the morning light — now
    // warmer (#8a6a42) with a wood-grain texture. QC batch 2: the 3 bent segments
    // did NOT meet — seg2 top (x 0.069) vs seg3 bottom (x -0.008) were 0.077 apart
    // while their radii summed to only 0.062: a real gap + flat end-caps read as
    // a staff broken in two. Fix: the segment axes are now computed to MEET at
    // the joints (seg2 bottom (0.017,0.651) = seg1 top (0.021,0.7); seg3 bottom
    // (0.061,1.325) = seg2 top (0.073,1.349)) with 0.05 overlap, and the node
    // rings sit exactly ON the joints (y 0.68 / 1.35) with a wider radius (0.05)
    // to mask any remaining seam.
    this.oldStaff = new THREE.Group();
    const staffM = lam("oldStaff", () => ({ map: planksHD(), color: "#8a6a42" }));
    const staffNodeM = lam("oldStaffNode", () => ({ color: "#4a3826" }));
    const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.7, 8), staffM);
    seg1.position.set(0, 0.35, 0); seg1.rotation.z = 0.06;
    const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.035, 0.7, 8), staffM);
    seg2.position.set(0.045, 1.0, 0); seg2.rotation.z = -0.08;
    const seg3 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.032, 0.55, 8), staffM);
    seg3.position.set(0.047, 1.6, 0); seg3.rotation.z = 0.05;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), staffNodeM);
    knob.position.set(0.02, 1.9, 0);
    this.oldStaff.add(seg1, seg2, seg3, knob);
    for (const [rx, ry] of [[0.02, 0.68], [0.07, 1.35], [0.03, 1.7]] as const) {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 8), staffNodeM);
      ring.position.set(rx, ry, 0);
      this.oldStaff.add(ring);
    }
    this.oldStaff.position.set(1.05, 0, -5.35);
    this.oldStaff.rotation.z = -0.2;
    R.add(this.oldStaff);

    // ---- two distant silhouette trees for depth in the wide shots ----
    const silTrunk = lam("silTrunk", () => ({ map: barkTex(), color: "#ffffff" }));
    const silLeaf = new THREE.MeshLambertMaterial({ map: leafTex(), color: "#ffffff", emissive: new THREE.Color("#0a1408") });
    for (const [tx, tz, s] of [[-24, -32, 0.9], [24, -30, 0.8]] as const) {
      const g = new THREE.Group();
      const trunk2 = new THREE.Mesh(new THREE.CylinderGeometry(0.5 * s, 0.9 * s, 6 * s, 8), silTrunk);
      trunk2.position.set(0, 3 * s, 0);
      g.add(trunk2);
      for (const [cx, cy, cz, r] of [[0, 6.8, 0, 2.6], [-1.6, 6.0, 0.4, 1.8], [1.6, 6.2, -0.4, 1.8]] as const) {
        const c = new THREE.Mesh(new THREE.SphereGeometry(r * s, 10, 8), silLeaf);
        c.position.set(cx * s, cy * s, cz * s); c.scale.y = 0.7;
        g.add(c);
      }
      g.position.set(tx, 0, tz);
      R.add(g);
    }

    // ---- fireflies ----
    this.fireflies = dust(70, [34, 7, 24], "#a8e06a", 4);
    this.fireflies.pts.position.set(0, 3, -6);
    R.add(this.fireflies.pts);
  }

  /** Slamet expressions per flight + frame (reactions land on the word) */
  private exprSlamet(id: number, f: number): Expr {
    switch (id) {
      case 2: return "neutral"; // entering the forbidden forest, looking for young bamboo
      case 3: return "nervous"; // the way home is gone, darkness closes in
      case 4: return "nervous"; // a small pale figure watches him without blinking
      case 5: return "neutral"; // he follows — the bamboo opens, a village behind it
      case 8: return f > 1700 ? "dazed" : "neutral"; // talking, eyes growing heavy, then asleep
      case 9: return "nervous"; // morning: the village is empty, the doors all open
      case 11: return "shock"; // his own hand is wrinkled, his hair has gone white
      case 12: return "neutral"; // one night there is a year back home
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
    // lantern glow + light: on at night, off in the golden mornings (steady — no flicker flight here)
    const flick = 1;
    this.lampGlow.visible = light === "night";
    (this.lampGlow.material as THREE.SpriteMaterial).opacity = 0.9 * flick;
    this.lampLight.intensity = light === "night" ? 8 * flick : 0;
    const lampOn = light === "night" ? 1 : 0.04; // bulb goes dark in the golden mornings
    (this.lampBulb.material as THREE.MeshBasicMaterial).color.setRGB(2.9 * flick * lampOn, 1.45 * flick * lampOn, 0.45 * flick * lampOn);
    // ---- fireflies ----
    this.fireflies.update(t, 1920);
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof SLAMET, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; shroudVeil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; headTilt?: number; yawOff?: number; prop?: import("./toon").Prop; wave?: boolean } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const key = `F|${outfit === BUNIAN ? "bun" : outfit === SLAMET_TUA ? "slt" : "sla"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.shroudVeil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0, headTilt: opts.headTilt ?? 0, prop: opts.prop ?? null, wv: opts.wave ? q(Math.sin(t * 2), 8) : 0 })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, headTilt: opts.headTilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms, prop: opts.prop ?? null });
        if (opts.shroudVeil) {
          // BUNIAN VEIL (Stok 50 Ep 22 — patokan C14/C15 + premis #22):
          // the figure is a SMALL PALE figure ("sosok kecil pucat") — the veil covers
          // the WHOLE card, so the bodyFront face underneath can never peek out from
          // any camera angle. The visible face is ONLY the two big DARK eyes drawn
          // here (sit-mode geometry: crown ~y419, face centre ~y463 — the same
          // coordinates as the pocong v2 veil, because the bunian ALSO uses mode
          // "sit" + hideLegs + hideArms: the hidden sit torso is invisible
          // under the silhouette, and the card standing on the ground reads as a
          // STANDING figure — this is what lets the dark eyes sit in the
          // checklist's eye band (y 380-560) while the figure stands, AND what
          // keeps the bodyFront head (crown ~y419) fully UNDER the veil top
          // (y 312) — in "stand" mode the head (crown ~y310) peeked out as a
          // second face (caught in F7/F13 stills, fixed 2026-12-11).
          // Pale silhouette: soft rounded outline, NOT jagged (this is not the
          // genderuwo's fur) — a small pale person in the bamboo.
          // NOTE (QC batch 3, f1420 zoom): with tilt 8 (F7 nod) the bodyFront head
          // rotates about the chin AND translates right with the body lean, so its
          // top-right arc reaches x ~462-470 — BEYOND the veil's old right edge
          // (x ~412-420) — and its ink ring + white halo read as a separate pale
          // DOME stuck to the veil's top-right. The genderuwo's identical veil
          // never showed this because dark-on-dark hides the peek; the pale
          // bunian shows it. Fix: the veil's right edge bulges out to x ~480 in
          // the head band (y 375-500) so the tilted head stays INSIDE the
          // silhouette at any tilt. The slight right-shoulder widening reads as
          // a hunched shroud, not a defect — and it also removes the small
          // tilt-0 bump seen in F4/F13.
          // NOTE (QC batch 4, f1420-v4 zoom): v4 killed the big dome, but a SMALL
          // dark notch of the head's jaw still peeks at the veil's right edge
          // just below the bulge (y ~500-540), where the edge snaps back from
          // x 485 to 408 while the jaw is still ~440-450 wide. Fix v5: keep the
          // edge wide through y 580 ([470,540],[448,580]) so the whole jaw stays
          // inside; the torso edge below y 600 is unchanged.
          // NOTE (QC batch 4, f1420-v5 notch zoom 8x): v5 shrank the notch to a
          // thin dark sliver but did NOT kill it — pixel-mapping the sliver puts
          // it at design y ~450-475, i.e. the [472,460] vertex band, NOT below
          // the bulge: the tilted head's ink outline sits RIGHT on the veil edge
          // there (head arc ~468-472 vs edge 472). F13/F4 (tilt 0) show no sliver,
          // confirming it is the tilt-8 head, not the veil outline. Fix v6: push
          // the whole head-band edge out to x ~490 ([490,420],[490,460],[490,500],
          // [488,540],[468,580]) so the head sits ~18u inside the silhouette.
          p.poly([[205, 380], [230, 340], [255, 318], [280, 335], [300, 312], [322, 332], [348, 316], [372, 340], [450, 375], [490, 420], [490, 460], [490, 500], [488, 540], [468, 580], [412, 620], [428, 660], [416, 700], [432, 750], [420, 800], [428, 850], [418, 900], [424, 940], [408, 965], [300, 975], [192, 965], [176, 940], [182, 900], [172, 850], [180, 800], [168, 750], [184, 700], [172, 660], [188, 620], [176, 580], [192, 540], [180, 500], [198, 460], [188, 420]], "#efe8d8", 4);
          // FACE (C15): TWO BIG DARK EYES on the pale silhouette — no mouth.
          // BLINK (C16): the ghost's eyes blink with the SAME lid signal as the humans
          // (the `blink` value computed in place() is already in scope here, and already
          // in the pool cache key). Half-closed: the dark socket squashes vertically;
          // fully closed: a dark lid line replaces each eye; catchlight only while open.
          if (blink >= 1) {
            p.stroke([[238, 452], [278, 452]], 5, "#5a4632");
            p.stroke([[322, 452], [362, 452]], 5, "#5a4632");
          } else {
            const eyeRy = 27 * (1 - blink);
            p.ell(258, 452, 22, eyeRy, "#221627", 2.5);
            p.ell(342, 452, 22, eyeRy, "#221627", 2.5);
            p.dot(251, 443, 3, "#ffffff");
            p.dot(335, 443, 3, "#ffffff");
          }
          // arms hanging at the sides (in front of the silhouette, on top of it) — the
          // bunian's ONLY arms. Drawn THICK (24u) with clear hand dots, so they
          // read as arms, not sticks — upper arm + forearm + hand, both hanging down
          // to y 778, exactly the pattern scripts/pre-render-check.py counts.
          // COLOUR: warm pale brown #cfc4a8 — DARKER than the #efe8d8 silhouette, so
          // the arms READ against the body (same colour as the body = invisible arms).
          // hideArms: true suppresses bodyFront's thin hanging pair (5,2u) in BOTH sit
          // and stand mode (toon.ts gate) — the "four arms" defect (C14).
          // WAVE ("melambai pelan", F4): the hands sway gently side to side with a
          // PERIODIC phase in the pool key (q(sin(t*2), 8) — only ~16 distinct
          // canvases, cached and reused; a key on t itself would re-render every
          // frame). The hands stay at y 778, only the x sways, so the anatomy
          // count never changes.
          const sway = opts.wave ? Math.sin(t * 2) * 8 : 0;
          p.line([[215, 610], [200, 700], [196 + sway, 778]], "#cfc4a8", 24);
          p.line([[385, 610], [400, 700], [404 - sway, 778]], "#cfc4a8", 24);
          p.dot(196 + sway, 778, 12, "#cfc4a8");
          p.dot(404 - sway, 778, 12, "#cfc4a8");
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };
    // ---- Slamet: F2 stroll in (looking for young bamboo), F3 stand nervous,
    // F4 stand nervous (two-shot with the bunian), F5 stroll toward the village,
    // F8 sitting on the veranda bench (legs visible, C10; falls asleep late in the
    // flight), F9 standing in the empty morning village, F11/F12 standing OLD
    // (SLAMET_TUA, grey hair) holding the staff (prop "staff" — coordinator
    // exception, canvas-drawn at the hand). Absent F1, F6, F7, F10, F13. ----
    const showSlamet = id === 2 || id === 3 || id === 4 || id === 5 || id === 8 || id === 9 || id === 11 || id === 12;
    this.slamet.mesh.visible = showSlamet;
    if (showSlamet) {
      if (id === 2) {
        place(this.slamet, 0.3, 0, -2.8, SLAMET, this.exprSlamet(id, f), 51, { mode: "stroll", phase: t * 0.9 });
      } else if (id === 5) {
        place(this.slamet, 0.5, 0, -3.0, SLAMET, this.exprSlamet(id, f), 51, { mode: "stroll", phase: t * 0.9 });
      } else if (id === 4) {
        // F4 two-shot (v3): Slamet stands CLOSER to the bunian (-0.2,-4.0) so both
        // fit the 9:16 frame at a readable size (was (0,-3.5) vs bunian (1.2,-4.6)).
        place(this.slamet, -0.2, 0, -4.0, SLAMET, this.exprSlamet(id, f), 51, { mode: "stand" });
      } else if (id === 8) {
        // F8 late: head droops (headTilt 20 + tilt 8) — "matanya berat, lalu tertidur".
        // (QC batch 1: "dazed" alone reads as nervous — bigEyes overrides the eye
        // kind — so the sleep cue is the drooping head, not the eyes. Batch 2:
        // headTilt 12 was too subtle — barely visible at this scale — so v3 doubles it.)
        place(this.slamet, SLAMET_X, SIT_Y, SIT_Z, SLAMET, this.exprSlamet(id, f), 51,
          { mode: "sit", tilt: f > 1700 ? 8 : 0, headTilt: f > 1700 ? 20 : 0 });
      } else if (id === 9) {
        place(this.slamet, SLAMET_X, 0, -4.0, SLAMET, this.exprSlamet(id, f), 51, { mode: "stand" });
      } else if (id === 11) {
        // F11: OLD Slamet holds the staff — the staff is drawn in the canvas at the
        // drawn hand (toon.ts prop "staff", PROP-ANCHOR RULE). Check the hand-staff
        // contact in SEVERAL stills of this flight, not one frame.
        place(this.slamet, -0.2, 0, -4.0, SLAMET_TUA, this.exprSlamet(id, f), 51, { mode: "stand", prop: "staff", tilt: 3 });
      } else if (id === 12) {
        place(this.slamet, -0.2, 0, -4.0, SLAMET_TUA, this.exprSlamet(id, f), 51, { mode: "stand", prop: "staff", tilt: 6 });
      } else {
        place(this.slamet, 0, 0, -3.5, SLAMET, this.exprSlamet(id, f), 51, { mode: "stand" });
      }
    }
    // ---- Bunian: stands among the bamboo in F4 (waving), F7 (nodding) and F13
    // (watching, waiting). Small (scale 0.72, ~1.25 m), pale, two big dark eyes.
    // NOTE: mode "sit" + hideLegs + hideArms is DELIBERATE (see veil comment
    // above AND the genderuwo precedent, Ep 6/21): in "stand" mode the bodyFront
    // head sits HIGH (crown ~y310) and peeks out ABOVE the veil top edge as a
    // SECOND face (caught in F7/F13 stills f1420/f2750 — white eyes + eyebrows
    // floating over the veil). In "sit" mode the head sits LOW (crown ~y419),
    // fully covered by the veil, and the card standing on the ground still reads
    // as a small figure. His sway is a gentle breathing of the pale mass.
    // F13: deeper in the grove (2.0, -5.2) among the mid-cluster culms — "dari
    // balik bambu" must read, not "in front of the house wall" (QC batch 1). ----
    const showBunian = id === 4 || id === 7 || id === 13;
    this.bunian.mesh.visible = showBunian;
    if (showBunian) {
      const sway = 0.03 * Math.sin(t * 1.1); // the pale mass breathes / sways gently
      const bp = id === 13 ? { x: 2.0, z: -5.2 } : BUNIAN_POS;
      place(this.bunian, bp.x, 0 + sway, bp.z, BUNIAN, "neutral", 61,
        { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, scale: 0.72, wave: id === 4, tilt: id === 7 ? 8 : 0 });
    }
    // ---- props per flight ----
    // Young bamboo by the door: F8 ONLY (Slamet's night — it leans there while he sleeps).
    this.youngBamboo.visible = id === 8;
    // Old staff by the door: F9-F10 (he wakes to find it changed; F10 is its close-up).
    // In F11/F12 Slamet HOLDS it (canvas-drawn) — the static 3D one is hidden then.
    this.oldStaff.visible = id === 9 || id === 10;
    // Windows: warm at night; in F6 they light one by one (WIN_ON per house);
    // dark in the golden mornings ("lampu-lampu sudah padam").
    for (const w of this.winMeshes) {
      w.mesh.visible = light === "night" && (id !== 6 || f >= WIN_ON[w.house]);
    }
    // Doors: panels closed at night, hidden (open doorways) in the mornings F9+
    // ("pintunya terbuka semua").
    for (const p of this.doorPanels) p.visible = light === "night";
    // Chimney smoke: thin columns above 2 chimneys, night only (fires out by morning).
    // It rises slowly (baseY + cycle) and fades as it climbs — localised, never a card.
    for (const s of this.smoke) {
      const cyc = ((t * 0.12 + s.ph) % 1);
      s.spr.visible = light === "night";
      s.spr.position.y = s.baseY + cyc * 1.6;
      (s.spr.material as THREE.SpriteMaterial).opacity = 0.16 * (1 - cyc);
    }
    this.pool.flush();
    if (showBunian) this.bunian.bind();
    if (showSlamet) this.slamet.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: return this.focus.set(-0.6, 1.1, -3.5);
      case 3: return this.focus.set(-0.7, 1.15, -3.8);
      case 4: return this.focus.set(0.3, 1.2, -4.3);
      case 5: return this.focus.set(0, 1.5, -8);
      case 6: return this.focus.set(-1.0, 1.4, -7.5);
      case 7: return this.focus.set(1.0, 1.0, -4.6);
      case 8: return this.focus.set(0.5, 1.0, -4.5);
      case 9: return this.focus.set(-0.6, 0.9, -5.0);
      case 10: return this.focus.set(1.15, 0.95, -5.35);
      case 11: return this.focus.set(-0.2, 1.1, -4.2);
      case 12: return this.focus.set(-0.2, 1.1, -4.2);
      case 13: return this.focus.set(2.0, 1.0, -5.2);
      default: return this.focus.set(0.5, 2.0, -7);
    }
  }
}
