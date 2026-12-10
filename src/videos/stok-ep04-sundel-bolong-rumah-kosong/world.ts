// The Sundel Bolong Rumah Kosong world: a moonlit housing complex, a dirt road past a
// row of dark houses, and the empty house at the end — three years uninhabited, yet its
// tall window glows warm every night. Agus the new security guard, and a sundel bolong
// in a white gown standing at the window (two big sad eyes, long black hair to the floor,
// exactly two thick arms). Her back is only ever seen in the twist shot (F5), where the
// hole in it shows Agus's own bedroom, himself asleep in bed.
// One three.js scene, posed per frame from the flow timeline (story.ts).
// Implements FlowWorld: root + update(id, f, cam, scene) -> focus point.
//
// ANTI-DEFECT (lessons from Kuntilanak/Pocong): NO fog cards anywhere; NO held props (the
// sandals lie ON the terrace, never in a hand); NO beams/flashlights, so no NOINK cone
// risk at all. Night mood comes from LIGHT (moon key + warm window/porch lamp).
import * as THREE from "three";
import { Pen, bodyFront, blobPts, AGUS, SUNDEL, Expr } from "./toon";
import { lam, V, boxGeo } from "./build";
import { ctex, grassHD, cloudHD, rep, planksHD, roofHD } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, SU } from "./dcast";
import { dust } from "./pbrkit";
import { FPS, lightForFlight, smooth, blinkForFlight, BlinkProfile } from "./story";

type V3 = [number, number, number];
type P2 = [number, number];
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const q = (v: number, n = 120) => Math.round(v * n) / n;
const rad = (d: number) => (d * Math.PI) / 180;
/** ellipse points (local copy — toon.ts ellPts is not exported) */
const ellPts = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, rot = 0, n = 48): P2[] => {
  const r = rad(rot), pts: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const a = rad(a0 + ((a1 - a0) * i) / n), x = rx * Math.cos(a), y = ry * Math.sin(a);
    pts.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]);
  }
  return pts;
};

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

// ---- empty-house layout ----
// The empty house at the end of the road: front wall at z = -8 (faces +z, toward the camera),
// body z -8..-13, width x -3.5..3.5, walls 3.5 m. Terrace slab in front (z -8..-5.2, top y 0.04).
// Tall window on the front wall (centre 0.3, 1.7) — the ONE lit window in the complex.
const HOUSE = { x: 0, z: -10.5 }; // house centre
const TERRACE = { x: 0, z: -6.6, topY: 0.04 }; // terrace centre + top height
const WINDOW = { x: 0.3, y: 1.7, z: -7.97 }; // tall window centre (front-wall face z = -8)
const SUNDEL_X = 0.3; // she stands in front of the window, on the terrace
/** sitting cards (retained for the pre-render checklist + toon.ts sit pose — NOBODY sits
 *  in this episode: Agus walks/stands/runs, the sundel stands; the constants stay at
 *  their locked values so the checklist's SIT_Y/SIT_Z asserts keep passing). */
