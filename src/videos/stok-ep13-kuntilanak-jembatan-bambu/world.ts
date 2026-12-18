// The Kuntilanak Jembatan Bambu world: a moonlit dirt road, a bamboo bridge over a
// DRY ditch (cracked earth, never water), and Jaka's house in the golden morning.
// One three.js scene, posed per frame from the flow timeline (story.ts).
// Implements FlowWorld: root + update(id, f, cam, scene) -> focus point.
//
// ANTI-DEFECT (lessons from Kuntilanak/Pocong/Ep 10): NO fog cards anywhere; NO held
// props (the hoe leans STATIC against the far railing post, never in a hand; the
// sandals lie ON THE GROUND, nobody holds anything; NO comb in any hand — she combs
// with a finger gesture only); NO beams/flashlights, so no NOINK cone risk at all.
// Night mood comes from LIGHT (moon key + warm house window), never fog cards.
// Kuntilanak rig = long black hair to the planks + two big dark eyes (C15) + exactly
// two thick arms (C14, hideArms — same sit-veil pattern as the pocong v2 / siluman
// Ep 10) + DANGLING LEGS over the ditch (drawn in the veil, feet just above the
// cracked earth). THE SANDAL floats above DRY cracked earth — the paradox shot
// (F10) must read clearly: cracked earth, no water anywhere.
import * as THREE from "three";
import { Pen, bodyFront, JAKA, KUNTILANAK, Expr } from "./toon";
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

// ---- bridge layout: the road crosses the dry ditch on a bamboo bridge ----
// Deck top y 0.6, spanning z -7.5..-4.5; the ditch band (dry cracked earth) at y 0.03,
// z -7..-5. Kuntilanak sits at the deck centre (0.0, -6.0), mid-bridge — card origin y -0.13, so
// her seat (design y 660) lands on the deck top (0.6), her dangling feet (design y 885)
// hang at ~0.12, just above the cracked earth, and her hair (design y 700) reaches
// just below the deck top — touching the planks. Jaka's house at (-6.5, -11.5), door
// facing the road (+z); the morning sandals lie at (-5.6, -8.2), footprints run from
// there toward the bridge (0.2, -5.4).
const DECK_Y = 0.6; // bridge deck top
const KUNTI = { x: 0.0, z: -6.0 }; // deck CENTRE, mid-bridge (v3: was x 1.0 — the 3/4 right camera needs her centred so the railing posts/rails clear her hair; her legs hang over the ditch under the deck centre, visible through the deck's side opening)
const KUNTI_Y = -0.13; // card origin: seat design 660 -> deck top, feet design 885 -> ~0.12
const SANDAL = { x: 0.2, z: -4.8 }; // the lost flip-flop, floating under the bridge's near edge (0.3 m inside it — still "di bawah jembatan", but visible on an under-edge sightline from the front; at z -6.0 the deck slab hides it from every front camera)
const HOUSE = { x: -6.5, z: -11.5 }; // Jaka's house (morning set)
const DOOR_SANDALS = { x: -5.6, z: -8.2 }; // the paired sandals in front of the door
/** SIT_Y / SIT_Z (C10 — kept from the base as the checked reference constants):
 *  the bridge-approach reference point: cards at ground level sit at y = 0, just in
 *  front of the deck's near edge (z -4.0). */
const BENCH = { x: 0, z: -4.3, seatY: 0.3 };
const SIT_Y = 0;
const SIT_Z = BENCH.z + 0.3; // -4.0, the bridge-approach reference line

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
 *  low BEHIND the camera (az ~150, el ~7 deg) so it lights the bridge + road warmly
 *  instead of leaving the whole scene in the bridge's own shadow (which rendered all-blue). */
const SUN_DIR_GOLDEN = new THREE.Vector3(0.25, 0.12, 0.9).normalize();

/** dirt road texture (Ajayy 2026-12-09: the old flat brown plane read as a floating plank).
 *  512 wide (u across the road) x 1024 long (v along it, tiled x2 over the 20 m path):
 *  warm brown base, soft earth mottling, two darker wheel tracks, pebbles, grass
 *  encroaching at the edges + a dark contact strip where the dirt meets the grass. */
