// The Arwah Guru Perpustakaan world: a school library interior at night —
// wooden bookshelves along the back wall, a reading table with a warm lamp,
// a bench, and two characters: Ratna the librarian and the ghost of an old
// teacher with glasses. One three.js scene, posed per frame from the flow
// timeline (story.ts). Implements FlowWorld: root + update(id, f, cam, scene) -> focus point.
//
// ANTI-DEFECT (lessons from Kuntilanak + POCONG-LOCKS): NO fog cards anywhere (C1);
// NO held props (books sit STATIC on shelves / table / floor, lock C2 — Ratna NEVER
// holds a book, the book NEVER sits in a hand; "Ratna mengembalikan buku ke rak" was
// removed from the script, so the book returns to the shelf by itself); NO beams,
// so no NOINK cone risk at all. Night mood comes from LIGHT (warm reading lamp +
// cool fill), never fog. Book text uses the Ep 15 paper pattern (MeshBasicMaterial,
// high-contrast cream vs dark ink) so it READS in close-ups: spine "absensi",
// first page "buku absensi, tahun 1998", faded old names + "RATNA — LULUS" in
// FRESH ink (bold, dark, sharp — a different hand from the faded names).
// P13: the top shelf is EMPTY (the book is open on the table — never show a book
// on the shelf in this shot). P14: the book is back on the top shelf, shelf LOCKED
// (grille + padlock, static).
import * as THREE from "three";
import { Pen, bodyFront, RATNA, GURU, Expr } from "./toon";
import { lam, V, boxGeo } from "./build";
import { ctex, cloudHD, planksHD } from "./paint";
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

// ---- PERPUSTAKAAN layout (interior, 1 set) ----
// back wall z -7.5; shelf unit x -2.2..2.2, z -7.4..-6.9, height 2.6 (top shelf y ~2.0-2.6);
// reading table (0, -5.5, top y 0.78); bench (0, -4.3, seat y 0.30); floor book (0.5, -6.2);
// guru stands beside the shelf (1.55, -6.55); reading lamp on the table (-0.6, 0.78, -5.5).
const SHELF = { x0: -2.2, x1: 2.2, z0: -7.4, z1: -6.9, top: 2.6, topRowY: 2.0 };
const TABLE = { x: 0, z: -5.5, topY: 0.78 };
const BENCH = { x: -0.7, z: -4.3, seatY: 0.3 }; // bench centre + seat height (seat top 0.34) — shifted left so the floor book (right side) is not hidden behind it in the wide shot
const FLOORBOOK = { x: 1.3, z: -6.0 }; // the book lying on the floor (spine facing the camera)
const GURU_POS = { x: 1.55, z: -6.55 }; // guru stands beside the shelf, facing the camera
const LAMP = { x: -0.6, z: -5.5 }; // reading lamp on the table
const RATNA_X = -0.55; // Ratna's seat on the bench
/** sitting cards (Ajayy 2026-12-10 00:42-00:43: missing legs + clipping): the sit pose
 *  now draws the butt exactly one seat-top-height above the soles, so the mesh origin
 *  (the soles) goes on the GROUND (SIT_Y = 0) and the card sits FORWARD of the seat
 *  front face (SIT_Z = -4.0 > -4.025) — the legs hang IN FRONT of the bench, never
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
/** moon direction (fixed in the world: low behind-left, so the disc is IN the wide shots near the top) */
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
// ---- BOOK TEXT (Ep 15 paper pattern: MeshBasicMaterial, cream #f2ead8 vs dark ink,
// material colour #a8a8a8 so it reads as paper in a dim room, not a glowing card) ----
/** library sign above the main shelf: dark green board, cream "PERPUSTAKAAN" — dresses
 *  the tall back wall so the wide shot is not a dark void above the shelves. */
const signTex = () => ctex("perpusSign", 512, 128, (g) => {
  g.fillStyle = "#1e3a2a"; g.fillRect(0, 0, 512, 128);
  g.strokeStyle = "#e8d9a8"; g.lineWidth = 6; g.strokeRect(6, 6, 500, 116);
  g.fillStyle = "#f2e8c8"; g.font = "bold 52px Georgia, 'Times New Roman', serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("PERPUSTAKAAN", 256, 66);
});
/** wall clock (round face, dark rim) above the sign. */
const clockTex = () => ctex("wallClock", 256, 256, (g) => {
  g.fillStyle = "#f7f1e1"; g.strokeStyle = "#221f2e"; g.lineWidth = 12;
  g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill(); g.stroke();
  g.lineCap = "round";
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; g.lineWidth = 8; g.beginPath(); g.moveTo(128 + 80 * Math.cos(a), 128 + 80 * Math.sin(a)); g.lineTo(128 + 96 * Math.cos(a), 128 + 96 * Math.sin(a)); g.stroke(); }
  g.lineWidth = 12; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 62); g.stroke();
  g.lineWidth = 9; g.beginPath(); g.moveTo(128, 128); g.lineTo(178, 150); g.stroke();
});
const spineTex = () => ctex("spineAbsensi", 512, 64, (g) => {
  g.fillStyle = "#7a5a3c"; g.fillRect(0, 0, 512, 64);
  g.strokeStyle = "rgba(240,220,180,0.7)"; g.lineWidth = 3;
  g.strokeRect(6, 5, 500, 54);
  g.fillStyle = "#2a1c12"; g.font = "bold 34px Georgia, 'Times New Roman', serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("absensi", 256, 34);
});
/** open-book page base: cream paper + age stains (shared by all page textures). */
const pageBase = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#f2ead8"; g.fillRect(0, 0, 512, 640);
  for (let i = 0; i < 40; i++) {
    const x = ((i * 137) % 512), y = ((i * 211) % 640);
    g.fillStyle = "rgba(160,130,80,0.10)";
    g.beginPath(); g.arc(x, y, 6 + (i % 5) * 4, 0, 7); g.fill();
  }
};
/** faded handwritten names (old, pudar): flowing cursive, slanted, low-contrast
 *  grey-brown — clearly a DIFFERENT hand from the fresh "LULUS" (F12). */
