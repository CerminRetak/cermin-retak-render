// The "Jangan Buka Payung di Dalam Rumah" world: the small lobby of a losmen
// (penginapan) — meja resepsionis with a warm yellow desk lamp + buku tamu,
// PAPAN KUNCI kamar on the back wall (payoff F13: gantungan kunci kamar tujuh
// kosong), jam dinding, pintu masuk kaca, sofa tunggu, ubin lantai. One
// three.js scene, posed per frame from the flow timeline (story.ts).
//
// ANTI-DEFECT: NO fog cards anywhere (C1 TANPA kabut); NO held props at all
// (C2 — TANPA pengecualian Ep 28: the black umbrella is STATIC, open on the
// lobby floor or closed leaning by the door, never in anyone's hand; the
// arwah stands UNDER it); NO beams/flashlights. Night mood comes from LIGHT
// (warm desk lamp), never fog. Arwah rig = veil pola kuntilanak/pocong (wet
// black hair stuck to her cheeks, pale face, two big calm dark eyes (C15) +
// exactly 2 thick arms (C14, hideArms)); Yuni is a new rig (resepsionis).
import * as THREE from "three";
import { bodyFront, YUNI, ARWAH, Expr } from "./toon";
import { lam, V, boxGeo } from "./build";
import { ctex, cloudHD, planksHD } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor } from "./dcast";
import { FPS, lightForFlight, smooth, blinkForFlight, BlinkProfile } from "./story";

type V3 = [number, number, number];
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const q = (v: number, n = 120) => Math.round(v * n) / n;

/** blink 0..1 (C16): close-up = 7-frame blink every ~1.2 s; wide = 4-frame every ~1.7 s.
 *  Deterministic per character (seed phase) — no random, frame-exact splicing preserved. */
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
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

