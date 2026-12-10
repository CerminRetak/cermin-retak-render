// The Wewe Gombel Kebun Pisang world: a moonlit banana garden at the village edge —
// a dirt road between tall banana clumps, Pak Karso walking home, and the old woman
// sitting under the biggest clump, cradling a cloth bundle in her lap. Plus a second
// minimal set (koordinator exception, Ep 7 only): a simple morning bedroom — bed +
// pillow + window — where the cloth doll waits on his pillow.
// One three.js scene, posed per frame from the flow timeline (story.ts).
// Implements FlowWorld: root + update(id, f, cam, scene) -> focus point.
//
// ANTI-DEFECT (lessons from Kuntilanak/Pocong): NO fog cards anywhere; NO held props
// (the bundle sits IN her lap, the doll sits ON the pillow, never in a hand);
// NO beams/flashlights, so no NOINK cone risk at all. Night mood comes from LIGHT
// (moon key + fireflies), never fog cards. Wewe rig = long black hair to the ground +
// two big dark eyes (C15) + exactly two thick arms cradling the bundle in her lap
// (C14, hideArms — same sit-veil pattern as the pocong v2 / genderuwo).
import * as THREE from "three";
import { Pen, bodyFront, KARSO, WEWE, Expr } from "./toon";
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

// ---- banana-garden layout: dirt road down the middle, banana clumps on both sides ----
// The BIGGEST clump stands at the end of the garden (x 1.8, z -7.2); Wewe sits under it
// at the path's edge (x 1.3, z -5.6). Karso walks the path (x 0.5) home.
const BIG_CLUMP = { x: 1.8, z: -7.2 }; // biggest banana clump, Wewe's shade
const WEWE_SPOT = { x: 1.3, z: -5.6 }; // Wewe sits on the ground under the big clump
const KARSO_BED = { x: 25.1, z: -4.0 }; // Karso sitting up on the bed (F6, bedroom set at x ~25)
/** the bed's front edge sits at z -4.0, exactly like the old bench seat front (-4.025):
 *  the sitting card goes on the GROUND (SIT_Y = 0) just IN FRONT of the edge (SIT_Z = -4.0),
 *  so the sitting legs hang IN FRONT of the bed, never inside it (C10 — Ajayy 2026-12-10
 *  00:42-00:43: missing legs + clipping). Wewe sits on the GROUND under the clump
 *  (hideLegs + veil to the ground — no legs to clip, same as the pocong hem). */
const BENCH = { x: 25, z: -4.3, seatY: 0.3 }; // bed front reference (seat top 0.34 = mattress top)
const SIT_Y = 0;
const SIT_Z = BENCH.z + 0.3; // -4.0, just in front of the bed front face (-4.0)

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
// v3: azimuth narrowed to -0.35 and elevation to 0.22 so the moon disc sits inside the
// F1 wide (look swung left, az 13.3 deg): moon 10.3 deg off-axis, 17 deg above the look
// axis — fully in frame. The light is the same single moon for the whole garden (C13).
const MOON_DIR = new THREE.Vector3(-0.35, 0.22, -0.8).normalize();
/** golden-morning sun direction (Ep 4 lesson): LIGHTS.golden.az only feeds the flow/planning
 *  tool, not the live render — the 3D light position comes from this vector. The sun sits
 *  low BEHIND the camera (az ~150, el ~7 deg) so it lights the bed + bedroom wall warmly
 *  instead of leaving the whole room in the house's own shadow (which rendered all-blue). */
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
/** banana leaf: one long pointed-oval blade (ShapeGeometry, flat 2D — ricksclips is flat),
 *  2.4 m long, 0.55 m wide, origin at the stalk so it fans out from the trunk top. */
