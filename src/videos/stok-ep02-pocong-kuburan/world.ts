// The Pocong Kuburan world: moonlit cemetery at the village edge, a wooden shelter
// over a bench at the grave edge, rows of stone markers, an open grave with its
// dug-earth pile, Wakijan the gravedigger, and a pocong in a white shroud sitting
// beside him (two big dark eyes on the shroud + exactly two arms on its lap).
// One three.js scene, posed per frame from the flow timeline (story.ts).
// Implements FlowWorld: root + update(id, f, cam, scene) -> focus point.
//
// ANTI-DEFECT (lessons from Kuntilanak): NO fog cards anywhere; NO held props (the shovel
// is stuck IN the dug-earth pile, never in a hand); NO beams/flashlights, so no
// NOINK cone risk at all. Night mood comes from LIGHT (moon key + warm lamp/windows).
import * as THREE from "three";
import { Pen, bodyFront, WAKIJAN, POCONG, Expr } from "./toon";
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

// ---- cemetery layout: wooden shelter over the bench at the grave edge ----
const HUT = { x: 0, z: -6 }; // shelter centre (kept name HUT: canopy + lamp anchors reuse it)
const BENCH = { x: 0, z: -4.3, seatY: 0.3 }; // bench centre + seat height (seat top 0.34)
const WAKIJAN_X = -0.55, POCONG_X = 0.55; // seats on the bench
/** the open grave: dark hole in the ground right of the bench, long axis along z;
 *  the dug-earth pile + the shovel stuck in it stand beside it; the wooden marker
 *  stands at its far head. */
