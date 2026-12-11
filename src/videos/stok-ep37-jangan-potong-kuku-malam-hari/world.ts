// The "Jangan Potong Kuku Malam Hari" world: pondok bambu di hutan bambu —
// lantai bambu, atap rumbia, lampu minyak titik statis, rumpun bambu kedua sisi
// mengerucut ke satu vanishing point, jalan tanah tengah. Wayan pencari bambu
// duduk di lantai pondok; leak (perempuan tua berambut api, rig Ep 8) datang
// sebagai titik api antar-shot lalu berdiri di depan pondok.
//
// ANTI-DEFECT: C1 TANPA kabut/mist; TANPA prop dipegang TANPA pengecualian
// (GUNTING TIDAK DIGAMBAR — tangan di pangkuan, potongan kuku statis di lantai);
// api = titik cahaya (core+halo NOINK) yang berpindah ANTAR-SHOT, BUKAN beam/
// cone; rambut api flat mengecil F13; sesajen statis + uap tipis (sprite naik
// halus, bukan kabut). Gerak ambient halus sejak awal di semua shot (daun bambu
// goyang, kunang-kunang, denyut lampu, napas) — pelajaran frozen Ep 32, termasuk
// outro F14/F15. Bayangan kontak datar sejajar di bawah karakter (C13).
import * as THREE from "three";
import { bodyFront, WAYAN, LEAK, Expr } from "./toon";
import { lam, V, boxGeo } from "./build";
import { ctex, cloudHD, grassHD, planksHD, rep, roofHD } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor } from "./dcast";
import { dust } from "./pbrkit";
import { FPS, lightForFlight, smooth, clamp01, blinkForFlight, BlinkProfile } from "./story";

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