const bananaLeafGeo = () => {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(0.5, 0.7, 0.26, 1.6);
  s.quadraticCurveTo(0.14, 2.0, 0, 2.2);
  s.quadraticCurveTo(-0.14, 2.0, -0.26, 1.6);
  s.quadraticCurveTo(-0.5, 0.7, 0, 0);
  return new THREE.ShapeGeometry(s, 8);
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private wewe = new Actor(this.root);
  private karso = new Actor(this.root);
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private bedroom = new THREE.Group(); // second minimal set (F6 only): bed + pillow + doll + window
  private pillowDoll = new THREE.Group(); // the cloth doll ON the pillow (F6 only)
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

    // ---- ground: dark night grass + dirt path through the banana garden ----
    const gtex = grassHD(); rep(gtex, 160, 160);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600),
      lam("ground", () => ({ map: gtex, color: "#3a4a3a" })));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -10); ground.receiveShadow = true;
    R.add(ground);
    const path = new THREE.Mesh(pathGeo(), lam("path", () => ({ map: dirtTex(), color: "#ffffff" })));
    path.receiveShadow = true;
    R.add(path);

    // ---- banana clumps: short thick trunk + wide flat leaves fanning out ----
    // Flat 2D blades (ShapeGeometry, DoubleSide) — leaves are NOT textured fur, NOT
    // shader water, just broad green planes. castShadow=false on every leaf + trunk:
    // the moon is low, so a tall leaf would throw a long ribbon across the path and
    // read as a blue band, not a shadow (same failure mode as the stall posts/slabs).
    const leafGeo = bananaLeafGeo();
    // Flat bright green (MeshBasicMaterial, unlit): Lambert blades lit by the low moon
    // read as BLACK spikes (caught in F1/F2 stills) — the night grade already darkens
    // everything, so the leaves need a flat mid-green to read as banana leaves at all.
    const leafMats = [
      new THREE.MeshBasicMaterial({ color: "#3a7a33", side: THREE.DoubleSide }),
      new THREE.MeshBasicMaterial({ color: "#2e6b28", side: THREE.DoubleSide }),
    ];
    const trunkM = lam("bananaTrunk", () => ({ color: "#6a7a3a" }));
    const makeBanana = (x: number, z: number, s: number, seed: number) => {
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * s, 0.3 * s, 1.7 * s, 8), trunkM);
      trunk.position.set(0, 0.85 * s, 0); trunk.castShadow = false;
      g.add(trunk);
      for (let i = 0; i < 7; i++) {
        const leaf = new THREE.Mesh(leafGeo, leafMats[(i + seed) % 2]);
        const ang = (i / 7) * Math.PI * 2 + seed * 0.7;
        leaf.position.set(0, 1.55 * s, 0);
        leaf.rotation.set(0, 0, 0);
        // fan out around the trunk top, then lean down-out (leaves droop, they do not stand up)
        leaf.rotation.order = "YXZ";
        leaf.rotation.y = ang;
        leaf.rotation.x = 1.15 + ((i * 37 + seed * 13) % 10) / 40; // ~1.15-1.4 rad droop (v2: was 0.9-1.15, read as spikes)
        leaf.scale.setScalar(s);
        leaf.castShadow = false;
        g.add(leaf);
      }
      g.position.set(x, 0, z);
      R.add(g);
      return g;
    };
    makeBanana(BIG_CLUMP.x, BIG_CLUMP.z, 1.35, 1); // the BIGGEST clump — Wewe's shade
    makeBanana(-6, -9, 1.1, 2);
    makeBanana(6.5, -10, 1.2, 3);
    makeBanana(-9, -5, 0.9, 4);
    makeBanana(9, -6, 1.0, 5);
    makeBanana(4, -13.5, 1.15, 6);
    makeBanana(-4.5, -14, 1.0, 7);
    // a bunch of young bananas tucked under the biggest clump's leaves — the garden
    // reads as a BANANA garden, not just green bushes. Static set dressing, never held (C2).
    // v2 (QC f900): the first bunch read as 4 yellow pills floating on the trunk —
    // smaller, greener, tighter, tucked up under the leaves.
    const bunchM = new THREE.MeshBasicMaterial({ color: "#8a9a35" });
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.12, 3, 6), bunchM);
      b.position.set(BIG_CLUMP.x - 0.18 + i * 0.11, 1.5 - (i % 2) * 0.09, BIG_CLUMP.z + 0.72);
      b.rotation.z = (i - 1.5) * 0.2;
      R.add(b);
    }

    // ---- houses at the garden's edge: dark, far, one warm window for depth ----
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
    makeHouse(13, -19, -0.2, 5, 3, 4.5, "#5a4a3a", false);
    makeHouse(21, -11, -0.5, 5.5, 3.2, 4.5, "#4a3a30", false);

    // ---- BEDROOM (F6 only, koordinator exception): bed + pillow + doll + morning window ----
    // A minimal flat set at x ~25, far from the garden (x 0) so the two sets never share
    // a frame. Wooden floor + one warm plaster back wall + bed against the wall +
    // a bright morning window above the pillow side. No ceiling, no clutter.
    const bedWood = lam("bedWood", () => ({ map: planksHD(), color: "#8a6a44" }));
    const bedWoodDark = lam("bedWoodDark", () => ({ map: planksHD(), color: "#5a4028" }));
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(9, 7), bedWood);
    floor.rotation.x = -Math.PI / 2; floor.position.set(25, 0.02, -5.5); floor.receiveShadow = true;
    this.bedroom.add(floor);
    const bedWall = new THREE.Mesh(boxGeo(V(23, 0, -7.7), V(27.5, 3.2, -7.5)), lam("bedWall", () => ({ map: plasterTex(), color: "#c9a87a" })));
    bedWall.castShadow = false; bedWall.receiveShadow = true;
    this.bedroom.add(bedWall);
    // eaves slab over the wall top (castShadow=false — a low-sun slab shadow would land
    // metres in front of the wall as a floating band, the same defect as the stall slabs).
    const slab = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.12, 0.9), lam("bedRoof", () => ({ map: roofHD("#2e2018"), color: "#ffffff" })));
    slab.position.set(25.25, 3.26, -7.6);
    slab.castShadow = false;
    this.bedroom.add(slab);
    // morning window in the back wall (bright sky + frame + sill + warm glow)
    const winSky = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.5),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.9, 1.0) }));
    winSky.position.set(25.9, 2.1, -7.49);
    this.bedroom.add(winSky);
    const winFrameM = new THREE.MeshLambertMaterial({ color: "#4a3426" });
    for (const [wx, wy, ww, wh] of [[25.9, 2.88, 1.42, 0.08], [25.9, 1.32, 1.42, 0.08], [25.22, 2.1, 0.08, 1.56], [26.58, 2.1, 0.08, 1.56], [25.9, 2.1, 0.07, 1.5], [25.9, 2.1, 1.3, 0.07]] as const) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(ww, wh, 0.06), winFrameM);
      bar.position.set(wx, wy, -7.47);
      this.bedroom.add(bar);
    }
    const winGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.6, 1.1, 0.5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55 }));
    winGlow.position.set(25.9, 2.1, -7.3); winGlow.scale.setScalar(2.6); winGlow.layers.set(NOINK);
    this.bedroom.add(winGlow);
    // the bed: low wooden frame + mattress (top 0.34 = the sit height) + blanket.
    // Head at the wall (z -7.5), foot at z -4.0 — Karso sits on the foot edge (SIT_Z).
    const bedFrame = new THREE.Mesh(boxGeo(V(23.9, 0, -7.5), V(26.1, 0.26, -4.0)), bedWoodDark);
    bedFrame.castShadow = false; bedFrame.receiveShadow = true;
    this.bedroom.add(bedFrame);
    const mattress = new THREE.Mesh(boxGeo(V(23.95, 0.26, -7.45), V(26.05, 0.34, -4.05)), new THREE.MeshLambertMaterial({ color: "#e8e0d0" }));
    mattress.castShadow = false;
    this.bedroom.add(mattress);
    const blanket = new THREE.Mesh(boxGeo(V(23.95, 0.34, -7.0), V(26.05, 0.40, -4.6)), new THREE.MeshLambertMaterial({ color: "#7a5a6a" }));
    blanket.castShadow = false;
    this.bedroom.add(blanket);
    // pillow beside Karso (his right, mid-bed) + the cloth doll LYING ON IT.
    // The pillow is NOT at the head of the bed: he sat up, and the doll is on the
    // pillow right beside him — the cliffhanger must read in the same frame as his face.
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 0.38), new THREE.MeshLambertMaterial({ color: "#f2ecdc" }));
    pillow.position.set(25.65, 0.44, -4.35); pillow.rotation.y = -0.15; pillow.rotation.z = 0.06;
    pillow.castShadow = false;
    this.bedroom.add(pillow);
    // the doll on the pillow: small red cloth body + round head + tiny straw cap
    // (little Karso — the same cap + face the veil shows in F5, at bedroom scale).
    const dollBody = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.09, 0.13), new THREE.MeshBasicMaterial({ color: "#c23a3a" }));
    dollBody.position.set(25.65, 0.53, -4.35); dollBody.rotation.y = -0.15;
    this.pillowDoll.add(dollBody);
    const dollHead = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: "#f2c9a0" }));
    dollHead.position.set(25.58, 0.56, -4.2);
    this.pillowDoll.add(dollHead);
    const dollCap = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.035, 10), new THREE.MeshBasicMaterial({ color: "#c9a85a" }));
    dollCap.position.set(25.58, 0.615, -4.2);
    this.pillowDoll.add(dollCap);
    const eyeM = new THREE.MeshBasicMaterial({ color: "#221627" });
    for (const dx of [-0.02, 0.02]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), eyeM);
      eye.position.set(25.58 + dx, 0.575, -4.145);
      this.pillowDoll.add(eye);
    }
    this.bedroom.add(this.pillowDoll);
    this.bedroom.visible = false;
    R.add(this.bedroom);

    // ---- fireflies ----
    this.fireflies = dust(70, [34, 7, 24], "#a8e06a", 4);
    this.fireflies.pts.position.set(0, 3, -6);
    R.add(this.fireflies.pts);
  }

  /** Karso expressions per flight + frame (reactions land on the word) */
  private exprKarso(id: number, f: number): Expr {
    switch (id) {
      case 1: return "neutral"; // walking home, nothing wrong yet
      case 2: return "neutral"; // calm evening walk between the banana clumps
      case 4: return f < 1500 ? "shock" : "nervous"; // freezes, then knows the voice — ten years
      case 5: return f < 2080 ? "nervous" : "shock"; // peeks, then sees: it is not a child
      case 6: return "neutral"; // wakes, stares at the doll a long time, turns to the window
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
    // ---- fireflies ----
    this.fireflies.update(t, 1920);
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof KARSO, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; shroudVeil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number; dollFace?: boolean } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const key = `F|${outfit === WEWE ? "wew" : "kar"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.shroudVeil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0, doll: !!opts.dollFace })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.shroudVeil) {
          // WEWE VEIL (Stok 50 Ep 7 — patokan C14/C15 + premis #7, pola pocong v2):
          // long black hair to the ground (crown ~y340, falling past the shoulders to
          // y~975), framing a pale face. The veil covers the WHOLE card — the bodyFront
          // face underneath (white bigEyes ovals) can never peek out from any angle.
          // The visible face is ONLY the two big DARK eyes drawn here (sit-mode
          // geometry: face centre ~y452 — the same coordinates as the pocong v2 veil,
          // because Wewe ALSO uses mode "sit" + hideLegs + hideArms).
          // Hair mass: crown + shoulders + body down to the ground.
          p.poly([[205, 380], [230, 340], [255, 318], [280, 335], [300, 312], [322, 332], [348, 316], [372, 340], [395, 380], [420, 420], [405, 460], [432, 500], [410, 540], [438, 580], [420, 620], [445, 660], [425, 700], [448, 750], [430, 800], [440, 850], [420, 900], [430, 940], [410, 965], [300, 975], [190, 965], [170, 940], [180, 900], [160, 850], [170, 800], [152, 750], [175, 700], [155, 660], [180, 620], [162, 580], [190, 540], [168, 500], [195, 460], [180, 420]], "#0d0d12", 4);
          // FACE (C15): a pale oval in the hair, with TWO BIG DARK EYES — no white
          // bigEyes underneath may show. A small sad mouth below the eyes.
          p.ell(300, 452, 62, 72, "#e8d5c0", 2.5);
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
          // sad mouth: a short downturned curve under the eyes
          p.stroke([[288, 512], [300, 518], [312, 512]], 3, "#5a1e28");
          // THE CLOTH BUNDLE in her lap — a static wrapped bundle, part of her body
          // (drawn here in the veil, NEVER held in a hand — C2 / premis #7). It sits
          // between her cradling hands; the wrap lines never reach y 778 (the arms do).
          p.ell(300, 740, 58, 44, "#8a7a5a", 3);
          p.line([[252, 720], [348, 720]], "#6a5a42", 3, false);
          p.line([[258, 758], [342, 758]], "#6a5a42", 3, false);
          p.dot(300, 700, 6, "#6a5a42");
          // F5 ONLY: the doll's face peeks out of the bundle — a small round child's
          // face with a tiny straw cap (little Karso). Same face as the pillow doll
          // in F6, so the twist + the morning payoff match.
          if (opts.dollFace) {
            p.ell(300, 700, 20, 24, "#f2c9a0", 2.5);
            p.dot(293, 696, 2.5, "#221627");
            p.dot(307, 696, 2.5, "#221627");
            p.stroke([[295, 710], [300, 712], [305, 710]], 2, "#5a1e28");
            p.poly([[282, 682], [300, 672], [318, 682], [300, 688]], "#c9a85a", 2);
          }
          // arms cradling the bundle (in front of the dress, on top of it) — the
          // wewe's ONLY arms. Drawn THICK (24u) with clear hand dots, so they read
          // as arms, not sticks — upper arm + forearm + hand, both curving in to the
          // bundle at y 778, exactly the pattern scripts/pre-render-check.py counts.
          // COLOUR: pale skin #e8c9a8 — LIGHTER than the dark maroon dress, so the
          // arms READ against the body (hideArms: true suppresses bodyFront's thin
          // hanging pair in BOTH sit and stand mode — the "four arms" defect, C14).
          p.line([[215, 600], [235, 700], [262, 778]], "#e8c9a8", 24);
          p.line([[385, 600], [365, 700], [338, 778]], "#e8c9a8", 24);
          p.dot(262, 778, 12, "#e8c9a8");
          p.dot(338, 778, 12, "#e8c9a8");
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };
    // ---- Karso: F1 walks in the wide, F2 walks the road, F4 frozen, F5 peeks over
    // her shoulder, F6 sits up on the bed in the morning ----
    const showKarso = id === 1 || id === 2 || id === 4 || id === 5 || id === 6;
    this.karso.mesh.visible = showKarso;
    if (showKarso) {
      if (id === 1) {
        // walks slowly home in the wide (4.5 m -> 3.0 m in 117 f)
        const wu = smooth(f / 117);
        const bz = 4.5 + (3.0 - 4.5) * wu;
        place(this.karso, 0.5, 0, bz, KARSO, this.exprKarso(id, f), 51,
          { mode: "stroll", phase: 2 * wu, tilt: 3 });
      } else if (id === 2) {
        // walks slowly down the road toward the end of the garden (8.5 m in 538 f,
        // ~0.47 m/s — "berjalan pelan"; phase tracks distance so feet match the ground)
        const wu = smooth((f - 117) / 538);
        const bz = 6.0 + (-2.5 - 6.0) * wu;
        place(this.karso, 0.5, 0, bz, KARSO, this.exprKarso(id, f), 51,
          { mode: "stroll", phase: 7.5 * wu, tilt: 3 });
      } else if (id === 4) {
        // frozen on the road, staring at her (shock, then nervous recognition)
        place(this.karso, -0.3, 0, -3.4, KARSO, this.exprKarso(id, f), 51,
          { mode: "stand", tilt: 2 });
      } else if (id === 5) {
        // leans in over her right shoulder to peek at the bundle (tilt 12 = leaning;
        // the 2D card cannot bend forward, so the lean + the doll face carry the beat).
        // v2 (QC f2150): v1 x 1.9 put his face half out of frame right — x 1.6 + the
        // v2 camera keep him whole (spans -5 to 10 deg off-axis).
        place(this.karso, 1.6, 0, -5.3, KARSO, this.exprKarso(id, f), 51,
          { mode: "stand", tilt: 12 });
      } else {
        // F6: sits up on the bed (legs hang in front of the bed, feet on the floor —
        // C10), stares at the doll, then turns to the window ("menoleh", f 2652).
        const turnW = -0.5 * smooth((f - 2652) / 40);
        place(this.karso, KARSO_BED.x, SIT_Y, SIT_Z, KARSO, this.exprKarso(id, f), 51,
          { mode: "sit", yawOff: turnW });
      }
    }
    // ---- Wewe: F3 sits under the biggest clump (reveal), F4 sits staring (sad),
    // F5 sits cradling the bundle while Karso peeks (doll face shows from f 2080) ----
    // NOTE: mode "sit" + hideLegs + hideArms is DELIBERATE (see veil comment above):
    // the hidden sit torso is fully covered by the long hair + dark dress, and the
    // card standing on the ground (y=0) reads as a figure SITTING ON THE GROUND —
    // the hem reaches the soil, no legs to clip (C10 does not apply to a ghost
    // whose lower body is hair + dress to the ground, like the pocong hem).
    const showWewe = id === 3 || id === 4 || id === 5;
    this.wewe.mesh.visible = showWewe;
    if (showWewe) {
      const sway = 0.02 * Math.sin(t * 0.9); // she barely moves — only breathes
      const dollFace = id === 5 && f >= 2080; // the twist: the bundle is a doll (from "bukan anak")
      // F4 v2 (QC f1400): she read small (~25%) in the two-shot — one step closer (z -5.2)
      const weweZ = id === 5 ? -4.6 : id === 4 ? -5.2 : WEWE_SPOT.z;
      place(this.wewe, WEWE_SPOT.x, sway, weweZ, WEWE, "neutral", 61,
        { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, dollFace });
    }
    // ---- bedroom set: F6 only ----
    this.bedroom.visible = id === 6;
    this.pool.flush();
    if (showWewe) this.wewe.bind();
    if (showKarso) this.karso.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      // F2 v2 (QC f300): the focus sat at (0.3, 0.8, -6), ~16 m from the camera, while
      // Karso walks at ~6 m — the DOF blur washed his face out and smeared the white
      // sticker halo across his thin dark legs until they read WHITE. The focus must
      // TRACK the walking subject (same z as his place() call).
      case 2: { const wu = smooth((f - 117) / 538); return this.focus.set(0.5, 1.0, 6.0 + (-2.5 - 6.0) * wu); }
      case 3: return this.focus.set(1.3, 1.0, -5.8);
      case 4: return this.focus.set(0.5, 1.0, -4.4); // between Karso (3.6 m) and Wewe (5.4 m)
      case 5: return this.focus.set(1.3, 0.85, -4.7);
      case 6: return this.focus.set(25.1, 0.95, -4.6); // v2: between Karso (3.2 m) and the pillow doll (3.5 m)
      default: return this.focus.set(0.5, 2.0, -6);
    }
  }
}
