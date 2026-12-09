// The Pocong Pos Ronda world: moonlit village clearing, a wooden guard post (pos ronda)
// with a bench, a hanging lamp, three houses with warm windows, Joko the new hansip,
// and a faceless pocong in a white shroud sitting beside him.
// One three.js scene, posed per frame from the flow timeline (story.ts).
// Implements FlowWorld: root + update(id, f, cam, scene) -> focus point.
//
// ANTI-DEFECT (lessons from Kuntilanak): NO mist cards anywhere; NO held props (the coffee
// cup and the logbook sit ON the bench, never in a hand); NO beams/flashlights, so no
// NOINK cone risk at all. Night mood comes from LIGHT (moon key + warm lamp/windows).
import * as THREE from "three";
import { Pen, bodyFront, JOKO, POCONG, BUDI, Expr } from "./toon";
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

// ---- pos ronda layout ----
const HUT = { x: 0, z: -6 }; // hut centre
const BENCH = { x: 0, z: -4.3, seatY: 0.3 }; // bench centre + seat height
const JOKO_X = -0.55, POCONG_X = 0.55; // seats on the bench
/** sitting cards are raised so the butt (design torsoBot ~0.095 m) lands on the seat */
const SIT_Y = BENCH.seatY - 0.095;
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
  private pocong = new Actor(this.root);
  private joko = new Actor(this.root);
  private budi = new Actor(this.root); // EXTENSION: the new hansip, night 2
  private lampBulb: THREE.Mesh; // flickers once in F8 (Budi arrives)
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private lampLight: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private lampGlow: THREE.Sprite; private smoke: THREE.Sprite;
  private benchGroup = new THREE.Group();
  private logbook = new THREE.Group();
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
    this.hemi = new THREE.HemisphereLight("#0d1f38", "#0a1420", 0.7);
    this.moon = new THREE.DirectionalLight("#cfe0ff", 2.2);
    this.moon.castShadow = true;
    this.moon.shadow.mapSize.set(2048, 2048);
    R.add(this.hemi, this.moon, this.moon.target);
    // warm lamp light over the bench (night flights only; off in the golden morning)
    this.lampLight = new THREE.PointLight("#ffb45e", 6, 14, 1.6);
    this.lampLight.position.set(0, 2.3, -4.4);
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

    // ---- the pos ronda hut: 4 posts, pitched roof, back half-wall (open front) ----
    // wood grain (planksHD) + roof tiles (roofHD) — flat colours read as cardboard at close-up (Ajayy 23:24).
    const woodM = lam("hutWood", () => ({ map: planksHD(), color: "#b08d63" }));
    const woodDark = lam("hutWoodDark", () => ({ map: planksHD(), color: "#7a5a3c" }));
    const roofM = lam("hutRoof", () => ({ map: roofHD("#2e2018"), color: "#ffffff" }));
    for (const [px, pz] of [[-2.2, -7.2], [2.2, -7.2], [-2.2, -4.8], [2.2, -4.8]] as const) {
      const post = new THREE.Mesh(boxGeo(V(px - 0.09, 0, pz - 0.09), V(px + 0.09, 2.9, pz + 0.09)), woodM);
      post.castShadow = true; post.receiveShadow = true;
      R.add(post);
    }
    const backWall = new THREE.Mesh(boxGeo(V(-2.2, 0, -7.29), V(2.2, 1.1, -7.11)), woodM);
    backWall.castShadow = true; backWall.receiveShadow = true;
    R.add(backWall);
    // gable roof: two slabs meeting at the ridge (z -6, y 3.7), eaves y 2.9
    // NOTE (Ajayy 23:20, "kotak biru"): the slabs do NOT cast shadows. Their low-moon shadow
    // is a ~10 m parallelogram that lands metres in front of the hut with a lit gap between —
    // it reads as a floating blue slab, not a shadow. Posts / back wall / bench / houses still
    // cast (small, attached) shadows.
    for (const s of [-1, 1]) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.12, 2.1), roofM);
      slab.position.set(0, 3.3, HUT.z + s * 0.9);
      slab.rotation.x = s * 0.418;
      slab.castShadow = false;
      R.add(slab);
    }
    const ridge = new THREE.Mesh(boxGeo(V(-2.8, 3.62, -6.12), V(2.8, 3.78, -5.88)), woodDark);
    R.add(ridge);
    // hanging lamp under the roof front edge (warm glow sprite + small lamp mesh)
    const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.14, 10), new THREE.MeshLambertMaterial({ color: "#222226" }));
    lampCap.position.set(0, 2.62, -4.5);
    R.add(lampCap);
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.5, 0.6) }));
    this.lampBulb = lampBulb;
    lampBulb.position.set(0, 2.52, -4.5);
    R.add(lampBulb);
    const lampCord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 6), new THREE.MeshLambertMaterial({ color: "#1a1a1a" }));
    lampCord.position.set(0, 2.9, -4.5);
    R.add(lampCord);
    this.lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.5, 1.0, 0.5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.85 }));
    this.lampGlow.position.set(0, 2.52, -4.5); this.lampGlow.scale.setScalar(2.4); this.lampGlow.layers.set(NOINK);
    R.add(this.lampGlow);
    // smoke puff for the F5 vanish (soft white sprite, NOINK, additive — NOT a mist card)
    this.smoke = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(0.9, 0.9, 0.95), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
    this.smoke.position.set(POCONG_X, 1.0, BENCH.z); this.smoke.layers.set(NOINK); this.smoke.visible = false;
    R.add(this.smoke);

    // ---- the bench (seat y 0.30) + coffee cup ON it (never held) ----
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
    // ---- the old logbook, lying open on the bench (F6 morning + F7) ----
    const cover = new THREE.Mesh(boxGeo(V(-0.38, BENCH.seatY + 0.04, BENCH.z - 0.2), V(0.18, BENCH.seatY + 0.06, BENCH.z + 0.2)), new THREE.MeshLambertMaterial({ color: "#3a2a1e" }));
    this.logbook.add(cover);
    for (const s of [-1, 1]) {
      const page = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.015, 0.38), new THREE.MeshLambertMaterial({ color: "#efe8d0" }));
      page.position.set(-0.1 + s * 0.13, BENCH.seatY + 0.075, BENCH.z);
      page.rotation.z = -s * 0.14;
      this.logbook.add(page);
    }
    this.logbook.visible = false;
    R.add(this.logbook);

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

  /** Budi expressions per flight + frame (EXTENSION, night 2) */
  private exprBudi(id: number, f: number): Expr {
    switch (id) {
      case 8: return f < 1480 ? "neutral" : "nervous"; // sees the pocong on the bench as he gets close
      case 9: return "shock"; // the pocong is already sitting beside him
      case 10: return "shock"; // his name is already written in the book
      case 11: return "shock"; // the pocong turns, hops, vanishes
      case 12: return "nervous"; // "Malam berikutnya, giliranmu." — he understands
      default: return "neutral";
    }
  }

  /** Joko expressions per flight + frame (reactions land on the word) */
  private exprJoko(id: number, f: number): Expr {
    switch (id) {
      case 2: return f < 297 ? "neutral" : "nervous"; // bench creaks at f ~297
      case 3: return "shock";
      case 4: return f < 660 ? "shock" : "neutral"; // fear settles into uneasy company
      case 6: return "relief";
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
    // lamp glow + light: on at night, off in the golden morning; F8: ONE flicker as Budi arrives (f ~1450)
    const flick = id === 8 ? 1 - 0.75 * Math.exp(-(((f - 1450) / 7) ** 2)) : 1;
    this.lampGlow.visible = light === "night";
    (this.lampGlow.material as THREE.SpriteMaterial).opacity = 0.85 * flick;
    this.lampLight.intensity = light === "night" ? 6 * flick : 0;
    (this.lampBulb.material as THREE.MeshBasicMaterial).color.setRGB(2.4 * flick, 1.5 * flick, 0.6 * flick);
    // ---- fireflies ----
    this.fireflies.update(t, 1920);
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof JOKO, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; shroudVeil?: boolean; tilt?: number; yawOff?: number } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed);
      const lightAng = -2.1;
      const key = `F|${outfit === POCONG ? "poc" : outfit === BUDI ? "bud" : "jok"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.shroudVeil, tilt: opts.tilt ?? 0 })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0 });
        if (opts.shroudVeil) {
          // SHROUD VEIL: the pocong has NO face — a white cloth covers the whole head
          // (sit-mode adult head: crown ~y465, chin ~y687, centre ~(300, 576); drawn with
          // margin so seed noise / head rotation never exposes an eye or mouth),
          // a tied knot on top, cloth folds, and a dark rope tie under the chin that
          // SEPARATES the head cloth from the body cloth — without it the two white
          // masses merge into one sack (round-1 defect, f450/f650).
          // Arms resting on the lap + a bound leg bundle are drawn here too: in sit mode
          // bodyFront draws the arms BEHIND the torso (invisible on white) and the legs
          // as two thin sticks — both read wrong for a shrouded figure.
          p.poly([[205, 490], [240, 452], [300, 442], [360, 452], [395, 490], [408, 560], [398, 640], [370, 695], [300, 708], [230, 695], [202, 640], [192, 560]], "#f2ede0", 4);
          // knot: tied bundle on top of the head — the pocong's signature, drawn BIG
          p.ell(300, 428, 40, 24, "#f2ede0", 3.5);
          p.ell(300, 402, 14, 18, "#f2ede0", 3);
          p.line([[300, 414], [300, 448]], "#d8d0ba", 4);
          // cloth folds (light grey, no ink — fabric, not a mask)
          p.line([[258, 480], [252, 660]], "#cfc7b0", 3, false);
          p.line([[342, 480], [348, 660]], "#cfc7b0", 3, false);
          // outer folds + soft cloth shading (Ajayy 23:24: the shroud fabric must read, not flat white)
          p.line([[228, 500], [222, 650]], "#cfc7b0", 2.5, false);
          p.line([[372, 500], [378, 650]], "#cfc7b0", 2.5, false);
          p.line([[240, 520], [236, 640]], "#f7f3e8", 6, false);
          // dark rope tie under the chin: head cloth / body cloth separation
          p.band([[215, 700], [385, 700]], "#8a6a42", 13, 1.5);
          // arms resting on the lap (in front of the torso)
          p.line([[224, 720], [222, 810], [252, 888]], "#efe9da", 20);
          p.line([[376, 720], [378, 810], [348, 888]], "#efe9da", 20);
          p.dot(252, 888, 11, "#efe9da");
          p.dot(348, 888, 11, "#efe9da");
          // centre seam down the torso (shroud fold) — the white band first erases the
          // 4 shirt buttons bodyFront draws on every outfit (a shroud has no buttons)
          p.line([[300, 705], [300, 865]], "#f2ede0", 16, false);
          p.line([[300, 730], [300, 860]], "#cfc7b0", 3, false);
          // leg bundle: ONE bound shroud bundle covering the two thin sit-mode legs
          // (hips x 265-335, knees x 215-385, feet x 196-404)
          p.poly([[228, 865], [372, 865], [408, 968], [192, 968]], "#f2ede0", 4);
          // tie band at the ankles
          p.band([[205, 940], [395, 940]], "#ddd5c0", 10, 1.5);
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };
    // ---- Joko: F2-F4 sitting on the bench, F6 morning reading the logbook ----
    const showJoko = id === 2 || id === 3 || id === 4 || id === 6;
    this.joko.mesh.visible = showJoko;
    if (showJoko) {
      // F2: Joko turns toward the creak at the end (yaw toward the empty seat, f 340-372)
      const turnJ = id === 2 ? 0.22 * smooth((f - 340) / 32) : 0;
      place(this.joko, JOKO_X, SIT_Y, BENCH.z, JOKO, this.exprJoko(id, f), 51,
        { mode: "sit", tilt: id === 6 ? 5 : 0, yawOff: turnJ });
    }
    // ---- Pocong: F3-F5 sitting beside Joko, F7 alone on the bench, F9-F10 beside Budi, F11 hop + vanish, F13 alone again ----
    const showPoc = id === 3 || id === 4 || id === 5 || id === 7 || id === 9 || id === 10 || id === 11 || id === 13;
    let pocVisible = showPoc;
    if (id === 5 && f >= 820) pocVisible = false; // vanished into smoke
    if (id === 11 && f >= 2335) pocVisible = false; // hopped, then vanished into smoke
    this.pocong.mesh.visible = pocVisible;
    if (pocVisible) {
      // F3: soft drop-in settle as it sits down; F4: slow turn toward Joko from f ~744
      const settle = id === 3 ? 0.12 * Math.exp(-(f - 372) / 8) : 0;
      const turnP = id === 4 ? -0.28 * smooth((f - 744) / 26) : 0;
      const turnP11 = id === 11 ? -0.28 * smooth((f - 2260) / 20) : 0; // F11: turns toward Budi
      // F11: ONE high hop (f 2265-2330, lands on the kick at f 2330), then smoke
      const hopU = id === 11 ? clamp01((f - 2265) / 65) : 0;
      const hopY = id === 11 && f < 2335 ? 0.9 * Math.sin(Math.PI * hopU) : 0;
      const sway = 0.03 * Math.sin(t * 1.1); // the shroud breathes / sways gently
      place(this.pocong, POCONG_X, SIT_Y + settle + sway + hopY, BENCH.z, POCONG, "neutral", 61,
        { mode: "sit", shroudVeil: true, yawOff: turnP + turnP11 });
    }
    // ---- Budi: F8 walks in on the path, F9-F12 sits on Joko's empty bench ----
    const showBudi = id === 8 || id === 9 || id === 10 || id === 11 || id === 12;
    this.budi.mesh.visible = showBudi;
    if (showBudi) {
      if (id === 8) {
        // static side shot: Budi walks INTO the frame on the path and crosses to the bench
        // (4.2 m in 387 f, ~3.5 step cycles — phase tracks distance so the feet match the ground)
        const wu = smooth((f - 1320) / 387);
        const bz = 1.0 + (-3.2 - 1.0) * wu;
        place(this.budi, 0.5, 0, bz, BUDI, this.exprBudi(8, f), 71,
          { mode: "stroll", phase: 3.5 * wu });
      } else {
        const turnB = id === 9 ? 0.15 * smooth((f - 1750) / 40) : 0; // turns toward the pocong
        place(this.budi, JOKO_X, SIT_Y, BENCH.z, BUDI, this.exprBudi(id, f), 71,
          { mode: "sit", tilt: id === 12 ? 5 : 0, yawOff: turnB });
      }
    }
    // ---- F5 + F11 smoke: the pocong dissolves into smoke ----
    const showSmoke = (id === 5 && f > 810 && f < 875) || (id === 11 && f > 2335 && f < 2395);
    this.smoke.visible = showSmoke;
    if (showSmoke) {
      const st = id === 5 ? (f - 810) / 65 : (f - 2335) / 60;
      this.smoke.position.set(POCONG_X, 1.0 + st * 0.5, BENCH.z);
      this.smoke.scale.setScalar(0.8 + st * 2.2);
      (this.smoke.material as THREE.SpriteMaterial).opacity = 0.75 * (1 - st);
    }
    // ---- logbook: open on the bench from the morning on (F6-F13; Budi reads it in F10/F12) ----
    this.logbook.visible = id >= 6;
    this.pool.flush();
    if (pocVisible) this.pocong.bind();
    if (showJoko) this.joko.bind();
    if (showBudi) this.budi.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: return this.focus.set(-0.55, 1.0, -4.3);
      case 3: return this.focus.set(0, 1.1, -4.3);
      case 4: return this.focus.set(0, 1.2, -4.3);
      case 5: return this.focus.set(0.55, 1.0, -4.3);
      case 6: return this.focus.set(0, 0.6, -4.3);
      case 7: return this.focus.set(0, 2, -6);
      case 8: return this.focus.set(0, 1.0, -2); // Budi's walk
      case 9: return this.focus.set(0, 1.0, -4.3);
      case 10: return this.focus.set(0, 0.8, -4.3);
      case 11: return this.focus.set(0.55, 1.0, -4.3);
      case 12: return this.focus.set(0, 0.6, -4.3);
      case 13: return this.focus.set(0, 2, -6);
      default: return this.focus.set(0, 2.5, -6);
    }
  }
}