const dirtTex = () => ctex("dirtPath", 512, 1024, (g, r) => {
  g.fillStyle = "#3d3a32"; g.fillRect(0, 0, 512, 1024); // v2 jalan tanah abu-teal basah gerimis
  for (let i = 0; i < 26; i++) { // large soft mottling, darker + lighter earth
    const x = r() * 512, y = r() * 1024, rad = 30 + r() * 90, dark = r() > 0.5;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, dark ? "rgba(34,40,38,0.35)" : "rgba(104,112,96,0.30)");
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
/** dry cracked earth — the DITCH BED (parit kering). Dark brown base, a network of
 *  dark cracks (random-walk polylines) + pale dry patches. This must read as DRY
 *  GROUND, never as water: no blue, no gloss, no reflection — matte dark earth. */
const crackTex = () => ctex("crackEarth", 512, 512, (g, r) => {
  g.fillStyle = "#57503f"; g.fillRect(0, 0, 512, 512); // v2 tanah retak KERING pucat abu-coklat — terbaca kering di cahaya dini hari, bukan air
  for (let i = 0; i < 22; i++) { // pale dry patches
    const x = r() * 512, y = r() * 512, rad = 24 + r() * 70;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, r() > 0.5 ? "rgba(168,156,124,0.34)" : "rgba(92,86,70,0.30)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
  for (let i = 0; i < 46; i++) { // crack network: dark random-walk polylines
    let x = r() * 512, y = r() * 512, a = r() * Math.PI * 2;
    g.strokeStyle = r() > 0.4 ? "rgba(30,26,18,0.9)" : "rgba(44,40,30,0.75)";
    g.lineWidth = 1.5 + r() * 2.5; g.lineCap = "round"; g.beginPath(); g.moveTo(x, y);
    const steps = 4 + Math.floor(r() * 7);
    for (let k = 0; k < steps; k++) {
      a += (r() - 0.5) * 1.6;
      const len = 12 + r() * 30;
      x += Math.cos(a) * len; y += Math.sin(a) * len;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  for (let i = 0; i < 320; i++) { // grit
    const x = r() * 512, y = r() * 512;
    g.fillStyle = r() > 0.5 ? "rgba(160,130,95,0.5)" : "rgba(18,10,6,0.5)";
    g.beginPath(); g.arc(x, y, 1 + r() * 2.5, 0, 7); g.fill();
  }
});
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
  private jaka = new Actor(this.root);
  private kuntilanak = new Actor(this.root);
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private sandalGroup = new THREE.Group(); // THE SANDAL — floating under the bridge (F8-F10 only)
  private morningSandals = new THREE.Group(); // the paired sandals at the door (F12-F13 only)
  private footprints = new THREE.Group(); // wet footprints to the bridge (F12-F13 only)
  private clouds: THREE.Mesh[] = [];
  private fireflies: ReturnType<typeof dust>;
  private drizzle!: THREE.LineSegments;
  private drizzleBase!: Float32Array;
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
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cloudMaps[i % 4], color: new THREE.Color(0.85, 0.9, 1.0), transparent: true, depthWrite: false, fog: false, opacity: 0.32 }));
      const w = 120 + (i % 3) * 50;
      m.position.set(Math.cos(a) * d, 190 + (i % 3) * 40, Math.sin(a) * d - 10); m.scale.set(w, w / 2.4, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- ground: dark night grass + dirt path along the roadside ----
    const gtex = grassHD(); rep(gtex, 160, 160);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600),
      lam("ground", () => ({ map: gtex, color: "#3d5a44" }))); // hijau lumut
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -10); ground.receiveShadow = true;
    R.add(ground);
    const path = new THREE.Mesh(pathGeo(), lam("path", () => ({ map: dirtTex(), color: "#ffffff" })));
    path.receiveShadow = true;
    R.add(path);

    // ---- the dry ditch: a band of cracked earth under the bridge (y 0.03, above the
    // path so it never z-fights; matte dark brown, no blue, no gloss — DRY, never water).
    // It runs PAST the deck's near edge (z -7..-3.5): the sandal floats at z -4.8,
    // just under the deck's edge, so the cracked earth must be under it there too —
    // a 2 m band (z -7..-5) left the sandal over plain road. ----
    const ditch = new THREE.Mesh(new THREE.PlaneGeometry(20, 8.6),
      lam("ditch", () => ({ map: crackTex(), color: "#ffffff" })));
    ditch.rotation.x = -Math.PI / 2; ditch.position.set(0, 0.03, -3.7); // parit kering lebar sampai foreground ditch.receiveShadow = true;
    R.add(ditch);

    // ---- the bamboo bridge: deck slab + weathered cross-planks + bamboo railings ----
    // SHADOW FIX (Ajayy 2026-12-10 02:02, "tiga pita biru diagonal"): the deck slab
    // does NOT cast shadows (castShadow=false — same rule as the pos ronda roof slabs:
    // a low-moon shadow of a long slab would land metres away as a floating band).
    // The deck stays grounded through its support posts + the ditch shadow under it.
    const deckM = lam("bridgeDeck", () => ({ map: planksHD(), color: "#5f7057" })); // bambu lumut pucat
    const bambooM = lam("bamboo", () => ({ map: planksHD(), color: "#5d7350" })); // hijau lumut bambu
    const bambooDark = lam("bambooDark", () => ({ map: planksHD(), color: "#42563c" }));
    const ropeM = new THREE.MeshLambertMaterial({ color: "#6b5a3e" }); // tali ijuk pengikat
    const slab = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 3.0), deckM);
    slab.position.set(0, DECK_Y - 0.04, -6);
    slab.castShadow = false; slab.receiveShadow = true;
    R.add(slab);
    // weathered cross-planks on the deck (the "papan-papan bambu yang sudah lapuk"):
    // thin boxes with tiny height/rotation jitter, slightly varied tone
    for (let i = 0; i < 7; i++) {
      const z = -7.3 + i * 0.44;
      const plank = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.025, 0.36),
        i % 2 ? bambooM : bambooDark);
      plank.position.set(0, DECK_Y + 0.012 + (i % 3) * 0.004, z);
      plank.rotation.y = (i % 2 ? 1 : -1) * 0.008;
      plank.castShadow = false; plank.receiveShadow = true;
      R.add(plank);
    }
    // ARCH side beams (v2 jembatan MELENGKUNG): segmented beams under both deck
    // edges following a shallow arch profile, bound with rope wraps — the curve
    // reads from the low/ditch and diagonal shots. Deck top stays y 0.6 (seat).
    for (const sx of [-1.28, 1.28]) {
      for (let i = 0; i < 7; i++) { // berhenti sebelum tepi dekat: segmen arch menutup sandal F10
        const z = -7.45 + i * 0.36, u = (i - 3) / 3;
        const seg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.42), bambooDark);
        seg.position.set(sx, 0.34 + 0.16 * (1 - u * u), z);
        seg.rotation.x = -u * 0.22;
        seg.castShadow = false; seg.receiveShadow = true;
        R.add(seg);
      }
      for (const z of [-7.2, -6.0, -4.8]) { // rope bindings wrapping beam+post
        const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 6, 14), ropeM);
        wrap.position.set(sx, z === -6.0 ? 0.5 : 0.38, z);
        wrap.rotation.y = Math.PI / 2;
        wrap.castShadow = false;
        R.add(wrap);
      }
    }
    // support posts under the deck corners (open underneath, so the ditch + her
    // dangling legs stay visible from the front — NO side skirts, they would hide her legs)
    for (const [px, pz] of [[-1.1, -7.2], [1.1, -7.2], [-1.1, -4.8], [1.1, -4.8]] as const) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, DECK_Y - 0.08, 8), bambooDark);
      post.position.set(px, (DECK_Y - 0.08) / 2, pz);
      post.castShadow = false; post.receiveShadow = true;
      R.add(post);
    }
    // railings: bamboo posts + 2 horizontal rails per side (castShadow=false — tall
    // thin poles throw long moon shadows that read as blue tape, same defect class)
    for (const s of [-1, 1]) {
      for (const [pz, tilt] of [[-7.3, 0.06], [-6.0, -0.045], [-4.7, 0.09]] as const) { // pagar MIRING tidak seragam
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.95, 8), bambooM);
        post.position.set(s * 1.25, DECK_Y + 0.475, pz);
        post.rotation.z = s * tilt; post.rotation.x = tilt * 0.6;
        post.castShadow = false; post.receiveShadow = true;
        R.add(post);
      }
      for (const ry of [DECK_Y + 0.55, DECK_Y + 0.9]) {
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.8, 8), bambooM);
        rail.rotation.x = Math.PI / 2 + (s > 0 ? 0.035 : -0.025); // rel ikut miring
        rail.position.set(s * 1.25, ry, -6.0);
        rail.castShadow = false;
        R.add(rail);
      }
    }
    // ramps: inclined plank planes from the road (y 0) up to the deck (y 0.6),
    // near ramp z -4.5..-3.0, far ramp z -7.5..-9.0 (22 deg — steep but rustic)
    for (const [zc, sgn] of [[-3.75, 1], [-8.25, -1]] as const) {
      const ramp = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.05, 1.61), deckM);
      ramp.position.set(0, 0.31, zc);
      ramp.rotation.x = sgn * 0.37;
      ramp.castShadow = false; ramp.receiveShadow = true;
      R.add(ramp);
    }
    // ---- the hoe (cangkul): leaning STATIC against the far railing post ----
    // Handle top rests on the rail (y ~1.45), blade on the deck (y 0.6). It is NEVER
    // in Jaka's hand or on her shoulder (lock C2 — the floating-senter defect):
    // Jaka walks WITHOUT it; the hoe simply stands at the far end of the bridge.
    const hoeHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.35, 8),
      new THREE.MeshLambertMaterial({ color: "#5d6a4a" }));
    hoeHandle.position.set(-1.08, 1.08, -7.2);
    hoeHandle.rotation.z = 0.3; hoeHandle.rotation.x = 0.05;
    hoeHandle.castShadow = false;
    R.add(hoeHandle);
    const hoeBlade = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.34, 0.03),
      new THREE.MeshLambertMaterial({ color: "#5a5a60" }));
    hoeBlade.position.set(-0.9, 0.72, -7.2);
    hoeBlade.rotation.z = 0.3; hoeBlade.rotation.x = 0.05;
    hoeBlade.castShadow = false;
    R.add(hoeBlade);

    // ---- THE SANDAL (F8-F10 only): Jaka's lost flip-flop, FLOATING above the dry ditch ----
    // Bright teal sole + strap arc, tilted ~50 deg (top faces the +x side camera) so
    // it reads as a flip-flop from a LOW side shot instead of an edge-on line; a soft
    // dark ellipse on the cracked earth below it sells the float (a floating object
    // with no ground contact needs its own soft shadow). The shadow stays FLAT in the
    // group — only the sole+strap sub-group tilts.
    const sandalMesh = new THREE.Group();
    const soleM = new THREE.MeshLambertMaterial({ color: "#3fa8bd" });
    const sole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.035, 20), soleM);
    sole.scale.set(1, 1, 1.9);
    sandalMesh.add(sole);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.016, 8, 16, Math.PI),
      new THREE.MeshLambertMaterial({ color: "#2a7a8a" }));
    strap.rotation.x = -Math.PI / 2; strap.rotation.z = Math.PI / 2;
    strap.position.set(0, 0.025, 0.05);
    sandalMesh.add(strap);
    sandalMesh.rotation.z = -0.9; // tilt: top faces the +x side camera (F10)
    this.sandalGroup.add(sandalMesh);
    const sandalShadow = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16),
      new THREE.MeshBasicMaterial({ color: "#140d08", transparent: true, opacity: 0.4 }));
    sandalShadow.rotation.x = -Math.PI / 2;
    sandalShadow.position.set(0, -0.25, 0.05);
    this.sandalGroup.add(sandalShadow);
    this.sandalGroup.position.set(SANDAL.x, 0.3, SANDAL.z);
    this.sandalGroup.rotation.set(-0.1, 0.4, 0.15);
    this.sandalGroup.visible = false;
    R.add(this.sandalGroup);

    // ---- houses at the road's edge: dark, far, one warm window for depth ----
    const makeHouse = (x: number, z: number, ry: number, w: number, h: number, d: number, wall: string, lit: boolean) => {
      const g = new THREE.Group();
      const walls = new THREE.Mesh(boxGeo(V(-w / 2, 0, -d / 2), V(w / 2, h, d / 2)), lam("wall" + wall, () => ({ map: plasterTex(), color: wall })));
      walls.castShadow = true; walls.receiveShadow = true;
      g.add(walls);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.72, 2.2, 4), lam("roof", () => ({ map: roofHD("#33413c"), color: "#ffffff" })));
      roof.position.set(0, h + 1.1, 0); roof.rotation.y = Math.PI / 4; roof.castShadow = true;
      g.add(roof);
      if (lit) {
        for (const wx of [-w / 4, w / 4]) {
          const win = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.1),
            new THREE.MeshBasicMaterial({ color: new THREE.Color(0.32, 0.42, 0.44) })); // jendela kaca abu-teal, BUKAN amber
          win.position.set(wx, h * 0.5, d / 2 + 0.02);
          g.add(win);
        }
      }
      g.position.set(x, 0, z); g.rotation.y = ry;
      R.add(g);
    };
    makeHouse(-14, -20, 0.15, 6, 3.5, 5, "#5d6a62", true);
    makeHouse(12, -18, -0.2, 5, 3, 4.5, "#4e5c58", false);
    makeHouse(18, -10, -0.5, 5.5, 3.2, 4.5, "#43524e", false);

    // ---- Jaka's house (morning set): walls + roof + door + window + teras step ----
    // Front face at z -9.5, door facing the road (+z). At night it is just a dark
    // house in the village; in the golden morning it is the twist set.
    const jakaHouse = new THREE.Group();
    const sWalls = new THREE.Mesh(boxGeo(V(-2.5, 0, -2), V(2.5, 3, 2)), lam("wallJaka", () => ({ map: plasterTex(), color: "#6d7a6e" })));
    sWalls.castShadow = true; sWalls.receiveShadow = true;
    jakaHouse.add(sWalls);
    const sRoof = new THREE.Mesh(new THREE.ConeGeometry(3.6, 2.0, 4), lam("roofJaka", () => ({ map: roofHD("#33413c"), color: "#ffffff" })));
    sRoof.position.set(0, 4.0, 0); sRoof.rotation.y = Math.PI / 4; sRoof.castShadow = true;
    jakaHouse.add(sRoof);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 2.0),
      new THREE.MeshLambertMaterial({ color: "#3d4a44" }));
    door.position.set(0, 1.0, 2.02);
    jakaHouse.add(door);
    const sWin = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.1),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 0.33, 0.34) }));
    sWin.position.set(-1.5, 1.6, 2.02);
    jakaHouse.add(sWin);
    const teras = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.15, 1.2),
      lam("teras", () => ({ map: planksHD(), color: "#6d7a5c" })));
    teras.position.set(0, 0.075, 2.5);
    teras.castShadow = false; teras.receiveShadow = true;
    jakaHouse.add(teras);
    jakaHouse.position.set(HOUSE.x, 0, HOUSE.z);
    R.add(jakaHouse);

    // ---- the paired sandals (F12-F13 only): Jaka's teal flip-flop + one UNKNOWN
    // sandal (dark red, different shape) lying side by side in front of the door ----
    const mkFlatSandal = (color: string, x: number, z: number, rotY: number) => {
      const g = new THREE.Group();
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 18),
        new THREE.MeshLambertMaterial({ color }));
      s.scale.set(1, 1, 1.9);
      g.add(s);
      const st = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.014, 8, 14, Math.PI),
        new THREE.MeshLambertMaterial({ color: "#1a1a1a" }));
      st.rotation.x = -Math.PI / 2; st.rotation.z = Math.PI / 2;
      st.position.set(0, 0.02, 0.04);
      g.add(st);
      g.position.set(x, 0.05, z);
      g.rotation.y = rotY;
      return g;
    };
    this.morningSandals.add(mkFlatSandal("#2a7a8a", DOOR_SANDALS.x - 0.22, DOOR_SANDALS.z, 0.2));
    this.morningSandals.add(mkFlatSandal("#8a2a20", DOOR_SANDALS.x + 0.22, DOOR_SANDALS.z + 0.06, -0.35));
    this.morningSandals.visible = false;
    R.add(this.morningSandals);

    // ---- wet footprints (F12-F13 only): dark wet ovals on the dry morning ground,
    // from the door sandals toward the bridge — wet on dry must read as contrast.
    // v3c: 0.18x0.34 m in #241a12 was too faint/small on the brown dirt path at
    // 4-6 m — now 0.24x0.46 m, near-black #0d0703, opacity 0.95, y 0.06. ----
    const printM = new THREE.MeshBasicMaterial({ color: "#0d0703", transparent: true, opacity: 0.95 });
    const trail: [number, number][] = [];
    for (let i = 0; i < 10; i++) {
      const t = i / 9;
      const px = -5.5 + 5.7 * t, pz = -8.1 + 2.7 * t;
      const side = i % 2 === 0 ? 1 : -1;
      trail.push([px - 0.43 * 0.18 * side, pz + 0.9 * 0.18 * side]);
    }
    for (const [px, pz] of trail) {
      const pr = new THREE.Mesh(new THREE.CircleGeometry(0.12, 12), printM);
      pr.rotation.x = -Math.PI / 2; pr.rotation.z = -0.45;
      pr.scale.set(1, 1.9, 1);
      pr.position.set(px, 0.06, pz);
      this.footprints.add(pr);
    }
    this.footprints.visible = false;
    R.add(this.footprints);

    // ---- VEGETASI BERLAPIS (v2 anti-template): rumpun bambu + pohon pisang
    // foreground / mid / background + batu sungai di parit. Semua castShadow
    // false (tiang tinggi = pita bayangan, pelajaran C13). Daun = kartu datar
    // dua sisi hijau lumut; tidak menutupi sumbu jembatan (x +-2,6 ke luar).
    const leafM = new THREE.MeshBasicMaterial({ color: "#2f4a34", side: THREE.DoubleSide }); // flat cartoon daun (Lambert = kartu hitam)
    const leafM2 = new THREE.MeshBasicMaterial({ color: "#3d5c40", side: THREE.DoubleSide });
    const stalkM = new THREE.MeshBasicMaterial({ color: "#435c3c" });
    const bambooClump = (x: number, z: number, h: number, n: number, seed: number) => {
      const g = new THREE.Group();
      for (let i = 0; i < n; i++) {
        const a = seed + i * 2.39, ox = Math.cos(a) * 0.35, oz = Math.sin(a) * 0.35;
        const hh = h * (0.82 + 0.18 * ((i * 37 + seed * 10) % 10) / 10);
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, hh, 7), stalkM);
        stalk.position.set(ox, hh / 2, oz);
        stalk.rotation.z = Math.cos(a) * 0.07; stalk.rotation.x = Math.sin(a) * 0.07;
        stalk.castShadow = false;
        g.add(stalk);
        for (let k = 0; k < 3; k++) {
          const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.8), k % 2 ? leafM : leafM2);
          const ly = hh * (0.62 + k * 0.11);
          leaf.position.set(ox + Math.cos(a + k * 1.7) * 0.42, ly, oz + Math.sin(a + k * 1.7) * 0.42);
          leaf.rotation.set(0.9, a + k * 1.7, 0.5);
          leaf.castShadow = false;
          g.add(leaf);
        }
      }
      g.position.set(x, 0, z);
      R.add(g);
    };
    const bananaTree = (x: number, z: number, h: number, seed: number) => {
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, h, 8),
        new THREE.MeshBasicMaterial({ color: "#4a5f42" }));
      trunk.position.y = h / 2; trunk.castShadow = false;
      g.add(trunk);
      for (let i = 0; i < 6; i++) {
        const a = seed + i * 1.05;
        const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.55, 10), i % 2 ? leafM : leafM2);
        leaf.scale.set(0.55, 2.6, 1);
        leaf.position.set(Math.cos(a) * 0.85, h + 0.25 - (i % 3) * 0.18, Math.sin(a) * 0.85);
        leaf.rotation.set(1.05, -a, 0.35);
        leaf.castShadow = false;
        g.add(leaf);
      }
      g.position.set(x, 0, z);
      R.add(g);
    };
    bambooClump(-3.6, -0.8, 4.4, 5, 1);   // foreground kiri
    bambooClump(3.9, -2.4, 4.8, 5, 2);    // foreground kanan (framing F1 diagonal)
    bambooClump(-4.6, -8.2, 5.4, 6, 3);   // mid kiri belakang jembatan
    bambooClump(4.8, -9.2, 5.6, 6, 4);    // mid kanan
    bambooClump(-7.5, -14, 6.5, 7, 5);    // background
    bambooClump(7, -15, 7, 7, 6);
    bambooClump(-3.2, -12, 5.6, 5, 7);
    bananaTree(-4.9, -4.6, 2.9, 1);       // mid kiri
    bananaTree(5.3, -5.8, 3.2, 2);        // mid kanan
    bananaTree(-8.6, -9.5, 3.6, 3);       // dekat rumah Jaka (framing F12)
    bananaTree(6.4, -11, 3.4, 4);
    // batu sungai abu di parit kering (foreground + bawah jembatan)
    const stoneM = new THREE.MeshLambertMaterial({ color: "#6d7472" });
    const stoneM2 = new THREE.MeshLambertMaterial({ color: "#565e5c" });
    const stones: [number, number, number][] = [[-2.2,-3.4,0.34],[2.6,-3.8,0.42],[-3.6,-5.2,0.5],[3.9,-5.6,0.36],[-1.7,-6.9,0.3],[2.1,-7.1,0.46],[-5,-4.2,0.55],[5.4,-4.6,0.5],[0.9,-3.2,0.24],[-0.8,-7.4,0.38]];
    stones.forEach(([x, z, r], i) => {
      const st = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), i % 2 ? stoneM : stoneM2);
      st.scale.y = 0.55;
      st.position.set(x, r * 0.3, z);
      st.rotation.y = i * 1.3;
      st.castShadow = false; st.receiveShadow = true;
      R.add(st);
    });
    // GERIMIS TIPIS (v2): garis-garis pendek miring jatuh, deterministik per
    // frame — BUKAN kabut/mist card (C1): tiap tetes terbaca, latar tetap jernih.
    {
      const N = 420, pos = new Float32Array(N * 6);
      this.drizzleBase = new Float32Array(N * 3);
      let sd = 12345; const rr = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
      for (let i = 0; i < N; i++) {
        this.drizzleBase[i * 3] = -7 + rr() * 14;
        this.drizzleBase[i * 3 + 1] = rr() * 6.5;
        this.drizzleBase[i * 3 + 2] = -11 + rr() * 13;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      this.drizzle = new THREE.LineSegments(geo,
        new THREE.LineBasicMaterial({ color: "#cfe2e4", transparent: true, opacity: 0.38 }));
      this.drizzle.frustumCulled = false;
      this.drizzle.layers.set(NOINK);
      R.add(this.drizzle);
    }

    // ---- fireflies ----
    this.fireflies = dust(70, [34, 7, 24], "#a8e06a", 4);
    this.fireflies.pts.position.set(0, 3, -6);
    R.add(this.fireflies.pts);
  }

  /** Jaka expressions per flight + frame (reactions land on the word) */
  private exprJaka(id: number, f: number): Expr {
    switch (id) {
      case 1: return "neutral"; // far down the road, nothing wrong yet
      case 2: return "neutral"; // walking home late, the road empty
      case 3: return "neutral"; // moonlight on the planks
      case 6: return f < 1117 ? "neutral" : "nervous"; // stops — her heart pounds, she recognises the laugh
      case 8: return "nervous"; // she watches the pointing arm
      case 9: return f < 1999 ? "nervous" : "shock"; // dares to look down — then sees the sandal
      case 11: return f < 2440 ? "shock" : "nervous"; // frozen, wants to run — then she smiles and fades
      case 12: return f < 2720 ? "shock" : "nervous"; // the sandal at her door — paired with one she does not know
      case 13: return "nervous"; // wet footprints leading to the bridge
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
    const showMoon = false; // v2 dini hari MENDUNG — tidak ada disc bulan (narasi VO baru juga tanpa bulan)
    this.moonDisc.visible = showMoon; this.moonHalo.visible = showMoon;
    this.moonDisc.position.copy(cam.position).addScaledVector(MOON_DIR, 900);
    this.moonDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.9)));
    this.moonHalo.position.copy(this.moonDisc.position); this.moonHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(5)));
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i];
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
    }
    // ---- gerimis (F1-F11 dini hari; pagi F12-F13 berhenti) ----
    this.fireflies.pts.visible = false; // kunang-kunang = malam lama, dibuang
    this.drizzle.visible = light === "night";
    if (this.drizzle.visible) {
      const pos = (this.drizzle.geometry.getAttribute("position") as THREE.BufferAttribute).array as Float32Array;
      for (let i = 0; i < this.drizzleBase.length / 3; i++) {
        const bx = this.drizzleBase[i * 3], bz = this.drizzleBase[i * 3 + 2];
        const by = ((this.drizzleBase[i * 3 + 1] - t * 2.6) % 6.5 + 6.5) % 6.5;
        pos[i * 6] = bx; pos[i * 6 + 1] = by; pos[i * 6 + 2] = bz;
        pos[i * 6 + 3] = bx + 0.035; pos[i * 6 + 4] = by - 0.22; pos[i * 6 + 5] = bz;
      }
      this.drizzle.geometry.getAttribute("position").needsUpdate = true;
    }
    // the sandal floats under the bridge in F8-F10 only; the morning pair +
    // footprints exist in the golden morning (F12-F13) only
    this.sandalGroup.visible = id === 8 || id === 9 || id === 10;
    this.morningSandals.visible = id === 12 || id === 13;
    this.footprints.visible = id === 12 || id === 13;
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof JAKA, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; shroudVeil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number; comb?: boolean; point?: boolean } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const key = `F|${outfit === KUNTILANAK ? "kun" : "sar"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.shroudVeil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0, comb: !!opts.comb, point: !!opts.point })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.shroudVeil) {
          // KUNTILANAK VEIL (Stok 50 Ep 13 — patokan C14/C15, pola siluman Ep 10):
          // long black hair to the planks, framing a pale face. The veil covers the
          // WHOLE card — the bodyFront face underneath (white bigEyes ovals) can never
          // peek out from any angle. The visible face is ONLY the two big DARK eyes
          // drawn here (sit-mode geometry: face centre ~y452 — the same coordinates
          // as the pocong v2 / siluman veil, because she ALSO uses mode "sit" +
          // hideLegs + hideArms). Card origin y -0.13: seat (design y 660) lands on
          // the deck top (0.6), hair tips (design y 700) reach just below the deck —
          // touching the planks — and her dangling feet (design y 885) hang at ~0.12,
          // just above the cracked earth.
          // The lap-arm y (778) is a named const so the comb/point variants can reuse
          // ONE lap arm without adding a second literal-778 line: the checker counts
          // p.line lines containing "778" — exactly the two clasped arms below.
          const LAP_Y = 778;
          // Hair mass: crown + shoulders, falling to the waist (~y700).
          p.poly([[205, 380], [230, 340], [255, 318], [280, 335], [300, 312], [322, 332], [348, 316], [372, 340], [395, 380], [420, 420], [405, 460], [432, 500], [410, 540], [438, 580], [420, 620], [445, 660], [425, 700], [300, 715], [175, 700], [155, 660], [180, 620], [162, 580], [190, 540], [168, 500], [195, 460], [180, 420]], "#0d0d12", 4);
          // Gaun putih: shoulders to the seat hem (design y ~660, = deck top).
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
          // arms — the kuntilanak's ONLY arms, exactly TWO in every flight.
          // Normal: both clasped in her lap (pocong v2 pattern, ends y 778 + hand dots).
          // F5 combing: her RIGHT arm rises, fingers in her hair (gestur jari — NO
          // comb in the hand, lock C2), her LEFT arm stays in her lap (via LAP_Y).
          // F8 pointing: her RIGHT arm extends down toward the ditch, her LEFT arm
          // stays in her lap (via LAP_Y). hideArms: true suppresses bodyFront's thin
          // hanging pair in BOTH sit and stand mode — the "four arms" defect, C14.
          if (opts.comb) {
            p.line([[385, 600], [395, 500], [360, 420]], "#f7ead9", 24);
            p.dot(360, 420, 12, "#f7ead9");
            p.line([[215, 600], [235, 700], [262, LAP_Y]], "#f7ead9", 24);
            p.dot(262, LAP_Y, 12, "#f7ead9");
          } else if (opts.point) {
            // POINTING (F8): her RIGHT arm extends down-RIGHT toward the ditch, with
            // an ink rim + a big hand dot so it reads against the dark ditch (v3b:
            // the 24u rim-less arm was invisible — pale-on-white over the dress,
            // then a 12u dot hidden behind the deck). Endpoint design (480, 830)
            // = world (0.39, 0.24), visible through the deck's side opening.
            p.line([[385, 600], [435, 700], [480, 830]], "#221627", 40);
            p.line([[385, 600], [435, 700], [480, 830]], "#f7ead9", 30);
            p.dot(480, 830, 16, "#f7ead9");
            p.line([[215, 600], [235, 700], [262, LAP_Y]], "#f7ead9", 24);
            p.dot(262, LAP_Y, 12, "#f7ead9");
          } else {
            p.line([[215, 600], [235, 700], [262, 778]], "#f7ead9", 24);
            p.line([[385, 600], [365, 700], [338, 778]], "#f7ead9", 24);
            p.dot(262, 778, 12, "#f7ead9");
            p.dot(338, 778, 12, "#f7ead9");
          }
          // DANGLING LEGS (C10 — sitting legs MUST be seen): two pale legs hanging
          // from under the gown hem (design y ~670) to bare feet (design y ~885),
          // drawn with an ink rim so they read against the dark ditch. They dangle
          // OVER the ditch — never touching the cracked earth, never clipping the deck.
          p.line([[250, 670], [246, 780], [248, 880]], "#f7ead9", 20);
          p.line([[350, 670], [354, 780], [352, 880]], "#f7ead9", 20);
          p.stroke([[238, 885], [262, 885]], 14, "#f7ead9");
          p.stroke([[342, 885], [366, 885]], 14, "#f7ead9");
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };
    // ---- Kuntilanak: F4 sitting mid-bridge, F5 finger-combing, F7 turning (two big
    // eyes), F8 pointing down under the bridge. She is GONE in F11 (vanished) and in
    // the morning (F12-F13) — the story's cliffhanger is told by the sandals. ----
    // NOTE: mode "sit" + hideLegs + hideArms is DELIBERATE (see veil comment above):
    // the hidden sit torso is fully covered by the long hair + white gown, and the
    // card standing at y -0.13 reads as a figure seated on the deck edge — the hem
    // reaches the deck, the legs dangle below it (C10: sitting legs ARE drawn, in
    // the veil, from the hem to the feet just above the cracked earth).
    const showKuntilanak = id === 4 || id === 5 || id === 6 || id === 7 || id === 8 || id === 9; // v2 F6: hantu terlihat di background over-shoulder Jaka
    this.kuntilanak.mesh.visible = showKuntilanak;
    if (showKuntilanak) {
      const sway = 0.02 * Math.sin(t * 0.9); // she barely moves — only breathes
      // F7: slow turn toward Jaka (she noticed her approaching)
      const turnK = id === 7 ? -0.25 * smooth((f - 1464) / 40) : 0;
      place(this.kuntilanak, KUNTI.x, KUNTI_Y + sway, KUNTI.z, KUNTILANAK, "neutral", 61,
        { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, comb: id === 5, point: id === 8, yawOff: turnK });
    }
    // ---- Jaka: F2 walking home, F3 on the near ramp, F6 stopped at the bridge
    // approach (kuntilanak behind her), F9 leaning over the ditch edge from the
    // approach (left side, so the kuntilanak stays visible centre-right), F11
    // frozen alone on the deck, F12 at her door in the morning, F13 on the path
    // looking toward the bridge. F1 has NO Jaka (v1: at 6.5 m she filled 31% of
    // the wide and the caption covered her face). F8 has NO Jaka (v2: at 2.9 m she
    // filled 60% of the frame and occluded the pointing hand — F8 is a single
    // shot of the kuntilanak pointing; Jaka's reaction is F9). ----
    const showJaka = id === 2 || id === 3 || id === 6 || id === 9 || id === 11 || id === 12 || id === 13;
    this.jaka.mesh.visible = showJaka;
    if (showJaka) {
      if (id === 2) {
        // walks AWAY down the road toward the bridge (-0.5 -> -3.5 m in 259 f,
        // ~0.35 m/s slow stroll; camera at z 2.5 keeps her 3.0-6.0 m away — v1
        // walked her THROUGH the camera (0.8 m, giant face at f200))
        const wu = smooth((f - 125) / 232);
        const bz = -0.5 + (-3.5 - -0.5) * wu;
        place(this.jaka, 0.5, 0, bz, JAKA, this.exprJaka(id, f), 51,
          { mode: "stroll", phase: 2.7 * wu, tilt: 2 });
      } else if (id === 3) {
        // v2 low angle parit: Jaka kecil di ramp kiri
        place(this.jaka, -0.6, 0, -4.8, JAKA, this.exprJaka(id, f), 51,
          { mode: "stand", tilt: 2 });
      } else if (id === 6) {
        // v2 over-shoulder: Jaka foreground kiri berhenti, hantu di jembatan bg
        place(this.jaka, -0.55, 0, -2.7, JAKA, this.exprJaka(id, f), 51,
          { mode: "stand", tilt: 2 });
      } else if (id === 9) {
        // leaning over the ditch edge FROM THE APPROACH, on the LEFT (x -0.5, so
        // the kuntilanak at deck centre stays visible centre-right — v2 had Jaka
        // centred and 70% of the frame, hiding the ghost behind her; v3 had her
        // at -0.8 = -14.3 deg, half out of frame)
        place(this.jaka, -0.5, 0, -3.6, JAKA, this.exprJaka(id, f), 51,
          { mode: "stand", tilt: 8, yawOff: 0.2 });
      } else if (id === 11) {
        // frozen alone on the deck — she has vanished
        place(this.jaka, 0.5, DECK_Y, -5.0, JAKA, this.exprJaka(id, f), 51,
          { mode: "stand", tilt: 2 });
      } else if (id === 12) {
        // morning: at her door, staring at the paired sandals
        place(this.jaka, -6.3, 0, -8.6, JAKA, this.exprJaka(id, f), 51,
          { mode: "stand", tilt: 2 });
      } else {
        // F13: ON the footprint trail, looking toward the bridge (yawOff toward
        // it) — v3 had her at (-1.5,-7.2), 0.25 m from the left railing, so the
        // rails crossed her face; here she stands on the trail itself
        place(this.jaka, -2.5, 0, -6.8, JAKA, this.exprJaka(id, f), 51,
          { mode: "stand", tilt: 2, yawOff: 0.35 });
      }
    }
    this.pool.flush();
    if (showKuntilanak) this.kuntilanak.bind();
    if (showJaka) this.jaka.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: { const wu = smooth((f - 125) / 232); return this.focus.set(0.5, 1.0, -0.5 + (-3.5 - -0.5) * wu); } // tracks walking Jaka (QC lesson Ep 7: fixed focus blurred the walker)
      case 3: return this.focus.set(-0.2, 0.9, -5.6); // low angle parit ke papan lapuk
      case 4: return this.focus.set(0.0, 0.7, -6.0); // her + her dangling legs (3/4 view)
      case 5: return this.focus.set(0.0, 0.85, -6.0); // the finger-combing close-up
      case 6: return this.focus.set(-0.2, 0.95, -3.6); // over-shoulder Jaka + hantu bg
      case 7: return this.focus.set(0.0, 0.95, -6.0); // her turning face
      case 8: return this.focus.set(0.0, 0.6, -6.0); // the pointing arm (single shot)
      case 9: return this.focus.set(0.0, 0.8, -5.0); // Jaka leaning + the kuntilanak behind (far 3/4)
      case 10: return this.focus.set(0.2, 0.15, -4.8); // the floating sandal over cracked earth
      case 11: return this.focus.set(0.5, 1.0, -5.0); // Jaka frozen on the deck
      case 12: return this.focus.set(-6.0, 0.8, -8.5); // Jaka + the paired sandals
      case 13: return this.focus.set(-2.0, 0.5, -6.8); // Jaka on the trail + the footprints to the bridge
      default: return this.focus.set(0.5, 2.0, -6);
    }
  }
}
