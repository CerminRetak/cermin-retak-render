// The "Jangan Makan di Ambang Pintu" world (Ep 46): jembatan tua di atas
// sungai tengah malam — dek batu/kayu satu vanishing point, garis ambang batu
// melintang, gerobak gorengan (piring gorengan + uang pas STATIS di atasnya,
// tidak pernah dipegang siapa pun, C2), railing jembatan, sungai berkilau di
// belakang, tepi seberang + pohon, bulan. Udin duduk makan di ambang lalu
// duduk benar di samping gerobak (kaki duduk terlihat, C10); sundel penunggu
// jembatan: 2 mata besar TIDAK berkedip (narasi), tepat 2 lengan tergantung
// diam di sisi (veil, hideArms, C14), punggung gaun berlubang besar saat
// berbalik (F12 back view). C1 TANPA kabut, tanpa beam (lampu gerobak = pool
// elips tanah + glow kecil), bayangan kontak menempel (C13), ambient halus
// semua shot incl. outro (kilau sungai bergerak, kunang-kunang, glow lampu
// berdenyut, napas/sway karakter).
import * as THREE from "three";
import { Pen, bodyFront, UDIN, SUNDEL, Expr } from "./toon";
import { lam, V, boxGeo } from "./build";
import { ctex, cloudHD, planksHD, grassHD, stoneHD, roofHD, waterNear, rep } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor } from "./dcast";
import { dust } from "./pbrkit";
import { FPS, lightForFlight, smooth, blinkForFlight, BlinkProfile } from "./story";

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const q = (v: number, n = 120) => Math.round(v * n) / n;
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

