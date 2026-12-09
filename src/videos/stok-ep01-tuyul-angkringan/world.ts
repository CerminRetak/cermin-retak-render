// The Tuyul Angkringan world: moonlit roadside, a wooden food cart (gerobak angkringan)
// with a bench, a hanging lamp, three houses with warm windows, Pak Slamet the vendor,
// and a small bald tuyul with big eyes sitting beside him.
// One three.js scene, posed per frame from the flow timeline (story.ts).
// Implements FlowWorld: root + update(id, f, cam, scene) -> focus point.
//
// ANTI-DEFECT (lessons from Kuntilanak): NO mist cards anywhere; NO held props (the coins,
// the milk glass and the money can sit ON the bench/cart, never in a hand); NO
// beams/flashlights, so no NOINK cone risk at all. Night mood comes from LIGHT
// (moon key + warm lamp/windows).
import * as THREE from "three";
import { Pen, bodyFront, SLAMET, TUYUL, Expr } from "./toon";
import { lam, V, boxGeo } from "./build";
import { ctex, grassHD, cloudHD, rep, planksHD, roofHD } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, SU } from "./dcast";
import { dust } from "./pbrkit";
import { FPS, lightForFlight, smooth } from "./story";

type V3 = [number, number, number];
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const q = (v: number, n = 120) => Math.round(v * n) / n;

/** blink 0..1: 4-frame blink every ~1.7 s (deterministic per character) */
const lidAt = (t: number, seed: number) => {
  const c = (((t + seed * 0.37) % 1.7) + 1.7) % 1.7;
  if (c >= 0.13) return 0;
  return [0.5, 1, 1, 0.5][Math.min(3, Math.floor(c / 0.0325))];
};
/** drawing resolution by camera distance (sized for the 1080x1920 final) */
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

// ---- angkringan layout ----
const HUT = { x: 0, z: -6 }; // cart centre (kept name HUT: canopy + lamp anchors reuse it)
const CART = { x: 0, z: -6, topY: 1.05 }; // gerobak counter top
const BENCH = { x: 0, z: -4.3, seatY: 0.3 }; // bench centre + seat height (seat top 0.34)
const SLAMET_X = -0.55, TUYUL_X = 0.55; // seats on the bench
/** tuyul bench sit: a small child on an adult bench — butt lands exactly on the seat top
 *  (0.34 m) with the card at y = 0.34 - 0.34*0.62 = 0.13, feet dangling 13 cm above the
 *  ground (natural for a child, NOT the missing-legs defect: legs ARE drawn, hanging
 *  in front of the bench). Counter sit (F5): butt on the counter top (1.05 m). */
const TUYUL_Y = 0.13;
const TUYUL_CART = { x: 0.6, y: 0.84, z: -5.35 }; // perched on the counter edge
/** sitting cards (Ajayy 2026-12-10 00:42-00:43: missing legs + clipping): the sit pose
 *  now draws the butt exactly one seat-top-height above the soles, so the mesh origin
 *  (the soles) goes on the GROUND (SIT_Y = 0) and the card sits FORWARD of the seat
 *  front face (SIT_Z = -4.0 > -4.025) — the legs hang IN FRONT of the bench, never
 *  inside/behind the seat mesh. The old SIT_Y = seatY - 0.095 put the card THROUGH
 *  the seat box: Joko/Budi's thin sit legs were occluded by the seat (no legs at all)
 *  and the pocong's feet poked out below the bundle, piercing the plank. */
