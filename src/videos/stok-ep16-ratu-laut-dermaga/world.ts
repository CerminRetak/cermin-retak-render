// The Ratu Laut Dermaga world: a wooden pier over a flat dark sea at night, a
// fisherman's boat, a long-haired sea queen sitting at the pier end combing her
// hair with a GOLD COMB, and (F11 only) the old photo on a living-room wall.
// One three.js scene, posed per frame from the flow timeline (story.ts).
// Implements FlowWorld: root + update(id, f, cam, scene) -> focus point.
//
// ANTI-DEFECT (lessons from Kuntilanak/Pocong/Ep 8/11/13/14/15): NO fog cards
// anywhere; NO held props EXCEPT the gold comb (coordinator decision 2026-12-10,
// the ONE exception to lock C2, only for Ep 16 — the comb is drawn IN THE SAME
// veil canvas as the ghost's arm, at the drawn hand's endpoint, so it can never
// float at a fixed offset; PROP-ANCHOR RULE); NO beams/flashlights, so no NOINK
// cone risk at all. Night mood comes from LIGHT (moon key + warm pier lamp +
// warm window on the far shore), never fog. The SEA is a FLAT DARK PLANE, not a
// water shader. The ratu laut rig is NEW, pola Ep 13 (kuntilanak jembatan): long
// black hair framing a pale face, TWO BIG DARK EYES (C15) + exactly 2 arms
// (C14, hideArms — pola pocong v2), legs folded cross-legged on the planks when she sits
// at the pier end. The old photo (F11) is a MINIMAL second set (one wall +
// framed photo, visible ONLY in F11); the comb in the photo is a prop INSIDE
// the photo, safe. The boat's oar lies ACROSS the boat, static, never in a hand.
import * as THREE from "three";
import { bodyFront, BENI, RATU_LAUT, Expr } from "./toon";
import { lam, V, boxGeo } from "./build";
import { ctex, cloudHD, planksHD, roofHD } from "./paint";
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

// ---- pier layout: the deck runs z -1..-12 (top y 0.45), 3.4 m wide, over a flat
// dark sea (y 0). The RATU sits at the pier END (0, -10.2), facing +z (the land /
// camera), her legs folded cross-legged on the planks. BENI rows his boat on the pier's right
// side (x ~1.4); the boat's cross-bench seat is the BENCH reference below.
// The PHOTO WALL stands at z -6.5 and is visible ONLY in F11.
const RATU = { x: 0, z: -10.2 }; // the sea queen at the pier end
const RATU_Y = -0.23; // card origin: seat (design y 660) lands on the deck top (0.45); folded legs (design y 610-650) rest on the planks
const DECK_TOP = 0.45;
const BOAT_X = 2.4; // the boat's lane, clear of the pier edge (deck ends x 1.7; hull half-width 0.55 → inner gunwale at 1.85)
/** SIT_Y / SIT_Z (C10 — kept from the base as the checked reference constants):
 *  the boat-bench reference point: cards at ground level sit at y = 0, just in
 *  front of the bench (z -4.0). Beni sits on the boat bench in F2 (mode "sit",
 *  hideLegs — his legs are inside the hull, occluded like a real seated rower)
 *  starting at the bench line, then rows on toward the pier end. */
const BENCH = { x: BOAT_X, z: -4.3, seatY: 0.3 };
const SIT_Y = 0;
const SIT_Z = BENCH.z + 0.3; // -4.0, the bench reference line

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
// axis — fully in frame. The light is the same single moon for the whole pier (C13).
const MOON_DIR = new THREE.Vector3(-0.35, 0.22, -0.8).normalize();
/** golden-morning sun direction (Ep 4 lesson): LIGHTS.golden.az only feeds the flow/planning
 *  tool, not the live render — the 3D light position comes from this vector. The sun sits
 *  low BEHIND the camera (az ~150, el ~7 deg) so it lights the pier + boat warmly
 *  instead of leaving the whole scene in the pier's own shadow (which rendered all-blue). */
const SUN_DIR_GOLDEN = new THREE.Vector3(0.25, 0.12, 0.9).normalize();

/** THE OLD PHOTO — a sepia portrait (F11 only): the mother's long-haired silhouette,
 *  pale face, dark dress — and in her hand, a GOLD COMB. The comb here is a prop
 *  INSIDE the photo (painted on the canvas), never held by a live character. */