const namesList = (g: CanvasRenderingContext2D, names: string[], y0: number) => {
  g.save();
  g.font = "italic 44px cursive"; g.fillStyle = "rgba(90,70,50,0.55)";
  g.textAlign = "center"; g.textBaseline = "middle";
  names.forEach((n, i) => {
    g.save(); g.translate(256, y0 + i * 62); g.rotate(-0.03 + (i % 3) * 0.015);
    g.fillText(n, 0, 0); g.restore();
  });
  g.restore();
};
/** F10 left page: "buku absensi" — big dark serif title. */
const pageFirstLTex = () => ctex("pageFirstL", 512, 640, (g) => {
  pageBase(g);
  g.fillStyle = "#2a1c12"; g.font = "bold 64px Georgia, 'Times New Roman', serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("buku", 256, 270);
  g.fillText("absensi", 256, 350);
  g.strokeStyle = "#2a1c12"; g.lineWidth = 3;
  g.beginPath(); g.moveTo(120, 420); g.lineTo(392, 420); g.stroke();
});
/** F10 right page: "tahun 1998" — big dark serif. */
const pageFirstRTex = () => ctex("pageFirstR", 512, 640, (g) => {
  pageBase(g);
  g.fillStyle = "#2a1c12"; g.font = "bold 58px Georgia, 'Times New Roman', serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("tahun", 256, 270);
  g.font = "bold 92px Georgia, 'Times New Roman', serif";
  g.fillText("1998", 256, 370);
});
/** F11 left page (flip 1): faded old names. */
const pageNamesLTex = () => ctex("pageNamesL", 512, 640, (g) => {
  pageBase(g);
  namesList(g, ["Sutrisno", "Wahyudi", "Slamet", "Bambang", "Sari", "Dewi"], 120);
});
/** F11 left page (flip 2, after the mid-flight page turn): more faded old names. */
const pageNamesL2Tex = () => ctex("pageNamesL2", 512, 640, (g) => {
  pageBase(g);
  namesList(g, ["Agus", "Joko", "Budi", "Rini", "Tono", "Maya"], 120);
});
/** F11/F12 left page: faded names ending with her own name, also faded. */
const pageNamesRTex = () => ctex("pageNamesR", 512, 640, (g) => {
  pageBase(g);
  namesList(g, ["Hartono", "Sugeng", "Lestari", "Purnomo"], 110);
  g.save(); g.translate(256, 420); g.rotate(-0.03);
  g.font = "italic 52px cursive"; g.fillStyle = "rgba(90,70,50,0.55)";
  g.textAlign = "center"; g.fillText("RATNA", 0, 0); g.restore();
});
/** F12 right page: faded names at the top, then her name + "LULUS" in FRESH ink —
 *  bold, dark navy-black, sharp, larger, underlined: a different hand from the
 *  faded names, the word she has never seen before. */
