// The "Gunung Kawi: Pesugihan" world (Ep 49): lereng/pesarean Gunung Kawi —
// jalan tanjakan satu vanishing point ke gapura pesarean + papan GUNUNG KAWI
// jauh, pinus lereng, bengkel kecil kaki gunung (senja F2), motor parkir
// STATIS kanan bawah lampu jalan (mesin/lampu menyala sendiri antar-shot
// pagi F15, motor tidak pernah bergerak/dikendarai), kotak perkakas terbuka
// + alat STATIS di tanah (tanpa prop dipegang, C2), jejak kaki ke pohon
// muncul F15. Lelaki tua berpakaian lama: 2 mata besar + tepat 2 lengan
// bodyFront diam di sisi, kedip C16. Rudi montir: duduk batu kaki terlihat
// (C10) / berdiri. C1 TANPA kabut, tanpa beam (lampu jalan + lampu motor =
// pool elips + glow kecil), bayangan kontak menempel (C13), ambient halus
// semua shot incl. outro (kunang-kunang, glow berdenyut, daun jatuh,
// napas/sway). Waktu: senja F2, malam, pagi golden F14-F15, malam F16.
import * as THREE from "three";
import { Pen, bodyFront, RUDI, LELAKI, Expr } from "./toon";
import { lam, V, boxGeo } from "./build";
import { ctex, cloudHD, planksHD, grassHD, stoneHD, roofHD, cobbleHD, rep } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor } from "./dcast";
import { dust } from "./pbrkit";
import { FPS, lightForFlight, smooth, blinkForFlight, BlinkProfile } from "./story";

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