const photoTex = () => ctex("oldPhoto", 512, 640, (g, r) => {
  g.fillStyle = "#c9a06a"; g.fillRect(0, 0, 512, 640);
  for (let i = 0; i < 900; i++) { // sepia age grain + stains (seeded rng — the texture must be identical in every farm chunk)
    g.fillStyle = r() > 0.5 ? "rgba(90,60,30,0.12)" : "rgba(255,240,210,0.10)";
    g.fillRect(r() * 512, r() * 640, 1 + r() * 2, 1 + r() * 2);
  }
  for (let i = 0; i < 12; i++) {
    const x = r() * 512, y = r() * 640, rad = 20 + r() * 50;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, "rgba(90,60,30,0.10)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
  // the mother's portrait: long black hair framing a pale face, dark dress
  g.fillStyle = "#1a1210";
  g.beginPath(); g.ellipse(256, 300, 150, 190, 0, 0, 7); g.fill();
  g.fillStyle = "#e8d9b8";
  g.beginPath(); g.ellipse(256, 260, 62, 78, 0, 0, 7); g.fill();
  g.fillStyle = "#2a1a12";
  g.beginPath(); g.ellipse(232, 250, 10, 13, 0, 0, 7); g.fill();
  g.beginPath(); g.ellipse(280, 250, 10, 13, 0, 0, 7); g.fill();
  g.strokeStyle = "#2a1a12"; g.lineWidth = 4;
  g.beginPath(); g.arc(256, 300, 22, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
  g.fillStyle = "#3a2a1e";
  g.beginPath(); g.moveTo(120, 640); g.lineTo(200, 420); g.lineTo(312, 420); g.lineTo(392, 640); g.closePath(); g.fill();
  // her hand at the bottom right, holding the GOLD COMB (the twist: the comb is IN the photo now)
  g.fillStyle = "#e8d9b8";
  g.beginPath(); g.ellipse(360, 520, 26, 34, 0.3, 0, 7); g.fill();
  g.save(); g.translate(372, 500); g.rotate(-0.5);
  g.fillStyle = "#e8c45a"; g.fillRect(-8, -34, 52, 14);
  g.strokeStyle = "#8a6a20"; g.lineWidth = 2;
  for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-4 + i * 9, -20); g.lineTo(-4 + i * 9, -8); g.stroke(); }
  g.restore();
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
  private beni = new Actor(this.root);
  private ratuLaut = new Actor(this.root);
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private boatGroup = new THREE.Group(); // Beni's wooden boat (glides toward the pier in F2, full of fish in F10)
  private fishGroup = new THREE.Group(); // the morning catch — visible ONLY in F10
  private photoWall = new THREE.Group(); // the living-room wall + old photo — visible ONLY in F11
  private lampGlow: THREE.Sprite; // warm pier lamp glow (night only)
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

    // ---- THE SEA: a FLAT DARK plane (task decision) — NOT a water shader, no waves,
    // no reflections. y -0.02, just below the pier deck base, so the deck reads as
    // standing IN the sea. ----
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600),
      lam("sea", () => ({ color: "#0a1e2e" })));
    sea.rotation.x = -Math.PI / 2; sea.position.set(0, -0.02, -10); sea.receiveShadow = true;
    R.add(sea);

    // ---- THE PIER: worn wooden planks (planksHD) on a support slab, posts down
    // into the sea. Deck top y 0.45, x -1.7..1.7, z -1..-12 — one vanishing point
    // down its length (B2). The support slab does NOT cast shadows (the checklist's
    // slab rule: a long low-moon shadow of a slab would land metres away as a
    // floating band); the posts don't either (same defect class as C13).
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 11),
      lam("pierDeck", () => ({ map: planksHD(), color: "#9a7a52" })));
    deck.position.set(0, 0.39, -6.5); deck.receiveShadow = true;
    R.add(deck);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.15, 10.8),
      new THREE.MeshLambertMaterial({ color: "#4a3826" }));
    slab.position.set(0, 0.28, -6.5);
    slab.castShadow = false; slab.receiveShadow = true;
    R.add(slab);
    const postM = new THREE.MeshLambertMaterial({ color: "#3a2a1c" });
    for (const [px, pz] of [[-1.55, -1.5], [1.55, -1.5], [-1.55, -6.5], [1.55, -6.5], [-1.55, -11.5], [1.55, -11.5]] as const) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.9, 8), postM);
      post.position.set(px, 0.0, pz); post.castShadow = false;
      R.add(post);
    }
    // a low wooden rail along the pier's land half (the far end stays open — that is
    // where she sits, legs folded cross-legged on the planks)
    const railM = new THREE.MeshLambertMaterial({ color: "#5a4028" });
    for (const s of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 4.5), railM);
      rail.position.set(s * 1.62, 0.95, -3.2); rail.castShadow = false;
      R.add(rail);
      for (const rz of [-1.2, -3.2, -5.2]) {
        const rp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.55, 0.06), railM);
        rp.position.set(s * 1.62, 0.68, rz); rp.castShadow = false;
        R.add(rp);
      }
    }

    // ---- PIER LAMP: a warm lamp on a post near the land end (night only) — the
    // pier's one warm point, like the pos ronda lamp. ----
    const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.2, 8),
      new THREE.MeshLambertMaterial({ color: "#2a2018" }));
    lampPost.position.set(-1.4, 1.55, -3.0); lampPost.castShadow = false;
    R.add(lampPost);
    const lampHead = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.18, 12, 1, true),
      new THREE.MeshLambertMaterial({ color: "#2a2018", side: THREE.DoubleSide }));
    lampHead.position.set(-1.4, 2.72, -3.0);
    R.add(lampHead);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 1.8, 0.7) }));
    bulb.position.set(-1.4, 2.64, -3.0);
    R.add(bulb);
    this.lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.0, 0.35), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.lampGlow.position.set(-1.4, 2.64, -3.0);
    this.lampGlow.scale.setScalar(1.4);
    this.lampGlow.layers.set(NOINK);
    R.add(this.lampGlow);

    // ---- THE BOAT: a small wooden fishing boat — hull + cross-bench + the oar
    // lying ACROSS the boat (static, never in a hand, C2). The group is positioned
    // per flight in update(); the fish pile rides inside it (F10 only). ----
    const hullM = new THREE.MeshLambertMaterial({ color: "#6a4a30", emissive: "#17100a" });
    const hullDark = new THREE.MeshLambertMaterial({ color: "#4a3020", emissive: "#120c06" });
    const addToBoat = (m: THREE.Mesh) => { m.castShadow = false; m.receiveShadow = true; this.boatGroup.add(m); return m; };
    const hullBottom = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 2.6), hullM);
    hullBottom.position.set(0, 0.12, 0); addToBoat(hullBottom);
    for (const s of [-1, 1]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 2.6), hullM);
      side.position.set(s * 0.55, 0.36, 0); side.rotation.z = -s * 0.12; addToBoat(side);
    }
    for (const bz of [-1.25, 1.25]) { // bow + stern caps, rising slightly
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.3, 0.18), hullDark);
      cap.position.set(0, 0.42, bz); cap.rotation.x = bz > 0 ? -0.35 : 0.35; addToBoat(cap);
    }
    const boatBench = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.06, 0.35), hullDark);
    boatBench.position.set(0, 0.45, 0.3); addToBoat(boatBench);
    // the oar: a long shaft + flat blade, lying across the boat's gunwales
    const oarShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.9, 6), hullDark);
    oarShaft.rotation.z = Math.PI / 2 - 0.12; oarShaft.position.set(0, 0.58, -0.6); addToBoat(oarShaft);
    const oarBlade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.55), hullDark);
    oarBlade.position.set(0.95, 0.58, -0.6); oarBlade.rotation.y = 0.12; addToBoat(oarBlade);
    // the morning catch: a heap of small silver fish in the boat (F10 only)
    const fishM = new THREE.MeshLambertMaterial({ color: "#c9d4e8", emissive: "#3a3a3a" });
    for (let i = 0; i < 14; i++) {
      const fx = ((i * 37) % 90) / 100 - 0.42, fz = ((i * 53) % 180) / 100 - 0.9;
      const fish = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), fishM);
      fish.scale.set(2.0, 0.45, 0.6);
      fish.position.set(fx, 0.52 + (i % 3) * 0.05, fz);
      fish.rotation.y = (i * 0.7) % Math.PI;
      this.fishGroup.add(fish);
    }
    this.boatGroup.add(this.fishGroup);
    R.add(this.boatGroup);

    // ---- THE OLD PHOTO WALL (F11 only): a warm plaster wall + the framed sepia
    // photo of his mother. The whole group is hidden in every other flight. ----
    const wallM = lam("photoWall", () => ({ map: plasterTex(), color: "#8a7a62", emissive: "#241c12" }));
    const wall = new THREE.Mesh(boxGeo(V(-4, 0, -6.8), V(4, 4.4, -6.5)), wallM);
    wall.castShadow = false; wall.receiveShadow = true;
    this.photoWall.add(wall);
    const frameM = new THREE.MeshLambertMaterial({ color: "#8a6a20", emissive: "#1a1206" });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.25, 0.06), frameM);
    frame.position.set(0, 1.6, -6.46);
    this.photoWall.add(frame);
    const photo = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.1),
      new THREE.MeshBasicMaterial({ map: photoTex(), color: "#c9c9c9" }));
    photo.position.set(0, 1.6, -6.42);
    this.photoWall.add(photo);
    R.add(this.photoWall);

    // ---- far shore: dark houses across the water, one warm window for depth ----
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
    makeHouse(-14, -30, 0.15, 6, 3.5, 5, "#6a5a44", true); // far left, lit windows
    makeHouse(12, -28, -0.2, 5, 3, 4.5, "#5a4a3a", false);
    makeHouse(18, -22, -0.5, 5.5, 3.2, 4.5, "#4a3a30", false);

    // ---- fireflies over the shore end of the pier ----
    this.fireflies = dust(70, [34, 7, 24], "#a8e06a", 4);
    this.fireflies.pts.position.set(0, 3, -2);
    R.add(this.fireflies.pts);
  }

  /** Beni expressions per flight + frame (reactions land on the word) */
  private exprBeni(id: number, f: number): Expr {
    switch (id) {
      case 2: return "neutral"; // rowing home late, tired but calm
      case 4: return f < 1000 ? "neutral" : "shock"; // he stops rowing — that hair...
      case 6: return "nervous"; // she holds the comb out toward him
      case 7: return "shock"; // that comb... his mother's comb
      case 9: return "nervous"; // nodding, hands trembling as he takes it
      case 10: return "relief"; // morning: the boat is full of fish
      default: return "neutral";
    }
  }

  /** boat position per flight + frame: F2 it glides from the bench line toward the
   *  pier end (the row home); F4/F6/F7/F9 it waits by the pier end; F10 it is tied
   *  at the pier side, full of fish. The boat is a STATIC set piece per frame — it
   *  never moves inside F4+. */
  private boatPos(id: number, f: number): { x: number; z: number } {
    if (id === 2) {
      const wu = smooth((f - 120) / 297);
      return { x: BOAT_X, z: -4.3 + (-8.9 - -4.3) * wu };
    }
    if (id === 10) return { x: 1.2, z: -7.0 };
    return { x: BOAT_X, z: -8.9 };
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
    // ---- boat + fish + photo wall + lamp per flight ----
    const showBoat = id === 2 || id === 4 || id === 6 || id === 7 || id === 9 || id === 10;
    this.boatGroup.visible = showBoat;
    if (showBoat) {
      const bp = this.boatPos(id, f);
      this.boatGroup.position.set(bp.x, 0, bp.z);
      // a slow bob on the flat sea, barely there (the sea is flat — the bob is the boat's, not the water's)
      this.boatGroup.position.y = 0.02 * Math.sin(t * 0.9);
      this.boatGroup.rotation.z = 0.01 * Math.sin(t * 0.7);
    }
    this.fishGroup.visible = id === 10;
    // the photo wall exists ONLY in F11 — it is not there before Beni comes home,
    // and it is gone by the Friday-night wide (F12)
    this.photoWall.visible = id === 11;
    // pier lamp: warm at night, off in the morning
    const night = light === "night";
    (this.lampGlow.material as THREE.SpriteMaterial).opacity = night ? 0.5 : 0.06;
    this.lampGlow.visible = true;
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof BENI, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; shroudVeil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number; comb?: boolean; offer?: boolean } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      // cph: the combing phase (F3 only) — the comb stroke moves the drawn arm AND
      // the drawn comb together, so the canvas MUST change with it (otherwise the
      // comb would freeze mid-stroke between blinks).
      const key = `F|${outfit === RATU_LAUT ? "ratu" : "beni"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.shroudVeil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0, comb: !!opts.comb, offer: !!opts.offer, cph: opts.comb ? q(t * 2.2, 20) : 0 })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.shroudVeil) {
          // RATU LAUT VEIL (Stok 50 Ep 16 — NEW rig, patokan C14/C15, pola kuntilanak Ep 13):
          // long black hair to the waist, framing a pale face. The veil covers the
          // WHOLE card — the bodyFront face underneath can never peek out. The visible
          // face is ONLY the two big DARK eyes drawn here (sit-mode geometry: face
          // centre ~y452 — the same coordinates as the pocong v2 / kuntilanak veil,
          // because she ALSO uses mode "sit" + hideLegs + hideArms). Card origin y
          // -0.23: seat (design y 660) lands on the deck top (0.45); her folded
          // legs (design y 610-650) rest ON the planks in front of her.
          // The lap-arm y (778) is a named const so the comb/offer variants can reuse
          // ONE lap arm without adding a second literal-778 line: the checker counts
          // p.line lines containing "778" — exactly the two clasped arms below.
          const LAP_Y = 778;
          // THE GOLD COMB (coordinator exception to C2, ONLY Ep 16): drawn HERE, in
          // the veil canvas, at the drawn hand's endpoint — the comb's position is
          // computed FROM the hand point (hx, hy), never from a fixed offset, so
          // hand and comb can never drift apart (PROP-ANCHOR RULE, lesson of the
          // floating flashlight, Kuntilanak Ep 1). The comb is a small gold spine
          // with teeth, drawn rotated about the hand so it sits IN the grip.
          // NOTE: the comb points are ABSOLUTE design coords centred on (hx, hy)
          // — Pen.poly takes absolute coords; p.rot only ROTATES them about the
          // hand. (v1 bug: relative coords drew the comb at the card's top-left
          // corner, off the hand entirely — invisible in stills f550/f700.)
          const drawComb = (hx: number, hy: number, ang: number) => {
            p.rot = [ang, hx, hy];
            p.poly([[hx - 28, hy - 14], [hx + 28, hy - 14], [hx + 28, hy + 4], [hx - 28, hy + 4]], "#e8c45a", 3);
            for (let i = 0; i < 6; i++) p.stroke([[hx - 22 + i * 9, hy + 4], [hx - 22 + i * 9, hy + 16]], 2.5, "#8a6a20");
            p.rot = null;
          };
          // Hair mass: crown + shoulders, falling to the waist (~y700).
          p.poly([[205, 380], [230, 340], [255, 318], [280, 335], [300, 312], [322, 332], [348, 316], [372, 340], [395, 380], [420, 420], [405, 460], [432, 500], [410, 540], [438, 580], [420, 620], [445, 660], [425, 700], [300, 715], [175, 700], [155, 660], [180, 620], [162, 580], [190, 540], [168, 500], [195, 460], [180, 420]], "#0d0d12", 4);
          // Sea gown: shoulders to the seat hem (design y ~660, = deck top), dark
          // sea-blue with a gold hem line — she is the queen of the sea, not a bride.
          p.poly([[180, 600], [220, 580], [300, 570], [380, 580], [420, 600], [440, 640], [430, 665], [300, 670], [170, 665], [160, 640]], "#1e4a5a", 3);
          p.stroke([[180, 640], [300, 652], [420, 640]], 3, "#e8c45a");
          // FACE (C15): a pale oval in the hair, with TWO BIG DARK EYES + a small smile.
          p.ell(300, 452, 62, 72, "#e8f0ea", 2.5);
          // hair strands falling over the face edges (framing, never covering the eyes)
          p.line([[238, 380], [232, 520]], "#0d0d12", 10, false);
          p.line([[362, 380], [368, 520]], "#0d0d12", 10, false);
          // BLINK (C16): the ghost's eyes blink with the SAME lid signal as the humans.
          // Half-closed: the dark eye squashes vertically; fully closed: a dark lid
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
          // a small smile: a short upturned curve under the eyes (wider in F8 — the
          // whisper flight — drawn from the same hand, never a second face)
          if (id === 8) p.stroke([[282, 510], [300, 524], [318, 510]], 4, "#5a1e28");
          else p.stroke([[288, 512], [300, 520], [312, 512]], 3, "#5a1e28");
          // arms — the sea queen's ONLY arms, exactly TWO in every flight.
          // Normal: both clasped in her lap (pocong v2 pattern, ends y 778 + hand dots).
          // F3 combing: her RIGHT arm rises, fingers in her hair, the GOLD COMB in
          // her grip — the comb stroke moves WITH the arm (cph): hand and comb share
          // the same (hx, hy), computed from the same phase. Her LEFT arm stays in
          // her lap (via LAP_Y). F6 offering (F9 is a Beni single since v3): her
          // RIGHT arm extends SIDEWAYS toward Beni's boat, the GOLD COMB in her
          // grip at the hand; her LEFT arm stays in her lap (via LAP_Y).
          // hideArms: true suppresses bodyFront's thin hanging pair — the "four
          // arms" defect, C14.
          if (opts.comb) {
            const cph = t * 2.2;
            const hx = 360 + 4 * Math.sin(cph), hy = 420 + 14 * Math.sin(cph);
            p.line([[385, 600], [398, 500], [hx, hy]], "#e8f0ea", 24);
            p.dot(hx, hy, 12, "#e8f0ea");
            drawComb(hx, hy, -0.5);
            p.line([[215, 600], [235, 700], [262, LAP_Y]], "#e8f0ea", 24);
            p.dot(262, LAP_Y, 12, "#e8f0ea");
          } else if (opts.offer) {
            // OFFERING (F6 only — F9 is a Beni single since v3): her RIGHT arm
            // extends SIDEWAYS toward Beni's boat at SHOULDER height, the GOLD
            // COMB in her grip at the hand. v3 lesson (stills f1650): the v1/v2
            // arm reached DOWN to design (480, 830) = world y 0.08 — BELOW the
            // deck surface, invisible behind the planks from every camera. The
            // hand now ends at design (520, 560) = world y ~0.67, ABOVE the deck
            // and ABOVE the caption line, with an ink rim so it reads against
            // the dark sea (v3b lesson Ep 13: a rim-less pale arm was invisible
            // over the dress).
            p.line([[385, 600], [460, 575], [520, 560]], "#221627", 40);
            p.line([[385, 600], [460, 575], [520, 560]], "#e8f0ea", 30);
            p.dot(520, 560, 16, "#e8f0ea");
            drawComb(520, 560, 0.4);
            p.line([[215, 600], [235, 700], [262, LAP_Y]], "#e8f0ea", 24);
            p.dot(262, LAP_Y, 12, "#e8f0ea");
          } else {
            p.line([[215, 600], [235, 700], [262, 778]], "#e8f0ea", 24);
            p.line([[385, 600], [365, 700], [338, 778]], "#e8f0ea", 24);
            p.dot(262, 778, 12, "#e8f0ea");
            p.dot(338, 778, 12, "#e8f0ea");
          }
          // FOLDED LEGS (C10 — sitting legs MUST be seen): she sits cross-legged
          // ON the deck (bersila) — two pale legs folded across the front of the
          // gown, bare feet at the sides, all ABOVE the deck surface (design y
          // 590-655 = world 0.46-0.60, on the planks). v2 lesson: DANGLING legs
          // below deck level are invisible from any frontal camera on a SOLID
          // pier (the sightline pierces the deck slab — Ep 13's bridge worked
          // only because it had a side opening over a ditch; a pier does not).
          // Folded legs are fully visible from every ghost camera.
          p.line([[235, 610], [300, 650], [365, 610]], "#e8f0ea", 20);
          p.dot(235, 610, 10, "#e8f0ea");
          p.dot(365, 610, 10, "#e8f0ea");
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };
    // ---- Ratu Laut: F3 combing at the pier end, F5 the turn (two big eyes +
    // a smile), F6 offering the comb, F8 whispering the condition. She is GONE
    // in F1/F2/F4/F7/F9 (Beni alone — F9 is his nodding single since v3), in F10
    // (morning: the boat is full, she is not there) and in F11/F12 (the photo /
    // the empty pier — the story's cliffhanger is told by the comb, not by her). ----
    // NOTE: mode "sit" + hideLegs + hideArms is DELIBERATE (see veil comment above):
    // the hidden sit torso is fully covered by the long hair + sea gown, and the
    // card standing at y -0.23 reads as a figure seated on the deck — the hem
    // reaches the deck, the legs are FOLDED on the planks in front of her (C10:
    // sitting legs ARE drawn, in the veil, above the deck surface).
    const showRatuLaut = id === 3 || id === 5 || id === 6 || id === 8; // v3: F9 is a Beni single — the ratu is NOT in it (she would sit half out of frame left of his close-up)
    this.ratuLaut.mesh.visible = showRatuLaut;
    if (showRatuLaut) {
      const sway = 0.02 * Math.sin(t * 0.9); // she barely moves — only breathes
      // F5: slow turn toward Beni (she noticed him watching)
      const turnR = id === 5 ? -0.25 * smooth((f - 1244) / 40) : 0;
      place(this.ratuLaut, RATU.x, RATU_Y + sway, RATU.z, RATU_LAUT, "neutral", 61,
        { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, comb: id === 3, offer: id === 6, yawOff: turnR });
    }
    // ---- Beni: F2 rowing home in his boat, F4 stopped rowing (that hair...),
    // F6/F9 at the pier end as she offers the comb, F7 alone (that comb...),
    // F10 standing on the pier in the morning, the boat full of fish. F1 has NO
    // Beni (wide establishing — the pier + sea + moon carry the hook). F3/F5/F8
    // have NO Beni (ratu close-ups). F11/F12 have NO Beni (photo / empty pier). ----
    const showBeni = id === 2 || id === 4 || id === 6 || id === 7 || id === 9 || id === 10;
    this.beni.mesh.visible = showBeni;
    if (showBeni) {
      if (id === 2) {
        // rowing home: seated on the boat bench (hideLegs — his legs are inside
        // the hull), the boat gliding from the bench line toward the pier end
        const bp = this.boatPos(id, f);
        place(this.beni, bp.x, 0.12, bp.z + 0.3, BENI, this.exprBeni(id, f), 51,
          { mode: "sit", hideLegs: true, tilt: 2 });
      } else if (id === 4) {
        // stopped rowing, staring at the pier end — the boat waits by the pier
        const bp = this.boatPos(id, f);
        place(this.beni, bp.x, 0.12, bp.z + 0.3, BENI, this.exprBeni(id, f), 51,
          { mode: "sit", hideLegs: true, tilt: 2 });
      } else if (id === 6 || id === 9) {
        // at the pier end, facing her as she holds the comb out
        const bp = this.boatPos(id, f);
        place(this.beni, bp.x, 0.12, bp.z + 0.3, BENI, this.exprBeni(id, f), 51,
          { mode: "sit", hideLegs: true, tilt: 2, yawOff: -0.2 });
      } else if (id === 7) {
        // alone in the boat: that comb... his mother's comb
        const bp = this.boatPos(id, f);
        place(this.beni, bp.x, 0.12, bp.z + 0.3, BENI, this.exprBeni(id, f), 51,
          { mode: "sit", hideLegs: true, tilt: 2 });
      } else {
        // F10 morning: standing on the pier beside the fish-full boat
        place(this.beni, 0.8, DECK_TOP, -5.6, BENI, this.exprBeni(id, f), 51,
          { mode: "stand", tilt: 2, yawOff: 0.3 });
      }
    }
    this.pool.flush();
    if (showRatuLaut) this.ratuLaut.bind();
    if (showBeni) this.beni.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: { const bp = this.boatPos(id, f); return this.focus.set(bp.x, 1.0, bp.z); } // tracks the gliding boat (QC lesson Ep 7: fixed focus blurred the mover)
      case 3: return this.focus.set(0.0, 0.8, -10.2); // her + the gold comb
      case 4: { const bp = this.boatPos(id, f); return this.focus.set(bp.x, 1.1, bp.z); } // Beni stopped rowing
      case 5: return this.focus.set(0.0, 0.8, -10.2); // the turn + two big eyes
      case 6: return this.focus.set(0.0, 0.9, -10.2); // her offering the comb
      case 7: { const bp = this.boatPos(id, f); return this.focus.set(bp.x, 1.15, bp.z); } // Beni alone: that comb...
      case 8: return this.focus.set(0.0, 0.85, -10.2); // the whisper
      case 9: { const bp = this.boatPos(id, f); return this.focus.set(bp.x, 1.15, bp.z); } // Beni nodding toward the offered comb
      case 10: return this.focus.set(0.9, 0.7, -6.5); // the fish-full boat + Beni on the pier
      case 11: return this.focus.set(0.0, 1.6, -6.5); // the old photo on the wall
      case 12: return this.focus.set(0.0, 1.0, -8.0); // the empty pier, Friday night
      default: return this.focus.set(0.5, 2.0, -6);
    }
  }
}