const pageLulusRTex = () => ctex("pageLulusR", 512, 640, (g) => {
  pageBase(g);
  namesList(g, ["Hartono", "Sugeng"], 100);
  g.fillStyle = "#1a1a2e"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "bold 58px Georgia, 'Times New Roman', serif";
  g.fillText("RATNA", 256, 330);
  g.font = "bold 96px Georgia, 'Times New Roman', serif";
  g.fillText("LULUS", 256, 440);
  g.strokeStyle = "#1a1a2e"; g.lineWidth = 5;
  g.beginPath(); g.moveTo(130, 500); g.lineTo(382, 500); g.stroke();
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private guru = new Actor(this.root);
  private ratna = new Actor(this.root);
  private lampBulb: THREE.Mesh; // reading lamp bulb (warm at night, dim in the morning)
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private lampLight: THREE.PointLight;
  private fillLight: THREE.PointLight; // warm room fill; boosted in golden flights (morning sun through an unseen window)
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private lampGlow: THREE.Sprite;
  private benchGroup = new THREE.Group();
  private topShelfBooks = new THREE.Group(); // top-row books EXCEPT the falling one
  private sideTopBooks = new THREE.Group(); // top-row books of the two side shelves (also empty in F13)
  private fallBook = new THREE.Group(); // the book that falls from the top shelf
  private floorBook = new THREE.Group(); // the same book, lying on the floor
  private tableBookClosed = new THREE.Group(); // closed book on the table (F10, before the cut)
  private openBook = new THREE.Group(); // open book on the table (F10 after the cut, F11-F13)
  private pageL: THREE.Mesh; private pageR: THREE.Mesh;
  private pageLMat: THREE.MeshBasicMaterial; private pageRMat: THREE.MeshBasicMaterial;
  private pageFirstL = pageFirstLTex(); private pageFirstR = pageFirstRTex();
  private pageNamesL = pageNamesLTex(); private pageNamesL2 = pageNamesL2Tex();
  private pageNamesR = pageNamesRTex(); private pageLulusR = pageLulusRTex();
  private pageLLast: THREE.Texture | null = null; private pageRLast: THREE.Texture | null = null;
  private grille = new THREE.Group(); // locked-shelf grille + padlock (F14 only)
  private clouds: THREE.Mesh[] = [];
  private fireflies: ReturnType<typeof dust>;
  private focus = new THREE.Vector3();
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor() {
    const R = this.root, L = LIGHTS.night, K = LOOK.night;
    // ---- sky + moon light (kept from base: the moon is the cool fill; the room's
    // back wall blocks the disc itself, the light reads through as cold night fill) ----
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
    // warm reading lamp over the table (night flights; dimmer in the golden morning)
    // INTENSE NIGHT (Ajayy 2026-12-10 00:46): the lamp is the ONE warm point in a cold
    // night — warmer colour (#ff9e3e), stronger light (8), brighter glow.
    this.lampLight = new THREE.PointLight("#ff9e3e", 8, 14, 1.6);
    this.lampLight.position.set(LAMP.x, 1.35, LAMP.z);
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

    // ---- the room: wooden floor + plaster walls + ceiling (interior, 1 set) ----
    const woodM = lam("roomWood", () => ({ map: planksHD(), color: "#b08d63" }));
    const woodDark = lam("roomWoodDark", () => ({ map: planksHD(), color: "#7a5a3c" }));
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12),
      lam("floorWood", () => ({ map: planksHD(), color: "#8a6a45" })));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -2.5); floor.receiveShadow = true;
    R.add(floor);
    const wallMat = lam("roomWall", () => ({ map: plasterTex(), color: "#7a6a52" }));
    const backWall = new THREE.Mesh(boxGeo(V(-4.5, 0, -7.6), V(4.5, 4.0, -7.4)), wallMat);
    backWall.castShadow = true; backWall.receiveShadow = true;
    R.add(backWall);
    for (const sx of [-1, 1]) {
      const side = new THREE.Mesh(boxGeo(V(sx * 4.5 - (sx > 0 ? 0 : 0.1), 0, -7.6), V(sx * 4.5 + (sx > 0 ? 0.1 : 0), 4.0, 3)), wallMat);
      side.castShadow = true; side.receiveShadow = true;
      R.add(side);
    }
    // ceiling slab (dark wood) — castShadow FALSE (it would paint a blue box otherwise;
    // the pre-render checklist requires a `slab.castShadow = false` line in this file)
    const slab = new THREE.Mesh(boxGeo(V(-4.5, 4.0, -7.6), V(4.5, 4.1, 3)), woodDark);
    slab.castShadow = false;
    R.add(slab);
    // library sign + wall clock on the back wall above the shelves (dress the tall wall)
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.45),
      new THREE.MeshBasicMaterial({ map: signTex() }));
    sign.position.set(-0.6, 3.2, -7.38); // left of centre so F2's left-looking camera sees it whole (v1 at x=0 was cut mid-word at the right edge)
    R.add(sign);
    const clock = new THREE.Mesh(new THREE.CircleGeometry(0.28, 24),
      new THREE.MeshBasicMaterial({ map: clockTex() }));
    clock.position.set(-3.4, 3.25, -7.38);
    R.add(clock);
    // warm room fill (dim bounce off the lamp — the floor near the camera would read
    // as a black void otherwise; the lamp stays the ONE bright warm point)
    const fillLight = this.fillLight = new THREE.PointLight("#c8a878", 1.2, 12, 1.6);
    fillLight.position.set(0, 2.5, -3.5);
    R.add(fillLight);

    // ---- the bookshelf: wooden unit on the back wall, 4 rows of books ----
    // Frame: sides + back + top + bottom + 3 middle boards. Books are individual
    // thin boxes (varied heights/colours) so the rows read as real books, not a slab.
    const shelfWood = lam("shelfWood", () => ({ map: planksHD(), color: "#8a6242" }));
    const shelf = new THREE.Group();
    const addBox = (g: THREE.Group, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mat: THREE.Material) => {
      const m = new THREE.Mesh(boxGeo(V(x0, y0, z0), V(x1, y1, z1)), mat);
      m.castShadow = true; m.receiveShadow = true;
      g.add(m);
      return m;
    };
    addBox(shelf, SHELF.x0, 0, SHELF.z0, SHELF.x0 + 0.08, SHELF.top, SHELF.z1, shelfWood); // left side
    addBox(shelf, SHELF.x1 - 0.08, 0, SHELF.z0, SHELF.x1, SHELF.top, SHELF.z1, shelfWood); // right side
    addBox(shelf, SHELF.x0, SHELF.top - 0.08, SHELF.z0, SHELF.x1, SHELF.top, SHELF.z1, shelfWood); // top
    addBox(shelf, SHELF.x0, 0, SHELF.z0, SHELF.x1, 0.08, SHELF.z1, shelfWood); // bottom
    addBox(shelf, SHELF.x0, SHELF.z0, SHELF.z0, SHELF.x1, SHELF.top, SHELF.z0 + 0.04, shelfWood); // back
    for (const y of [0.65, 1.3, 1.95]) addBox(shelf, SHELF.x0 + 0.08, y, SHELF.z0, SHELF.x1 - 0.08, y + 0.05, SHELF.z1, shelfWood);
    R.add(shelf);
    // books on the 3 lower rows (static in every flight)
    const bookCols = ["#7a3a2e", "#3a5a7a", "#5a6a3a", "#8a6a2a", "#6a4a6a", "#2e4a3a", "#a05a2e", "#4a3a5a"];
    let bi = 0;
    const rowBooks = (y0: number, y1: number) => {
      let x = SHELF.x0 + 0.12;
      while (x < SHELF.x1 - 0.2) {
        const w = 0.09 + ((bi * 37) % 5) * 0.01, h = y1 - y0 - 0.04 - ((bi * 53) % 3) * 0.03;
        const col = bookCols[bi % bookCols.length];
        const b = new THREE.Mesh(boxGeo(V(x, y0 + 0.02, SHELF.z0 + 0.08), V(x + w, y0 + 0.02 + h, SHELF.z1 - 0.02)),
          new THREE.MeshLambertMaterial({ color: col }));
        b.castShadow = true; b.receiveShadow = true;
        R.add(b);
        x += w + 0.012; bi++;
      }
    };
    rowBooks(0.08, 0.65); rowBooks(0.7, 1.3); rowBooks(1.35, 1.95);
    // top row books (EXCEPT the falling book's slot at x 0.1..0.3) — hidden in F13
    // (the whole top shelf is empty there) and shown again in F14 (locked, full).
    {
      let x = SHELF.x0 + 0.12;
      while (x < SHELF.x1 - 0.2) {
        if (x > 0.05 && x < 0.32) { x = 0.32; continue; } // the falling book's slot
        const w = 0.09 + ((bi * 37) % 5) * 0.01, h = 0.5 - ((bi * 53) % 3) * 0.03;
        const col = bookCols[bi % bookCols.length];
        const b = new THREE.Mesh(boxGeo(V(x, 2.02, SHELF.z0 + 0.08), V(x + w, 2.02 + h, SHELF.z1 - 0.02)),
          new THREE.MeshLambertMaterial({ color: col }));
        b.castShadow = true; b.receiveShadow = true;
        this.topShelfBooks.add(b);
        x += w + 0.012; bi++;
      }
    }
    R.add(this.topShelfBooks);
    // side shelves (P2: "rak-rak kayu berderet rapi di sepanjang dinding") — two more
    // units flanking the main shelf so the wide shot reads as a library, not one
    // shelf in a dark void. Same 4 rows; their top rows join sideTopBooks (empty in F13).
    for (const [sx0, sx1] of [[-4.3, -2.4], [2.4, 4.3]] as const) {
      addBox(shelf, sx0, 0, SHELF.z0, sx0 + 0.08, SHELF.top, SHELF.z1, shelfWood);
      addBox(shelf, sx1 - 0.08, 0, SHELF.z0, sx1, SHELF.top, SHELF.z1, shelfWood);
      addBox(shelf, sx0, SHELF.top - 0.08, SHELF.z0, sx1, SHELF.top, SHELF.z1, shelfWood);
      addBox(shelf, sx0, 0, SHELF.z0, sx1, 0.08, SHELF.z1, shelfWood);
      addBox(shelf, sx0, SHELF.z0, SHELF.z0, sx1, SHELF.top, SHELF.z0 + 0.04, shelfWood);
      for (const y of [0.65, 1.3, 1.95]) addBox(shelf, sx0 + 0.08, y, SHELF.z0, sx1 - 0.08, y + 0.05, SHELF.z1, shelfWood);
      for (const [y0, y1, top] of [[0.08, 0.65, false], [0.7, 1.3, false], [1.35, 1.95, false], [2.02, 2.52, true]] as const) {
        let x = sx0 + 0.12;
        while (x < sx1 - 0.2) {
          const w = 0.09 + ((bi * 37) % 5) * 0.01, h = (y1 - y0) - 0.04 - ((bi * 53) % 3) * 0.03;
          const col = bookCols[bi % bookCols.length];
          const b = new THREE.Mesh(boxGeo(V(x, y0 + 0.02, SHELF.z0 + 0.08), V(x + w, y0 + 0.02 + h, SHELF.z1 - 0.02)),
            new THREE.MeshLambertMaterial({ color: col }));
          b.castShadow = true; b.receiveShadow = true;
          if (top) this.sideTopBooks.add(b); else R.add(b);
          x += w + 0.012; bi++;
        }
      }
    }
    R.add(this.sideTopBooks);
    // ---- the falling book (standing upright on the top shelf, slot x 0.1..0.3) ----
    // Same brown cover as the floor book — it IS the same book. Animated in update():
    // tilts at "Krek", drops at "Debuk", then hides and the floor book appears.
    {
      const cover = new THREE.Mesh(boxGeo(V(-0.045, 0, -0.14), V(0.045, 0.5, 0.14)),
        new THREE.MeshLambertMaterial({ color: "#a87c50" })); // lighter tan so it reads against the dark slot (v1 #7a5a3c was an unreadable dark spine)
      cover.castShadow = true;
      this.fallBook.add(cover);
      const pages = new THREE.Mesh(boxGeo(V(-0.04, 0.02, -0.13), V(0.04, 0.48, 0.13)),
        new THREE.MeshLambertMaterial({ color: "#f2ead8" }));
      this.fallBook.add(pages);
    }
    this.fallBook.position.set(0.2, 2.02, -7.06); // front face flush with the neighbouring spines (-6.92); v1 at -7.12 sat recessed in shadow
    R.add(this.fallBook);
    // ---- the locked-shelf grille + padlock (F14 only): vertical bars across the
    // top row + a gold padlock at the centre — the books stay visible between bars. ----
    {
      const barMat = new THREE.MeshLambertMaterial({ color: "#2a2a2e" });
      for (let i = 0; i < 7; i++) {
        const bx = SHELF.x0 + 0.3 + i * 0.62;
        const bar = new THREE.Mesh(boxGeo(V(bx - 0.015, 2.0, -6.86), V(bx + 0.015, 2.6, -6.84)), barMat);
        this.grille.add(bar);
      }
      const railMat = new THREE.MeshLambertMaterial({ color: "#3a3a3e" });
      for (const ry of [2.0, 2.58]) {
        const rail = new THREE.Mesh(boxGeo(V(SHELF.x0 + 0.1, ry, -6.86), V(SHELF.x1 - 0.1, ry + 0.04, -6.84)), railMat);
        this.grille.add(rail);
      }
      const lockBody = new THREE.Mesh(boxGeo(V(-0.06, -0.07, -0.02), V(0.06, 0.07, 0.02)),
        new THREE.MeshLambertMaterial({ color: "#d9a521" }));
      lockBody.position.set(0.2, 2.3, -6.82);
      this.grille.add(lockBody);
      const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 8, 12, Math.PI),
        new THREE.MeshLambertMaterial({ color: "#8a8a8a" }));
      shackle.position.set(0.2, 2.37, -6.82);
      this.grille.add(shackle);
    }
    R.add(this.grille);

    // ---- the reading table (top y 0.78) + bench (seat y 0.30) ----
    const tableWood = lam("tableWood", () => ({ map: planksHD(), color: "#c09a6a" }));
    const table = new THREE.Group();
    addBox(table, TABLE.x - 0.9, TABLE.topY - 0.04, TABLE.z - 0.4, TABLE.x + 0.9, TABLE.topY, TABLE.z + 0.4, tableWood);
    for (const [lx, lz] of [[-0.8, -0.3], [0.8, -0.3], [-0.8, 0.3], [0.8, 0.3]] as const) {
      addBox(table, TABLE.x + lx - 0.04, 0, TABLE.z + lz - 0.04, TABLE.x + lx + 0.04, TABLE.topY - 0.04, TABLE.z + lz + 0.04, woodDark);
    }
    R.add(table);
    // reading lamp on the table: base + stem + shade cone + warm bulb + glow sprite
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.04, 12), new THREE.MeshLambertMaterial({ color: "#2a2a2e" }));
    lampBase.position.set(LAMP.x, TABLE.topY + 0.02, LAMP.z);
    R.add(lampBase);
    const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.35, 8), new THREE.MeshLambertMaterial({ color: "#2a2a2e" }));
    lampStem.position.set(LAMP.x, TABLE.topY + 0.2, LAMP.z);
    R.add(lampStem);
    const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.16, 12, 1, true), new THREE.MeshLambertMaterial({ color: "#3a5a3a", side: THREE.DoubleSide }));
    lampShade.position.set(LAMP.x, TABLE.topY + 0.42, LAMP.z);
    R.add(lampShade);
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.45, 0.45) }));
    this.lampBulb = lampBulb;
    lampBulb.position.set(LAMP.x, TABLE.topY + 0.36, LAMP.z);
    R.add(lampBulb);
    this.lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.05, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.9 }));
    this.lampGlow.position.set(LAMP.x, TABLE.topY + 0.38, LAMP.z); this.lampGlow.scale.setScalar(1.6); this.lampGlow.layers.set(NOINK);
    R.add(this.lampGlow);
    // ---- the floor book: the SAME book, lying flat on the floor, spine facing camera ----
    // Cover + pages block + spine plane with "absensi" (Ep 15 paper pattern).
    {
      const cover = new THREE.Mesh(boxGeo(V(-0.275, 0, -0.2), V(0.275, 0.06, 0.2)),
        new THREE.MeshLambertMaterial({ color: "#7a5a3c" }));
      cover.castShadow = true; cover.receiveShadow = true;
      this.floorBook.add(cover);
      const pages = new THREE.Mesh(boxGeo(V(-0.26, 0.01, -0.19), V(0.26, 0.05, 0.19)),
        new THREE.MeshLambertMaterial({ color: "#f2ead8" }));
      this.floorBook.add(pages);
      const spine = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.06),
        new THREE.MeshBasicMaterial({ map: spineTex(), color: "#a8a8a8" }));
      spine.position.set(0, 0.03, 0.205);
      this.floorBook.add(spine);
    }
    this.floorBook.position.set(FLOORBOOK.x, 0.005, FLOORBOOK.z);
    this.floorBook.rotation.y = 0.15;
    R.add(this.floorBook);
    // ---- closed book on the table (F10, before the cut to the open book) ----
    {
      const cover = new THREE.Mesh(boxGeo(V(-0.225, 0, -0.17), V(0.225, 0.06, 0.17)),
        new THREE.MeshLambertMaterial({ color: "#7a5a3c" }));
      cover.castShadow = true;
      this.tableBookClosed.add(cover);
      const spine = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.06),
        new THREE.MeshBasicMaterial({ map: spineTex(), color: "#a8a8a8" }));
      spine.position.set(0, 0.03, 0.175);
      this.tableBookClosed.add(spine);
    }
    this.tableBookClosed.position.set(0, TABLE.topY, TABLE.z);
    R.add(this.tableBookClosed);
    // ---- open book on the table (F10 after the cut, F11-F13): two page planes,
    // slightly tilted toward each other like a real open book. Textures swap per flight. ----
    this.pageLMat = new THREE.MeshBasicMaterial({ map: this.pageFirstL, color: "#a8a8a8" });
    this.pageRMat = new THREE.MeshBasicMaterial({ map: this.pageFirstR, color: "#a8a8a8" });
    this.pageL = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.44), this.pageLMat);
    this.pageR = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.44), this.pageRMat);
    this.pageL.rotation.set(-Math.PI / 2, 0, 0.07);
    this.pageR.rotation.set(-Math.PI / 2, 0, -0.07);
    this.pageL.position.set(-0.165, TABLE.topY + 0.012, TABLE.z);
    this.pageR.position.set(0.165, TABLE.topY + 0.012, TABLE.z);
    this.openBook.add(this.pageL, this.pageR);
    R.add(this.openBook);

    // ---- the bench (seat y 0.30) — bare, no prop on it ----
    const benchWood = lam("benchWood", () => ({ map: planksHD(), color: "#c09a6a" }));
    const benchLegM = lam("benchLeg", () => ({ map: planksHD(), color: "#8a6242" }));
    const seat = new THREE.Mesh(boxGeo(V(BENCH.x - 1.5, BENCH.seatY - 0.04, BENCH.z - 0.275), V(BENCH.x + 1.5, BENCH.seatY + 0.04, BENCH.z + 0.275)), benchWood);
    seat.castShadow = true; seat.receiveShadow = true;
    this.benchGroup.add(seat);
    for (const [lx, lz] of [[BENCH.x - 1.3, -4.5], [BENCH.x + 1.3, -4.5], [BENCH.x - 1.3, -4.1], [BENCH.x + 1.3, -4.1]] as const) {
      const leg = new THREE.Mesh(boxGeo(V(lx - 0.045, 0, lz - 0.045), V(lx + 0.045, BENCH.seatY, lz + 0.045)), benchLegM);
      leg.castShadow = true;
      this.benchGroup.add(leg);
    }
    R.add(this.benchGroup);

    // ---- dust motes drifting in the lamplight (warm, subtle — the room's only
    // moving air; also keeps the golden outro from freezing) ----
    this.fireflies = dust(40, [8, 3, 10], "#e8d9a8", 4);
    this.fireflies.pts.position.set(0, 2, -5);
    R.add(this.fireflies.pts);
  }

  /** Ratna expressions per flight + frame (reactions land on the word) */
  private exprRatna(id: number, f: number): Expr {
    switch (id) {
      case 2: return "neutral"; // working late, arranging books
      case 3: return "shock"; // a book falls by itself. Debuk.
      case 4: return "neutral"; // morning: the book on the floor, the shelf full again
      case 5: return "neutral"; // waiting, staring at the top shelf
      case 6: return "shock"; // Krek — the shelf creaks, the book leans, then falls
      case 7: return "shock"; // an old teacher stands beside the shelf
      case 8: return f < 1400 ? "shock" : "neutral"; // watching him point at the book
      case 9: return "nervous"; // approaching slowly — the spine reads: absensi
      case 10: return "neutral"; // opening the book on the reading table
      case 11: return f < 2100 ? "neutral" : "shock"; // page after page... then her own name
      case 12: return "shock"; // LULUS — in fresh ink
      case 13: return "shock"; // the teacher is gone; the top shelf is empty
      case 14: return "relief"; // morning: the book is back, on the locked shelf
      default: return "neutral";
    }
  }

  /** Guru expressions: always "neutral" — two big soft eyes (C15), no mouth emphasis.
   *  His emotion is read from his STILLNESS + his pointing arms, not his face. */
  private exprGuru(): Expr {
    return "neutral";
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
    // reading lamp: on at night (the ONE warm point), dimmer in the golden morning.
    // The glow breathes slowly in F14 (outro anti-freeze — pelajaran Ep 16:
    // tableau statis >=30 frame di outro = FAIL qc-final, jadi glow + Ratna HARUS
    // berubah tiap frame sampai akhir video).
    const lampI = light === "golden" ? 3 : 8;
    this.lampLight.intensity = lampI;
    // golden morning: the sun is blocked by the back wall, so the fill becomes
    // the morning sun (v1 golden frames read cold purple — QC stills f650/f750)
    this.fillLight.intensity = light === "golden" ? 5 : 1.2;
    this.fillLight.color.set(light === "golden" ? "#ffd9a0" : "#c8a878");
    const breathe = id === 14 ? 0.5 + 0.15 * Math.sin(t * 2.2) : light === "golden" ? 0.5 : 0.9;
    this.lampGlow.visible = true;
    (this.lampGlow.material as THREE.SpriteMaterial).opacity = breathe;
    (this.lampBulb.material as THREE.MeshBasicMaterial).color.setRGB(
      light === "golden" ? 1.2 : 2.9, light === "golden" ? 0.7 : 1.45, light === "golden" ? 0.3 : 0.45);
    // ---- the falling book: tilt at "Krek", drop at "Debuk", then the floor book ----
    // F3: tilt f445-460, drop f460-472 ("Debuk." s 15.723 -> f472).
    // F6: tilt f1055-1071 ("Krek." s 35.705 -> f1071), lean to f1138, drop f1138-1150 ("Debuk." s 38.326 -> f1150).
    // On the shelf (static) in F1, F2, F4, F5, F14; hidden in F7-F13 (it lies on the floor / table).
    let fallVisible = false, fallX = 0.2, fallY = 2.02, fallZ = -7.06, fallRx = 0;
    if (id === 3) {
      if (f < 445) { fallVisible = true; }
      else if (f < 460) { fallVisible = true; fallRx = -0.45 * smooth((f - 445) / 15); }
      else if (f < 472) {
        fallVisible = true;
        const u = (f - 460) / 12, drop = u * u;
        fallY = 2.02 + (0.05 - 2.02) * drop; fallZ = -7.06 + (-6.0 + 7.06) * u; fallX = 0.2 + 1.1 * u;
        fallRx = -0.45 - 0.95 * u;
      }
    } else if (id === 6) {
      if (f < 1055) { fallVisible = true; }
      else if (f < 1071) { fallVisible = true; fallRx = -0.3 * smooth((f - 1055) / 16); }
      else if (f < 1138) { fallVisible = true; fallRx = -0.3 - 0.3 * smooth((f - 1071) / 67); }
      else if (f < 1150) {
        fallVisible = true;
        const u = (f - 1138) / 12, drop = u * u;
        fallY = 2.02 + (0.05 - 2.02) * drop; fallZ = -7.06 + (-6.0 + 7.06) * u; fallX = 0.2 + 1.1 * u;
        fallRx = -0.6 - 0.8 * u;
      }
    } else if (id === 1 || id === 2 || id === 4 || id === 5 || id === 14) {
      fallVisible = true;
    }
    this.fallBook.visible = fallVisible;
    this.fallBook.position.set(fallX, fallY, fallZ);
    this.fallBook.rotation.x = fallRx;
    // ---- floor book: on the floor in F1 (hook), F3/F6 after the impact, F4, F7, F8, F9.
    // Hidden in F2/F5 (before tonight's fall) and F10-F14 (the book is on the table / shelf).
    this.floorBook.visible = id === 1 || (id === 3 && f >= 472) || id === 4 || (id === 6 && f >= 1150) || id === 7 || id === 8 || id === 9;
    // ---- top shelf books: full except F13 (the whole top shelf is EMPTY — the book
    // is open on the table, so NO book may appear on the shelf in this shot). ----
    this.topShelfBooks.visible = id !== 13;
    this.sideTopBooks.visible = id !== 13;
    // ---- locked grille + padlock: F14 only (the shelf is locked in the morning). ----
    this.grille.visible = id === 14;
    // ---- books on the table: closed (F10 before the cut at f1730), then open
    // (F10 after the cut, F11, F12, F13). Page textures swap per flight; F11 flips
    // to a second names page mid-flight (f2070). ----
    this.tableBookClosed.visible = id === 10 && f < 1730;
    this.openBook.visible = (id === 10 && f >= 1730) || id === 11 || id === 12 || id === 13;
    let pageLTex: THREE.Texture = this.pageFirstL, pageRTex: THREE.Texture = this.pageFirstR;
    if (id === 11) {
      pageLTex = f < 2070 ? this.pageNamesL : this.pageNamesL2;
      pageRTex = this.pageNamesR;
    } else if (id === 12 || id === 13) {
      pageLTex = this.pageNamesL;
      pageRTex = this.pageLulusR;
    }
    if (this.pageLLast !== pageLTex) {
      this.pageLMat.map = pageLTex; this.pageLMat.needsUpdate = true; this.pageLLast = pageLTex;
    }
    if (this.pageRLast !== pageRTex) {
      this.pageRMat.map = pageRTex; this.pageRMat.needsUpdate = true; this.pageRLast = pageRTex;
    }
    // ---- dust motes ----
    this.fireflies.update(t, 1920);
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof RATNA, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; veil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number; point?: number } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const tag = outfit === GURU ? "gur" : "rat";
      const key = `F|${tag}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.veil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0, point: q(opts.point ?? 0, 20) })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.veil) {
          // GURU VEIL — glasses + the guru's ONLY arms (hideArms: true suppresses
          // bodyFront's thin hanging pair, which would be a SECOND pair, i.e. four
          // arms in total — Ajayy 2026-12-10 02:05, lock C14). The FACE (two big
          // soft eyes, bigEyes: true) comes from bodyFront itself — the glasses are
          // drawn ON TOP of it here: two rings around the eyes (eye centres ~(277,452)
          // and ~(323,452) in design space, big-eye oval 12.5u x 14u) + bridge +
          // temple arms. The eyes stay visible through the rings (outline only),
          // so the face reads as a bespectacled old teacher, not a mask.
          // BLINK (C16): the eyes blink with the SAME lid signal as the humans —
          // the glasses never move, the eyes behind them do.
          p.ell(277, 452, 30, 32, null, 4);
          p.ell(323, 452, 30, 32, null, 4);
          p.stroke([[307, 452], [293, 452]], 4, "#2a2018");
          p.stroke([[247, 450], [226, 444]], 4, "#2a2018");
          p.stroke([[353, 450], [374, 444]], 4, "#2a2018");
          // arms resting on the lap (in front of the torso) — the guru's ONLY arms.
          // Drawn THICK (24u) with clear hand dots, so they read as arms, not sticks
          // — upper arm + forearm + hand, both on the lap.
          // POINTING (F8, pola Ep 18): `point` 0 -> 1 -> 2 raises the arms in two
          // stages — 0 = folded in lap, 1 = both raised to the chest, 2 = both
          // extended pointing down-right at the book on the floor. The SAME two arm
          // lines, endpoints lerped by `point`. Literal y778 stays in each line as
          // the lap branch (pre-render-check arm-count pattern, Ep 17/18).
          // The arms are drawn ON the same card, so they follow the body transform
          // (parent/anchor rule, C2) — never floating arms.
          const pt = opts.point ?? 0;
          const lp3 = (a: number, b: number, c: number) => pt <= 1 ? a + (b - a) * pt : b + (c - b) * (pt - 1);
          p.line([[224, 610], [lp3(222, 235, 250), lp3(700, 655, 680)], [lp3(252, 280, 330), lp3(778, 640, 700)]], "#efe9da", 24);
          p.line([[376, 610], [lp3(378, 365, 420), lp3(700, 655, 660)], [lp3(348, 320, 470), lp3(778, 640, 680)]], "#efe9da", 24);
          p.dot(lp3(252, 280, 330), lp3(778, 640, 700), 12, "#efe9da");
          p.dot(lp3(348, 320, 470), lp3(778, 640, 680), 12, "#efe9da");
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };
    // ---- Ratna: F2/F3 standing at the shelf, F4 standing by the floor book,
    // F5-F8 sitting on the bench (waiting, then shocked by the guru), F9-F13
    // standing at the table (approaching, reading), F14 standing by the shelf (relief).
    // F1: no Ratna (wide hook — the room + the fallen book tell the story).
    // F10-F12: no Ratna either — she stands at (0,-4.9) BETWEEN the camera and
    // the table, so she fills the frame and hides the open book entirely (QC
    // stills f1720/f1800: Ratna 90% of frame, book invisible). The pages ARE the
    // shot in these flights; she is "reading" just out of frame, and returns in F13.
    // F13: no Ratna either — the 9:16 frame is too narrow to put her beside the
    // shelf without her face landing in the caption band (QC still f2500: the
    // caption "Sosok guru itu" covered her eyes). The EMPTY top shelf IS the shot.
    const showRatna = id !== 1 && id !== 10 && id !== 11 && id !== 12 && id !== 13;
    this.ratna.mesh.visible = showRatna;
    if (showRatna) {
      const sway = 0.02 * Math.sin(t * 1.1); // breathing sway (also keeps the outro alive)
      if (id === 2 || id === 3) {
        // standing at the shelf, arranging books (F2) / watching the fall (F3, shock)
        place(this.ratna, -0.9, sway * 0.5, -6.5, RATNA, this.exprRatna(id, f), 71, { mode: "stand" });
      } else if (id === 4) {
        // morning: standing IN FRONT of the table by the floor book, looking down
        // at it (v2: at (-0.6,-5.0) she was 1.9 m from the book and fell on the
        // frame edge in both camera framings — now she stands next to the book)
        place(this.ratna, 0.5, sway * 0.5, -4.7, RATNA, this.exprRatna(id, f), 71, { mode: "stand", tilt: 6 });
      } else if (id === 5 || id === 6 || id === 7 || id === 8) {
        // sitting on the bench; F7/F8 turns toward the guru at the right (yawOff 0.2)
        const turnR = id === 7 || id === 8 ? 0.2 : 0;
        place(this.ratna, RATNA_X, SIT_Y, SIT_Z, RATNA, this.exprRatna(id, f), 71,
          { mode: "sit", yawOff: turnR });
      } else if (id === 9) {
        // approaches the book slowly, leaning in (tilt 8, like Ep 9 crouch-read)
        place(this.ratna, 0.6, sway * 0.5, -5.4, RATNA, this.exprRatna(id, f), 71,
          { mode: "stand", tilt: 8 });
      } else if (id === 10 || id === 11 || id === 12) {
        // standing at the table, reading the open book
        place(this.ratna, 0, sway * 0.5, -4.9, RATNA, this.exprRatna(id, f), 71,
          { mode: "stand", tilt: 8 });
      } else if (id === 13) {
        // turns toward the shelf — the teacher is gone, the top shelf is empty
        place(this.ratna, 0, sway * 0.5, -4.9, RATNA, this.exprRatna(id, f), 71,
          { mode: "stand", yawOff: 0.25 });
      } else {
        // F14 morning: standing by the locked shelf, relief — the book is back
        place(this.ratna, 1.9, sway, -5.6, RATNA, this.exprRatna(id, f), 71, { mode: "stand" });
      }
    }
    // ---- Guru: F7 stands beside the shelf (close-up, facing the camera — C15),
    // F8 raises BOTH arms and points at the book on the floor. Gone in F13. ----
    const showGuru = id === 7 || id === 8;
    this.guru.mesh.visible = showGuru;
    if (showGuru) {
      const sway = 0.03 * Math.sin(t * 1.1); // the old teacher hovers gently
      const point = id === 8 ? clamp01((f - 1370) / 45) + clamp01((f - 1419) / 24) : 0;
      place(this.guru, GURU_POS.x, sway, GURU_POS.z, GURU, this.exprGuru(), 81,
        { mode: "stand", veil: true, hideArms: true, point });
    }
    this.pool.flush();
    if (showGuru) this.guru.bind();
    if (showRatna) this.ratna.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: return this.focus.set(-0.6, 1.4, -6.8);
      case 3: return this.focus.set(0.2, 2.2, -7.1);
      case 4: return this.focus.set(1.0, 0.5, -5.5);
      case 5: return this.focus.set(-0.3, 1.1, -4.2);
      case 6: return this.focus.set(0.1, 2.25, -7.1);
      case 7: return this.focus.set(1.55, 1.45, -6.55);
      case 8: return this.focus.set(1.4, 0.9, -6.2);
      case 9: return this.focus.set(1.3, 0.35, -6.0);
      case 10: return this.focus.set(0, 0.85, -5.5);
      case 11: return this.focus.set(0, 0.85, -5.5);
      case 12: return this.focus.set(0, 0.82, -5.5);
      case 13: return this.focus.set(0, 1.9, -7.1);
      case 14: return this.focus.set(0, 1.8, -7.1);
      default: return this.focus.set(0, 1.5, -7);
    }
  }
}