// ---- layout: LOBI losmen, dinding belakang z -5.2, terbuka ke kamera (+z) ----
// Meja resepsionis x -2.35..-1.05, z -4.85..-4.25 (Yuni di belakangnya z -5.0).
// Papan kunci x -1.05..0.05, y 1.35..2.15 di dinding belakang (12 gantungan,
// kunci kamar 7 = indeks 6). Jam dinding x 0.75 y 2.25. Pintu masuk kaca
// x 1.5..2.4. Payung terbuka tengah lobi (0.55, -3.55); arwah di bawahnya
// (0.55, -3.65). Payung tertutup bersandar di samping pintu (1.32, -4.9).
const UMB_OPEN = { x: 0.55, z: -3.55 };
const UMB_LEAN = { x: 1.32, z: -4.9 };
const GHOST = { x: 0.34, z: -3.68 };
const SIT_Y = 0; // telapak/hem di tanah (C10)
const SIT_Z = -4.0; // patokan kartu duduk base (arwah berdiri, gaun sampai lantai) // offset dari tongkat payung (x 0.55) supaya tongkat tidak membelah wajah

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
const MOON_DIR = new THREE.Vector3(-0.5, 0.3, -0.8).normalize();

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
/** wallpaper lobi: krem kehijauan pudar + garis vertikal samar (identitas losmen tua). */
const wallpaperTex = () => ctex("lobiWall", 256, 256, (g, r) => {
  g.fillStyle = "#c9cdb4"; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) {
    g.fillStyle = "rgba(110,125,95,0.22)"; g.fillRect(x, 0, 10, 256);
    g.fillStyle = "rgba(255,250,230,0.14)"; g.fillRect(x + 14, 0, 4, 256);
  }
  for (let i = 0; i < 300; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(100,110,80,0.08)" : "rgba(255,250,235,0.08)";
    g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2);
  }
});
/** ubin lobi: checker krem-coklat dengan nat gelap (satu vanishing point ke dinding belakang). */
const tileTex = () => ctex("lobiTile", 256, 256, (g) => {
  for (let ty = 0; ty < 2; ty++) for (let tx = 0; tx < 2; tx++) {
    g.fillStyle = (tx + ty) % 2 ? "#8a7a66" : "#a89880";
    g.fillRect(tx * 128, ty * 128, 128, 128);
  }
  g.strokeStyle = "rgba(45,38,28,0.55)"; g.lineWidth = 4;
  g.strokeRect(0, 0, 256, 256);
  g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke();
});
const rugTex = () => ctex("lobiRug", 256, 256, (g) => {
  g.fillStyle = "#5a2e3a"; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "#381c24"; g.lineWidth = 18; g.strokeRect(9, 9, 238, 238);
  g.strokeStyle = "#c09a6a"; g.lineWidth = 4; g.strokeRect(26, 26, 204, 204);
  g.fillStyle = "rgba(192,154,106,0.3)";
  g.beginPath(); g.arc(128, 128, 34, 0, 7); g.fill();
});
/** papan kunci: kayu gelap + judul KUNCI + nomor 1-12 di bawah tiap gantungan. */
const keyBoardTex = () => ctex("keyBoard", 512, 384, (g) => {
  g.fillStyle = "#4a3423"; g.fillRect(0, 0, 512, 384);
  g.strokeStyle = "#c09a4a"; g.lineWidth = 6; g.strokeRect(8, 8, 496, 368);
  g.fillStyle = "#e8d9b0"; g.font = "bold 34px Georgia, serif"; g.textAlign = "center";
  g.fillText("KUNCI KAMAR", 256, 48);
  g.font = "bold 26px Georgia, serif";
  for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) {
    const n = row * 4 + col + 1;
    g.fillStyle = n === 7 ? "#ffd75e" : "#d8c9a0";
    g.fillText(String(n), 80 + col * 118, 128 + row * 96);
  }
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private arwah = new Actor(this.root);
  private yuni = new Actor(this.root);
  private deskBulb: THREE.Mesh;
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private deskLight: THREE.PointLight; private lobbyLight: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private deskGlow: THREE.Sprite; private lobbyGlow: THREE.Sprite;
  private lobbyBulb: THREE.Mesh;
  private umbrella = new THREE.Group(); // payung hitam STATIS (tidak pernah dipegang)
  private canopy: THREE.Mesh;
  private canopyGroup = new THREE.Group(); // kanopi + rusuk diskala bersama (rusuk ikut menutup)
  private keys: THREE.Group[] = []; // 12 kunci di papan; indeks 6 = kamar tujuh
  private doorGlass: THREE.Mesh;
  private clouds: THREE.Mesh[] = [];
  private focus = new THREE.Vector3();
  private v = new THREE.Vector3();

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
    // lampu meja resepsionis (kuning hangat) + lampu gantung lobi
    this.deskLight = new THREE.PointLight("#ffb45e", 4, 10, 1.6);
    this.deskLight.position.set(-2.05, 1.35, -4.55);
    R.add(this.deskLight);
    this.lobbyLight = new THREE.PointLight("#ffd9a0", 3, 12, 1.6);
    this.lobbyLight.position.set(0.4, 2.35, -3.4);
    R.add(this.lobbyLight);
    const cloudMaps = [0, 1, 2].map((k) => cloudHD(k, K.cloud));
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4, d = 560 + (i % 3) * 70;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cloudMaps[i % 3], color: new THREE.Color(0.85, 0.9, 1.0), transparent: true, depthWrite: false, fog: false, opacity: 0.55 }));
      const w = 120 + (i % 3) * 50;
      m.position.set(Math.cos(a) * d, 190 + (i % 3) * 40, Math.sin(a) * d - 10); m.scale.set(w, w / 2.4, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ================= LOBI (x -3..+3, dinding belakang z -5.2) =================
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 6.4),
      lam("lobiFloor", () => ({ map: tileTex(), color: "#ffffff" })));
    (floor.material as THREE.MeshLambertMaterial).map!.repeat.set(3.2, 3.2);
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -2.4); floor.receiveShadow = true;
    R.add(floor);
    const wallM = lam("lobiWallM", () => ({ map: wallpaperTex(), color: "#ffffff" }));
    const backWall = new THREE.Mesh(boxGeo(V(-3.2, 0, -5.28), V(3.2, 2.95, -5.2)), wallM);
    backWall.receiveShadow = true;
    R.add(backWall);
    const leftWall = new THREE.Mesh(boxGeo(V(-3.28, 0, -5.2), V(-3.2, 2.95, -1.6)),
      lam("lobiWallL", () => ({ map: wallpaperTex(), color: "#dcd8c2" })));
    leftWall.receiveShadow = true;
    R.add(leftWall);
    const rightWall = new THREE.Mesh(boxGeo(V(3.2, 0, -5.2), V(3.28, 2.95, -1.6)),
      lam("lobiWallR", () => ({ map: wallpaperTex(), color: "#dcd8c2" })));
    rightWall.receiveShadow = true;
    R.add(rightWall);
    // karpet tengah lobi (flat, castShadow=false — tidak pernah terbaca kotak melayang)
    const slab = new THREE.Mesh(boxGeo(V(-0.5, 0, -4.45), V(1.6, 0.012, -2.7)), lam("lobiRugM", () => ({ map: rugTex(), color: "#ffffff" })));
    slab.castShadow = false; slab.receiveShadow = true;
    R.add(slab);

    // ---- PAPAN KUNCI kamar (x -1.05..0.05, y 1.35..2.15) + 12 kunci ----
    const board = new THREE.Mesh(boxGeo(V(-1.08, 1.32, -5.2), V(0.08, 2.18, -5.13)),
      lam("keyBoardM", () => ({ map: planksHD(), color: "#5a4030" })));
    R.add(board);
    const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.8),
      new THREE.MeshBasicMaterial({ map: keyBoardTex() }));
    boardFace.position.set(-0.5, 1.75, -5.125);
    R.add(boardFace);
    const keyGold = new THREE.MeshBasicMaterial({ color: "#d9b45e" });
    const keyTag = new THREE.MeshBasicMaterial({ color: "#8c2e3a" });
    for (let i = 0; i < 12; i++) {
      const col = i % 4, row = Math.floor(i / 4);
      const kx = -0.5 + (col - 1.5) * 0.253, ky = 1.75 + (1 - row) * 0.2 + 0.02;
      const kg = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 6, 14), keyGold);
      ring.position.set(0, -0.01, 0);
      const stem = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.07, 0.008), keyGold);
      stem.position.set(0, -0.07, 0);
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.014, 0.008), keyGold);
      tooth.position.set(0.012, -0.1, 0);
      const tag = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.03, 0.006), keyTag);
      tag.position.set(0.035, -0.045, 0.002); tag.rotation.z = 0.4;
      kg.add(ring, stem, tooth, tag);
      kg.position.set(kx, ky, -5.11);
      this.keys.push(kg);
      R.add(kg);
    }

    // ---- jam dinding (jarum tepat jam dua belas — beat F6) ----
    const clockRim = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.04, 24),
      lam("clockRim", () => ({ map: planksHD(), color: "#4a3423" })));
    clockRim.rotation.x = Math.PI / 2; clockRim.position.set(0.75, 2.3, -5.16);
    R.add(clockRim);
    const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.185, 24),
      new THREE.MeshBasicMaterial({ color: "#f2ead2" }));
    clockFace.position.set(0.75, 2.3, -5.135);
    R.add(clockFace);
    const handM = new THREE.MeshBasicMaterial({ color: "#22222a" });
    const handH = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.11, 0.005), handM);
    handH.position.set(0.75, 2.355, -5.13);
    const handMnt = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.16, 0.005), handM);
    handMnt.position.set(0.75, 2.38, -5.13);
    R.add(handH, handMnt);

    // ---- pintu masuk kaca (x 1.5..2.4, y 0..2.2) ----
    const doorFrameM = lam("lobiDoorFrame", () => ({ map: planksHD(), color: "#5a4030" }));
    const dfL = new THREE.Mesh(boxGeo(V(1.46, 0, -5.2), V(1.54, 2.24, -5.12)), doorFrameM);
    const dfR = new THREE.Mesh(boxGeo(V(2.36, 0, -5.2), V(2.44, 2.24, -5.12)), doorFrameM);
    const dfT = new THREE.Mesh(boxGeo(V(1.46, 2.16, -5.2), V(2.44, 2.24, -5.12)), doorFrameM);
    const dfMid = new THREE.Mesh(boxGeo(V(1.91, 0, -5.18), V(1.99, 2.16, -5.14)), doorFrameM);
    const dfRail = new THREE.Mesh(boxGeo(V(1.54, 0.95, -5.18), V(2.36, 1.03, -5.14)), doorFrameM);
    R.add(dfL, dfR, dfT, dfMid, dfRail);
    this.doorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 2.12),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.05, 0.09, 0.2) }));
    this.doorGlass.position.set(1.95, 1.08, -5.19);
    R.add(this.doorGlass);
    const handle = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6),
      new THREE.MeshBasicMaterial({ color: "#d9c27a" }));
    handle.position.set(1.86, 1.0, -5.1);
    R.add(handle);

    // ---- meja resepsionis (x -2.35..-1.05, z -4.85..-4.25) ----
    const deskWood = lam("deskWood", () => ({ map: planksHD(), color: "#6a4a30" }));
    const deskBody = new THREE.Mesh(boxGeo(V(-2.35, 0, -4.85), V(-1.05, 0.92, -4.3)), deskWood);
    deskBody.castShadow = true; deskBody.receiveShadow = true;
    R.add(deskBody);
    const deskTop = new THREE.Mesh(boxGeo(V(-2.42, 0.92, -4.92), V(-0.98, 0.98, -4.22)),
      lam("deskTop", () => ({ map: planksHD(), color: "#8a6242" })));
    deskTop.castShadow = true; deskTop.receiveShadow = true;
    R.add(deskTop);
    // panel depan meja (garis vertikal terang supaya meja terbaca)
    for (let i = 0; i < 4; i++) {
      const stripe = new THREE.Mesh(boxGeo(V(-2.2 + i * 0.32, 0.12, -4.29), V(-2.12 + i * 0.32, 0.8, -4.27)),
        lam("deskStripe", () => ({ map: planksHD(), color: "#a87c50" })));
      R.add(stripe);
    }
    // buku tamu terbuka di atas meja
    const bookM = new THREE.MeshBasicMaterial({ color: "#f5efdc" });
    const bookL = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.32), bookM);
    bookL.rotation.x = -Math.PI / 2; bookL.rotation.z = 0.15; bookL.position.set(-1.52, 0.985, -4.55);
    const bookR = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.32), bookM);
    bookR.rotation.x = -Math.PI / 2; bookR.rotation.z = 0.15; bookR.position.set(-1.28, 0.985, -4.58);
    R.add(bookL, bookR);
    const bookCover = new THREE.Mesh(boxGeo(V(-1.66, 0.975, -4.73), V(-1.14, 0.985, -4.4)),
      new THREE.MeshBasicMaterial({ color: "#5a2e3a" }));
    R.add(bookCover);
    // bel meja
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: "#d9c27a" }));
    bell.position.set(-1.15, 0.98, -4.4);
    R.add(bell);
    // lampu meja kuning hangat (batang + kap + bohlam + glow)
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.03, 0.34, 8),
      new THREE.MeshLambertMaterial({ color: "#2a2a2e" }));
    stem.position.set(-2.05, 1.15, -4.55);
    R.add(stem);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.14, 12),
      new THREE.MeshLambertMaterial({ color: "#7a4a24" }));
    shade.position.set(-2.05, 1.36, -4.55);
    R.add(shade);
    this.deskBulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.6, 0.6) }));
    this.deskBulb.position.set(-2.05, 1.3, -4.55);
    R.add(this.deskBulb);
    this.deskGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.1, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.6 }));
    this.deskGlow.position.set(-2.05, 1.3, -4.55); this.deskGlow.scale.setScalar(0.9); this.deskGlow.layers.set(NOINK);
    R.add(this.deskGlow);

    // ---- lampu gantung lobi ----
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.45, 6), new THREE.MeshLambertMaterial({ color: "#1a1a1a" }));
    cord.position.set(0.4, 2.72, -3.4);
    R.add(cord);
    const lshade = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.15, 12), new THREE.MeshLambertMaterial({ color: "#2e4a3e" }));
    lshade.position.set(0.4, 2.46, -3.4);
    R.add(lshade);
    this.lobbyBulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.9, 0.9) }));
    this.lobbyBulb.position.set(0.4, 2.38, -3.4);
    R.add(this.lobbyBulb);
    this.lobbyGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.25, 0.6), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.5 }));
    this.lobbyGlow.position.set(0.4, 2.38, -3.4); this.lobbyGlow.scale.setScalar(1.2); this.lobbyGlow.layers.set(NOINK);
    R.add(this.lobbyGlow);

    // ---- sofa tunggu kanan + pot tanaman kiri ----
    const sofaM = lam("sofa", () => ({ map: plasterTex(), color: "#2e5a52" }));
    const sofaSeat = new THREE.Mesh(boxGeo(V(1.75, 0.25, -3.35), V(2.65, 0.48, -2.85)), sofaM);
    sofaSeat.castShadow = true; sofaSeat.receiveShadow = true;
    const sofaBack = new THREE.Mesh(boxGeo(V(1.75, 0.48, -3.42), V(2.65, 0.95, -3.28)), sofaM);
    const sofaArmL = new THREE.Mesh(boxGeo(V(1.68, 0.48, -3.4), V(1.8, 0.72, -2.82)), sofaM);
    const sofaArmR = new THREE.Mesh(boxGeo(V(2.6, 0.48, -3.4), V(2.72, 0.72, -2.82)), sofaM);
    R.add(sofaSeat, sofaBack, sofaArmL, sofaArmR);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.32, 10),
      lam("lobiPot", () => ({ map: plasterTex(), color: "#a8442e" })));
    pot.position.set(-2.75, 0.16, -3.3);
    R.add(pot);
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8),
      new THREE.MeshLambertMaterial({ color: "#2e4a24" }));
    bush.position.set(-2.75, 0.55, -3.3); bush.scale.y = 0.85;
    R.add(bush);

    // ---- PAYUNG HITAM (statis — terbuka di lantai / tertutup bersandar) ----
    // Kanopi kerucut 12 segmen flat-shaded + rusuk + tongkat + gagang kait.
    // openAmt 0..1 menginterpolasi skala kanopi (tertutup = ramping memanjang).
    const umbM = new THREE.MeshLambertMaterial({ color: "#17181d", flatShading: true, side: THREE.DoubleSide });
    this.canopy = new THREE.Mesh(new THREE.ConeGeometry(0.88, 0.42, 12, 1, true), umbM);
    this.canopy.position.y = 1.82;
    this.canopy.castShadow = true;
    this.canopyGroup.add(this.canopy);
    const ribM = new THREE.MeshBasicMaterial({ color: "#3a3d46" });
    this.umbrella.add(this.canopyGroup);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 2.02, 8),
      new THREE.MeshLambertMaterial({ color: "#2a2c33" }));
    shaft.position.y = 1.06; // tongkat sampai lantai — payung tidak melayang
    this.umbrella.add(shaft);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.014, 0.16, 6), ribM);
    tip.position.y = 2.1;
    this.umbrella.add(tip);
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 6, 14, Math.PI),
      new THREE.MeshLambertMaterial({ color: "#4a3423" }));
    hook.position.set(0.09, 0.14, 0); hook.rotation.z = Math.PI;
    this.umbrella.add(hook);
    R.add(this.umbrella);
  }

  /** Yuni expressions per flight */
  private exprYuni(id: number, f: number): Expr {
    switch (id) {
      case 2: return "neutral"; // jaga malam rutin
      case 3: return "nervous"; // pagi: payung terbuka lagi, tidak hujan
      case 4: return "neutral"; // menutup + menyandarkan payung
      case 5: return "nervous"; // menunggu malam ketujuh
      case 8: return "shock"; // saling menatap dengan arwah
      case 9: return f < 1980 ? "shock" : "neutral"; // mengerti: tamu kamar tujuh
      case 11: return "neutral"; // berjalan menutup payung
      case 12: return "nervous"; // buku tamu: nama baru
      case 13: return "nervous"; // kunci kamar tujuh hilang
      default: return "neutral";
    }
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, light = lightForFlight(id), L = LIGHTS[light], K = LOOK[light];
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
      this.clouds[i].lookAt(cam.position.x, this.clouds[i].position.y, cam.position.z);
    }
    // ---- lampu: malam menyala, pagi mati; F5 tinggal SATU lampu (meja saja) ----
    const lampOn = light === "night" ? 1 : 0.04;
    const lobbyOn = light === "night" && id !== 5 ? 1 : 0.04;
    this.deskGlow.visible = light === "night";
    (this.deskGlow.material as THREE.SpriteMaterial).opacity = 0.6 * lampOn;
    this.deskLight.intensity = light === "night" ? 4 : 0;
    (this.deskBulb.material as THREE.MeshBasicMaterial).color.setRGB(2.9 * lampOn, 1.6 * lampOn, 0.6 * lampOn);
    this.lobbyGlow.visible = lobbyOn > 0.5;
    (this.lobbyGlow.material as THREE.SpriteMaterial).opacity = 0.5 * lobbyOn;
    this.lobbyLight.intensity = lobbyOn > 0.5 ? 3 : 0;
    (this.lobbyBulb.material as THREE.MeshBasicMaterial).color.setRGB(2.9 * lobbyOn, 1.9 * lobbyOn, 0.9 * lobbyOn);
    // kaca pintu: malam gelap biru, pagi hangat keemasan (di luar tidak hujan)
    (this.doorGlass.material as THREE.MeshBasicMaterial).color.set(
      light === "night" ? new THREE.Color(0.05, 0.09, 0.2) : new THREE.Color(1.0, 0.78, 0.5));
    // ---- papan kunci: kunci kamar tujuh (indeks 6) hilang di F13 ----
    this.keys[6].visible = id !== 13;
    // ---- PAYUNG: keadaan per flight (statis, tidak pernah dipegang) ----
    // openAmt: 1 = terbuka penuh di tengah lobi, 0 = tertutup.
    // lean: 1 = bersandar di samping pintu, 0 = tegak di tengah lobi.
    let openAmt = 1, lean = 0;
    if (id === 2 || id === 4 || id === 12 || id === 13) { openAmt = 0; lean = 1; }
    else if (id === 5) { openAmt = 0; lean = 0; } // tertutup tegak tengah lobi, ditunggu Yuni
    else if (id === 6) openAmt = smooth((f - 1180) / 160); // terbuka sendiri, pelan
    else if (id === 11) openAmt = 1 - smooth((f - 2500) / 110); // Yuni menutupnya
    const ux = UMB_OPEN.x + (UMB_LEAN.x - UMB_OPEN.x) * lean;
    const uz = UMB_OPEN.z + (UMB_LEAN.z - UMB_OPEN.z) * lean;
    this.umbrella.position.set(ux, 0, uz);
    this.umbrella.rotation.z = 0.3 * lean;
    this.umbrella.rotation.x = -0.12 * lean;
    const cs = 0.14 + 0.86 * openAmt;
    this.canopyGroup.scale.set(cs, 1, cs);
    this.canopy.scale.set(1, 1 + 1.5 * (1 - openAmt), 1);
    this.canopy.position.y = 1.82 - 0.32 * (1 - openAmt);
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof YUNI, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; veil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number; smile?: boolean } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const key = `F|${outfit === ARWAH ? "arw" : "yun"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.veil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0, smile: !!opts.smile })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.veil) {
          // ARWAH VEIL (pola kuntilanak Ep 13 / pocong v2 — patokan C14/C15):
          // rambut hitam BASAH menempel di pipi (panel samping ramping + untaian
          // di tepi wajah), gaun pucat abu-biru sampai lantai. Wajah = oval pucat
          // + DUA MATA BESAR GELAP (C15). Lengan HANYA dua yang digambar di sini
          // (hideArms: true menekan pasangan stik bodyFront — cacat "4 lengan", C14).
          const LAP_Y = 778;
          // massa rambut basah: mahkota + bahu, jatuh ke pinggang (~y700), lebih ramping dari kuntilanak
          p.poly([[222, 380], [242, 340], [264, 320], [286, 336], [300, 314], [316, 334], [338, 318], [360, 342], [380, 380], [398, 424], [386, 464], [404, 504], [388, 544], [408, 584], [394, 624], [410, 664], [396, 700], [300, 712], [204, 700], [190, 664], [206, 624], [192, 584], [212, 544], [196, 504], [214, 464], [202, 424]], "#14161c", 4);
          // gaun pucat: bahu ke hem (~y665)
          p.poly([[196, 600], [232, 580], [300, 570], [368, 580], [404, 600], [420, 640], [412, 665], [300, 670], [188, 665], [180, 640]], "#cfd6dd", 3);
          // WAJAH (C15): oval sangat pucat + dua mata besar gelap tenang
          p.ell(300, 452, 60, 72, "#f2ece2", 2.5);
          // untaian rambut basah menempel di pipi (membingkai, tidak menutup mata)
          p.line([[244, 378], [240, 540]], "#14161c", 11, false);
          p.line([[356, 378], [360, 540]], "#14161c", 11, false);
          p.line([[258, 372], [254, 500]], "#14161c", 6, false);
          p.line([[342, 372], [346, 500]], "#14161c", 6, false);
          // BLINK (C16): mata hantu berkedip dengan sinyal lid yang sama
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
          // mulut: senyum tipis (F10/F11) atau garis datar tenang
          if (opts.smile) p.stroke([[286, 510], [300, 520], [314, 510]], 3, "#7a4a4a");
          else p.stroke([[290, 514], [310, 514]], 3, "#7a4a4a");
          // rok gaun panjang sampai lantai (kaki tidak pernah digambar)
          p.poly([[214, 665], [386, 665], [396, 800], [392, 950], [208, 950], [204, 800]], "#cfd6dd", 3);
          // panel rambut basah di samping rok, sampai lantai (ramping, menempel)
          p.poly([[212, 600], [238, 600], [234, 760], [230, 955], [206, 955], [202, 760]], "#14161c", 3);
          p.poly([[362, 600], [388, 600], [398, 760], [394, 955], [370, 955], [366, 760]], "#14161c", 3);
          // lengan: tepat DUA, terkatup di pangkuan (pola pocong v2, ujung y 778 + titik tangan)
          p.line([[222, 600], [240, 700], [262, 778]], "#f2ece2", 24);
          p.line([[378, 600], [360, 700], [338, 778]], "#f2ece2", 24);
          p.dot(262, 778, 12, "#f2ece2");
          p.dot(338, 778, 12, "#f2ece2");
          void LAP_Y;
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };
    // ---- ARWAH: muncul di bawah payung akhir F6, F7-F11 (senyum + hilang di F11) ----
    const showArwah = (id === 6 && f >= 1330) || (id >= 7 && id <= 11);
    this.arwah.mesh.visible = showArwah;
    if (showArwah) {
      const sway = 0.015 * Math.sin(t * 0.8); // nyaris tidak bergerak — hanya bernapas
      let scale = 1;
      if (id === 6) scale = Math.max(0.01, smooth((f - 1330) / 31)); // muncul saat payung terbuka penuh
      if (id === 11 && f >= 2560) scale = Math.max(0.01, 1 - (f - 2560) / 60); // hilang seperti lampu dipadamkan
      if (id === 11 && f >= 2622) this.arwah.mesh.visible = false;
      else {
        // F8: menatap payung di atas kepalanya di tengah flight (tilt naik), lalu Yuni lagi
        const tilt = id === 8 && f >= 1720 && f < 1800 ? -6 : 0;
        place(this.arwah, GHOST.x, SIT_Y + sway, GHOST.z, ARWAH, "neutral", 71,
          { mode: "sit", veil: true, hideLegs: true, hideArms: true, scale, tilt, smile: id === 10 || id === 11 });
      }
    }
    // ---- YUNI: F2-F5, F8-F9, F11-F13 (absen F1 hook, F6 payung, F7 arwah, F10 arwah) ----
    const showYuni = id === 2 || id === 3 || id === 4 || id === 5 || id === 8 || id === 9 || id === 11 || id === 12 || id === 13;
    this.yuni.mesh.visible = showYuni;
    if (showYuni) {
      if (id === 2 || id === 5 || id === 9 || id === 13) {
        // di balik meja resepsionis (badan bawah tertutup meja)
        place(this.yuni, -1.7, 0, -5.0, YUNI, this.exprYuni(id, f), 53,
          { mode: "stand", tilt: 2 });
      } else if (id === 3) {
        // pagi: berdiri di samping payung terbuka, menatapnya
        place(this.yuni, -0.35, 0, -3.9, YUNI, this.exprYuni(id, f), 53,
          { mode: "stand", tilt: 4, yawOff: 0.25 });
      } else if (id === 4) {
        // di samping pintu, baru menyandarkan payung tertutup
        place(this.yuni, 0.85, 0, -4.55, YUNI, this.exprYuni(id, f), 53,
          { mode: "stand", tilt: 3, yawOff: -0.3 });
      } else if (id === 8) {
        // berhadapan dengan arwah dari sisi meja
        place(this.yuni, -0.75, 0, -4.1, YUNI, this.exprYuni(id, f), 53,
          { mode: "stand", tilt: 2, yawOff: 0.35 });
      } else if (id === 11) {
        // berjalan pelan dari meja ke tengah lobi, lalu menutup payung (tanpa menyentuhnya di frame)
        const wu = smooth((f - 2380) / 120);
        const yx = -1.7 + (-0.25 - -1.7) * wu;
        const yz = -4.6 + (-3.55 - -4.6) * wu;
        const walking = f >= 2380 && f < 2500;
        place(this.yuni, yx, 0, yz, YUNI, this.exprYuni(id, f), 53,
          { mode: walking ? "march" : "stand", phase: 2.2 * wu, tilt: walking ? 2 : 5, yawOff: walking ? 0.5 : 0.35 });
      } else {
        // F12 pagi: di meja, menunduk ke buku tamu
        place(this.yuni, -1.55, 0, -5.0, YUNI, this.exprYuni(id, f), 53,
          { mode: "stand", tilt: 9 });
      }
    }
    this.pool.flush();
    if (showArwah && this.arwah.mesh.visible) this.arwah.bind();
    if (showYuni) this.yuni.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 1: return this.focus.set(0.3, 1.35, -4.2); // payung + papan kunci
      case 2: return this.focus.set(-1.7, 1.25, -4.7); // Yuni di meja
      case 3: return this.focus.set(0.4, 1.2, -3.8); // pagi: Yuni + payung
      case 4: return this.focus.set(1.35, 1.1, -4.7); // payung bersandar + Yuni
      case 5: return this.focus.set(-0.7, 1.2, -4.4); // menunggu, satu lampu
      case 6: return this.focus.set(0.55, 1.35, -3.55); // payung terbuka sendiri
      case 7: return this.focus.set(0.55, 1.3, -3.6); // arwah di bawah payung
      case 8: return this.focus.set(0.35, 1.25, -3.7); // saling menatap
      case 9: return this.focus.set(-1.65, 1.3, -4.7); // Yuni mengerti
      case 10: return this.focus.set(0.55, 1.35, -3.6); // arwah close-up
      case 11: return this.focus.set(0.1, 1.2, -3.8); // menutup payung
      case 12: return this.focus.set(-1.3, 1.1, -4.6); // buku tamu pagi
      case 13: return this.focus.set(-1.0, 1.35, -4.9); // Yuni + papan kunci
      default: return this.focus.set(0.3, 1.3, -4.2);
    }
  }
}