const SIT_Y = 0;
const SIT_Z = -4.0;
const PATH_X = 0.5;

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
/** Golden-morning sun: low, from BEHIND the camera (+z, slightly +x) — the F8 camera looks AT the
 *  house front, so the moon direction (from -z, behind the house) leaves the whole terrace in the
 *  house's shadow and the "golden morning" renders all-blue. The 3D light position comes from this
 *  vector (LIGHTS.golden.az only feeds the flow/planning tool, not the live render — changing az
 *  alone produced a byte-identical still, 2026-12-10). Elevation ~7°, matching golden el 7. */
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
/** tree bark: dark base + vertical streaks. */
const barkTex = () => ctex("bark", 256, 512, (g, r) => {
  g.fillStyle = "#1a2416"; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 60; i++) {
    const x = r() * 256, y = r() * 512, len = 40 + r() * 120;
    g.strokeStyle = r() > 0.5 ? "rgba(52,72,40,0.6)" : "rgba(8,12,6,0.6)";
    g.lineWidth = 2 + r() * 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 10, y + len); g.stroke();
  }
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private sundel = new Actor(this.root);
  private agus = new Actor(this.root);
  private lampBulb: THREE.Mesh; // porch lamp by the door (goes out in F6, back on in F9)
  private windowMat: THREE.MeshBasicMaterial; // tall window glow (on F1-F5 + F9, dark F6-F8)
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private lampLight: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private lampGlow: THREE.Sprite;
  private sandals = new THREE.Group(); // Agus's sandals on the terrace (F8 only)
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
    // warm porch lamp by the empty house's door (night flights only; off in the golden morning,
    // out mid-F6 when the house lamp dies, back on in F9). INTENSE NIGHT (Ajayy 2026-12-10
    // 00:46): the lamp is the ONE warm point in a cold night — #ff9e3e, intensity 8.
    this.lampLight = new THREE.PointLight("#ff9e3e", 8, 14, 1.6);
    this.lampLight.position.set(-1.4, 2.5, -7.2);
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

    // ---- ground: dark night grass + dirt road through the complex ----
    // grassHD at rep 160 (10 m/tile): tufts + mottling read at wide distance AND inside the
    // moon shadow — at rep 30 (53 m/tile) the shadowed ground was one flat blue slab (Ajayy 23:20).
    const gtex = grassHD(); rep(gtex, 160, 160);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600),
      lam("ground", () => ({ map: gtex, color: "#3a4a3a" })));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -10); ground.receiveShadow = true;
    R.add(ground);
    // dirt road: trapezoid with perspective + dirt texture (pebbles, wheel tracks, grass edges),
    // lit by the night two-tone shader like the grass — the old flat unlit brown plane read as a
    // floating plank (Ajayy 2026-12-09 23:20). Receives the moon shadow like the ground.
    const path = new THREE.Mesh(pathGeo(),
      lam("dirtPath", () => ({ map: dirtTex(), color: "#ffffff" })));
    path.position.set(0, 0.02, 0); path.receiveShadow = true;
    R.add(path);

    // ---- the empty house: weathered plaster walls + gable roof + tall glowing window + door ----
    // The house is the set: its front wall (z = -8) faces the camera/road. The window is the
    // hook — the ONLY lit window in a dark row of houses. The gable roof is two slabs (same
    // construction as the pos ronda hut): the slabs do NOT cast shadows — their low-moon
    // shadow would be a ~10 m parallelogram landing metres in front of the house with a lit
    // gap between, reading as a floating blue slab (Ajayy 23:20, "kotak biru").
    const wallM = lam("emptyWall", () => ({ map: plasterTex(), color: "#5a4a3a" }));
    const walls = new THREE.Mesh(boxGeo(V(-3.5, 0, -13), V(3.5, 3.5, -8)), wallM);
    walls.castShadow = true; walls.receiveShadow = true;
    R.add(walls);
    const roofM = lam("emptyRoof", () => ({ map: roofHD("#2e2018"), color: "#ffffff" }));
    for (const s of [-1, 1]) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.12, 3.2), roofM);
      slab.position.set(0, 3.95, HOUSE.z + s * 1.35);
      slab.rotation.x = s * 0.42;
      slab.castShadow = false;
      R.add(slab);
    }
    const ridge = new THREE.Mesh(boxGeo(V(-3.8, 4.42, -10.62), V(3.8, 4.58, -10.38)), lam("emptyRidge", () => ({ map: planksHD(), color: "#7a5a3c" })));
    R.add(ridge);
    // tall window (1.5 x 2.0 m) on the front wall: dark wood frame + cross mullion + a glow
    // plane whose colour toggles per flight (warm when the house lamp is on, near-black when
    // the house is dark). The woman stands in front of it, so it frames her like a lit doorway.
    const frameM = new THREE.MeshLambertMaterial({ color: "#2a2018" });
    const winFrame = new THREE.Mesh(boxGeo(V(WINDOW.x - 0.85, WINDOW.y - 1.1, -8.02), V(WINDOW.x + 0.85, WINDOW.y + 1.1, -7.98)), frameM);
    R.add(winFrame);
    this.windowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.05, 0.42) });
    const winGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.0), this.windowMat);
    winGlow.position.set(WINDOW.x, WINDOW.y, WINDOW.z);
    R.add(winGlow);
    const mullionM = new THREE.MeshBasicMaterial({ color: "#1a1410" });
    const mullV = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 2.0), mullionM);
    mullV.position.set(WINDOW.x, WINDOW.y, WINDOW.z + 0.01);
    R.add(mullV);
    const mullH = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.06), mullionM);
    mullH.position.set(WINDOW.x, WINDOW.y, WINDOW.z + 0.01);
    R.add(mullH);
    // door (dark, never opens) + step, left of the window
    const doorM = new THREE.MeshLambertMaterial({ color: "#241a12" });
    const door = new THREE.Mesh(boxGeo(V(-2.75, 0, -8.02), V(-1.75, 2.2, -7.96)), doorM);
    R.add(door);
    const step = new THREE.Mesh(boxGeo(V(-2.85, 0, -7.95), V(-1.65, 0.12, -7.7)), lam("doorStep", () => ({ map: plasterTex(), color: "#8a8a86" })));
    step.receiveShadow = true;
    R.add(step);
    // porch lamp: wall-mounted bracket + bulb + glow sprite beside the door (the house lamp)
    const bracket = new THREE.Mesh(boxGeo(V(-1.55, 2.62, -7.98), V(-1.25, 2.68, -7.82)), new THREE.MeshLambertMaterial({ color: "#222226" }));
    R.add(bracket);
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.45, 0.45) }));
    this.lampBulb = lampBulb;
    lampBulb.position.set(-1.4, 2.52, -7.82);
    R.add(lampBulb);
    this.lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.05, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.9 }));
    this.lampGlow.position.set(-1.4, 2.52, -7.82); this.lampGlow.scale.setScalar(2.4); this.lampGlow.layers.set(NOINK);
    R.add(this.lampGlow);

    // ---- the terrace: concrete slab in front of the house (top y 0.04, above the road
    // plane at 0.02 so the two never z-fight; the road runs underneath it, hidden) ----
    const terrace = new THREE.Mesh(boxGeo(V(-3.5, -0.1, -8), V(3.5, TERRACE.topY, -5.2)),
      lam("terrace", () => ({ map: plasterTex(), color: "#8a8a86" })));
    terrace.receiveShadow = true;
    R.add(terrace);
    // ---- Agus's sandals (F8 only): a pair of dark sandals lying ON the terrace, never held (C2) ----
    // Placed in front-left of Agus (he stands at (0.5, -6.0)), in open terrace, clear of his legs:
    // the first staging (0.85/-6.3 + 1.18/-6.22, behind-right of him) showed only ONE sandal — the
    // second hid behind his legs/card. Slightly larger (0.12 x 0.30 m) so the pair reads at 40% frame.
    const sandalM = new THREE.MeshLambertMaterial({ color: "#241a12" });
    for (const [sx, sz, ry] of [[-0.2, -5.6, 0.12], [0.15, -5.65, -0.08]] as const) {
      const s = new THREE.Mesh(boxGeo(V(sx - 0.06, TERRACE.topY, sz - 0.15), V(sx + 0.06, TERRACE.topY + 0.03, sz + 0.15)), sandalM);
      s.rotation.y = ry;
      this.sandals.add(s);
      const strap = new THREE.Mesh(boxGeo(V(sx - 0.06, TERRACE.topY + 0.03, sz - 0.025), V(sx + 0.06, TERRACE.topY + 0.055, sz + 0.025)), sandalM);
      strap.rotation.y = ry;
      this.sandals.add(strap);
    }
    this.sandals.visible = false;
    R.add(this.sandals);

    // ---- the dark row: three village houses Agus walks past (ALL unlit — narration P2:
    // "deretan rumah yang gelap"; the empty house's window is the only light in the complex) ----
    const makeHouse = (x: number, z: number, ry: number, w: number, h: number, d: number, wall: string) => {
      const g = new THREE.Group();
      const hwalls = new THREE.Mesh(boxGeo(V(-w / 2, 0, -d / 2), V(w / 2, h, d / 2)), lam("wall" + wall + x, () => ({ map: plasterTex(), color: wall })));
      hwalls.castShadow = true; hwalls.receiveShadow = true;
      g.add(hwalls);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.72, 2.2, 4), lam("roof" + x, () => ({ map: roofHD("#2e2018"), color: "#ffffff" })));
      roof.position.set(0, h + 1.1, 0); roof.rotation.y = Math.PI / 4; roof.castShadow = true;
      g.add(roof);
      g.position.set(x, 0, z); g.rotation.y = ry;
      R.add(g);
    };
    makeHouse(-15, -17, 0.15, 6, 3.5, 5, "#6a5a44");
    makeHouse(13, -19, -0.2, 5, 3, 4.5, "#5a4a3a");
    makeHouse(21, -11, -0.5, 5.5, 3.2, 4.5, "#4a3a30");

    // ---- two distant silhouette trees for depth in the wide shots ----
    // bark streaks + leaf-cluster texture (Ajayy 23:24: every material must read at wide distance).
    const silTrunk = lam("silTrunk", () => ({ map: barkTex(), color: "#ffffff" }));
    const silLeaf = new THREE.MeshLambertMaterial({ map: leafTex(), color: "#ffffff", emissive: new THREE.Color("#0a1408") });
    for (const [tx, tz, s] of [[-24, -32, 0.9], [24, -30, 0.8]] as const) {
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.5 * s, 0.9 * s, 6 * s, 8), silTrunk);
      trunk.position.set(0, 3 * s, 0);
      g.add(trunk);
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

  /** Agus expressions per flight + frame (reactions land on the word) */
  private exprAgus(id: number, f: number): Expr {
    switch (id) {
      case 2: return "neutral"; // first patrol, walking calmly
      case 4: return "neutral"; // stares at her a long time
      case 5: return "shock"; // the hole — his own bedroom, himself asleep
      case 6: return "shock"; // steps back, runs, never looks back
      case 7: return "nervous"; // out of breath, hands on his knees, looks back once
      case 8: return "shock"; // the sandals on the terrace are his
      default: return "neutral";
    }
  }

  /** Sundel expressions per flight (front view only — F5 is the back view, no face) */
  private exprSundel(id: number, f: number): Expr {
    switch (id) {
      case 3: return "neutral"; // big sad eyes, standing still at the window
      case 4: return "smile"; // sad smile, then turns away slowly
      case 9: return "neutral"; // still standing there, waiting for Agus to come home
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
    // the 3D sun follows the light preset: moon direction at night, golden sun (from behind the
    // camera) in the morning — otherwise the morning terrace stays in the house's shadow.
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
    // ---- house lamp + window: on F1-F5, OUT mid-F6 on "padam." (f 2037), dark F7-F8,
    // back ON in F9 ("lampu rumah itu menyala lagi"). The porch lamp + window glow together.
    const houseLit = id <= 5 || id === 9 || (id === 6 && f < 2037);
    this.lampGlow.visible = light === "night" && houseLit;
    (this.lampGlow.material as THREE.SpriteMaterial).opacity = 0.9;
    this.lampLight.intensity = light === "night" && houseLit ? 8 : 0;
    const lampOn = light === "night" && houseLit ? 1 : 0.04; // bulb goes dark when the house lamp dies
    (this.lampBulb.material as THREE.MeshBasicMaterial).color.setRGB(2.9 * lampOn, 1.45 * lampOn, 0.45 * lampOn);
    if (houseLit) this.windowMat.color.setRGB(1.8, 1.05, 0.42);
    else this.windowMat.color.setRGB(0.1, 0.11, 0.14);
    // ---- fireflies ----
    this.fireflies.update(t, 1920);
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof AGUS, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; shroudVeil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number; wave?: number; sundelBack?: boolean } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const key = `F|${outfit === SUNDEL ? "sun" : "agu"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.shroudVeil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0, wave: q(opts.wave ?? -1, 30), back: !!opts.sundelBack })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        if (opts.sundelBack) {
          // ---- SUNDEL BACK VIEW (F5 twist — keputusan koordinator): the woman seen from
          // behind, 40-70% of the frame. A billboard card CANNOT turn 180° (it would show
          // the mirrored front drawing), so this is a DEDICATED back drawing, never shown
          // next to the front card in the same frame. Long black hair covers the whole back
          // of the head and falls to the floor; the white gown from behind; exactly TWO
          // thick arms hanging at her sides (20u ≈ the 8.5u front arms, C14); and in the
          // middle of her back, the HOLE — a vertical dark oval ("window") with Agus's own
          // bedroom drawn INSIDE it, clipped to the oval, so it reads as a ROOM behind the
          // hole, not a picture stuck on her back: slightly darker than the gown, a small
          // moonlit window at the top, the bed + pillow + tiny sleeping Agus (same charcoal-
          // blue uniform) at the bottom, a faint warm wash over it all. No face is visible
          // from behind, so C16 blink does not apply here.
          // gown from behind (same blob as bodyFront's dress: centre (300, 637), a 116, b 260)
          const dp = blobPts(300, 637, { a: 116, b: 260, nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0, rot: 0, noise: 0.006, seed: 61 });
          p.gradFill(dp, "#f5f2ea", "#cfc7b0", lightAng);
          p.poly(dp, null, 11);
          // hair: one black mass over the back of the head + upper back, then long panels
          // falling to the floor beside the gown (drawn BEFORE the arms + hole, so both stay visible)
          const hp = blobPts(300, 350, { a: 125, b: 160, nTop: 1.75, nBot: 2.3, egg: -0.12, asym: 0, rot: 0, noise: 0.008, seed: 61 });
          p.poly(hp, "#0d0d12", 4);
          // three subtle strand lines so the hair reads as hair, not a flat black egg
          p.stroke([[272, 300], [266, 470]], 3, "#2e2e36");
          p.stroke([[300, 285], [300, 460]], 3, "#2e2e36");
          p.stroke([[328, 300], [334, 470]], 3, "#2e2e36");
          p.poly([[185, 500], [235, 500], [230, 700], [222, 880], [198, 880], [190, 700]], "#0d0d12", 4);
          p.poly([[365, 500], [415, 500], [410, 700], [402, 880], [378, 880], [370, 700]], "#0d0d12", 4);
          // two fabric fold lines on the gown back, so it reads as cloth, not a flat sheet
          p.stroke([[262, 700], [258, 880]], 3, "#cfc7b0");
          p.stroke([[338, 700], [342, 880]], 3, "#cfc7b0");
          // exactly TWO arms hanging at her sides (thick, with clear hand dots). A dark
          // under-line gives each arm an ink rim so it reads against the white gown.
          p.line([[210, 470], [200, 600], [212, 720]], "#1a1a1a", 26);
          p.line([[210, 470], [200, 600], [212, 720]], "#f5f2ea", 20);
          p.line([[390, 470], [400, 600], [388, 720]], "#1a1a1a", 26);
          p.line([[390, 470], [400, 600], [388, 720]], "#f5f2ea", 20);
          p.dot(212, 720, 15, "#1a1a1a");
          p.dot(212, 720, 12, "#f5f2ea");
          p.dot(388, 720, 15, "#1a1a1a");
          p.dot(388, 720, 12, "#f5f2ea");
          // THE HOLE: vertical dark oval in the middle of her back (centre (300, 615),
          // rx 80, ry 140 — large, so the room reads at 40% frame height; the bed sits in
          // the oval's upper-lower half, ABOVE the caption band, and is drawn BIG + BRIGHT
          // so it reads: the v2 bed was too small/dark and fell on the caption's top edge.
          // The room is drawn INSIDE it, clipped to the oval.
          p.ell(300, 615, 84, 144, "#0d0805", 4);
          p.clip(ellPts(300, 615, 80, 140), () => {
            // room interior: warm dark, slightly lighter than the hole rim so the room reads
            p.ell(300, 615, 80, 140, "#2e2115", 0);
            // small moonlit window at the top of the room
            p.poly([[266, 495], [334, 495], [334, 548], [266, 548]], "#b8cce8", 2);
            p.dot(320, 518, 7, "#f2f5ff");
            p.stroke([[300, 495], [300, 548]], 2, "#1a1410");
            p.stroke([[266, 521], [334, 521]], 2, "#1a1410");
            // bed: mattress + blanket + pillow (big + bright, so the bed reads at 40% frame)
            p.poly([[238, 640], [362, 640], [362, 692], [238, 692]], "#7a6a50", 2);
            p.poly([[238, 640], [362, 640], [362, 672], [238, 672]], "#5a6a8a", 2);
            p.poly([[242, 632], [278, 632], [278, 656], [242, 656]], "#f2ecdc", 2);
            // tiny sleeping Agus: head on the pillow + body mound under the blanket
            // (same charcoal-blue uniform #2e3a4a, so the sleeper reads as Agus himself)
            p.dot(260, 646, 11, "#e8c39a");
            p.ell(260, 640, 11, 7, "#1a1a1a", 0);
            p.poly([[282, 648], [356, 648], [348, 672], [290, 672]], "#2e3a4a", 0);
            // faint warm wash over the room, so it glows like a lit bedroom, not a black pit
            p.ell(300, 615, 80, 140, "rgba(255,190,110,0.18)", 0);
          });
          // crisp inner rim so the hole edge reads against the gown
          p.ell(300, 615, 80, 140, null, 3);
          return;
        }
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms, wave: opts.wave });
        if (opts.shroudVeil) {
          // SUNDEL VEIL (front view, STAND mode — sit-mode coordinates from Ep 3 do NOT
          // apply: stand crown y~198, face centre y~309, chin ~420, gown hem ~897):
          // the face itself comes from bodyFront (bigEyes: two big eyes + mouth, C15);
          // this block adds ONLY what bodyFront cannot: the long black hair framing the
          // face and falling to the floor beside the gown. The veil panels COVER bodyFront's
          // hanging arms, so the arms are re-drawn ON TOP of the panels below (white +
          // dark ink rim, so they read against the black hair) — the sundel's ONLY arms
          // are these two; bodyFront's stand arms (8.5u, C14) are the same two arms
          // underneath. The wave (F3) raises the right arm already, so only the left
          // hanging arm is re-drawn when waving.
          // Hair locks framing the face, tapered (wider at the crown, narrower at the
          // chin) so they read as hair, not black bars (Ep 3 ronde-1 fix).
          p.poly([[168, 228], [228, 226], [232, 330], [224, 432], [198, 432], [186, 330]], "#0d0d12", 4);
          p.poly([[372, 226], [432, 228], [414, 330], [402, 432], [376, 432], [368, 330]], "#0d0d12", 4);
          // hair falling past the shoulders to the floor beside the gown — tapered panels
          // (wider at the shoulder, narrower at the floor), drawn so the gown stays visible
          p.poly([[196, 432], [230, 432], [226, 600], [218, 880], [196, 880], [190, 600]], "#0d0d12", 4);
          p.poly([[370, 432], [404, 432], [410, 600], [404, 880], [382, 880], [374, 600]], "#0d0d12", 4);
          // exactly TWO hanging arms, re-drawn on top of the hair panels (white + dark
          // ink rim). Left arm always; right arm only when not waving (F3's wave raises
          // the right arm already — a hanging one would be a third arm).
          const hangArm = (x0: number, x1: number, x2: number) => {
            p.line([[x0, 470], [x1, 600], [x2, 720]], "#1a1a1a", 26);
            p.line([[x0, 470], [x1, 600], [x2, 720]], "#f5f2ea", 20);
            p.dot(x2, 720, 15, "#1a1a1a");
            p.dot(x2, 720, 12, "#f5f2ea");
          };
          hangArm(210, 200, 212);
          if ((opts.wave ?? -1) < 0) hangArm(390, 400, 388);
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };
    // ---- Agus: F2 walks the road in, F4 stands on the terrace staring, F5 reacts in the
    // foreground, F6 runs back down the road, F7 bent over at the road end looking back,
    // F8 stands on the terrace in the morning (tilt = picking up his sandals) ----
    const showAgus = id === 2 || id === 4 || id === 5 || id === 6 || id === 7 || id === 8;
    this.agus.mesh.visible = showAgus;
    if (showAgus) {
      if (id === 2) {
        // walks slowly down the road toward the empty house (10.2 m in 599 f, ~0.51 m/s —
        // "berjalan pelan"; phase tracks distance so the feet match the ground)
        const wu = smooth((f - 124) / 599);
        const bz = 6.0 + (-4.2 - 6.0) * wu;
        place(this.agus, 0.5, 0, bz, AGUS, this.exprAgus(id, f), 51,
          { mode: "stroll", phase: 7.5 * wu, tilt: 3 });
      } else if (id === 6) {
        // runs back down the road toward the camera (8.5 m in 270 f; phase tracks distance)
        const wu = smooth((f - 1792) / 270);
        const bz = -4.5 + (4.0 - (-4.5)) * wu;
        place(this.agus, 0.5, 0, bz, AGUS, this.exprAgus(id, f), 51,
          { mode: "stroll", phase: 6 * wu });
      } else if (id === 4) {
        // stands on the terrace, turned 3/4 toward her (yawOff 0.9 — full turn would hide his face)
        place(this.agus, -0.5, 0.02, -5.6, AGUS, this.exprAgus(id, f), 51,
          { mode: "stand", yawOff: 0.9 });
      } else if (id === 5) {
        // foreground left, shock, facing the hole (yawOff toward her)
        place(this.agus, -0.5, 0.02, -5.0, AGUS, this.exprAgus(id, f), 51,
          { mode: "stand", yawOff: 0.7 });
      } else if (id === 7) {
        // bent forward at the road end (tilt 10 = hands on knees, out of breath),
        // turned 3/4 back toward the dark house (yawOff 0.8)
        place(this.agus, 0.5, 0, 5.5, AGUS, this.exprAgus(id, f), 51,
          { mode: "stand", tilt: 10, yawOff: 0.8 });
      } else {
        // F8 morning: stands on the terrace, bent toward his sandals (tilt 15), staring
        // at the dark window
        place(this.agus, 0.5, 0.02, -6.0, AGUS, this.exprAgus(id, f), 51,
          { mode: "stand", tilt: 15 });
      }
    }
    // ---- Sundel: F3 at the window waving slowly, F4 on the terrace turning away,
    // F5 BACK VIEW with the hole (twist), F9 at the window again, waiting ----
    const showSundel = id === 3 || id === 4 || id === 5 || id === 9;
    this.sundel.mesh.visible = showSundel;
    if (showSundel) {
      if (id === 5) {
        // TWIST: back to the camera, the hole in her back showing the bedroom
        place(this.sundel, SUNDEL_X, 0.02, -6.8, SUNDEL, "neutral", 61,
          { mode: "stand", sundelBack: true });
      } else if (id === 3) {
        // slow wave the whole flight (narration: "melambaikan tangannya pelan";
        // bodyFront wave raises the right arm — gentle oscillation, no pop mid-flight)
        const wave = 0.5 + 0.5 * Math.sin(t * 2.2);
        place(this.sundel, SUNDEL_X, 0.02, -7.2, SUNDEL, this.exprSundel(id, f), 61,
          { mode: "stand", shroudVeil: true, wave });
      } else if (id === 4) {
        // turns away slowly from f 1365 ("lalu membalikkan badannya pelan-pelan");
        // the dissolve to F5 covers the rest of the turn (a billboard cannot turn 180°)
        const turnS = -0.35 * smooth((f - 1365) / 40);
        place(this.sundel, SUNDEL_X, 0.02, -7.2, SUNDEL, this.exprSundel(id, f), 61,
          { mode: "stand", shroudVeil: true, yawOff: turnS });
      } else {
        // F9: still standing at the window, waiting for Agus to come home
        place(this.sundel, SUNDEL_X, 0.02, -7.2, SUNDEL, this.exprSundel(id, f), 61,
          { mode: "stand", shroudVeil: true });
      }
    }
    // ---- the sandals: on the terrace from the morning on (F8 only) ----
    this.sandals.visible = id === 8;
    this.pool.flush();
    if (showSundel) this.sundel.bind();
    if (showAgus) this.agus.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: return this.focus.set(0.3, 1.0, -2);
      case 3: return this.focus.set(0.3, 1.1, -7.2);
      case 4: return this.focus.set(0, 1.1, -6.5);
      case 5: return this.focus.set(0, 1.0, -6.5);
      case 6: return this.focus.set(0.3, 1.0, -2);
      case 7: return this.focus.set(0.5, 1.0, 5.5);
      case 8: return this.focus.set(0.4, 0.9, -6.2);
      case 9: return this.focus.set(0.3, 1.1, -7.2);
      default: return this.focus.set(0, 3, -8);
    }
  }
}