const SIT_Y = 0;
const SIT_Z = BENCH.z + 0.3; // -4.0, just in front of the seat front face (-4.025)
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
  private tuyul = new Actor(this.root);
  private slamet = new Actor(this.root);
  private lampBulb: THREE.Mesh; // flickers once in F8 (Budi arrives)
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private lampLight: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private lampGlow: THREE.Sprite;
  private benchGroup = new THREE.Group();
  private kaleng = new THREE.Group(); // money can (moves: counter F2-F6/F8, bench F7)
  private susu = new THREE.Group(); // glass of milk on the counter (F5-F6)
  private koinBench = new THREE.Group(); // loose coins on the bench (F4)
  private koinEmas = new THREE.Group(); // gold coins pile (F7-F8)
  private jejak = new THREE.Group(); // small footprints on the path (F7-F8)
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
    // warm lamp light over the bench (night flights only; off in the golden morning)
    // INTENSE NIGHT (Ajayy 2026-12-10 00:46): the lamp is the ONE warm point in a cold
    // night — warmer colour (#ff9e3e), stronger light (8), brighter glow.
    this.lampLight = new THREE.PointLight("#ff9e3e", 8, 14, 1.6);
    this.lampLight.position.set(0, 2.3, -5.0);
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

    // ---- ground: dark night grass + dirt path to the pos ronda ----
    // grassHD at rep 160 (10 m/tile): tufts + mottling read at wide distance AND inside the
    // moon shadow — at rep 30 (53 m/tile) the shadowed ground was one flat blue slab (Ajayy 23:20).
    const gtex = grassHD(); rep(gtex, 160, 160);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600),
      lam("ground", () => ({ map: gtex, color: "#3a4a3a" })));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -10); ground.receiveShadow = true;
    R.add(ground);
    // dirt path: trapezoid with perspective + dirt texture (pebbles, wheel tracks, grass edges),
    // lit by the night two-tone shader like the grass — the old flat unlit brown plane read as a
    // floating plank (Ajayy 2026-12-09 23:20). Receives the moon shadow like the ground.
    const path = new THREE.Mesh(pathGeo(),
      lam("dirtPath", () => ({ map: dirtTex(), color: "#ffffff" })));
    path.position.set(0, 0.02, 0); path.receiveShadow = true;
    R.add(path);

    // ---- the angkringan cart: wooden body + counter, 2 poles, canopy roof, hanging lamp ----
    // wood grain (planksHD) + roof tiles (roofHD) — flat colours read as cardboard at close-up (Ajayy 23:24).
    const woodM = lam("hutWood", () => ({ map: planksHD(), color: "#b08d63" }));
    const woodDark = lam("hutWoodDark", () => ({ map: planksHD(), color: "#7a5a3c" }));
    const roofM = lam("hutRoof", () => ({ map: roofHD("#2e2018"), color: "#ffffff" }));
    // SHADOW FIX (Ajayy 2026-12-10 02:02, "tiga pita biru diagonal"): the poles do NOT
    // cast shadows — same failure mode as the pos ronda posts (a 2.9 m pole throws a 9 m
    // moon shadow that reads as blue tape). The back board + bench still cast (short,
    // attached contact shadows), so the cart stays grounded.
    for (const [px, pz] of [[-1.1, -6.4], [1.1, -6.4]] as const) {
      const post = new THREE.Mesh(boxGeo(V(px - 0.07, 0, pz - 0.07), V(px + 0.07, 2.9, pz + 0.07)), woodM);
      post.castShadow = false; post.receiveShadow = true;
      R.add(post);
    }
    // cart body: counter box (top y 1.05) + lower shelf + back board (short, attached shadow)
    const cartBody = new THREE.Mesh(boxGeo(V(-1.2, 0.35, -6.5), V(1.2, CART.topY, -5.5)), woodM);
    cartBody.castShadow = true; cartBody.receiveShadow = true;
    R.add(cartBody);
    const cartShelf = new THREE.Mesh(boxGeo(V(-1.0, 0.12, -6.4), V(1.0, 0.35, -5.6)), woodDark);
    cartShelf.castShadow = true;
    R.add(cartShelf);
    // NOTE (QC stills ronde 1, f300): a back board here (y 1.05-1.5) HID Slamet standing
    // behind the cart — only his cap peeked above it. REMOVED: the jars stand on the
    // counter on their own, and Slamet is fully visible above the counter from the front.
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
    slab.position.set(0, 3.0, HUT.z - 0.1);
    slab.rotation.x = -0.12;
    slab.castShadow = false;
    R.add(slab);
    const ridge = new THREE.Mesh(boxGeo(V(-1.6, 3.02, -6.22), V(1.6, 3.14, -5.98)), woodDark);
    R.add(ridge);
    // hanging lamp under the canopy front edge (warm glow sprite + small lamp mesh)
    const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.14, 10), new THREE.MeshLambertMaterial({ color: "#222226" }));
    lampCap.position.set(0, 2.62, -5.6);
    R.add(lampCap);
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.45, 0.45) }));
    this.lampBulb = lampBulb;
    lampBulb.position.set(0, 2.52, -5.6);
    R.add(lampBulb);
    const lampCord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 6), new THREE.MeshLambertMaterial({ color: "#1a1a1a" }));
    lampCord.position.set(0, 2.9, -5.6);
    R.add(lampCord);
    this.lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.05, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.9 }));
    this.lampGlow.position.set(0, 2.52, -5.6); this.lampGlow.scale.setScalar(2.4); this.lampGlow.layers.set(NOINK);
    R.add(this.lampGlow);
    // jars on the counter back (static props: wedang jahe jars, never held)
    for (const [jx, jc] of [[-0.95, "#7a4a2a"], [0.95, "#4a5a2a"]] as const) {
      const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.24, 10),
        new THREE.MeshLambertMaterial({ color: jc }));
      jar.position.set(jx, CART.topY + 0.12, -6.35);
      jar.castShadow = true;
      R.add(jar);
    }

    // ---- the bench (seat y 0.30) + wedang cup ON it (never held) ----
    const benchWood = lam("benchWood", () => ({ map: planksHD(), color: "#c09a6a" }));
    const benchLegM = lam("benchLeg", () => ({ map: planksHD(), color: "#8a6242" }));
    const seat = new THREE.Mesh(boxGeo(V(-1.5, BENCH.seatY - 0.04, BENCH.z - 0.275), V(1.5, BENCH.seatY + 0.04, BENCH.z + 0.275)), benchWood);
    seat.castShadow = true; seat.receiveShadow = true;
    this.benchGroup.add(seat);
    for (const [lx, lz] of [[-1.3, -4.5], [1.3, -4.5], [-1.3, -4.1], [1.3, -4.1]] as const) {
      const leg = new THREE.Mesh(boxGeo(V(lx - 0.045, 0, lz - 0.045), V(lx + 0.045, BENCH.seatY, lz + 0.045)), benchLegM);
      leg.castShadow = true;
      this.benchGroup.add(leg);
    }
    // coffee cup on the bench beside Joko's seat (static prop, F2-F7)
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.09, 10), new THREE.MeshLambertMaterial({ color: "#e8e0cc" }));
    cup.position.set(-1.2, BENCH.seatY + 0.085, BENCH.z); cup.castShadow = true;
    this.benchGroup.add(cup);
    const coffee = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.01, 10), new THREE.MeshBasicMaterial({ color: "#2a1a10" }));
    coffee.position.set(-1.2, BENCH.seatY + 0.13, BENCH.z);
    this.benchGroup.add(coffee);
    R.add(this.benchGroup);
    // ---- the money can (kaleng uang): tin can + coins ON the counter (F2-F6/F8) or
    // ON the bench (F7, when Slamet opens it) — position set per flight in update().
    // Static prop, never held: the tuyul "steals" from it by sitting beside it.
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.16, 12),
      new THREE.MeshLambertMaterial({ color: "#8a8f96" }));
    can.position.set(0, 0.08, 0); can.castShadow = true;
    this.kaleng.add(can);
    const canRim = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.012, 8, 16),
      new THREE.MeshLambertMaterial({ color: "#5a5e64" }));
    canRim.rotation.x = Math.PI / 2; canRim.position.set(0, 0.16, 0);
    this.kaleng.add(canRim);
    for (const [cx, cz] of [[-0.14, 0.05], [0.12, -0.06], [0.02, 0.1]] as const) {
      const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 10),
        new THREE.MeshLambertMaterial({ color: "#c9ccd2" }));
      coin.position.set(cx, 0.006, cz);
      this.kaleng.add(coin);
    }
    this.kaleng.position.set(-0.7, CART.topY, -6.0);
    R.add(this.kaleng);
    // ---- glass of milk (F5-F6): white milk in a small glass ON the counter ----
    const milkGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.12, 10),
      new THREE.MeshLambertMaterial({ color: "#f7f3e8", transparent: true, opacity: 0.92 }));
    milkGlass.position.set(0, 0.06, 0); milkGlass.castShadow = true;
    this.susu.add(milkGlass);
    const milkTop = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 10),
      new THREE.MeshBasicMaterial({ color: "#fffdf5" }));
    milkTop.position.set(0, 0.12, 0);
    this.susu.add(milkTop);
    this.susu.position.set(0.15, CART.topY, -5.7);
    this.susu.visible = false;
    R.add(this.susu);
    // ---- loose coins on the bench (F4): the tuyul's "loot", sitting ON the bench ----
    for (const [cx, cz] of [[1.05, -0.1], [1.2, 0.05], [0.95, 0.12]] as const) {
      const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 10),
        new THREE.MeshLambertMaterial({ color: "#c9ccd2" }));
      coin.position.set(cx, BENCH.seatY + 0.045, BENCH.z + cz);
      this.koinBench.add(coin);
    }
    this.koinBench.visible = false;
    R.add(this.koinBench);
    // ---- gold coins pile (F7-F8): the can OVERFLOWS with gold — on the bench + counter ----
    const goldM = new THREE.MeshLambertMaterial({ color: "#e8c45a", emissive: new THREE.Color("#6a4a10") });
    for (const [gx, gz, gy] of [[0.15, -4.35, 0.36], [0.3, -4.25, 0.36], [0.45, -4.35, 0.36], [0.28, -4.4, 0.42], [0.6, -4.3, 0.36], [-0.55, -6.0, 1.08], [-0.4, -5.9, 1.08]] as const) {
      const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.015, 10), goldM);
      coin.position.set(gx, gy, gz);
      this.koinEmas.add(coin);
    }
    this.koinEmas.visible = false;
    R.add(this.koinEmas);
    // ---- small footprints on the path (F7-F8): dark ovals leading to the cart ----
    const fpM = new THREE.MeshBasicMaterial({ color: "#14100a" });
    for (const [fx, fz] of [[0.35, -3.2], [0.65, -3.7], [0.35, -4.2], [0.65, -4.7], [0.4, -5.1]] as const) {
      const fp = new THREE.Mesh(new THREE.CircleGeometry(0.07, 10), fpM);
      fp.rotation.x = -Math.PI / 2; fp.scale.set(1, 1.8, 1);
      fp.position.set(fx, 0.035, fz);
      this.jejak.add(fp);
    }
    this.jejak.visible = false;
    R.add(this.jejak);

    // ---- houses: box + pyramid roof + warm windows ----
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
    makeHouse(-15, -17, 0.15, 6, 3.5, 5, "#6a5a44", true);
    makeHouse(13, -19, -0.2, 5, 3, 4.5, "#5a4a3a", true);
    makeHouse(21, -11, -0.5, 5.5, 3.2, 4.5, "#4a3a30", false);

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

  /** Slamet expressions per flight + frame (reactions land on the word) */
  private exprSlamet(id: number, f: number): Expr {
    switch (id) {
      case 2: return "neutral"; // counting the coins in the can
      case 3: return f < 900 ? "neutral" : "nervous"; // waiting, pretending to sleep
      case 4: return "shock"; // the tuyul is stealing coins from the can
      case 5: return "relief"; // offers the milk, smiles
      case 6: return "relief"; // the cart is never empty
      case 7: return "shock"; // the can is FULL of gold coins
      default: return "neutral";
    }
  }

  /** Tuyul expressions per flight + frame */
  private exprTuyul(id: number, f: number): Expr {
    switch (id) {
      case 4: return "neutral"; // big eyes staring at Slamet
      case 5: return "relief"; // drinks the milk, smiles
      case 6: return "neutral"; // watches from the bench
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
    // lamp glow + light: on at night, off in the golden morning (steady — no flicker flight here)
    this.lampGlow.visible = light === "night";
    (this.lampGlow.material as THREE.SpriteMaterial).opacity = 0.9;
    this.lampLight.intensity = light === "night" ? 8 : 0;
    (this.lampBulb.material as THREE.MeshBasicMaterial).color.setRGB(2.9, 1.45, 0.45);
    // ---- fireflies ----
    this.fireflies.update(t, 1920);
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof SLAMET, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; veil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed);
      const lightAng = -2.1;
      const key = `F|${outfit === TUYUL ? "tuy" : "sla"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.veil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0, scale: opts.scale ?? 1 })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.veil) {
          // TUYUL LAP ARMS — the tuyul's ONLY arms (hideArms: true suppresses
          // bodyFront's thin hanging pair, which would be a SECOND pair, i.e. four
          // arms in total — Ajayy 2026-12-10 02:05, lock C14). Drawn THICK (24u)
          // with clear hand dots, so they read as arms, not sticks — upper arm +
          // forearm + hand, both resting on the lap. Kid-build geometry (head a=112,
          // torso 0.85, chin ~y640, shoulders ~y665): arms start at the shoulders,
          // bend at the elbows, hands meet on the lap at y778. The tuyul's FACE
          // (two big eyes, bigEyes: true) comes from bodyFront itself — the bald
          // head is NOT covered by any cloth, so no head cover is drawn here.
          p.line([[235, 665], [240, 710], [262, 778]], "#e8dcc0", 24);
          p.line([[365, 665], [360, 710], [338, 778]], "#e8dcc0", 24);
          p.dot(262, 778, 12, "#e8dcc0");
          p.dot(338, 778, 12, "#e8dcc0");
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };
    // ---- Slamet: F2 standing behind the cart, F3-F4 sitting on the bench,
    // F5-F6 standing behind the cart, F7 sitting on the bench (morning) ----
    const showSlamet = id === 2 || id === 3 || id === 4 || id === 5 || id === 6 || id === 7;
    this.slamet.mesh.visible = showSlamet;
    if (showSlamet) {
      if (id === 2 || id === 5 || id === 6) {
        if (id === 5) {
          // F5: standing behind the cart counter (head + shoulders visible above it)
          place(this.slamet, -0.4, 0, -7.0, SLAMET, this.exprSlamet(id, f), 51, { mode: "stand" });
        } else {
          // F2/F6: standing BESIDE the cart (full body close-up; behind the counter
          // only his head + shoulders would show — too small for a close-up flight)
          place(this.slamet, -1.7, 0, -5.8, SLAMET, this.exprSlamet(id, f), 51, { mode: "stand" });
        }
      } else {
        // F4: Slamet turns toward the tuyul at the end (yaw toward the bench end, f 1440-1480)
        const turnS = id === 4 ? 0.22 * smooth((f - 1440) / 40) : 0;
        place(this.slamet, SLAMET_X, SIT_Y, SIT_Z, SLAMET, this.exprSlamet(id, f), 51,
          { mode: "sit", tilt: id === 7 ? 5 : 0, yawOff: turnS });
      }
    }
    // ---- Tuyul: F4 sitting on the bench end, F5 perched on the cart counter,
    // F6 sitting on the bench watching ----
    const showTuyul = id === 4 || id === 5 || id === 6;
    this.tuyul.mesh.visible = showTuyul;
    if (showTuyul) {
      const sway = 0.03 * Math.sin(t * 1.1); // the little body sways gently
      if (id === 5) {
        // perched on the counter edge next to the milk glass, feet dangling in
        // front of the cart (butt exactly on the counter top: 0.84 + 0.34*0.62 = 1.05)
        place(this.tuyul, TUYUL_CART.x, TUYUL_CART.y + sway, TUYUL_CART.z, TUYUL, this.exprTuyul(id, f), 61,
          { mode: "sit", veil: true, hideArms: true, scale: 0.62 });
      } else {
        // F4: soft drop-in settle as it appears on the bench; F6: sitting, watching.
        // Turn slightly toward Slamet at the end of F4 ("Ia menatap Pak Slamet", f ~1480)
        const settle = id === 4 ? 0.12 * Math.exp(-(f - 1116) / 8) : 0;
        const turnT = id === 4 ? -0.15 * smooth((f - 1470) / 30) : 0;
        place(this.tuyul, TUYUL_X, TUYUL_Y + settle + sway, SIT_Z, TUYUL, this.exprTuyul(id, f), 61,
          { mode: "sit", veil: true, hideArms: true, scale: 0.62, yawOff: turnT });
      }
    }
    // ---- props per flight ----
    // money can: on the counter, except F7 where Slamet opens it on the bench
    if (id === 7) this.kaleng.position.set(0.15, BENCH.seatY + 0.04, BENCH.z);
    else this.kaleng.position.set(-0.7, CART.topY, -6.0);
    this.susu.visible = id === 5 || id === 6; // milk appears when Slamet offers it
    this.koinBench.visible = id === 4; // loose coins beside the tuyul
    this.koinEmas.visible = id === 7 || id === 8; // the can overflows with gold
    this.jejak.visible = id === 7 || id === 8; // small footprints lead to the cart
    this.pool.flush();
    if (showTuyul) this.tuyul.bind();
    if (showSlamet) this.slamet.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: return this.focus.set(-1.4, 1.0, -5.8);
      case 3: return this.focus.set(-0.55, 1.0, -4.3);
      case 4: return this.focus.set(0, 1.1, -4.3);
      case 5: return this.focus.set(0.3, 1.2, -5.6);
      case 6: return this.focus.set(-0.3, 1.0, -4.8); // reframe 2026-12-10 v3: follow new F6 look target
      case 7: return this.focus.set(0, 0.6, -4.3);
      case 8: return this.focus.set(0, 2, -6);
      default: return this.focus.set(0, 2.5, -6);
    }
  }
}