// Layout: lantai pondok y=0 (x -1,7..1,7, z -5,4..-3,4), Wayan duduk
// (-0,45,-3,85), potongan kuku (0,3,-3,3) di lantai, leak (0,95,-2,55) depan
// pondok, tanah pengembalian (0,15,-2,15), bambu x ±(2..5,5) z -1..-10.
const SIT_Y = 0;
const SIT_Z = -4.0; // posisi duduk Wayan di lantai pondok (patokan checker C10)
const MOON_DIR = new THREE.Vector3(-0.5, 0.3, -0.8).normalize();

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
/** batang bambu: hijau kekuningan + ruas gelap berkala (tekstur B1). */
const bambooTex = () => ctex("bamboo37", 128, 512, (g, r) => {
  g.fillStyle = "#7a9a4a"; g.fillRect(0, 0, 128, 512);
  for (let i = 0; i < 500; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(190,215,130,0.16)" : "rgba(40,70,25,0.18)";
    g.fillRect(r() * 128, r() * 512, 2, 14 + r() * 30);
  }
  for (const y of [0, 128, 256, 384]) {
    g.fillStyle = "#4a6428"; g.fillRect(0, y, 128, 10);
    g.fillStyle = "rgba(230,240,190,0.7)"; g.fillRect(0, y + 10, 128, 4);
  }
});
/** daun bambu: rumpun garis hijau melengkung di latar transparan. */
const leafTex = () => ctex("bambooLeaf37", 256, 256, (g, r) => {
  g.clearRect(0, 0, 256, 256);
  for (let i = 0; i < 46; i++) {
    const x = 128 + (r() - 0.5) * 60, y = 30 + r() * 60, len = 90 + r() * 110, dir = r() > 0.5 ? 1 : -1;
    g.strokeStyle = r() > 0.4 ? "rgba(74,130,52,0.95)" : "rgba(110,165,70,0.95)";
    g.lineWidth = 5 + r() * 4; g.lineCap = "round";
    g.beginPath(); g.moveTo(x, y);
    g.quadraticCurveTo(x + dir * len * 0.6, y + len * 0.35, x + dir * len, y + len * 0.85);
    g.stroke();
  }
});
/** tanah hutan: coklat gelap + daun kering + kerikil. */
const soilTex = () => ctex("soil37", 256, 256, (g, r) => {
  g.fillStyle = "#4a3826"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(150,115,70,0.20)" : "rgba(25,18,10,0.25)";
    g.fillRect(r() * 256, r() * 256, 2.5, 2.5);
  }
  for (let i = 0; i < 60; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(120,90,40,0.55)" : "rgba(80,110,45,0.5)";
    g.beginPath(); g.ellipse(r() * 256, r() * 256, 5 + r() * 7, 2.5 + r() * 3, r() * 3, 0, 7); g.fill();
  }
});
/** tikar anyaman lantai pondok. */
const matTex = () => ctex("tikar37", 256, 256, (g) => {
  g.fillStyle = "#b08d55"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    g.fillStyle = (i + j) % 2 ? "#c29d63" : "#9c7c48";
    g.fillRect(i * 32, j * 32, 32, 32);
  }
  g.strokeStyle = "rgba(70,50,25,0.55)"; g.lineWidth = 2;
  for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, 256); g.stroke(); g.beginPath(); g.moveTo(0, i * 32); g.lineTo(256, i * 32); g.stroke(); }
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private wayan = new Actor(this.root);
  private leak = new Actor(this.root);
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private lampLight: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private lampBulb: THREE.Mesh; private lampGlow: THREE.Sprite;
  private orbCore: THREE.Sprite; private orbHalo: THREE.Sprite;
  private nailFloor = new THREE.Group(); // potongan kuku statis di lantai pondok
  private nailSoil = new THREE.Group(); // potongan yang sama, di tanah (F12+)
  private sesajen = new THREE.Group();
  private steam: THREE.Sprite[] = [];
  private leaves: THREE.Mesh[] = [];
  private shadowW: THREE.Mesh; private shadowL: THREE.Mesh;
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
    this.lampLight = new THREE.PointLight("#ff9e3e", 7, 12, 1.6);
    this.lampLight.position.set(0.9, 2.0, -3.9);
    R.add(this.lampLight);
    const cloudMaps = [0, 1, 2].map((k) => cloudHD(k, K.cloud));
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4, d = 560 + (i % 3) * 70;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cloudMaps[i % 3], color: new THREE.Color(0.85, 0.9, 1.0), transparent: true, depthWrite: false, fog: false, opacity: 0.5 }));
      const w = 120 + (i % 3) * 50;
      m.position.set(Math.cos(a) * d, 190 + (i % 3) * 40, Math.sin(a) * d - 10); m.scale.set(w, w / 2.4, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- tanah hutan + jalan tanah tengah ke pondok (vanishing point) ----
    const gtex = grassHD(); rep(gtex, 60, 60);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300),
      lam("ground37", () => ({ map: gtex, color: "#44543a" })));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.04, -14); ground.receiveShadow = true;
    R.add(ground);
    const path = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 16),
      lam("soil37m", () => ({ map: soilTex(), color: "#ffffff" })));
    (path.material as THREE.MeshLambertMaterial).map!.repeat.set(1, 6);
    path.rotation.x = -Math.PI / 2; path.position.set(0.15, -0.02, -1.5); path.receiveShadow = true;
    R.add(path);

    // ---- hutan bambu: batang beruas + rumpun daun goyang halus (ambient) ----
    const bambooM = lam("bamboo37m", () => ({ map: bambooTex(), color: "#ffffff" }));
    (bambooM.map as THREE.Texture).repeat.set(1, 3);
    const leafM = new THREE.MeshBasicMaterial({ map: leafTex(), transparent: true, side: THREE.DoubleSide, depthWrite: false });
    let seed = 37;
    const rr = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const stalk = (x: number, z: number, h: number, rad: number) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.8, rad, h, 9), bambooM);
      m.position.set(x, h / 2 - 0.04, z);
      m.rotation.z = (rr() - 0.5) * 0.05;
      m.castShadow = false; m.receiveShadow = true;
      R.add(m);
      for (let i = 0; i < 1; i++) {
        const lf = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), leafM);
        lf.position.set(x + (rr() - 0.5) * 0.7, h * (0.62 + i * 0.26), z);
        lf.userData = { ph: rr() * 6.28, y0: lf.position.y };
        this.leaves.push(lf); R.add(lf);
      }
    };
    // baris kedua sisi mengerucut ke belakang (satu vanishing point tengah)
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
      const z = -0.6 - i * 1.25, x = s * (2.15 + i * 0.34 + rr() * 0.5);
      stalk(x, z, 6.5 + rr() * 2.5, 0.075 + rr() * 0.035);
      stalk(x + s * (0.55 + rr() * 0.7), z - 0.6, 7.5 + rr() * 2.5, 0.09 + rr() * 0.04);
    }
    // rumpun belakang pondok
    for (let i = 0; i < 14; i++) stalk(-5.5 + i * 0.85 + rr() * 0.4, -8.6 - rr() * 2.2, 8 + rr() * 3, 0.09 + rr() * 0.04);
    // dua batang tepi depan membingkai shot (tidak menutup karakter)
    stalk(-2.35, -1.1, 7.5, 0.1); stalk(2.5, -1.3, 7.5, 0.1);

    // ---- pondok bambu: lantai, tiang, dinding belakang/samping, atap rumbia ----
    const floorM = lam("pondokFloor37", () => ({ map: planksHD(), color: "#c09a6a" }));
    const floor = new THREE.Mesh(boxGeo(V(-1.7, -0.18, -5.4), V(1.7, 0, -3.4)), floorM);
    floor.castShadow = false; floor.receiveShadow = true;
    R.add(floor);
    const tikar = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.35),
      lam("tikar37m", () => ({ map: matTex(), color: "#c8b294" })));
    tikar.rotation.x = -Math.PI / 2; tikar.position.set(-0.25, 0.006, -4.05); tikar.receiveShadow = true;
    R.add(tikar);
    const woodM = lam("pondokWood37", () => ({ map: planksHD(), color: "#b08a5e" }));
    for (const [px, pz] of [[-1.62, -5.3], [1.62, -5.3], [-1.62, -3.5], [1.62, -3.5]] as const) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.5, 9), bambooM);
      post.position.set(px, 1.25, pz); post.castShadow = false; post.receiveShadow = true;
      R.add(post);
    }
    const back = new THREE.Mesh(boxGeo(V(-1.7, 0, -5.42), V(1.7, 1.68, -5.28)), woodM);
    back.castShadow = false; back.receiveShadow = true;
    R.add(back);
    for (const s of [-1, 1]) {
      const side = new THREE.Mesh(boxGeo(V(s > 0 ? 1.56 : -1.7, 0, -5.4), V(s > 0 ? 1.7 : -1.56, 1.05, -3.42)), woodM);
      side.castShadow = false; side.receiveShadow = true;
      R.add(side);
    }
    const roofM = lam("pondokRoof37", () => ({ map: roofHD("#4a3620"), color: "#ffffff" }));
    for (const s of [-1, 1]) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.1, 1.85), roofM);
      slab.position.set(0, 2.88, -4.4 + s * 0.78);
      slab.rotation.x = s * 0.42;
      slab.castShadow = false; // atap tidak melempar pita bayangan (C13)
      R.add(slab);
    }
    const ridge = new THREE.Mesh(boxGeo(V(-2.05, 3.02, -4.52), V(2.05, 3.16, -4.28)), woodM);
    R.add(ridge);
    // ikatan bambu hasil cari, bersandar statis di tiang kanan (tidak dipegang)
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 2.6, 8), bambooM);
      b.position.set(1.42 + i * 0.1, 1.15, -3.72);
      b.rotation.z = 0.34; b.castShadow = false;
      R.add(b);
    }
    // lampu minyak gantung: titik cahaya statis + glow kecil, TANPA beam
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.55, 6), new THREE.MeshLambertMaterial({ color: "#1a1a1a" }));
    cord.position.set(0.9, 2.32, -3.9); R.add(cord);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.12, 10), new THREE.MeshLambertMaterial({ color: "#2a2018" }));
    cap.position.set(0.9, 2.1, -3.9); R.add(cap);
    this.lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.5, 0.5) }));
    this.lampBulb.position.set(0.9, 2.0, -3.9);
    R.add(this.lampBulb);
    this.lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.05, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.8 }));
    this.lampGlow.position.set(0.9, 2.0, -3.9); this.lampGlow.scale.setScalar(1.0); this.lampGlow.layers.set(NOINK);
    R.add(this.lampGlow);

    // ---- api titik (leak sebelum muncul / sesudah padam): core + halo NOINK ----
    this.orbCore = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(3.0, 1.4, 0.35), fog: false, depthWrite: false }));
    this.orbHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 0.7, 0.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.6 }));
    for (const o of [this.orbCore, this.orbHalo]) { o.frustumCulled = false; o.layers.set(NOINK); R.add(o); }

    // ---- potongan kuku statis: serpihan pucat kecil (TANPA gunting) ----
    const nailM = new THREE.MeshBasicMaterial({ color: "#f2e4d2" });
    const nailSpots: [number, number][] = [[0, 0], [0.14, 0.1], [-0.12, 0.14], [0.2, -0.06], [-0.18, -0.04], [0.06, 0.22], [-0.05, -0.16]];
    for (const grp of [this.nailFloor, this.nailSoil]) {
      for (const [nx, nz] of nailSpots) {
        const n = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), nailM);
        n.scale.set(1.25, 0.28, 0.8);
        n.position.set(nx, 0.018, nz);
        grp.add(n);
      }
      R.add(grp);
    }
    this.nailFloor.position.set(0.18, 0.01, -3.52);
    this.nailSoil.position.set(0.15, -0.005, -2.12);
    this.nailSoil.visible = false;

    // ---- sesajen kecil statis (F14/F15): takir daun + bunga + uap tipis ----
    const takir = new THREE.Mesh(boxGeo(V(-0.21, 0, -0.16), V(0.21, 0.09, 0.16)),
      new THREE.MeshLambertMaterial({ color: "#4a7a34" }));
    this.sesajen.add(takir);
    const flowerCols = ["#e86a8a", "#f2d24a", "#ffffff", "#c94a6a", "#f28c4a"];
    flowerCols.forEach((c, i) => {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: c }));
      fl.position.set(-0.13 + (i % 3) * 0.13, 0.12, -0.07 + Math.floor(i / 3) * 0.13);
      this.sesajen.add(fl);
    });
    const rice = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.13, 10), new THREE.MeshBasicMaterial({ color: "#f7f2e4" }));
    rice.position.set(0.02, 0.15, 0.02);
    this.sesajen.add(rice);
    this.sesajen.position.set(0.18, 0.01, -3.52); // di tempat potongan kuku semalam
    this.sesajen.visible = false;
    R.add(this.sesajen);
    for (let i = 0; i < 3; i++) {
      const st = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(0.9, 0.92, 0.95), transparent: true, depthWrite: false, opacity: 0.16 }));
      st.scale.setScalar(0.22); st.layers.set(NOINK); st.visible = false;
      this.steam.push(st); R.add(st);
    }

    // bayangan kontak datar sejajar di bawah karakter (C13)
    const shadowM = new THREE.MeshBasicMaterial({ color: "#0a0f0a", transparent: true, opacity: 0.42, depthWrite: false });
    this.shadowW = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), shadowM);
    this.shadowL = new THREE.Mesh(new THREE.CircleGeometry(0.46, 20), shadowM.clone());
    for (const sh of [this.shadowW, this.shadowL]) {
      sh.rotation.x = -Math.PI / 2; sh.scale.set(1, 0.55, 1); sh.layers.set(NOINK);
      R.add(sh);
    }

    this.fireflies = dust(60, [16, 4, 14], "#c8e08a", 4);
    this.fireflies.pts.position.set(0, 1.8, -4.5);
    R.add(this.fireflies.pts);
  }

  private exprWayan(id: number, f: number): Expr {
    switch (id) {
      case 1: return "neutral";
      case 3: return "neutral";
      case 4: return "nervous"; // pesan orang tua
      case 5: return f < 850 ? "laugh" : "relief"; // tertawa kecil lalu berbaring
      case 6: return "shock";
      case 7: return "shock";
      case 8: return "nervous"; // menahan napas
      case 9: return "shock";
      case 10: return "shock";
      case 11: return "neutral"; // mengerti
      case 12: return "nervous"; // tangan gemetar
      case 13: return "relief";
      case 14: return "neutral";
      case 15: return "nervous"; // sesajen masih hangat, bukan buatannya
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
    const showMoon = light === "night";
    this.moonDisc.visible = showMoon; this.moonHalo.visible = showMoon;
    this.moonDisc.position.copy(cam.position).addScaledVector(MOON_DIR, 900);
    this.moonDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.9)));
    this.moonHalo.position.copy(this.moonDisc.position); this.moonHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(5)));
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i];
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      m.position.x += Math.sin(t * 0.02 + i * 2.1) * 0.01; // gerak ambient sangat halus
    }
    // daun bambu goyang halus di SEMUA shot (anti-frozen sejak awal + outro)
    for (const lf of this.leaves) {
      const u = lf.userData as { ph: number; y0: number };
      lf.rotation.z = 0.045 * Math.sin(t * 0.9 + u.ph);
      lf.rotation.y = Math.atan2(cam.position.x - lf.position.x, cam.position.z - lf.position.z);
      lf.position.y = u.y0 + 0.03 * Math.sin(t * 0.7 + u.ph * 1.3);
    }
    this.fireflies.update(t, 1920);
    // lampu minyak: menyala senja+malam (denyut halus), redup pagi
    const lampK = (light === "night" ? 1 : id >= 14 ? 0.25 : 0.8) * (1 + 0.07 * Math.sin(t * 5.3));
    this.lampLight.intensity = 7 * lampK;
    this.lampGlow.visible = lampK > 0.3;
    (this.lampGlow.material as THREE.SpriteMaterial).opacity = 0.55 * lampK;
    (this.lampBulb.material as THREE.MeshBasicMaterial).color.setRGB(2.9 * lampK, 1.5 * lampK, 0.5 * lampK);

    // ---- api titik ANTAR-SHOT: posisi statis per flight (berubah saat cut),
    // hanya F8 membesar perlahan + F13 mengecil padam (narasi). Bukan beam. ----
    let orb: [number, number, number, number] | null = null; // x,y,z,scale
    if (id === 1) orb = [-2.05, 1.85, -5.9, 0.55]; // hook: api jauh di antara bambu
    else if (id === 6) orb = [0.55, 2.02, -6.1, 0.62]; // melayang diam di kejauhan
    else if (id === 7) orb = [0.75, 1.58, -4.35, 0.8]; // sesudah berkedip: sudah lebih dekat
    else if (id === 8) { const u = smooth((f - 1305) / 158); orb = [0.52, 1.3, -3.05, 0.75 + u * 0.6]; } // berhenti depan pondok, membesar
    else if (id === 13) { const u = smooth((f - 2380) / 197); orb = [1.5, 1.5, -5.6, 0.65 * (1 - u)]; } // cahaya padam di antara bambu
    const showOrb = !!orb && orb[3] > 0.04;
    this.orbCore.visible = showOrb; this.orbHalo.visible = showOrb;
    if (orb && showOrb) {
      const flick = 1 + 0.09 * Math.sin(t * 6.1);
      this.orbCore.position.set(orb[0], orb[1] + 0.03 * Math.sin(t * 1.7), orb[2]);
      this.orbCore.scale.setScalar(0.34 * orb[3] * flick);
      this.orbHalo.position.copy(this.orbCore.position);
      this.orbHalo.scale.setScalar(0.95 * orb[3] * flick);
    }

    // potongan kuku: lantai F1+F3..F11, tanah F12+, sesajen menggantikan F14/F15
    this.nailFloor.visible = id === 1 || (id >= 3 && id <= 11);
    this.nailSoil.visible = id >= 12 && id <= 13;
    this.sesajen.visible = id >= 14;
    this.steam.forEach((st, i) => {
      st.visible = id >= 14;
      if (st.visible) {
        const u = ((t * 0.22 + i / 3) % 1);
        st.position.set(0.18 + 0.05 * Math.sin(t * 1.4 + i * 2.1), 0.28 + u * 0.55, -3.52);
        st.scale.setScalar(0.16 + u * 0.3);
        (st.material as THREE.SpriteMaterial).opacity = 0.2 * (1 - u);
      }
    });

    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof WAYAN, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; veil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; headTilt?: number; yawOff?: number; fireK?: number } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const fireK = opts.fireK ?? 1;
      const key = `F|${outfit === LEAK ? "lea" : "way"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.veil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0, headTilt: opts.headTilt ?? 0, fireK: q(fireK, 40) })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, headTilt: opts.headTilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.veil) {
          // LEAK VEIL (rig Ep 8, C14/C15): rambut api FLAT membingkai wajah pucat,
          // DUA MATA BESAR menyala, tepat DUA lengan tebal. fireK mengecilkan
          // rambut api (F13) — bentuk datar, bukan partikel.
          const fy = (yy: number) => 385 + (yy - 385) * fireK;
          const flame = (pts: [number, number][]) => pts.map(([px, py]) => [px, fy(py)] as [number, number]);
          p.poly(flame([[205, 380], [215, 330], [245, 300], [235, 270], [270, 285], [290, 250], [305, 280], [330, 245], [345, 285], [375, 265], [365, 300], [395, 330], [390, 380], [405, 430], [390, 470], [400, 510], [380, 540], [360, 520], [340, 545], [300, 555], [260, 545], [240, 520], [220, 540], [200, 510], [210, 470], [195, 430]]), "#d94f1e", 4);
          p.poly(flame([[235, 380], [250, 330], [275, 300], [300, 275], [325, 300], [350, 330], [365, 380], [355, 430], [340, 470], [300, 485], [260, 470], [245, 430]]), "#e8702a", 3);
          p.poly([[205, 560], [240, 540], [300, 530], [360, 540], [395, 560], [410, 650], [405, 750], [420, 850], [410, 940], [400, 975], [200, 975], [190, 940], [180, 850], [195, 750], [190, 650]], "#5a2020", 4);
          p.band([[195, 940], [405, 940]], "#3a1414", 10, 1.5);
          p.ell(300, 445, 58, 68, "#d9b48f", 2.5);
          if (blink >= 1) {
            p.stroke([[238, 452], [278, 452]], 5, "#8a1414");
            p.stroke([[322, 452], [362, 452]], 5, "#8a1414");
          } else {
            const eyeRy = 27 * (1 - blink);
            p.ell(258, 452, 26, eyeRy + 4, "#ff7a1a", 2);
            p.ell(342, 452, 26, eyeRy + 4, "#ff7a1a", 2);
            p.ell(258, 452, 22, eyeRy, "#c22a12", 2.5);
            p.ell(342, 452, 22, eyeRy, "#c22a12", 2.5);
            p.dot(251, 443, 3, "#ffffff");
            p.dot(335, 443, 3, "#ffffff");
          }
          p.line([[285, 520], [315, 520]], "#5a2010", 4);
          // tepat DUA lengan tebal di sisi gaun (hideArms menekan pasangan stik)
          p.line([[210, 610], [185, 700], [165, 778]], "#7a3a28", 24);
          p.line([[390, 610], [415, 700], [435, 778]], "#7a3a28", 24);
          p.dot(165, 778, 12, "#7a3a28");
          p.dot(435, 778, 12, "#7a3a28");
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };

    // ---- WAYAN ----
    const breath = 0.008 * Math.sin(t * 1.5);
    let wx = -0.45, wz = SIT_Z;
    if (id === 2) {
      const u = smooth((f - 127) / 195);
      wx = -1.0 + u * 0.65; wz = -2.7 - u * 1.0;
      place(this.wayan, wx, SIT_Y, wz, WAYAN, "neutral", 47, { mode: "stroll", phase: 2.2 * u, yawOff: 0.25 });
    } else if (id === 12) {
      // berlutut di tanah depan pondok, tangan gemetar (goyang sangat halus)
      wx = -0.25 + 0.012 * Math.sin(t * 9); wz = -2.55;
      place(this.wayan, wx, SIT_Y - 0.02, wz, WAYAN, this.exprWayan(id, f), 47,
        { mode: "sit", scale: 0.94, tilt: 9, headTilt: 12, yawOff: 0.3 });
    } else if (id === 10) {
      wx = -0.72; wz = -4.35; // mundur sampai punggung menempel dinding pondok
      place(this.wayan, wx, SIT_Y + breath, wz, WAYAN, this.exprWayan(id, f), 47,
        { mode: "sit", tilt: -4, yawOff: 0.35 });
    } else if (id === 5) {
      place(this.wayan, wx, SIT_Y + breath, wz, WAYAN, this.exprWayan(id, f), 47,
        { mode: "sit", tilt: f < 850 ? 3 : 10, headTilt: f < 850 ? 0 : 7, yawOff: 0.15 });
    } else if (id === 1 || id === 3) {
      // duduk lantai pondok, tangan di pangkuan, menunduk (memotong — tanpa gunting)
      place(this.wayan, wx, SIT_Y + breath, wz, WAYAN, this.exprWayan(id, f), 47,
        { mode: "sit", tilt: 5, headTilt: 10, yawOff: 0.2 });
    } else if (id === 14 || id === 15) {
      place(this.wayan, wx, SIT_Y + breath, wz, WAYAN, this.exprWayan(id, f), 47,
        { mode: "sit", tilt: 4, headTilt: 8, yawOff: 0.3 });
    } else {
      place(this.wayan, wx, SIT_Y + breath, wz, WAYAN, this.exprWayan(id, f), 47,
        { mode: "sit", tilt: 2, yawOff: 0.3 });
    }
    this.shadowW.position.set(wx, (id === 12 ? -0.005 : 0.012), wz + 0.05);

    // ---- LEAK: muncul F9, diam menghadap Wayan F10-F12, mundur+padam F13 ----
    const showLeak = id === 9 || id === 10 || id === 11 || id === 12 || id === 13;
    this.leak.mesh.visible = showLeak;
    this.shadowL.visible = showLeak;
    if (showLeak) {
      const sway = 0.02 * Math.sin(t * 1.1);
      let lx = 0.62, lz = -2.85, fireK = 1 + 0.03 * Math.sin(t * 5.7);
      if (id === 13) {
        const u = smooth((f - 2380) / 197);
        lx = 0.62 + u * 0.5; lz = -2.85 - u * 1.4; // mundur selangkah ke bambu
        fireK = 1 - u * 0.62; // rambut api flat mengecil
      }
      place(this.leak, lx, sway, lz, LEAK, "neutral", 61,
        { mode: "sit", veil: true, hideLegs: true, hideArms: true, scale: 1.0, yawOff: -0.3, fireK });
      this.shadowL.position.set(lx, -0.005, lz + 0.05);
    }
    this.pool.flush();
    if (showLeak) this.leak.bind();
    this.wayan.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: return this.focus.set(-0.6, 1.1, -3.4);
      case 6: return this.focus.set(0.2, 1.15, -4.4);
      case 9: case 10: case 11: case 13: return this.focus.set(0.15, 1.1, -3.4);
      case 12: return this.focus.set(0.0, 0.85, -2.8);
      default: return this.focus.set(-0.3, 1.05, -3.85);
    }
  }
}