// ---- layout jembatan sungai (1 set, malam) ----
const CART = { x: 0.85, z: -4.75, topY: 1.02 }; // gerobak gorengan kanan
const AMBANG_Z = -4.55; // garis ambang batu melintang dek
const RAIL_Z = -6.3; // railing belakang, sungai di belakangnya
const BENCH = { x: -0.35, z: -4.3, seatY: 0.3 }; // batu duduk rendah di ambang
const SIT_Y = 0;
const SIT_Z = BENCH.z + 0.3; // -4.0, kartu di depan tepi batu, kaki terlihat
const LAMP = { x: CART.x - 0.42, y: 1.78, z: CART.z + 0.18 }; // lampu gerobak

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
const signTex = () => ctex("gerobakSign", 512, 160, (g) => {
  g.fillStyle = "#7a3a22"; g.fillRect(0, 0, 512, 160);
  g.strokeStyle = "#f2d492"; g.lineWidth = 8; g.strokeRect(10, 10, 492, 140);
  g.fillStyle = "#ffe9b0"; g.font = "bold 72px Arial"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("GORENGAN", 256, 84);
});
const moneyTex = () => ctex("uangBasah", 256, 128, (g, r) => {
  g.fillStyle = "#7fae7a"; g.fillRect(0, 0, 256, 128);
  g.strokeStyle = "#3f6a3c"; g.lineWidth = 6; g.strokeRect(8, 8, 240, 112);
  g.fillStyle = "#2f522c"; g.font = "bold 44px Arial"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("5000", 128, 66);
  g.fillStyle = "rgba(190,220,240,0.55)";
  for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(r() * 256, r() * 128, 2 + r() * 5, 0, 7); g.fill(); }
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private sundel = new Actor(this.root);
  private udin = new Actor(this.root);
  private lampBulb: THREE.Mesh;
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private lampLight: THREE.PointLight;
  private fillLight: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private lampGlow: THREE.Sprite;
  private gorengan: THREE.Mesh[] = [];
  private money: THREE.Mesh;
  private riverMat: THREE.MeshLambertMaterial;
  private sparkles: THREE.Mesh[] = [];
  private clouds: THREE.Mesh[] = [];
  private fireflies: ReturnType<typeof dust>;
  private focus = new THREE.Vector3();
  private v = new THREE.Vector3();

  constructor() {
    const R = this.root, K = LOOK.night;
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
    this.lampLight = new THREE.PointLight("#ff9e3e", 8, 14, 1.6);
    this.lampLight.position.set(LAMP.x, LAMP.y, LAMP.z);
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
    const fillLight = this.fillLight = new THREE.PointLight("#c8a878", 1.2, 12, 1.6);
    fillLight.position.set(0, 2.5, -3.2);
    R.add(fillLight);

    // ---- dek jembatan: papan/batu tekstur, menyempit ke vanishing point ----
    const deck = new THREE.Mesh(new THREE.PlaneGeometry(7, 16),
      lam("bridgeDeck", () => ({ map: rep(planksHD(), 3, 7), color: "#66523e" })));
    deck.rotation.x = -Math.PI / 2; deck.position.set(0, 0, -5.2); deck.receiveShadow = true;
    R.add(deck);
    // tepi dek + pilar turun ke sungai (terlihat di wide)
    const stoneM = lam("bridgeStone", () => ({ map: stoneHD(), color: "#9a9284" }));
    const stoneDark = lam("bridgeStoneDark", () => ({ map: stoneHD(), color: "#5f594e" }));
    for (const sx of [-1, 1]) {
      const edge = new THREE.Mesh(boxGeo(V(sx * 3.3 - 0.18, -0.55, -13), V(sx * 3.3 + 0.18, 0.02, 2.6)), stoneDark);
      edge.castShadow = false; edge.receiveShadow = true; R.add(edge);
      const pier = new THREE.Mesh(boxGeo(V(sx * 2.4 - 0.45, -2.4, -6.9), V(sx * 2.4 + 0.45, -0.1, -6.0)), stoneDark);
      pier.castShadow = false; R.add(pier);
    }
    // garis AMBANG: strip batu terang melintang dek (tempat Udin duduk makan)
    const ambang = new THREE.Mesh(boxGeo(V(-2.6, 0.005, AMBANG_Z - 0.16), V(2.6, 0.045, AMBANG_Z + 0.16)), stoneM);
    ambang.castShadow = false; ambang.receiveShadow = true; R.add(ambang);
    // batu duduk rendah di ambang
    const seat = new THREE.Mesh(boxGeo(V(BENCH.x - 0.55, 0, BENCH.z - 0.27), V(BENCH.x + 0.55, BENCH.seatY, BENCH.z + 0.27)), stoneM);
    seat.castShadow = true; seat.receiveShadow = true; R.add(seat);

    // ---- railing belakang + samping (vanishing point) ----
    const railM = lam("railWood", () => ({ map: planksHD(), color: "#5a4230" }));
    for (let i = 0; i <= 8; i++) {
      const x = -3.2 + i * 0.8;
      const post = new THREE.Mesh(boxGeo(V(x - 0.045, 0, RAIL_Z - 0.045), V(x + 0.045, 1.05, RAIL_Z + 0.045)), railM);
      post.castShadow = false; post.receiveShadow = true; R.add(post);
    }
    for (const ry of [1.02, 0.62]) {
      const rail = new THREE.Mesh(boxGeo(V(-3.3, ry - 0.04, RAIL_Z - 0.04), V(3.3, ry + 0.04, RAIL_Z + 0.04)), railM);
      rail.castShadow = false; R.add(rail);
    }
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const z = -6.3 + i * 1.7;
        const post = new THREE.Mesh(boxGeo(V(sx * 3.05 - 0.045, 0, z - 0.045), V(sx * 3.05 + 0.045, 1.05, z + 0.045)), railM);
        post.castShadow = false; R.add(post);
      }
      for (const ry of [1.02, 0.62]) {
        const rail = new THREE.Mesh(boxGeo(V(sx * 3.05 - 0.04, ry - 0.04, -6.3), V(sx * 3.05 + 0.04, ry + 0.04, 2.2)), railM);
        rail.castShadow = false; R.add(rail);
      }
    }
    // ---- sungai di belakang railing + tepi seberang ----
    this.riverMat = new THREE.MeshLambertMaterial({ map: rep(waterNear(), 6, 3), color: "#38648c" });
    const river = new THREE.Mesh(new THREE.PlaneGeometry(40, 14), this.riverMat);
    river.rotation.x = -Math.PI / 2; river.position.set(0, -1.35, -13.5); river.receiveShadow = false;
    R.add(river);
    for (let i = 0; i < 14; i++) {
      const sp = new THREE.Mesh(new THREE.PlaneGeometry(0.5 + (i % 4) * 0.22, 0.035),
        new THREE.MeshBasicMaterial({ color: "#bcd8ee", transparent: true, opacity: 0.5 }));
      sp.rotation.x = -Math.PI / 2;
      sp.position.set(-5 + (i * 0.83) % 10, -1.32, -8.2 - (i % 5) * 1.1);
      sp.layers.set(NOINK);
      this.sparkles.push(sp); R.add(sp);
    }
    const farBank = new THREE.Mesh(new THREE.PlaneGeometry(44, 10),
      lam("farBank", () => ({ map: rep(grassHD(), 10, 3), color: "#26331f" })));
    farBank.rotation.x = -Math.PI / 2; farBank.position.set(0, -0.55, -24); farBank.receiveShadow = true;
    R.add(farBank);
    const trunkM = lam("treeTrunk", () => ({ map: planksHD(), color: "#4a3626" }));
    const leafM = new THREE.MeshBasicMaterial({ color: "#1e3822" });
    for (const [tx, tz, s] of [[-4.6, -12.5, 1.2], [4.8, -13.5, 1.4], [-2.6, -15, 1.0], [2.4, -16, 1.1], [-7, -15, 1.3], [7.2, -12, 1.0]] as const) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * s, 0.2 * s, 2.8 * s, 8), trunkM);
      trunk.position.set(tx, -0.4 + 1.4 * s, tz); trunk.castShadow = false; R.add(trunk);
      for (const [ox, oy, oz, r] of [[0, 3.2, 0, 1.15], [0.55, 2.7, 0.2, 0.82], [-0.55, 2.8, -0.2, 0.78]] as const) {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(r * s, 12, 10), leafM);
        leaf.scale.set(1, 0.75, 1); leaf.position.set(tx + ox * s, -0.4 + oy * s, tz + oz * s);
        leaf.castShadow = false; R.add(leaf);
      }
    }

    // ---- gerobak gorengan: badan kayu, etalase, atap, roda, lampu, papan ----
    const cartWood = lam("cartWood", () => ({ map: planksHD(), color: "#9a6a42" }));
    const cartDark = lam("cartDark", () => ({ map: planksHD(), color: "#5f4230" }));
    const body = new THREE.Mesh(boxGeo(V(CART.x - 0.62, 0.34, CART.z - 0.36), V(CART.x + 0.62, 0.96, CART.z + 0.36)), cartWood);
    body.castShadow = true; body.receiveShadow = true; R.add(body);
    const counter = new THREE.Mesh(boxGeo(V(CART.x - 0.7, 0.96, CART.z - 0.43), V(CART.x + 0.7, CART.topY, CART.z + 0.43)), cartDark);
    counter.castShadow = true; counter.receiveShadow = true; R.add(counter);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.33),
      new THREE.MeshBasicMaterial({ map: signTex() }));
    sign.position.set(CART.x, 0.66, CART.z + 0.365); R.add(sign);
    // etalase kaca sederhana di atas counter belakang + gorengan di dalamnya statis
    const glassM = new THREE.MeshLambertMaterial({ color: "#cfe4ee", transparent: true, opacity: 0.22 });
    const glass = new THREE.Mesh(boxGeo(V(CART.x - 0.55, CART.topY, CART.z - 0.38), V(CART.x + 0.55, 1.42, CART.z - 0.05)), glassM);
    glass.castShadow = false; R.add(glass);
    for (const sx of [-1, 1]) for (const sz of [-0.38, -0.05]) {
      const post = new THREE.Mesh(boxGeo(V(CART.x + sx * 0.55 - 0.025, CART.topY, CART.z + sz - 0.025), V(CART.x + sx * 0.55 + 0.025, 1.46, CART.z + sz + 0.025)), cartDark);
      post.castShadow = false; R.add(post);
    }
    // tiang atap + atap gerobak (slab castShadow false, C13)
    for (const sx of [-1, 1]) {
      const post = new THREE.Mesh(boxGeo(V(CART.x + sx * 0.64 - 0.03, CART.topY, CART.z + 0.36 - 0.03), V(CART.x + sx * 0.64 + 0.03, 2.02, CART.z + 0.36 + 0.03)), cartDark);
      post.castShadow = false; R.add(post);
    }
    const roofM = lam("cartRoof", () => ({ map: roofHD("#6a3a28"), color: "#8a6a55" }));
    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.06, 1.15), roofM);
    slab.position.set(CART.x, 2.08, CART.z); slab.rotation.x = 0.16;
    slab.castShadow = false;
    R.add(slab);
    // roda besar + kaki penyangga
    for (const sx of [-1, 1]) {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.045, 10, 24), cartDark);
      wheel.position.set(CART.x + sx * 0.66, 0.31, CART.z - 0.1); wheel.rotation.y = Math.PI / 2;
      wheel.castShadow = true; R.add(wheel);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.08, 10), cartWood);
      hub.position.copy(wheel.position); hub.rotation.z = Math.PI / 2; R.add(hub);
      const leg = new THREE.Mesh(boxGeo(V(CART.x + sx * 0.5 - 0.035, 0, CART.z + 0.3 - 0.035), V(CART.x + sx * 0.5 + 0.035, 0.36, CART.z + 0.3 + 0.035)), cartDark);
      leg.castShadow = false; R.add(leg);
    }
    // lampu gerobak tergantung: rangka terbuka + bulb + glow (pool, bukan beam)
    const frameM = new THREE.MeshLambertMaterial({ color: "#2a2a2e" });
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6), frameM);
    chain.position.set(LAMP.x, LAMP.y + 0.16, LAMP.z); R.add(chain);
    for (const dy of [0.09, -0.09]) {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.14), frameM);
      plate.position.set(LAMP.x, LAMP.y + dy, LAMP.z); R.add(plate);
    }
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.45, 0.45) }));
    this.lampBulb = lampBulb; lampBulb.position.set(LAMP.x, LAMP.y, LAMP.z); R.add(lampBulb);
    this.lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.05, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.85 }));
    this.lampGlow.position.set(LAMP.x, LAMP.y, LAMP.z); this.lampGlow.scale.setScalar(0.85); this.lampGlow.layers.set(NOINK);
    R.add(this.lampGlow);
    // pool lampu elips di dek (bukan beam)
    const pool = new THREE.Mesh(new THREE.CircleGeometry(1.15, 28),
      new THREE.MeshBasicMaterial({ color: "#ff9e3e", transparent: true, opacity: 0.13, depthWrite: false }));
    pool.rotation.x = -Math.PI / 2; pool.scale.set(1, 0.62, 1); pool.position.set(0.45, 0.055, -4.45);
    pool.layers.set(NOINK); R.add(pool);

    // ---- piring gorengan STATIS di atas gerobak (tidak dipegang, C2) ----
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.15, 0.035, 20),
      new THREE.MeshLambertMaterial({ color: "#e8e2d4" }));
    plate.position.set(CART.x - 0.28, CART.topY + 0.02, CART.z + 0.18);
    plate.castShadow = true; R.add(plate);
    const fryM = new THREE.MeshLambertMaterial({ color: "#c98a3a" });
    const fryM2 = new THREE.MeshLambertMaterial({ color: "#a86e2c" });
    const spots: [number, number, number][] = [[-0.09, 0.075, 0.02], [0.02, 0.08, -0.07], [0.1, 0.075, 0.05], [-0.02, 0.085, 0.1], [0.05, 0.13, 0.0]];
    spots.forEach(([ox, oy, oz], i) => {
      const g = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), i % 2 ? fryM2 : fryM);
      g.scale.set(1.15, 0.72, 0.9);
      g.position.set(CART.x - 0.28 + ox, CART.topY + oy, CART.z + 0.18 + oz);
      g.castShadow = true; this.gorengan.push(g); R.add(g);
    });
    // uang pas basah di samping piring (muncul F13+, statis)
    this.money = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.18),
      new THREE.MeshBasicMaterial({ map: moneyTex(), side: THREE.DoubleSide }));
    this.money.position.set(CART.x + 0.3, CART.topY + 0.07, CART.z + 0.27);
    this.money.rotation.set(-1.12, 0, -0.18); this.money.visible = false;
    R.add(this.money);

    this.fireflies = dust(36, [7, 2.6, 6], "#e8d9a8", 4);
    this.fireflies.pts.position.set(0, 1.7, -5);
    R.add(this.fireflies.pts);
  }

  private exprUdin(id: number, f: number): Expr {
    switch (id) {
      case 1: return "neutral";
      case 3: return "neutral";
      case 4: return "nervous";
      case 5: return f < 815 ? "neutral" : "shock";
      case 7: return "shock";
      case 8: return "nervous";
      case 10: return "nervous";
      case 11: return "shock";
      case 13: return "nervous";
      case 14: return "nervous";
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
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    this.moonDisc.visible = true; this.moonHalo.visible = true;
    this.moonDisc.position.copy(cam.position).addScaledVector(MOON_DIR, 900);
    this.moonDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.9)));
    this.moonHalo.position.copy(this.moonDisc.position); this.moonHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(5)));
    for (const c of this.clouds) c.lookAt(cam.position.x, c.position.y, cam.position.z);
    // ambient semua shot: glow lampu berdenyut, kilau sungai mengalir
    this.lampLight.intensity = 8 + 0.5 * Math.sin(t * 2.3);
    (this.lampGlow.material as THREE.SpriteMaterial).opacity = 0.8 + 0.12 * Math.sin(t * 2.3);
    this.sparkles.forEach((sp, i) => {
      sp.position.x = -5.5 + ((i * 0.83 + t * 0.35) % 11);
      (sp.material as THREE.MeshBasicMaterial).opacity = 0.32 + 0.25 * (0.5 + 0.5 * Math.sin(t * 1.7 + i * 1.3));
    });
    if (this.riverMat.map) this.riverMat.map.offset.x = (t * 0.008) % 1;
    this.fireflies.update(t, 1920);
    // gorengan di piring: 5 awal, 4 sesudah gorengan pertama habis (F5+),
    // 3 sesudah satu hilang untuk sundel (F11+). Uang basah muncul F13+.
    const nFry = id >= 11 ? 3 : id >= 5 ? 4 : 5;
    this.gorengan.forEach((g, i) => { g.visible = i < nFry; });
    this.money.visible = id >= 13;

    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof UDIN, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; veil?: boolean; back?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number; noBlink?: boolean } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = opts.noBlink ? 0 : lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const tag = outfit === SUNDEL ? "sun" : "udin";
      const key = `F|${tag}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.veil, back: !!opts.back, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0 })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        if (opts.back) {
          // SUNDEL DARI BELAKANG (F12 berbalik pergi): gaun putih, rambut hitam
          // panjang di sisi kepala/punggung atas, tepat 2 lengan tergantung di
          // sisi, dan LUBANG BESAR gelap di tengah punggung gaun.
          p.poly([[212, 470], [388, 470], [438, 880], [162, 880]], "#f5f2ea", 5);
          p.ell(300, 330, 96, 118, "#0d0d12", 5);
          p.poly([[196, 300], [238, 290], [232, 560], [202, 560]], "#0d0d12", 4);
          p.poly([[362, 290], [404, 300], [398, 560], [368, 560]], "#0d0d12", 4);
          p.stroke([[222, 360], [216, 520]], 3, "#2e2e36");
          p.stroke([[378, 360], [384, 520]], 3, "#2e2e36");
          p.line([[224, 560], [206, 660], [200, 756]], "#1a1a1a", 26);
          p.line([[224, 560], [208, 660], [202, 754]], "#f5f2ea", 24);
          p.dot(200, 756, 15, "#1a1a1a"); p.dot(202, 754, 12, "#f5f2ea");
          p.line([[376, 560], [394, 660], [400, 756]], "#1a1a1a", 26);
          p.line([[376, 560], [392, 660], [398, 754]], "#f5f2ea", 24);
          p.dot(400, 756, 15, "#1a1a1a"); p.dot(398, 754, 12, "#f5f2ea");
          p.ell(300, 648, 74, 104, "#07070c", 6);
          p.ell(300, 648, 52, 80, "#000000", 0);
          p.stroke([[248, 580], [268, 612]], 5, "#3a3a44");
          p.stroke([[352, 596], [336, 630]], 5, "#3a3a44");
          p.stroke([[262, 716], [284, 692]], 5, "#3a3a44");
        } else {
          bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        }
        if (opts.veil) { if (!opts.back) {
          // SUNDEL VEIL depan (rig Ep 4/20): wajah bodyFront bigEyes (dua mata
          // besar, TIDAK berkedip sesuai narasi — blink dipaksa 0 untuk sundel);
          // rambut hitam panjang membingkai wajah + jatuh di sisi gaun; tepat
          // 2 lengan TERGANTUNG DIAM di sisinya (hideArms, satu lapis, C14).
          p.poly([[168, 228], [228, 226], [232, 330], [224, 432], [198, 432], [186, 330]], "#0d0d12", 4);
          p.poly([[372, 226], [432, 228], [414, 330], [402, 432], [376, 432], [368, 330]], "#0d0d12", 4);
          p.poly([[196, 432], [230, 432], [226, 600], [218, 880], [196, 880], [190, 600]], "#0d0d12", 4);
          p.poly([[370, 432], [404, 432], [410, 600], [404, 880], [382, 880], [374, 600]], "#0d0d12", 4);
          p.stroke([[200, 300], [196, 470]], 3, "#2e2e36");
          p.stroke([[300, 235], [300, 275]], 3, "#2e2e36");
          p.stroke([[400, 300], [404, 470]], 3, "#2e2e36");
          p.line([[224, 600], [222, 700], [214, 780]], "#1a1a1a", 26);
          p.line([[224, 600], [222, 700], [212, 778]], "#f5f2ea", 24);
          p.dot(214, 780, 15, "#1a1a1a");
          p.dot(212, 778, 12, "#f5f2ea");
          p.line([[376, 600], [378, 700], [390, 780]], "#1a1a1a", 26);
          p.line([[376, 600], [378, 700], [388, 778]], "#f5f2ea", 24);
          p.dot(390, 780, 15, "#1a1a1a");
          p.dot(388, 778, 12, "#f5f2ea");
        } }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };

    // ---- Udin: duduk di ambang F1/F3-F5/F7-F9, berdiri F2/F14, duduk benar
    // di samping gerobak (bukan di garis ambang) F10-F11/F13 ----
    const showUdin = id !== 6 && id !== 12;
    this.udin.mesh.visible = showUdin;
    if (showUdin) {
      const sway = 0.02 * Math.sin(t * 1.1);
      const tremble = (id === 8 || id === 10) ? 0.012 * Math.sin(t * 14) : 0;
      if (id === 2 || id === 14) {
        place(this.udin, -0.92, sway * 0.5, -4.12, UDIN, this.exprUdin(id, f), 71, { mode: "stand", yawOff: 0.15 });
      } else if (id === 10 || id === 11 || id === 13) {
        // duduk BENAR di samping gerobak, jauh dari garis ambang, kaki terlihat
        place(this.udin, 0.02 + tremble, SIT_Y, SIT_Z, UDIN, this.exprUdin(id, f), 71, { mode: "sit", yawOff: 0.25 });
      } else {
        place(this.udin, BENCH.x + tremble, SIT_Y, SIT_Z, UDIN, this.exprUdin(id, f), 71, { mode: "sit", yawOff: id === 5 ? -0.35 : 0.1 });
      }
    }
    // ---- Sundel: muncul di ujung jembatan F5, dekat gerobak F6-F11,
    // berbalik pergi (punggung berlubang) F12 ----
    const showSundel = id === 5 || id === 6 || id === 7 || id === 8 || id === 9 || id === 10 || id === 11 || id === 12;
    this.sundel.mesh.visible = showSundel;
    if (showSundel) {
      const sway = 0.025 * Math.sin(t * 1.05);
      if (id === 5) {
        const adv = smooth((f - 770) / 100);
        place(this.sundel, -1.55 + 0.55 * adv, sway, -5.85 + 0.35 * adv, SUNDEL, "neutral", 61,
          { mode: "stand", veil: true, hideArms: true, noBlink: true });
      } else if (id === 6 || id === 9) {
        place(this.sundel, -0.85, sway, -5.05, SUNDEL, "neutral", 61,
          { mode: "stand", veil: true, hideArms: true, noBlink: true });
      } else if (id === 12) {
        const away = smooth((f - 2110) / 120);
        place(this.sundel, -0.62 - 0.35 * away, sway, -5.35 - 0.45 * away, SUNDEL, "neutral", 61,
          { mode: "stand", veil: true, back: true, hideArms: true, noBlink: true });
      } else {
        // F7/F8/F10/F11: berhenti di seberang gerobak, menatap piring
        place(this.sundel, -1.02, sway, -5.3, SUNDEL, "neutral", 61,
          { mode: "stand", veil: true, hideArms: true, noBlink: true, yawOff: 0.3 });
      }
    }
    this.pool.flush();
    if (showSundel) this.sundel.bind();
    if (showUdin) this.udin.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: return this.focus.set(0.1, 1.05, -4.7);
      case 5: return this.focus.set(-0.6, 1.05, -5.0);
      case 6: return this.focus.set(-0.72, 1.1, -5.15);
      case 7: return this.focus.set(0.1, 1.05, -4.9);
      case 9: return this.focus.set(-0.4, 1.05, -5.1);
      case 11: return this.focus.set(0.15, 1.05, -4.9);
      case 12: return this.focus.set(-0.7, 1.1, -5.5);
      case 13: return this.focus.set(0.65, 1.0, -4.65);
      case 14: return this.focus.set(0.2, 1.0, -4.8);
      default: return this.focus.set(-0.1, 0.95, -4.35);
    }
  }
}