// ---- layout lereng Gunung Kawi (1 set, waktu bervariasi) ----
const MOTOR = { x: 0.95, z: -4.95 }; // motor parkir statis kanan
const LAMP = { x: 1.62, y: 2.55, z: -5.35 }; // lampu jalan
const TREE = { x: -2.45, z: -6.6 }; // pohon besar kiri, lelaki muncul
const BENCH = { x: -1.15, z: -4.3, seatY: 0.3 }; // batu duduk
const SIT_Y = 0;
const SIT_Z = -4.0; // kartu di depan tepi batu, kaki duduk terlihat
const TOOLS = { x: 0.18, z: -4.32 }; // kotak perkakas + alat di tanah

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
const signTex = (txt: string, bg: string, fg: string) => ctex("sign" + txt, 640, 160, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, 640, 160);
  g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(10, 10, 620, 140);
  g.fillStyle = fg; g.font = "bold 64px Arial"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(txt, 320, 84);
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private lelaki = new Actor(this.root);
  private rudi = new Actor(this.root);
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private lampLight: THREE.PointLight;
  private fillLight: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private lampGlow: THREE.Sprite; private lampBulb: THREE.Mesh;
  private headGlow: THREE.Sprite; private headBulb: THREE.Mesh;
  private footprints: THREE.Mesh[] = [];
  private leaves: THREE.Mesh[] = [];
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
    this.lampLight = new THREE.PointLight("#ffb45e", 9, 15, 1.6);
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

    // ---- tanah lereng rumput + jalan tanjakan aspal/batu ke vanishing point ----
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(46, 34),
      lam("lerengGrass", () => ({ map: rep(grassHD(), 12, 9), color: "#4a5c38" })));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.02, -9); ground.receiveShadow = true;
    R.add(ground);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 20),
      lam("lerengRoad", () => ({ map: rep(cobbleHD(), 2, 9), color: "#6a6a72" })));
    road.rotation.x = -Math.PI / 2; road.position.set(0.25, 0.0, -7.5); road.receiveShadow = true;
    R.add(road);
    // garis tepi jalan + marka tengah putus-putus (konvergen perspektif)
    const lineM = new THREE.MeshBasicMaterial({ color: "#8f8a70" });
    for (const sx of [-1.62, 2.12]) {
      const edge = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 20), lineM);
      edge.rotation.x = -Math.PI / 2; edge.position.set(sx, 0.012, -7.5); edge.layers.set(NOINK); R.add(edge);
    }
    for (let i = 0; i < 9; i++) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.85), lineM);
      dash.rotation.x = -Math.PI / 2; dash.position.set(0.25, 0.012, -1.6 - i * 1.85); dash.layers.set(NOINK); R.add(dash);
    }
    // batu pembatas tepi lereng + semak
    const stoneM = lam("lerengStone", () => ({ map: stoneHD(), color: "#9a9284" }));
    const stoneDark = lam("lerengStoneDark", () => ({ map: stoneHD(), color: "#5f594e" }));
    for (let i = 0; i < 7; i++) {
      for (const sx of [-2.05, 2.55]) {
        const b = new THREE.Mesh(boxGeo(V(sx - 0.22, 0, -3.4 - i * 1.7 - 0.22), V(sx + 0.22, 0.42, -3.4 - i * 1.7 + 0.22)), i % 2 ? stoneM : stoneDark);
        b.castShadow = true; b.receiveShadow = true; R.add(b);
      }
    }
    const bushM = new THREE.MeshBasicMaterial({ color: "#24381f" });
    for (const [bx, bz, s] of [[-2.7, -4.2, 0.55], [3.1, -6.2, 0.7], [-3.0, -7.4, 0.8], [3.3, -9.0, 0.9], [-2.9, -10.5, 1.0]] as const) {
      const bush = new THREE.Mesh(new THREE.SphereGeometry(s, 12, 10), bushM);
      bush.scale.set(1.25, 0.62, 1); bush.position.set(bx, s * 0.42, bz); bush.castShadow = false; R.add(bush);
    }

    // ---- gunung jauh + gapura pesarean + papan GUNUNG KAWI (vanishing point) ----
    const mountM = new THREE.MeshBasicMaterial({ color: "#1b2921" });
    const mount = new THREE.Mesh(new THREE.ConeGeometry(26, 17, 7), mountM);
    mount.position.set(-6, 7.2, -62); mount.castShadow = false; R.add(mount);
    const mount2 = new THREE.Mesh(new THREE.ConeGeometry(20, 13, 7), new THREE.MeshBasicMaterial({ color: "#16221b" }));
    mount2.position.set(17, 5.4, -58); R.add(mount2);
    const gapM = lam("gapuraStone", () => ({ map: stoneHD(), color: "#8a7a68" }));
    for (const sx of [-1, 1]) {
      const pillar = new THREE.Mesh(boxGeo(V(sx * 1.55 - 0.34, 0, -14.6), V(sx * 1.55 + 0.34, 3.1, -13.9)), gapM);
      pillar.castShadow = false; R.add(pillar);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.85, 4), gapM);
      cap.position.set(sx * 1.55, 3.5, -14.25); cap.rotation.y = Math.PI / 4; R.add(cap);
    }
    const lintel = new THREE.Mesh(boxGeo(V(-2.05, 2.85, -14.55), V(2.05, 3.3, -13.95)), gapM);
    lintel.castShadow = false; R.add(lintel);
    const kawiSign = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.62),
      new THREE.MeshBasicMaterial({ map: signTex("GUNUNG KAWI", "#3a2a1c", "#f2d492") }));
    kawiSign.position.set(0, 3.08, -13.92); R.add(kawiSign);

    // ---- bengkel kecil kiri-belakang (F2 senja; tetap ada malam, lampu hangat) ----
    const hutWood = lam("bengkelWood", () => ({ map: planksHD(), color: "#8a6242" }));
    const hutDark = lam("bengkelDark", () => ({ map: planksHD(), color: "#54382a" }));
    const hut = new THREE.Mesh(boxGeo(V(-3.55, 0, -8.6), V(-1.75, 1.95, -7.15)), hutWood);
    hut.castShadow = true; hut.receiveShadow = true; R.add(hut);
    const hutRoofM = lam("bengkelRoof", () => ({ map: roofHD("#5e3424"), color: "#7a5a48" }));
    const slab = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.07, 1.95), hutRoofM);
    slab.position.set(-2.65, 2.12, -7.88); slab.rotation.x = 0.18; slab.castShadow = false; R.add(slab);
    const bengkelSign = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.4),
      new THREE.MeshBasicMaterial({ map: signTex("BENGKEL", "#24304a", "#ffe9b0") }));
    bengkelSign.position.set(-2.65, 1.68, -7.13); R.add(bengkelSign);
    const hutWin = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.15, 0.45) }));
    hutWin.position.set(-2.25, 1.02, -7.13); R.add(hutWin);
    const hutDoor = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 1.3), hutDark);
    hutDoor.position.set(-3.05, 0.66, -7.13); R.add(hutDoor);
    // ban bekas tumpuk statis di samping bengkel
    const tyreM = new THREE.MeshLambertMaterial({ color: "#1e1e22" });
    for (let i = 0; i < 3; i++) {
      const tyre = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.11, 10, 22), tyreM);
      tyre.rotation.x = Math.PI / 2; tyre.position.set(-1.55, 0.13 + i * 0.23, -7.35);
      tyre.castShadow = true; R.add(tyre);
    }

    // ---- pinus lereng + pohon besar kiri ----
    const trunkM = lam("pineTrunk", () => ({ map: planksHD(), color: "#4a3626" }));
    const pineM = new THREE.MeshBasicMaterial({ color: "#1c3320" });
    const pine = (x: number, z: number, s: number) => {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * s, 0.17 * s, 1.7 * s, 8), trunkM);
      trunk.position.set(x, 0.85 * s, z); trunk.castShadow = false; R.add(trunk);
      for (let i = 0; i < 3; i++) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry((1.05 - i * 0.26) * s, 1.5 * s, 10), pineM);
        cone.position.set(x, (1.85 + i * 0.85) * s, z); cone.castShadow = false; R.add(cone);
      }
    };
    pine(TREE.x, TREE.z, 1.05);
    pine(3.2, -8.6, 1.1); pine(-3.6, -11.5, 1.35); pine(4.1, -12.5, 1.45);
    pine(-4.6, -14.5, 1.6); pine(5.2, -16, 1.7); pine(2.95, -5.9, 0.8);

    // ---- lampu jalan kanan: tiang + lengan + bulb + glow (pool, bukan beam) ----
    const poleM = new THREE.MeshLambertMaterial({ color: "#33383e" });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, LAMP.y, 10), poleM);
    pole.position.set(LAMP.x + 0.42, LAMP.y / 2, LAMP.z); pole.castShadow = true; R.add(pole);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.5, 8), poleM);
    arm.rotation.z = Math.PI / 2 - 0.18; arm.position.set(LAMP.x + 0.2, LAMP.y + 0.1, LAMP.z); R.add(arm);
    const shadeCone = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.16, 14, 1, true), poleM);
    shadeCone.position.set(LAMP.x, LAMP.y + 0.1, LAMP.z); R.add(shadeCone);
    this.lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 1.75, 0.62) }));
    this.lampBulb.position.set(LAMP.x, LAMP.y, LAMP.z); R.add(this.lampBulb);
    this.lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.1, 0.48), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.85 }));
    this.lampGlow.position.set(LAMP.x, LAMP.y, LAMP.z); this.lampGlow.scale.setScalar(1.15); this.lampGlow.layers.set(NOINK);
    R.add(this.lampGlow);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(1.5, 28),
      new THREE.MeshBasicMaterial({ color: "#ffb45e", transparent: true, opacity: 0.14, depthWrite: false }));
    pool.rotation.x = -Math.PI / 2; pool.scale.set(1, 0.62, 1); pool.position.set(1.15, 0.02, -5.05);
    pool.layers.set(NOINK); R.add(pool);

    // ---- MOTOR parkir STATIS (tidak pernah bergerak/dikendarai) ----
    const moto = new THREE.Group();
    moto.position.set(MOTOR.x, 0, MOTOR.z); moto.rotation.y = -0.5;
    const tyre2 = new THREE.MeshLambertMaterial({ color: "#17171a" });
    const chrome = new THREE.MeshLambertMaterial({ color: "#b9c2cc" });
    const bodyM = new THREE.MeshLambertMaterial({ color: "#7a2436" });
    const seatM = new THREE.MeshLambertMaterial({ color: "#26201c" });
    for (const wx of [-0.52, 0.52]) {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.075, 10, 26), tyre2);
      wheel.position.set(wx, 0.29, 0); wheel.castShadow = true; moto.add(wheel);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.09, 10), chrome);
      hub.rotation.x = Math.PI / 2; hub.position.set(wx, 0.29, 0); moto.add(hub);
      for (let sIdx = 0; sIdx < 3; sIdx++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.025, 0.025), chrome);
        spoke.position.set(wx, 0.29, 0); spoke.rotation.z = (sIdx * Math.PI) / 3; moto.add(spoke);
      }
    }
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.17, 0.24), bodyM);
    frame.position.set(0.02, 0.52, 0); frame.rotation.z = 0.1; frame.castShadow = true; moto.add(frame);
    const tank = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), bodyM);
    tank.scale.set(1.5, 0.78, 0.85); tank.position.set(0.22, 0.72, 0); tank.castShadow = true; moto.add(tank);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.1, 0.27), seatM);
    seat.position.set(-0.28, 0.74, 0); seat.rotation.z = 0.05; seat.castShadow = true; moto.add(seat);
    const engine = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.3), chrome);
    engine.position.set(0.05, 0.36, 0); engine.castShadow = true; moto.add(engine);
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.85, 8), chrome);
    fork.position.set(0.5, 0.62, 0); fork.rotation.z = 0.42; moto.add(fork);
    const bars = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.56, 8), chrome);
    bars.rotation.x = Math.PI / 2; bars.position.set(0.36, 1.02, 0); moto.add(bars);
    for (const sz of [-0.3, 0.3]) {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.13, 8), seatM);
      grip.rotation.x = Math.PI / 2; grip.position.set(0.36, 1.02, sz); moto.add(grip);
      const mirrorStem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 6), chrome);
      mirrorStem.position.set(0.36, 1.16, sz * 0.8); mirrorStem.rotation.x = sz > 0 ? 0.35 : -0.35; moto.add(mirrorStem);
      const mirror = new THREE.Mesh(new THREE.CircleGeometry(0.07, 14), chrome);
      mirror.position.set(0.34, 1.28, sz * 0.92); mirror.rotation.y = -0.5; moto.add(mirror);
    }
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.85, 10), chrome);
    exhaust.rotation.z = Math.PI / 2 - 0.1; exhaust.position.set(-0.22, 0.3, 0.17); moto.add(exhaust);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), chrome);
    stand.position.set(-0.05, 0.22, -0.2); stand.rotation.x = 0.55; moto.add(stand);
    // lampu motor: mati semalam, MENYALA SENDIRI pagi F15 (antar-shot)
    this.headBulb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 12),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.58, 0.6) }));
    this.headBulb.position.set(0.58, 0.88, 0); moto.add(this.headBulb);
    const headShell = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.085, 0.12, 14), chrome);
    headShell.rotation.z = Math.PI / 2 - 0.25; headShell.position.set(0.53, 0.88, 0); moto.add(headShell);
    this.headGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.9, 1.45, 0.7), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
    this.headGlow.position.set(0.66, 0.88, 0); this.headGlow.scale.setScalar(0.62); this.headGlow.layers.set(NOINK);
    moto.add(this.headGlow);
    R.add(moto);
    // pool lampu motor di jalan (muncul bersama glow F15, bukan beam)
    const headPool = new THREE.Mesh(new THREE.CircleGeometry(0.85, 24),
      new THREE.MeshBasicMaterial({ color: "#ffd98a", transparent: true, opacity: 0, depthWrite: false }));
    headPool.rotation.x = -Math.PI / 2; headPool.scale.set(1.25, 0.6, 1);
    headPool.position.set(MOTOR.x + 0.75, 0.025, MOTOR.z + 0.42); headPool.layers.set(NOINK);
    headPool.name = "headPool"; R.add(headPool);

    // ---- batu duduk + kotak perkakas terbuka + alat STATIS di tanah ----
    const seatStone = new THREE.Mesh(boxGeo(V(BENCH.x - 0.42, 0, BENCH.z - 0.27), V(BENCH.x + 0.42, BENCH.seatY, BENCH.z + 0.27)), stoneM);
    seatStone.castShadow = true; seatStone.receiveShadow = true; R.add(seatStone);
    const boxM = new THREE.MeshLambertMaterial({ color: "#a83232" });
    const boxDark = new THREE.MeshLambertMaterial({ color: "#6e2020" });
    const toolbox = new THREE.Mesh(boxGeo(V(TOOLS.x - 0.3, 0, TOOLS.z - 0.18), V(TOOLS.x + 0.3, 0.24, TOOLS.z + 0.18)), boxM);
    toolbox.castShadow = true; toolbox.receiveShadow = true; R.add(toolbox);
    const lid = new THREE.Mesh(boxGeo(V(TOOLS.x - 0.3, 0.24, TOOLS.z - 0.2), V(TOOLS.x + 0.3, 0.3, TOOLS.z - 0.13)), boxDark);
    lid.rotation.x = -0.5; lid.position.y = 0.1; lid.castShadow = true; R.add(lid);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.022, 8, 18, Math.PI), boxDark);
    handle.position.set(TOOLS.x, 0.26, TOOLS.z); R.add(handle);
    // alat tergeletak statis: kunci pas, obeng, tang (bentuk sederhana terbaca)
    const toolM = new THREE.MeshLambertMaterial({ color: "#c8d2da" });
    const toolGrip = new THREE.MeshLambertMaterial({ color: "#d96c26" });
    const wrench = new THREE.Group();
    const wShaft = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.07), toolM); wrench.add(wShaft);
    const wHead = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.032, 8, 16), toolM);
    wHead.rotation.x = Math.PI / 2; wHead.position.x = 0.26; wrench.add(wHead);
    wrench.position.set(TOOLS.x - 0.12, 0.035, TOOLS.z + 0.42); wrench.rotation.y = 0.5; R.add(wrench);
    const driver = new THREE.Group();
    const dShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.3, 8), toolM);
    dShaft.rotation.z = Math.PI / 2; driver.add(dShaft);
    const dGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.17, 10), toolGrip);
    dGrip.rotation.z = Math.PI / 2; dGrip.position.x = -0.23; driver.add(dGrip);
    driver.position.set(TOOLS.x + 0.38, 0.04, TOOLS.z + 0.3); driver.rotation.y = -0.7; R.add(driver);
    const pliers = new THREE.Group();
    for (const sgn of [-1, 1]) {
      const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.03, 0.05), toolM);
      jaw.rotation.y = sgn * 0.22; jaw.position.x = 0.08; pliers.add(jaw);
      const pGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.16, 8), new THREE.MeshLambertMaterial({ color: "#24506e" }));
      pGrip.rotation.z = Math.PI / 2; pGrip.rotation.y = -sgn * 0.3; pGrip.position.set(-0.16, 0, sgn * 0.05); pliers.add(pGrip);
    }
    pliers.position.set(TOOLS.x - 0.45, 0.035, TOOLS.z + 0.18); pliers.rotation.y = 1.1; R.add(pliers);

    // ---- jejak kaki menuju pohon (muncul F15, lalu hilang di pohon) ----
    const printM = new THREE.MeshBasicMaterial({ color: "#d8c9a8", transparent: true, opacity: 0.85, depthWrite: false });
    const path: [number, number][] = [[0.42, -3.95], [0.12, -4.25], [-0.2, -4.55], [-0.55, -4.85], [-0.92, -5.1], [-1.3, -5.4]];
    path.forEach(([px, pz], i) => {
      const print = new THREE.Mesh(new THREE.CircleGeometry(0.115, 14), printM);
      print.rotation.x = -Math.PI / 2; print.scale.set(0.72, 1.45, 1);
      print.position.set(px, 0.018, pz); print.rotation.z = 0.7 + (i % 2) * 0.25;
      print.visible = false; print.layers.set(NOINK);
      this.footprints.push(print); R.add(print);
    });

    // daun jatuh ambient (semua shot)
    const leafM = new THREE.MeshBasicMaterial({ color: "#44543a", side: THREE.DoubleSide, transparent: true, opacity: 0.65 });
    for (let i = 0; i < 12; i++) {
      const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.1), leafM);
      leaf.layers.set(NOINK);
      this.leaves.push(leaf); R.add(leaf);
    }
    this.fireflies = dust(34, [7, 2.6, 6], "#e8d9a8", 4);
    this.fireflies.pts.position.set(0, 1.7, -5.2);
    R.add(this.fireflies.pts);
  }

  private exprRudi(id: number, f: number): Expr {
    switch (id) {
      case 4: return "nervous";
      case 5: return f < 790 ? "nervous" : "shock";
      case 6: return "shock";
      case 7: return "nervous";
      case 8: return "shock";
      case 9: return "nervous";
      case 10: return "shock";
      case 11: return "shock";
      case 12: return "stern";
      case 13: return f < 2118 ? "nervous" : "relief";
      case 14: return "nervous";
      case 15: return "shock";
      case 16: return "shock";
      default: return "neutral";
    }
  }
  private exprLelaki(id: number): Expr {
    if (id === 9) return "smile";
    if (id === 1 || id === 6 || id === 7 || id === 10) return "smile_closed";
    return "neutral";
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
    const isNight = light === "night";
    this.moonDisc.visible = isNight; this.moonHalo.visible = isNight;
    this.moonDisc.position.copy(cam.position).addScaledVector(MOON_DIR, 900);
    this.moonDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.9)));
    this.moonHalo.position.copy(this.moonDisc.position); this.moonHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(5)));
    for (const c of this.clouds) c.lookAt(cam.position.x, c.position.y, cam.position.z);
    // ambient semua shot: lampu jalan berdenyut malam, mati pagi; daun jatuh;
    // kunang-kunang malam. Lampu motor menyala sendiri HANYA F15 (antar-shot).
    const lampOn = isNight || id === 2;
    this.lampLight.intensity = lampOn ? 9 + 0.6 * Math.sin(t * 2.3) : 0;
    (this.lampGlow.material as THREE.SpriteMaterial).opacity = lampOn ? 0.82 + 0.12 * Math.sin(t * 2.3) : 0;
    (this.lampBulb.material as THREE.MeshBasicMaterial).color.setRGB(
      ...(lampOn ? [3.0, 1.75, 0.62] : [0.6, 0.62, 0.65]) as [number, number, number]);
    const headOn = id === 15;
    const flick = headOn ? 0.82 + 0.18 * Math.sin(t * 17) * Math.sin(t * 5.3) : 0;
    (this.headGlow.material as THREE.SpriteMaterial).opacity = flick;
    (this.headBulb.material as THREE.MeshBasicMaterial).color.setRGB(
      ...(headOn ? [3.1, 2.35, 1.15] : [0.55, 0.58, 0.6]) as [number, number, number]);
    const headPool = this.root.getObjectByName("headPool") as THREE.Mesh | undefined;
    if (headPool) (headPool.material as THREE.MeshBasicMaterial).opacity = headOn ? 0.16 * flick : 0;
    this.footprints.forEach((p) => { p.visible = id === 15; });
    this.leaves.forEach((leaf, i) => {
      const cyc = ((t * 0.14 + i / 12) % 1);
      leaf.position.set(-2.4 + ((i * 0.83) % 4.8) + 0.35 * Math.sin(t * 0.9 + i * 2.1),
        3.1 - cyc * 3.0, -4.1 - (i % 5) * 0.55);
      leaf.rotation.set(t * 1.3 + i, t * 0.9 + i * 1.7, i);
    });
    this.fireflies.pts.visible = isNight;
    if (isNight) this.fireflies.update(t, 1920);

    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof RUDI, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; tilt?: number; yawOff?: number } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const tag = outfit === LELAKI ? "lelaki" : "rudi";
      const key = `F|${tag}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), tilt: opts.tilt ?? 0 })}`;
      a.r = this.pool.req(key, w, h, k, (p: Pen) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0 });
        if (outfit === LELAKI) {
          // janggut abu panjang lelaki tua (di bawah mulut, mata tetap terbaca)
          p.poly([[228, 372], [372, 372], [352, 520], [318, 592], [300, 604], [282, 592], [248, 520]], "#98907e", 4);
          p.stroke([[262, 420], [272, 545]], 4, "#6e6656");
          p.stroke([[300, 435], [300, 575]], 4, "#6e6656");
          p.stroke([[338, 420], [328, 545]], 4, "#6e6656");
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };

    // ---- Rudi: bengkel senja F2, lereng F3, duduk perkakas F4/F11,
    // berdiri menghadapi lelaki, pagi F14-F15, memutar F16 ----
    const showRudi = id !== 1;
    this.rudi.mesh.visible = showRudi;
    if (showRudi) {
      const sway = 0.02 * Math.sin(t * 1.1);
      const tremble = (id === 8 || id === 11) ? 0.012 * Math.sin(t * 14) : 0;
      if (id === 2) {
        place(this.rudi, -0.55, sway * 0.5, -4.75, RUDI, this.exprRudi(id, f), 83, { mode: "stand", yawOff: 0.2 });
      } else if (id === 4 || id === 11) {
        place(this.rudi, BENCH.x + tremble, SIT_Y, SIT_Z, RUDI, this.exprRudi(id, f), 83, { mode: "sit", yawOff: 0.05 });
      } else if (id === 3) {
        place(this.rudi, -0.15, sway * 0.5, -4.55, RUDI, this.exprRudi(id, f), 83, { mode: "stand", yawOff: -0.25 });
      } else if (id === 12) {
        const back = smooth((f - 1805) / 60);
        place(this.rudi, 0.08 + 0.18 * back, sway * 0.5, -4.55 + 0.12 * back, RUDI, this.exprRudi(id, f), 83, { mode: "stand", yawOff: -0.35 });
      } else if (id === 14 || id === 15) {
        place(this.rudi, -0.25, sway * 0.5, -4.6, RUDI, this.exprRudi(id, f), 83, { mode: "stand", yawOff: 0.35 });
      } else if (id === 16) {
        place(this.rudi, 0.55, sway * 0.5, -4.35, RUDI, this.exprRudi(id, f), 83, { mode: "stand", yawOff: -0.4 });
      } else {
        place(this.rudi, 0.08 + tremble, sway * 0.5, -4.55, RUDI, this.exprRudi(id, f), 83,
          { mode: "stand", yawOff: -0.35 });
      }
    }
    // ---- Lelaki: hook F1, muncul balik pohon F5, tawaran F6-F10, diam F12,
    // mengangguk pergi F13, menunggu ujung lereng F16 ----
    const showLelaki = id === 1 || id === 5 || id === 6 || id === 7 || id === 8 || id === 9 || id === 10 || id === 12 || id === 13 || id === 16;
    this.lelaki.mesh.visible = showLelaki;
    if (showLelaki) {
      const sway = 0.025 * Math.sin(t * 1.05);
      if (id === 1) {
        place(this.lelaki, -0.85, sway, -5.05, LELAKI, this.exprLelaki(id), 67, { mode: "stand" });
      } else if (id === 5) {
        const adv = smooth((f - 715) / 120);
        place(this.lelaki, -1.55 + 0.62 * adv, sway, -5.65 + 0.45 * adv, LELAKI, this.exprLelaki(id), 67, { mode: "stand" });
      } else if (id === 13) {
        const away = smooth((f - 2010) / 150);
        const nod = f > 2007 && f < 2060 ? 0.06 * Math.sin((f - 2007) / 53 * Math.PI) : 0;
        if (away < 1) {
          place(this.lelaki, -0.85 - 0.85 * away, sway, -5.1 - 1.15 * away, LELAKI, this.exprLelaki(id), 67,
            { mode: away > 0.05 ? "stroll" : "stand", phase: away * 6, tilt: nod, scale: 1 - 0.12 * away });
        } else {
          this.lelaki.mesh.visible = false;
        }
      } else if (id === 16) {
        place(this.lelaki, -0.95, sway, -5.6, LELAKI, this.exprLelaki(id), 67, { mode: "stand" });
      } else {
        place(this.lelaki, -0.85, sway, -5.1, LELAKI, this.exprLelaki(id), 67, { mode: "stand", yawOff: 0.25 });
      }
    }
    this.pool.flush();
    if (showLelaki && this.lelaki.mesh.visible) this.lelaki.bind();
    if (showRudi) this.rudi.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 1: return this.focus.set(-0.8, 1.1, -5.1);
      case 2: return this.focus.set(-0.6, 1.05, -4.9);
      case 3: return this.focus.set(0.1, 0.95, -4.8);
      case 4: return this.focus.set(0.0, 0.9, -4.45);
      case 5: return this.focus.set(-0.8, 1.05, -5.25);
      case 8: return this.focus.set(0.05, 1.05, -4.65);
      case 11: return this.focus.set(-0.1, 0.9, -4.35);
      case 13: return this.focus.set(-0.4, 0.95, -5.0);
      case 14: return this.focus.set(0.3, 0.95, -4.85);
      case 15: return this.focus.set(0.55, 0.9, -4.9);
      case 16: return this.focus.set(-0.35, 0.95, -5.0);
      default: return this.focus.set(-0.4, 1.05, -4.9);
    }
  }
}