const LIANG = { x: 1.9, z: -3.4 }; // grave centre (hole 1.1 wide x 2.0 long)
const MOUND = { x: 3.1, z: -3.4 }; // dug-earth pile beside the grave
const MARKER = { x: 1.9, z: -4.55 }; // wooden grave marker at the grave head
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
  private pocong = new Actor(this.root);
  private wakijan = new Actor(this.root);
  private lampBulb: THREE.Mesh; // warm lamp under the shelter roof
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private lampLight: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private lampGlow: THREE.Sprite; private smoke: THREE.Sprite;
  private benchGroup = new THREE.Group();
  private liangHole = new THREE.Group(); // open grave: dark hole + dug rim (F1-F6)
  private liangFilled = new THREE.Group(); // grave filled in, fresh mound (F7-F8)
  private digMound = new THREE.Group(); // dug-earth pile + shovel stuck in it (F1-F6)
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

    // ---- the shelter over the bench: 4 posts, pitched roof, back half-wall (open front) ----
    // wood grain (planksHD) + roof tiles (roofHD) — flat colours read as cardboard at close-up (Ajayy 23:24).
    const woodM = lam("hutWood", () => ({ map: planksHD(), color: "#b08d63" }));
    const woodDark = lam("hutWoodDark", () => ({ map: planksHD(), color: "#7a5a3c" }));
    const roofM = lam("hutRoof", () => ({ map: roofHD("#2e2018"), color: "#ffffff" }));
    // SHADOW FIX (Ajayy 2026-12-10 02:02, "tiga pita biru diagonal"): the posts do NOT
    // cast shadows. Each 2.9 m post threw a 9.1 m moon shadow across the foreground
    // (moon elevation only 17.6 deg) and the four ribbons fanned across the ground in
    // screen space, reading as blue tape, not as shadows — the same failure mode as the
    // roof slabs (castShadow=false, Ajayy 23:20). The back wall + bench still cast
    // (short, attached contact shadows), so the shelter stays grounded. The shadow COLOUR
    // itself is fixed in lights.ts (night lift) + grade.ts (GRADE_NIGHT tintS).
    for (const [px, pz] of [[-2.2, -7.2], [2.2, -7.2], [-2.2, -4.8], [2.2, -4.8]] as const) {
      const post = new THREE.Mesh(boxGeo(V(px - 0.09, 0, pz - 0.09), V(px + 0.09, 2.9, pz + 0.09)), woodM);
      post.castShadow = false; post.receiveShadow = true;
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
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.45, 0.45) }));
    this.lampBulb = lampBulb;
    lampBulb.position.set(0, 2.52, -4.5);
    R.add(lampBulb);
    const lampCord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 6), new THREE.MeshLambertMaterial({ color: "#1a1a1a" }));
    lampCord.position.set(0, 2.9, -4.5);
    R.add(lampCord);
    this.lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.05, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.9 }));
    this.lampGlow.position.set(0, 2.52, -4.5); this.lampGlow.scale.setScalar(2.4); this.lampGlow.layers.set(NOINK);
    R.add(this.lampGlow);
    // smoke puff for the F5 vanish (soft white sprite, NOINK, additive — NOT a mist card)
    this.smoke = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(0.9, 0.9, 0.95), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
    this.smoke.position.set(POCONG_X, 1.0, BENCH.z); this.smoke.layers.set(NOINK); this.smoke.visible = false;
    R.add(this.smoke);

    // ---- the bench (seat y 0.30) at the grave edge ----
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
    R.add(this.benchGroup);
    // ---- the cemetery: rows of stone markers behind the bench ----
    // Simple grey slabs with a rounded top (box + half cylinder), slightly tilted,
    // scattered behind the bench and to the sides. They do NOT cast shadows (C13
    // precedent: a 0.9 m stone throws a ~2.8 m moon shadow that reads as a dark
    // streak, not as a shadow — the bench + shelter wall still cast, so the set
    // stays grounded).
    const stoneM = new THREE.MeshLambertMaterial({ color: "#8a8a86" });
    const stoneM2 = new THREE.MeshLambertMaterial({ color: "#7a7a72" });
    const makeNisan = (x: number, z: number, ry: number, h: number, tilt: number) => {
      const g = new THREE.Group();
      const stone = new THREE.Mesh(boxGeo(V(-0.28, 0, -0.08), V(0.28, h, 0.08)), stoneM);
      g.add(stone);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.16, 12), stoneM2);
      top.rotation.x = Math.PI / 2;
      top.position.set(0, h, 0);
      g.add(top);
      g.position.set(x, 0, z); g.rotation.y = ry; g.rotation.z = tilt;
      R.add(g);
    };
    makeNisan(-3.2, -6.8, 0.1, 0.9, 0.03);
    makeNisan(-1.8, -7.6, -0.08, 1.0, -0.04);
    makeNisan(-0.6, -8.4, 0.05, 0.85, 0.02);
    makeNisan(2.8, -7.2, -0.12, 0.95, 0.05);
    makeNisan(4.2, -6.4, 0.08, 0.8, -0.03);
    makeNisan(-4.6, -5.6, 0.15, 0.9, -0.05);
    makeNisan(5.2, -8.6, -0.05, 1.05, 0.04);
    makeNisan(-2.6, -10.2, 0.0, 0.9, 0.03);
    makeNisan(0.9, -10.8, 0.1, 0.8, -0.02);
    // ---- the open grave (F1-F6): a dark hole in the ground + dug rim ----
    // A near-black inset plane (just above the grass to avoid z-fighting) reads as
    // depth in this flat cartoon style; the rim is freshly dug earth (dirt texture).
    const holeTop = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.0),
      new THREE.MeshBasicMaterial({ color: "#0d0805" }));
    holeTop.rotation.x = -Math.PI / 2; holeTop.position.set(LIANG.x, 0.03, LIANG.z);
    this.liangHole.add(holeTop);
    const rimM = lam("graveRim", () => ({ map: dirtTex(), color: "#ffffff" }));
    for (const [rx, rz, rw, rl] of [[LIANG.x - 0.62, LIANG.z, 0.24, 2.24], [LIANG.x + 0.62, LIANG.z, 0.24, 2.24], [LIANG.x, LIANG.z - 1.12, 1.48, 0.24], [LIANG.x, LIANG.z + 1.12, 1.48, 0.24]] as const) {
      const rim = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.12, rl), rimM);
      rim.position.set(rx, 0.06, rz);
      this.liangHole.add(rim);
    }
    R.add(this.liangHole);
    // ---- the filled grave (F7-F8): a fresh mound of earth where the hole was ----
    const fillM = lam("graveFill", () => ({ map: dirtTex(), color: "#ffffff" }));
    const fill = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), fillM);
    fill.scale.set(0.62, 0.28, 1.08);
    fill.position.set(LIANG.x, 0.02, LIANG.z);
    this.liangFilled.add(fill);
    this.liangFilled.visible = false;
    R.add(this.liangFilled);
    // ---- the dug-earth pile + the shovel stuck in it (F1-F6) ----
    const digM = lam("digMound", () => ({ map: dirtTex(), color: "#ffffff" }));
    const pile = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), digM);
    pile.scale.set(0.55, 0.32, 1.1);
    pile.position.set(MOUND.x, 0.0, MOUND.z);
    this.digMound.add(pile);
    // shovel: wooden handle + steel blade, stuck upright in the pile, leaning slightly.
    // Static prop — never in a hand (lock C2).
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.3, 8),
      new THREE.MeshLambertMaterial({ color: "#8a6242" }));
    handle.position.set(MOUND.x - 0.1, 0.75, MOUND.z + 0.1);
    handle.rotation.z = 0.18; handle.rotation.x = -0.1;
    this.digMound.add(handle);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.04),
      new THREE.MeshLambertMaterial({ color: "#6a6e74" }));
    blade.position.set(MOUND.x - 0.22, 0.18, MOUND.z + 0.17);
    blade.rotation.z = 0.18; blade.rotation.x = -0.1;
    this.digMound.add(blade);
    R.add(this.digMound);
    // ---- the wooden grave marker at the grave head (all flights) ----
    // A plain wooden board on a short post — the temporary marker Wakijan reads in F6.
    // No text is drawn on it: the narration reads the name (small 3D text would not read).
    const markerWood = lam("markerWood", () => ({ map: planksHD(), color: "#a08055" }));
    const markerPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.5, 8), markerWood);
    markerPost.position.set(MARKER.x, 0.25, MARKER.z);
    R.add(markerPost);
    const markerBoard = new THREE.Mesh(boxGeo(V(MARKER.x - 0.2, 0.45, MARKER.z - 0.03), V(MARKER.x + 0.2, 1.05, MARKER.z + 0.03)), markerWood);
    markerBoard.rotation.z = 0.03;
    R.add(markerBoard);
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

  /** Wakijan expressions per flight + frame (reactions land on the word) */
  private exprWakijan(id: number, f: number): Expr {
    switch (id) {
      case 2: return "neutral"; // working alone at the grave edge
      case 3: return f < 720 ? "neutral" : "nervous"; // the pocong sits down beside him
      case 4: return "shock"; // the pocong is sitting beside him, staring
      case 6: return "shock"; // his own name is on the marker
      case 7: return "shock"; // the grave is already filled in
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
    const flick = 1;
    this.lampGlow.visible = light === "night";
    (this.lampGlow.material as THREE.SpriteMaterial).opacity = 0.9 * flick;
    this.lampLight.intensity = light === "night" ? 8 * flick : 0;
    const lampOn = light === "night" ? 1 : 0.04; // bulb goes dark in the golden morning (was glowing in F7 stills)
    (this.lampBulb.material as THREE.MeshBasicMaterial).color.setRGB(2.9 * flick * lampOn, 1.45 * flick * lampOn, 0.45 * flick * lampOn);
    // ---- fireflies ----
    this.fireflies.update(t, 1920);
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof WAKIJAN, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; shroudVeil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed);
      const lightAng = -2.1;
      const key = `F|${outfit === POCONG ? "poc" : "wak"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.shroudVeil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0 })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.shroudVeil) {
          // SHROUD VEIL: the pocong's head cloth (sit-mode adult head after the 2026-12-10
          // leg fix: crown ~y322, chin ~y558, centre ~(300, 440); drawn with margin so
          // seed noise / head rotation never exposes the UNDERLYING bodyFront face) — a
          // tied knot on top, cloth folds, and a dark rope tie under the chin that
          // SEPARATES the head cloth from the body cloth — without it the two white masses
          // merge into one sack (round-1 defect, f450/f650). The face ITSELF (two big dark
          // eyes, below) is drawn ON this cloth — AMANDEMENT 2026-12-10, Ajayy 02:07.
          // The hem is a short shroud fold draped over the seat's front edge (bottom y860,
          // just below seat-top y818) — it ends ON the bench, it is NOT legs. The sit legs
          // are NOT drawn for the pocong (hideLegs): the old bundle tried to COVER the two
          // thin sit-mode legs, but their shoes poked out past the bundle's bottom corners
          // and read as grey sticks piercing the bench plank (Ajayy 2026-12-10 00:43).
          p.poly([[205, 380], [240, 342], [300, 332], [360, 342], [395, 380], [408, 450], [398, 530], [370, 585], [300, 598], [230, 585], [202, 530], [192, 450]], "#f2ede0", 4);
          // knot: tied bundle on top of the head — the pocong's signature, drawn BIG
          p.ell(300, 318, 40, 24, "#f2ede0", 3.5);
          p.ell(300, 292, 14, 18, "#f2ede0", 3);
          p.line([[300, 304], [300, 338]], "#d8d0ba", 4);
          // cloth folds (light grey, no ink — fabric, not a mask)
          p.line([[258, 370], [252, 550]], "#cfc7b0", 3, false);
          p.line([[342, 370], [348, 550]], "#cfc7b0", 3, false);
          // outer folds + soft cloth shading (Ajayy 23:24: the shroud fabric must read, not flat white)
          p.line([[228, 390], [222, 540]], "#cfc7b0", 2.5, false);
          p.line([[372, 390], [378, 540]], "#cfc7b0", 2.5, false);
          p.line([[240, 410], [236, 530]], "#f7f3e8", 6, false);
          // FACE (AMANDEMENT 2026-12-10, Ajayy 02:07 "pocong gapunya tangan anj terus gapunya
          // wajah juga" — the old "TIDAK PUNYA WAJAH / jangan pernah menggambar wajah pada
          // pocong" rules are REVOKED by that order): the pocong was a blank white sack that
          // read as "seen from behind", and its thin stick arms were ambiguous (four arms
          // in one shot, none in another). It now has TWO BIG DARK EYES on the head cloth
          // (ricksclips: big eyes are the house style — same ~1/4-face-width language as
          // the human big eyes, but dark sockets instead of white ovals + pupil) with a
          // small white catchlight in each, so the face reads at a glance in every shot.
          // No mouth yet — decided from stills (eyes alone may be enough for a ghost).
          p.ell(258, 452, 22, 27, "#221627", 2.5);
          p.ell(342, 452, 22, 27, "#221627", 2.5);
          p.dot(251, 443, 3, "#ffffff");
          p.dot(335, 443, 3, "#ffffff");
          // dark rope tie under the chin: head cloth / body cloth separation
          p.band([[215, 590], [385, 590]], "#8a6a42", 13, 1.5);
          // hem: shroud fold draped over the seat's front edge (drawn BEFORE the arms,
          // so the hands rest visibly ON it, not under it)
          p.poly([[228, 752], [372, 752], [408, 860], [192, 860]], "#f2ede0", 4);
          // tie band at the hem
          p.band([[205, 840], [395, 840]], "#ddd5c0", 10, 1.5);
          // arms resting on the lap (in front of the torso, on top of the hem) — the pocong's
          // ONLY arms (hideArms: true suppresses bodyFront's thin hanging pair, which was
          // the "four arms" defect). Drawn THICK (24u, up from 20u) with clear hand dots,
          // so they read as arms, not sticks — upper arm + forearm + hand, both on the lap.
          p.line([[224, 610], [222, 700], [252, 778]], "#efe9da", 24);
          p.line([[376, 610], [378, 700], [348, 778]], "#efe9da", 24);
          p.dot(252, 778, 12, "#efe9da");
          p.dot(348, 778, 12, "#efe9da");
          // centre seam down the torso (shroud fold) — the white band first erases the
          // 4 shirt buttons bodyFront draws on every outfit (a shroud has no buttons)
          p.line([[300, 595], [300, 752]], "#f2ede0", 16, false);
          p.line([[300, 620], [300, 748]], "#cfc7b0", 3, false);
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };
    // ---- Wakijan: F2 standing at the grave edge, F3-F4 sitting on the bench,
    // F6 standing at the marker, F7 sitting on the bench (morning) ----
    const showWakijan = id === 2 || id === 3 || id === 4 || id === 6 || id === 7;
    this.wakijan.mesh.visible = showWakijan;
    if (showWakijan) {
      if (id === 2) {
        // standing at the foot of the open grave, looking down at it
        place(this.wakijan, 1.9, 0, -2.0, WAKIJAN, this.exprWakijan(id, f), 51, { mode: "stand" });
      } else if (id === 6) {
        // standing beside the grave, reading the wooden marker (between the grave and
        // the marker, so both read — v2 hid the marker behind him, v3 cut his face off)
        place(this.wakijan, 0.9, 0, -3.6, WAKIJAN, this.exprWakijan(id, f), 51, { mode: "stand" });
      } else {
        // F3: turns toward the pocong at the end (yaw toward the next seat, f 720-760)
        const turnW = id === 3 ? 0.22 * smooth((f - 720) / 40) : 0;
        place(this.wakijan, WAKIJAN_X, SIT_Y, SIT_Z, WAKIJAN, this.exprWakijan(id, f), 51,
          { mode: "sit", tilt: id === 7 ? 5 : 0, yawOff: turnW });
      }
    }
    // ---- Pocong: F3-F5 sitting beside Wakijan, F8 alone on the bench ----
    const showPoc = id === 3 || id === 4 || id === 5 || id === 8;
    let pocVisible = showPoc;
    if (id === 5 && f >= 1900) pocVisible = false; // vanished into smoke
    this.pocong.mesh.visible = pocVisible;
    if (pocVisible) {
      // F3: soft drop-in settle as it sits down; F4: slow turn toward Wakijan;
      // F5: turn toward Wakijan at the start, then vanish at dawn
      const settle = id === 3 ? 0.12 * Math.exp(-(f - 650) / 8) : 0;
      const turnP = id === 4 ? -0.28 * smooth((f - 1400) / 35) : 0;
      const turnP5 = id === 5 ? -0.28 * smooth((f - 1680) / 35) : 0;
      const sway = 0.03 * Math.sin(t * 1.1); // the shroud breathes / sways gently
      place(this.pocong, POCONG_X, SIT_Y + settle + sway, SIT_Z, POCONG, "neutral", 61,
        { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, yawOff: turnP + turnP5 });
    }
    // ---- F5 smoke: the pocong dissolves into smoke at dawn ("Lalu ia hilang") ----
    const showSmoke = id === 5 && f > 1870 && f < 1942;
    this.smoke.visible = showSmoke;
    if (showSmoke) {
      const st = (f - 1870) / 72;
      this.smoke.position.set(POCONG_X, 1.0 + st * 0.5, BENCH.z);
      this.smoke.scale.setScalar(0.8 + st * 2.2);
      (this.smoke.material as THREE.SpriteMaterial).opacity = 0.75 * (1 - st);
    }
    // ---- the grave: open at night (F1-F6), filled in from the morning on (F7-F8) ----
    this.liangHole.visible = id <= 6;
    this.digMound.visible = id <= 6;
    this.liangFilled.visible = id >= 7;
    this.pool.flush();
    if (pocVisible) this.pocong.bind();
    if (showWakijan) this.wakijan.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: return this.focus.set(2.2, 1.0, -2.8); // reframe 2026-12-10 v3: follow new F2 look target
      case 3: return this.focus.set(0, 1.1, -4.3);
      case 4: return this.focus.set(0, 1.2, -4.3);
      case 5: return this.focus.set(0.55, 1.1, -4.0);
      case 6: return this.focus.set(1.6, 0.9, -4.2); // reframe 2026-12-10 v5: follow new F6 look target
      case 7: return this.focus.set(-0.4, 0.7, -4.1); // reframe 2026-12-10: follow new F7 look target
      case 8: return this.focus.set(0, 2, -6);
      default: return this.focus.set(0, 2.5, -6);
    }
  }
}
