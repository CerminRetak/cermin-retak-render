// The "KKN di Desa Penari" world: mata air keramat — bidang air gelap datar
// bertekstur + cincin riak, batu-batu tepi, pohon besar, jalan setapak
// mengerucut ke satu vanishing point, posko kecil kiri-belakang, sesajen
// statis di batu. SATU manusia Rani; teman + kepala desa hanya narasi.
// Penari: tepat 2 mata besar + tepat 2 lengan, selendang STATIS terhampar
// di bahu/badan, pose tari berubah ANTAR-SHOT. Pagi: selendang terlipat
// statis di tas tari di tanah. TANPA prop dipegang, TANPA beam, C1 TANPA
// kabut. Ambient halus semua shot incl. outro: riak air, daun goyang,
// kunang-kunang, napas. Bayangan kontak datar sejajar (C13).
import * as THREE from "three";
import { bodyFront, RANI, PENARI, Expr } from "./toon";
import { lam, V, boxGeo } from "./build";
import { ctex, cloudHD, grassHD, planksHD, rep, roofHD } from "./paint";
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
const SIT_Y = 0;
const SIT_Z = -4.0;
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
const waterTex = () => ctex("mataAir39", 512, 256, (g, r) => {
  g.fillStyle = "#12303e"; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = r() > 0.5 ? "rgba(120,190,210,0.20)" : "rgba(40,90,110,0.35)";
    g.lineWidth = 1.5 + r() * 2.5;
    const y = r() * 256, x = r() * 512, len = 30 + r() * 110;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + len / 2, y + (r() - 0.5) * 10, x + len, y); g.stroke();
  }
  for (let i = 0; i < 500; i++) { g.fillStyle = "rgba(200,235,245,0.14)"; g.fillRect(r() * 512, r() * 256, 2, 1.4); }
});
const barkTex = () => ctex("bark39", 128, 256, (g, r) => {
  g.fillStyle = "#63462e"; g.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 130; i++) {
    g.strokeStyle = r() > 0.5 ? "rgba(120,90,55,0.5)" : "rgba(35,22,14,0.6)";
    g.lineWidth = 2 + r() * 3;
    const x = r() * 128; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 22, 256); g.stroke();
  }
});
const leafTex = () => ctex("daun39", 256, 256, (g, r) => {
  g.clearRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) {
    const x = 128 + (r() - 0.5) * 170, y = 128 + (r() - 0.5) * 170;
    g.fillStyle = r() > 0.45 ? "rgba(34,74,36,0.95)" : "rgba(58,108,46,0.95)";
    g.beginPath(); g.ellipse(x, y, 16 + r() * 24, 8 + r() * 12, r() * 3, 0, 7); g.fill();
  }
});
const soilTex = () => ctex("soil39", 256, 256, (g, r) => {
  g.fillStyle = "#54402a"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1700; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(165,130,80,0.20)" : "rgba(30,20,12,0.25)";
    g.fillRect(r() * 256, r() * 256, 2.5, 2.5);
  }
  for (let i = 0; i < 50; i++) {
    g.fillStyle = "rgba(150,150,145,0.5)";
    g.beginPath(); g.ellipse(r() * 256, r() * 256, 3 + r() * 5, 2 + r() * 3, r() * 3, 0, 7); g.fill();
  }
});
const stoneTex = () => ctex("batu39", 256, 256, (g, r) => {
  g.fillStyle = "#6a6f72"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(190,195,195,0.18)" : "rgba(45,50,52,0.22)";
    g.fillRect(r() * 256, r() * 256, 3, 3);
  }
  for (let i = 0; i < 26; i++) { g.fillStyle = "rgba(80,120,60,0.35)"; g.beginPath(); g.ellipse(r() * 256, r() * 256, 8 + r() * 16, 4 + r() * 7, r() * 3, 0, 7); g.fill(); }
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private rani = new Actor(this.root);
  private penari = new Actor(this.root);
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private lampLight: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private lampGlow: THREE.Sprite;
  private tas = new THREE.Group();
  private selendangTas = new THREE.Group();
  private rings: THREE.Mesh[] = [];
  private leaves: THREE.Mesh[] = [];
  private shadowR: THREE.Mesh; private shadowP: THREE.Mesh;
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
    this.lampLight = new THREE.PointLight("#ffb45e", 6, 13, 1.6);
    this.lampLight.position.set(-2.55, 1.7, -6.4);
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
    // tanah + jalan setapak tengah ke mata air (satu vanishing point)
    const gtex = grassHD(); rep(gtex, 60, 60);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), lam("ground39", () => ({ map: gtex, color: "#3f5238" })));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.04, -14); ground.receiveShadow = true;
    R.add(ground);
    const path = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 15), lam("soil39m", () => ({ map: soilTex(), color: "#ffffff" })));
    (path.material as THREE.MeshLambertMaterial).map!.repeat.set(1, 6);
    path.rotation.x = -Math.PI / 2; path.position.set(-0.15, -0.02, -1.2); path.receiveShadow = true;
    R.add(path);
    // mata air: bidang gelap datar bertekstur + tepi tanah basah
    const wet = new THREE.Mesh(new THREE.CircleGeometry(1, 40), lam("wet39", () => ({ map: soilTex(), color: "#6a5638" })));
    wet.rotation.x = -Math.PI / 2; wet.scale.set(2.95, 1.42, 1); wet.position.set(0.2, -0.005, -4.85); wet.receiveShadow = true;
    R.add(wet);
    const poolM = lam("mataAir39m", () => ({ map: waterTex(), color: "#bfe2ee" }));
    const pool = new THREE.Mesh(new THREE.CircleGeometry(1, 44), poolM);
    pool.rotation.x = -Math.PI / 2; pool.scale.set(2.62, 1.22, 1); pool.position.set(0.2, 0.012, -4.85); pool.receiveShadow = true;
    R.add(pool);
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.0, 44),
        new THREE.MeshBasicMaterial({ color: "#cfeef8", transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(0.2, 0.025 + i * 0.004, -4.85); ring.layers.set(NOINK);
      this.rings.push(ring); R.add(ring);
    }
    // batu-batu tepi mata air (bertekstur, berlumut)
    const stoneM = lam("batu39m", () => ({ map: stoneTex(), color: "#ffffff" }));
    let seed = 39;
    const rr = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const rock = (x: number, z: number, s: number) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(s, 12, 9), stoneM);
      m.scale.set(1.25, 0.55, 0.9); m.position.set(x, s * 0.22, z); m.rotation.y = rr() * 3;
      m.castShadow = false; m.receiveShadow = true; R.add(m); return m;
    };
    rock(-2.15, -4.35, 0.42); rock(-1.75, -5.35, 0.55); rock(2.35, -4.5, 0.5); rock(2.0, -5.6, 0.66);
    rock(-0.9, -5.95, 0.4); rock(1.15, -6.05, 0.46); rock(2.75, -3.75, 0.34); rock(-2.55, -3.7, 0.3);
    const sesajenRock = rock(1.28, -3.62, 0.3);
    void sesajenRock;
    // sesajen statis di batu tepi (penanda keramat, tidak dipegang)
    const takir = new THREE.Mesh(boxGeo(V(-0.17, 0, -0.13), V(0.17, 0.07, 0.13)), new THREE.MeshLambertMaterial({ color: "#4a7a34" }));
    takir.position.set(1.28, 0.19, -3.62); R.add(takir);
    ["#e86a8a", "#f2d24a", "#ffffff", "#c94a6a"].forEach((c, i) => {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshBasicMaterial({ color: c }));
      fl.position.set(1.19 + (i % 2) * 0.17, 0.29, -3.68 + Math.floor(i / 2) * 0.12); R.add(fl);
    });
    // pohon: batang bertekstur kulit + rumpun daun goyang halus (ambient)
    const barkM = lam("bark39m", () => ({ map: barkTex(), color: "#ffffff" }));
    (barkM.map as THREE.Texture).repeat.set(2, 3);
    const leafM = new THREE.MeshBasicMaterial({ map: leafTex(), transparent: true, side: THREE.DoubleSide, depthWrite: false });
    const tree = (x: number, z: number, h: number, rad: number, canopy: number) => {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.72, rad, h, 10), barkM);
      trunk.position.set(x, h / 2 - 0.04, z); trunk.castShadow = false; trunk.receiveShadow = true; R.add(trunk);
      for (let i = 0; i < 3; i++) {
        const lf = new THREE.Mesh(new THREE.PlaneGeometry(canopy, canopy * 0.82), leafM);
        lf.position.set(x + (rr() - 0.5) * canopy * 0.55, h * (0.78 + i * 0.13), z + (rr() - 0.5) * 0.4);
        lf.userData = { ph: rr() * 6.28, y0: lf.position.y }; lf.layers.set(NOINK);
        this.leaves.push(lf); R.add(lf);
      }
    };
    tree(2.05, -5.35, 4.6, 0.30, 3.1); // pohon besar penari
    tree(-2.7, -5.9, 4.2, 0.24, 2.7);
    for (let i = 0; i < 7; i++) tree(-5.4 + i * 1.8 + rr() * 0.5, -8.6 - rr() * 1.8, 5 + rr() * 1.6, 0.2 + rr() * 0.08, 2.6 + rr());
    tree(-3.6, -3.4, 4.4, 0.2, 2.4); tree(3.7, -3.2, 4.4, 0.2, 2.4);
    const bushM = lam("bush39", () => ({ map: leafTex(), color: "#7a9a6a" }));
    for (let i = 0; i < 9; i++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.85 + rr() * 0.5, 12, 9), bushM);
      b.scale.set(1.35, 0.62, 0.8); b.position.set(-5.2 + i * 1.3 + rr() * 0.4, 0.32, -7.4 - rr() * 0.7);
      b.castShadow = false; b.receiveShadow = true; R.add(b);
    }
    // posko KKN kecil kiri-belakang (dinding plester/kayu + atap genteng + jendela hangat)
    const wallM = lam("poskoWall39", () => ({ map: planksHD(), color: "#c8b294" }));
    const house = new THREE.Mesh(boxGeo(V(-3.65, 0, -7.6), V(-1.85, 1.85, -6.35)), wallM);
    house.castShadow = false; house.receiveShadow = true; R.add(house);
    const roofM = lam("poskoRoof39", () => ({ map: roofHD("#5a3a26"), color: "#ffffff" }));
    for (const s of [-1, 1]) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.09, 1.05), roofM);
      slab.position.set(-2.75, 2.22, -6.98 + s * 0.44); slab.rotation.x = s * 0.5; slab.castShadow = false; R.add(slab);
    }
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.62), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.15, 0.45) }));
    win.position.set(-2.55, 1.15, -6.33); R.add(win);
    this.lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.5, 0.9, 0.4), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55 }));
    this.lampGlow.position.set(-2.55, 1.15, -6.25); this.lampGlow.scale.setScalar(1.15); this.lampGlow.layers.set(NOINK);
    R.add(this.lampGlow);
    // tas tari statis di tanah + selendang terlipat statis di atasnya (pagi)
    const tasBody = new THREE.Mesh(boxGeo(V(-0.34, 0, -0.2), V(0.34, 0.44, 0.2)),
      lam("tas39", () => ({ map: planksHD(), color: "#2e5a6a" })));
    tasBody.castShadow = false; tasBody.receiveShadow = true; this.tas.add(tasBody);
    const flap = new THREE.Mesh(boxGeo(V(-0.36, 0.4, -0.22), V(0.36, 0.5, 0.05)),
      new THREE.MeshLambertMaterial({ color: "#24485a" }));
    flap.rotation.x = -0.5; flap.position.set(0, 0.08, -0.1); this.tas.add(flap);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.028, 8, 20, Math.PI), new THREE.MeshLambertMaterial({ color: "#1c3644" }));
    strap.position.set(0, 0.46, 0); this.tas.add(strap);
    const foldCols = ["#e8b23a", "#b03a4a", "#e8b23a"];
    foldCols.forEach((c, i) => {
      const fold = new THREE.Mesh(boxGeo(V(-0.26 + i * 0.015, 0.44 + i * 0.055, -0.15), V(0.26 - i * 0.015, 0.5 + i * 0.055, 0.15)),
        new THREE.MeshLambertMaterial({ color: c }));
      this.selendangTas.add(fold);
    });
    this.tas.add(this.selendangTas);
    this.tas.position.set(0.08, 0, -3.12); this.tas.scale.setScalar(0.82);
    R.add(this.tas);
    const shadowM = new THREE.MeshBasicMaterial({ color: "#0a0f0a", transparent: true, opacity: 0.42, depthWrite: false });
    this.shadowR = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), shadowM);
    this.shadowP = new THREE.Mesh(new THREE.CircleGeometry(0.46, 20), shadowM.clone());
    for (const sh of [this.shadowR, this.shadowP]) {
      sh.rotation.x = -Math.PI / 2; sh.scale.set(1, 0.55, 1); sh.layers.set(NOINK); R.add(sh);
    }
    this.fireflies = dust(60, [16, 4, 14], "#c8e08a", 4);
    this.fireflies.pts.position.set(0, 1.8, -4.5);
    R.add(this.fireflies.pts);
  }

  private exprRani(id: number): Expr {
    switch (id) {
      case 1: case 6: case 7: return "laugh";
      case 2: return "neutral";
      case 3: case 4: case 11: case 15: case 16: case 17: case 20: return "nervous";
      case 19: return "nervous";
      case 18: return "nervous";
      default: return "shock";
    }
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, light = lightForFlight(id), L = LIGHTS[light], K = LOOK[light];
    const focus0 = this.focusFor(id);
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
      m.position.x += Math.sin(t * 0.02 + i * 2.1) * 0.01;
    }
    for (const lf of this.leaves) {
      const u = lf.userData as { ph: number; y0: number };
      lf.rotation.z = 0.04 * Math.sin(t * 0.85 + u.ph);
      lf.rotation.y = Math.atan2(cam.position.x - lf.position.x, cam.position.z - lf.position.z);
      lf.position.y = u.y0 + 0.03 * Math.sin(t * 0.7 + u.ph * 1.3);
    }
    this.fireflies.update(t, 1920);
    const lampK = (light === "night" ? 1 : 0.35) * (1 + 0.06 * Math.sin(t * 4.7));
    this.lampLight.intensity = 6 * lampK;
    (this.lampGlow.material as THREE.SpriteMaterial).opacity = 0.5 * lampK;
    // riak mata air: cincin membesar halus di SEMUA shot (ambient, bukan kabut);
    // F8-F11 lebih kuat (air bergerak sendiri membentuk lingkaran)
    const ringK = id >= 8 && id <= 11 ? 1.5 : 0.8;
    this.rings.forEach((ring, i) => {
      const u = (t * 0.16 + i / 3) % 1;
      const s = 0.35 + u * 2.0;
      ring.scale.set(s, s * 0.47, 1);
      (ring.material as THREE.MeshBasicMaterial).opacity = 0.34 * ringK * (1 - u);
    });
    // tas: F2 (datang) + F20/F21 (pagi posko); selendang terlipat hanya pagi
    this.tas.visible = id === 2 || id === 19 || id === 20 || id === 21;
    this.selendangTas.visible = id === 19 || id === 20 || id === 21;

    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof RANI, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; veil?: boolean; dance?: number; hideLegs?: boolean; hideArms?: boolean; tilt?: number; headTilt?: number; yawOff?: number; pose?: number; smile?: boolean } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const key = `F|${outfit === PENARI ? "pen" : "ran"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.veil, dance: opts.dance ?? -1, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0, headTilt: opts.headTilt ?? 0, pose: opts.pose ?? 0, smile: !!opts.smile })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, headTilt: opts.headTilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.dance !== undefined) {
          // lengan tari Rani: tepat DUA, pose statis per shot (antar-shot berubah)
          if (opts.dance === 0) {
            p.line([[215, 615], [150, 540], [120, 445]], "#1f7a8a", 26);
            p.line([[385, 615], [455, 665], [490, 745]], "#1f7a8a", 26);
            p.dot(120, 445, 13, "#eec39e"); p.dot(490, 745, 13, "#eec39e");
          } else {
            p.line([[215, 615], [145, 670], [110, 755]], "#1f7a8a", 26);
            p.line([[385, 615], [450, 535], [482, 440]], "#1f7a8a", 26);
            p.dot(110, 755, 13, "#eec39e"); p.dot(482, 440, 13, "#eec39e");
          }
        }
        if (opts.veil) {
          // PENARI VEIL: rambut panjang + sanggul, wajah pucat DUA MATA BESAR,
          // kostum tari marun, selendang emas STATIS terhampar bahu->pinggang
          // + panel gantung di sisi (tidak dipegang tangan), tepat DUA lengan
          // tebal dengan pose tari statis per shot.
          p.poly([[222, 305], [232, 242], [368, 242], [378, 305], [402, 470], [396, 705], [364, 762], [330, 705], [270, 705], [236, 762], [204, 705], [198, 470]], "#14100e", 4);
          p.ell(300, 238, 44, 36, "#14100e", 3);
          p.dot(342, 226, 9, "#e8b23a");
          p.poly([[205, 565], [245, 540], [355, 540], [395, 565], [412, 700], [420, 855], [408, 975], [192, 975], [180, 855], [188, 700]], "#7a1f2b", 4);
          p.band([[192, 735], [408, 735]], "#e8b23a", 16, 1.5);
          p.band([[198, 905], [402, 905]], "#5a1420", 12, 1.5);
          // selendang statis: pita diagonal bahu kanan -> pinggang kiri + panel sisi
          p.poly([[368, 548], [402, 575], [255, 745], [218, 718]], "#e8b23a", 3);
          p.poly([[368, 548], [384, 562], [240, 732], [224, 720]], "#b03a4a", 2);
          p.poly([[218, 712], [252, 738], [242, 905], [205, 880]], "#e8b23a", 3);
          p.ell(300, 422, 58, 68, "#f2e2cc", 2.5);
          if (blink >= 1) {
            p.stroke([[234, 428], [280, 428]], 6, "#3a1a1a");
            p.stroke([[320, 428], [366, 428]], 6, "#3a1a1a");
          } else {
            const eyeRy = 36 * (1 - blink);
            p.ell(257, 428, 31, eyeRy + 6, "#ffffff", 2);
            p.ell(343, 428, 31, eyeRy + 6, "#ffffff", 2);
            const pupilRy = Math.max(4, eyeRy * 0.62);
            p.ell(257, 432, 16, pupilRy, "#1c1014", 2);
            p.ell(343, 432, 16, pupilRy, "#1c1014", 2);
            p.dot(251, 420, 4, "#ffffff");
            p.dot(337, 420, 4, "#ffffff");
          }
          p.stroke([[238, 378], [278, 370]], 5, "#2a1414");
          p.stroke([[322, 370], [362, 378]], 5, "#2a1414");
          if (opts.smile) p.stroke([[266, 484], [292, 506], [316, 506], [336, 482]], 6, "#8a2432");
          else p.line([[286, 494], [314, 494]], "#8a2432", 4);
          const pose = opts.pose ?? 0;
          if (pose === 1) {
            p.line([[212, 600], [138, 520], [108, 420]], "#f2e2cc", 26);
            p.line([[388, 600], [462, 520], [492, 420]], "#f2e2cc", 26);
            p.dot(108, 420, 13, "#f2e2cc"); p.dot(492, 420, 13, "#f2e2cc");
          } else if (pose === 2) {
            p.line([[212, 600], [140, 545], [112, 452]], "#f2e2cc", 26);
            p.line([[388, 600], [462, 662], [496, 742]], "#f2e2cc", 26);
            p.dot(112, 452, 13, "#f2e2cc"); p.dot(496, 742, 13, "#f2e2cc");
          } else if (pose === 3) {
            p.line([[212, 600], [128, 598], [62, 592]], "#f2e2cc", 26);
            p.line([[388, 600], [448, 685], [472, 762]], "#f2e2cc", 26);
            p.dot(62, 592, 13, "#f2e2cc"); p.dot(472, 762, 13, "#f2e2cc");
          } else {
            p.line([[212, 600], [168, 695], [150, 778]], "#f2e2cc", 26);
            p.line([[388, 600], [432, 695], [450, 778]], "#f2e2cc", 26);
            p.dot(150, 778, 13, "#f2e2cc"); p.dot(450, 778, 13, "#f2e2cc");
          }
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };

    // ---- RANI (satu manusia) ----
    const breath = 0.008 * Math.sin(t * 1.5);
    let rx = -0.62, rz = -3.55;
    if (id === 5) {
      const u = smooth((f - 652) / 274);
      rx = -1.15 + u * 0.53; rz = -3.05 - u * 0.5;
      place(this.rani, rx, breath, rz, RANI, "nervous", 39, { mode: "stroll", phase: 2.4 * u, yawOff: 0.25 });
    } else if (id === 16) {
      rx = -0.55; rz = -3.6;
      place(this.rani, rx, breath, rz, RANI, this.exprRani(id), 39,
        { mode: "stand", hideArms: true, dance: 0, tilt: -4, headTilt: 6, yawOff: 0.2 });
    } else if (id === 19 || id === 20 || id === 21) {
      rx = -0.65; rz = SIT_Z;
      place(this.rani, rx, SIT_Y + breath, rz, RANI, this.exprRani(id), 39,
        { mode: "sit", tilt: 6, headTilt: 10, yawOff: 0.3 });
    } else if (id === 1 || id === 6) {
      place(this.rani, rx, breath, rz, RANI, this.exprRani(id), 39, { mode: "stand", tilt: -3, headTilt: -6, yawOff: 0.25 });
    } else if (id === 7) {
      place(this.rani, rx, breath, rz, RANI, this.exprRani(id), 39, { mode: "stand", tilt: 4, headTilt: 7, yawOff: -0.2 });
    } else if (id === 9) {
      rx = -0.76; rz = -3.75;
      place(this.rani, rx, breath, rz, RANI, this.exprRani(id), 39, { mode: "stand", tilt: 3, headTilt: 9, yawOff: 0.35 });
    } else {
      place(this.rani, rx, breath, rz, RANI, this.exprRani(id), 39, { mode: "stand", tilt: 2, yawOff: 0.25 });
    }
    this.shadowR.position.set(rx, 0.015, rz + 0.05);

    // ---- PENARI ----
    const showPenari = id === 10 || id === 11 || id === 12 || id === 13 || id === 14 || id === 15 || id === 16 || id === 17 || id === 18;
    this.penari.mesh.visible = showPenari;
    this.shadowP.visible = showPenari;
    if (showPenari) {
      const sway = 0.015 * Math.sin(t * 1.1);
      let px = 0.82, pz = -3.95, pose = 0, smile = false, scale = 1.0;
      if (id === 10) { px = 1.08; pz = -4.35; pose = 0; }
      else if (id === 11) { px = 0.74; pz = -3.9; pose = 1; }
      else if (id === 12 || id === 13) { px = 0.7; pz = -3.85; pose = 3; }
      else if (id === 14) { px = 0.30; pz = -3.42; pose = 0; }
      else if (id === 15) { px = 0.66; pz = -3.88; pose = 2; }
      else if (id === 16) { px = 0.72; pz = -3.88; pose = 2; }
      else if (id === 17) { px = 0.74; pz = -3.9; pose = 0; smile = true; }
      else if (id === 18) { px = 1.72; pz = -5.05; pose = 0; scale = 0.92; }
      
      place(this.penari, px, sway, pz, PENARI, "neutral", 53,
        { mode: "stand", veil: true, hideLegs: true, hideArms: true, scale, yawOff: -0.22, pose, smile });
      this.shadowP.position.set(px, 0.015, pz + 0.05);
    }
    this.pool.flush();
    if (showPenari) this.penari.bind();
    this.rani.bind();
    return this.focusFor(id);
  }

  private focusFor(id: number) {
    switch (id) {
      case 9: return this.focus.set(0.0, 0.8, -4.1);
      case 10: case 11: case 12: case 15: case 16: case 17: case 18: case 19: return this.focus.set(0.15, 1.08, -3.9);
      case 14: return this.focus.set(0.0, 1.1, -3.7);
      case 20: case 21: return this.focus.set(-0.35, 0.95, -3.8);
      default: return this.focus.set(-0.35, 1.05, -3.85);
    }
  }
}
