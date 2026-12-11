// The "Jeruk Purut" world (Ep 43): kuburan tua belakang stasiun kecil —
// baris nisan tua + gundukan makam, jalan tanah satu vanishing point,
// stasiun + peron + papan JERUK PURUT kiri-belakang, tiang lampu pool
// elips tanah (bukan beam), pagar kanan, pohon kamboja. SATU manusia
// Darma porter; penjaga kuburan hanya narasi. Pastor veil: tepat 2 lengan,
// kepala digendong kontak PROP-ANCHOR satu canvas, 2 mata besar tak
// berkedip, tanpa gore. Nisan hero blank malam -> PASTOR ANTONIUS + DARMA
// setengah pagi. C1 TANPA kabut, tanpa beam, prop lain tanpa pengecualian.
// Ambient: daun goyang, kunang-kunang, pool lampu berdenyut, napas.
import * as THREE from "three";
import { bodyFront, DARMA, PASTOR, Expr } from "./toon";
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
const waterTex = () => ctex("mataAir43", 512, 256, (g, r) => {
  g.fillStyle = "#12303e"; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = r() > 0.5 ? "rgba(120,190,210,0.20)" : "rgba(40,90,110,0.35)";
    g.lineWidth = 1.5 + r() * 2.5;
    const y = r() * 256, x = r() * 512, len = 30 + r() * 110;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + len / 2, y + (r() - 0.5) * 10, x + len, y); g.stroke();
  }
  for (let i = 0; i < 500; i++) { g.fillStyle = "rgba(200,235,245,0.14)"; g.fillRect(r() * 512, r() * 256, 2, 1.4); }
});
const barkTex = () => ctex("bark43", 128, 256, (g, r) => {
  g.fillStyle = "#63462e"; g.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 130; i++) {
    g.strokeStyle = r() > 0.5 ? "rgba(120,90,55,0.5)" : "rgba(35,22,14,0.6)";
    g.lineWidth = 2 + r() * 3;
    const x = r() * 128; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 22, 256); g.stroke();
  }
});
const leafTex = () => ctex("daun43", 256, 256, (g, r) => {
  g.clearRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) {
    const x = 128 + (r() - 0.5) * 170, y = 128 + (r() - 0.5) * 170;
    g.fillStyle = r() > 0.45 ? "rgba(34,74,36,0.95)" : "rgba(58,108,46,0.95)";
    g.beginPath(); g.ellipse(x, y, 16 + r() * 24, 8 + r() * 12, r() * 3, 0, 7); g.fill();
  }
});
const soilTex = () => ctex("soil43", 256, 256, (g, r) => {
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
const stoneTex = () => ctex("batu43", 256, 256, (g, r) => {
  g.fillStyle = "#6a6f72"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(190,195,195,0.18)" : "rgba(45,50,52,0.22)";
    g.fillRect(r() * 256, r() * 256, 3, 3);
  }
  for (let i = 0; i < 26; i++) { g.fillStyle = "rgba(80,120,60,0.35)"; g.beginPath(); g.ellipse(r() * 256, r() * 256, 8 + r() * 16, 4 + r() * 7, r() * 3, 0, 7); g.fill(); }
});


const nisanTex = (named: boolean) => ctex(named ? "nisanNama43" : "nisanBlank43", 256, 384, (g, r) => {
  g.fillStyle = "#a8adb0"; g.fillRect(0, 0, 256, 384);
  for (let i = 0; i < 1400; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(205,208,205,0.20)" : "rgba(55,58,60,0.24)";
    g.fillRect(r() * 256, r() * 384, 3, 3);
  }
  for (let i = 0; i < 18; i++) { g.fillStyle = "rgba(80,120,60,0.30)"; g.beginPath(); g.ellipse(r() * 256, 300 + r() * 84, 10 + r() * 18, 5 + r() * 8, r() * 3, 0, 7); g.fill(); }
  g.strokeStyle = "rgba(40,42,44,0.55)"; g.lineWidth = 6; g.strokeRect(14, 14, 228, 356);
  if (named) {
    g.fillStyle = "#2c2c30"; g.textAlign = "center";
    g.save(); g.translate(128, 118); g.rotate(-0.045);
    g.font = "bold 44px Georgia, serif"; g.fillText("PASTOR", 0, 0);
    g.font = "bold 40px Georgia, serif"; g.fillText("ANTONIUS", 0, 52);
    g.restore();
    g.save(); g.translate(128, 252); g.rotate(-0.03);
    g.font = "bold 42px Georgia, serif"; g.fillStyle = "rgba(44,44,48,0.88)";
    g.fillText("DAR", -34, 0);
    g.font = "bold 42px Georgia, serif"; g.fillStyle = "rgba(44,44,48,0.28)";
    g.fillText("MA", 44, 0);
    g.restore();
  }
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private darma = new Actor(this.root);
  private pastor = new Actor(this.root);
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private lampLight: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private lampGlow: THREE.Sprite;
  private lampPool: THREE.Mesh;
  private nisanBlank: THREE.Mesh; private nisanNamed: THREE.Mesh;
  private leaves: THREE.Mesh[] = [];
  private shadowD: THREE.Mesh; private shadowP: THREE.Mesh;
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
    this.lampLight = new THREE.PointLight("#ffb45e", 7, 14, 1.6);
    this.lampLight.position.set(-1.85, 2.45, -5.2);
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
    // tanah rumput bertekstur + jalan tanah tengah (satu vanishing point)
    const gtex = grassHD(); rep(gtex, 60, 60);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), lam("ground43", () => ({ map: gtex, color: "#3a4c34" })));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.04, -14); ground.receiveShadow = true;
    R.add(ground);
    const path = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 15), lam("soil43m", () => ({ map: soilTex(), color: "#ffffff" })));
    (path.material as THREE.MeshLambertMaterial).map!.repeat.set(1, 6);
    path.rotation.x = -Math.PI / 2; path.position.set(-0.1, -0.02, -1.2); path.receiveShadow = true;
    R.add(path);
    // gundukan makam tanah di baris nisan
    let seed = 43;
    const rr = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const moundM = lam("mound43", () => ({ map: soilTex(), color: "#7a6a4c" }));
    const stoneM = lam("batu43m", () => ({ map: stoneTex(), color: "#d8dbd6" }));
    const nisan = (x: number, z: number, s: number, tilt: number) => {
      const grp = new THREE.Group();
      const mound = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 9), moundM);
      mound.scale.set(1.15, 0.28, 1.7); mound.position.set(0, 0.0, 0.42); mound.receiveShadow = true; grp.add(mound);
      const slab = new THREE.Mesh(boxGeo(V(-0.26, 0, -0.07), V(0.26, 0.72, 0.07)), stoneM);
      slab.castShadow = false; slab.receiveShadow = true; grp.add(slab);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.14, 18, 1, false, 0, Math.PI), stoneM);
      cap.rotation.z = Math.PI / 2; cap.rotation.y = Math.PI / 2; cap.position.set(0, 0.72, 0); grp.add(cap);
      grp.position.set(x, 0, z); grp.scale.setScalar(s); grp.rotation.z = tilt; grp.rotation.y = (rr() - 0.5) * 0.22;
      R.add(grp); return grp;
    };
    // baris nisan tua kiri + kanan jalan, mengecil ke vanishing point
    nisan(-1.75, -3.55, 0.95, 0.05); nisan(-2.35, -4.75, 0.9, -0.07); nisan(-1.95, -6.0, 0.85, 0.1);
    nisan(-2.8, -7.3, 0.8, -0.04); nisan(-2.2, -8.6, 0.75, 0.06);
    nisan(1.95, -3.3, 0.92, -0.06); nisan(2.45, -4.9, 0.88, 0.08); nisan(2.05, -6.2, 0.82, -0.09);
    nisan(2.85, -7.5, 0.78, 0.04); nisan(2.3, -8.8, 0.72, -0.05);
    nisan(-0.75, -7.9, 0.7, 0.07); nisan(0.85, -8.4, 0.68, -0.06); nisan(0.05, -9.6, 0.62, 0.03);
    // NISAN HERO tanpa nama (kanan-tengah, dekat pastor) + versi bernama pagi
    const hero = new THREE.Group();
    const hmound = new THREE.Mesh(new THREE.SphereGeometry(0.58, 14, 9), moundM);
    hmound.scale.set(0.95, 0.22, 1.35); hmound.position.set(0, 0, 0.45); hmound.receiveShadow = true; hero.add(hmound);
    const hslab = new THREE.Mesh(boxGeo(V(-0.3, 0, -0.08), V(0.3, 0.86, 0.08)), stoneM);
    hslab.receiveShadow = true; hero.add(hslab);
    const hcap = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.16, 18, 1, false, 0, Math.PI), stoneM);
    hcap.rotation.z = Math.PI / 2; hcap.rotation.y = Math.PI / 2; hcap.position.set(0, 0.86, 0); hero.add(hcap);
    this.nisanBlank = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.78),
      new THREE.MeshLambertMaterial({ map: nisanTex(false), emissive: "#2e2e2e" }));
    this.nisanBlank.position.set(0, 0.46, 0.085); hero.add(this.nisanBlank);
    this.nisanNamed = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.78),
      new THREE.MeshLambertMaterial({ map: nisanTex(true), emissive: "#383838" }));
    this.nisanNamed.position.set(0, 0.46, 0.09); hero.add(this.nisanNamed);
    hero.position.set(0.72, 0, -4.7); hero.scale.setScalar(0.95); hero.rotation.y = -0.1;
    R.add(hero);
    // bunga kamboja jatuh statis di tanah dekat nisan hero (bukan prop dipegang)
    for (let i = 0; i < 7; i++) {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: i % 2 ? "#f2e6c8" : "#e8c85a" }));
      fl.scale.y = 0.45; fl.position.set(0.45 + rr() * 0.8, 0.03, -3.75 - rr() * 0.5); R.add(fl);
    }
    // pohon kamboja tua: batang bengkok bertekstur + daun goyang (ambient)
    const barkM = lam("bark43m", () => ({ map: barkTex(), color: "#ffffff" }));
    (barkM.map as THREE.Texture).repeat.set(2, 3);
    const leafM = new THREE.MeshBasicMaterial({ map: leafTex(), color: "#7d8f6d", transparent: true, side: THREE.DoubleSide, depthWrite: false });
    const tree = (x: number, z: number, h: number, rad: number, canopy: number) => {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.65, rad, h, 10), barkM);
      trunk.position.set(x, h / 2 - 0.04, z); trunk.rotation.z = (rr() - 0.5) * 0.14;
      trunk.castShadow = false; trunk.receiveShadow = true; R.add(trunk);
      for (let i = 0; i < 3; i++) {
        const lf = new THREE.Mesh(new THREE.PlaneGeometry(canopy, canopy * 0.82), leafM);
        lf.position.set(x + (rr() - 0.5) * canopy * 0.55, h * (0.78 + i * 0.13), z + (rr() - 0.5) * 0.4);
        lf.userData = { ph: rr() * 6.28, y0: lf.position.y }; lf.layers.set(NOINK);
        this.leaves.push(lf); R.add(lf);
      }
    };
    tree(2.6, -5.9, 3.9, 0.26, 2.9); tree(-3.1, -6.3, 4.1, 0.24, 2.7);
    for (let i = 0; i < 7; i++) tree(-5.6 + i * 1.85 + rr() * 0.5, -9.2 - rr() * 1.8, 4.8 + rr() * 1.6, 0.19 + rr() * 0.08, 2.6 + rr());
    tree(-3.9, -3.6, 4.2, 0.19, 2.3); tree(3.9, -3.4, 4.2, 0.19, 2.3);
    const bushM = lam("bush43", () => ({ map: leafTex(), color: "#728f60" }));
    for (let i = 0; i < 9; i++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.8 + rr() * 0.5, 12, 9), bushM);
      b.scale.set(1.35, 0.6, 0.8); b.position.set(-5.4 + i * 1.35 + rr() * 0.4, 0.3, -8.0 - rr() * 0.7);
      b.castShadow = false; b.receiveShadow = true; R.add(b);
    }
    // stasiun kecil kiri-belakang: bangunan + atap peron + papan nama + peron
    const wallM = lam("stasiunWall43", () => ({ map: planksHD(), color: "#cbb493" }));
    const station = new THREE.Mesh(boxGeo(V(-4.5, 0, -8.2), V(-2.2, 2.0, -6.7)), wallM);
    station.castShadow = false; station.receiveShadow = true; R.add(station);
    const roofM = lam("stasiunRoof43", () => ({ map: roofHD("#4a3a2c"), color: "#ffffff" }));
    for (const s of [-1, 1]) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.09, 1.15), roofM);
      slab.position.set(-3.35, 2.38, -7.45 + s * 0.48); slab.rotation.x = s * 0.48; slab.castShadow = false; R.add(slab);
    }
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.07, 0.95), roofM);
    canopy.position.set(-3.3, 1.92, -6.25); canopy.rotation.x = 0.22; canopy.castShadow = false; R.add(canopy);
    const platform = new THREE.Mesh(boxGeo(V(-4.6, 0, -6.7), V(-2.0, 0.32, -5.75)),
      lam("peron43", () => ({ map: stoneTex(), color: "#9a958c" })));
    platform.receiveShadow = true; R.add(platform);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.68), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.15, 0.45) }));
    win.position.set(-3.15, 1.22, -6.68); R.add(win);
    const signTex = ctex("papanStasiun43", 512, 96, (g) => {
      g.fillStyle = "#1d3a5f"; g.fillRect(0, 0, 512, 96);
      g.fillStyle = "#f2ead8"; g.textAlign = "center"; g.font = "bold 52px Arial, sans-serif";
      g.fillText("JERUK PURUT", 256, 64);
    });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.32), new THREE.MeshLambertMaterial({ map: signTex }));
    sign.position.set(-3.35, 1.72, -6.66); R.add(sign);
    // tiang lampu stasiun + bola lampu hangat + POOL cahaya elips di tanah (bukan beam)
    const poleM = new THREE.MeshLambertMaterial({ color: "#2c3038" });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 2.55, 10), poleM);
    pole.position.set(-1.85, 1.27, -5.2); pole.castShadow = false; R.add(pole);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.55, 0.7) }));
    bulb.position.set(-1.85, 2.58, -5.2); R.add(bulb);
    const capLamp = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.16, 12), poleM);
    capLamp.position.set(-1.85, 2.76, -5.2); R.add(capLamp);
    this.lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.5, 0.9, 0.4), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55 }));
    this.lampGlow.position.set(-1.85, 2.58, -5.12); this.lampGlow.scale.setScalar(1.25); this.lampGlow.layers.set(NOINK);
    R.add(this.lampGlow);
    this.lampPool = new THREE.Mesh(new THREE.CircleGeometry(1.05, 36),
      new THREE.MeshBasicMaterial({ color: "#ffbe62", transparent: true, opacity: 0.22, depthWrite: false }));
    this.lampPool.rotation.x = -Math.PI / 2; this.lampPool.scale.set(1.15, 0.72, 1);
    this.lampPool.position.set(-1.55, 0.012, -4.55); this.lampPool.layers.set(NOINK);
    R.add(this.lampPool);
    // pagar stasiun kanan-belakang (tiang + palang kayu)
    const fenceM = lam("pagar43", () => ({ map: planksHD(), color: "#6a5138" }));
    for (let i = 0; i < 6; i++) {
      const post = new THREE.Mesh(boxGeo(V(-0.05, 0, -0.05), V(0.05, 1.05, 0.05)), fenceM);
      post.position.set(2.55 + i * 0.02, 0, -3.1 - i * 0.85); post.castShadow = false; R.add(post);
    }
    for (const hy of [0.55, 0.92]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 4.6), fenceM);
      rail.position.set(2.6, hy, -5.2); rail.castShadow = false; R.add(rail);
    }
    const shadowM = new THREE.MeshBasicMaterial({ color: "#0a0f0a", transparent: true, opacity: 0.42, depthWrite: false });
    this.shadowD = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), shadowM);
    this.shadowP = new THREE.Mesh(new THREE.CircleGeometry(0.48, 20), shadowM.clone());
    for (const sh of [this.shadowD, this.shadowP]) {
      sh.rotation.x = -Math.PI / 2; sh.scale.set(1, 0.55, 1); sh.layers.set(NOINK); R.add(sh);
    }
    this.fireflies = dust(50, [15, 4, 13], "#c8e08a", 4);
    this.fireflies.pts.position.set(0, 1.7, -4.6);
    R.add(this.fireflies.pts);
  }

  private exprDarma(id: number): Expr {
    switch (id) {
      case 2: case 3: return "neutral";
      case 10: case 11: return "nervous";
      case 13: case 14: return "shock";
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
    const lampK = (light === "night" ? 1 : 0.22) * (1 + 0.06 * Math.sin(t * 4.7));
    this.lampLight.intensity = 7 * lampK;
    (this.lampGlow.material as THREE.SpriteMaterial).opacity = 0.5 * lampK;
    (this.lampPool.material as THREE.MeshBasicMaterial).opacity = (light === "night" ? 0.22 : 0.05) * (1 + 0.08 * Math.sin(t * 4.7));
    // nisan hero: blank malam, bernama pagi (F13+)
    this.nisanBlank.visible = id < 13;
    this.nisanNamed.visible = id >= 13;

    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof DARMA, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; veil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; headTilt?: number; yawOff?: number; bow?: number } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const key = `F|${outfit === PASTOR ? "pas" : "dar"}|${fkey({ expr, blink: outfit === PASTOR ? 0 : blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.veil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0, headTilt: opts.headTilt ?? 0, bow: opts.bow ?? 0 })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink: outfit === PASTOR ? 0 : blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, headTilt: opts.headTilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.veil) {
          // PASTOR VEIL: hapus kepala bodyFront di atas bahu (tanpa kepala di
          // leher, TANPA gore — kerah tinggi tertutup), jubah hitam panjang,
          // tepat DUA lengan: kiri menggantung, kanan menggendong kepala di
          // pangkuan. Kepala + lengan satu canvas yang sama (PROP-ANCHOR):
          // lengan bawah horizontal MENOPANG kepala dari bawah (overlap),
          // tangan menempel sisi kepala — kontak tidak bisa melayang.
          // Kepala tepat DUA mata besar, TIDAK berkedip (narasi).
          const g = p.g;
          g.globalCompositeOperation = "destination-out";
          g.fillRect(0, 0, 600, 376);
          g.globalCompositeOperation = "source-over";
          const bow = opts.bow ?? 0;
          // jubah panjang
          p.poly([[214, 392 + bow], [238, 356 + bow], [276, 338 + bow], [324, 338 + bow], [362, 356 + bow], [386, 392 + bow], [404, 560], [428, 975], [172, 975], [196, 560]], "#1e1e26", 4);
          p.poly([[262, 380 + bow], [338, 380 + bow], [352, 975], [248, 975]], "#23232c", 2);
          // kerah tinggi tertutup + kerah putih pastor (tanpa gore)
          p.ell(300, 362 + bow, 46, 20, "#101014", 3);
          p.poly([[268, 352 + bow], [332, 352 + bow], [320, 402 + bow], [280, 402 + bow]], "#e8e2d2", 3);
          p.poly([[288, 360 + bow], [312, 360 + bow], [308, 396 + bow], [292, 396 + bow]], "#17171d", 2);
          for (let i = 0; i < 4; i++) p.dot(300, 470 + i * 90, 6, "#8a8a94");
          // lengan KIRI menggantung
          p.line([[226, 430 + bow], [168, 600], [160, 778]], "#343442", 34);
          p.dot(160, 778, 15, "#e8dcc8");
          // lengan KANAN menggendong: atas turun, bawah horizontal menopang kepala
          p.line([[374, 430 + bow], [442, 565], [424, 696]], "#343442", 34);
          p.line([[424, 696], [336, 728], [252, 778]], "#3d3d4e", 34);
          // KEPALA di pangkuan, bertumpu di lengan bawah (bawah kepala 660
          // overlap lengan y~668) — kontak jelas, tidak melayang
          p.ell(332, 640, 63, 74, "#e8dcc8", 3);
          // rambut abu sisi + atas tipis
          p.ell(332, 582, 58, 26, "#9a958c", 2);
          p.ell(274, 626, 14, 42, "#9a958c", 2);
          p.ell(390, 626, 14, 42, "#9a958c", 2);
          p.ell(332, 602, 52, 30, "#e8dcc8", 0);
          // DUA mata besar tidak berkedip
          p.ell(306, 646, 18, 22, "#ffffff", 2.5);
          p.ell(358, 646, 18, 22, "#ffffff", 2.5);
          p.dot(306, 650, 8.5, "#1c1418");
          p.dot(358, 650, 8.5, "#1c1418");
          p.dot(302, 642, 3.2, "#ffffff");
          p.dot(354, 642, 3.2, "#ffffff");
          p.stroke([[286, 672], [324, 666]], 6, "#4a4238");
          p.stroke([[340, 666], [378, 672]], 6, "#4a4238");
          p.stroke([[332, 716], [328, 734]], 4, "#b89a7a");
          p.stroke([[318, 752], [346, 752]], 4, "#7a4a3a");
          // tangan kanan menempel sisi kiri kepala (kontak kedua)
p.dot(262, 698, 17, "#e8dcc8");
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };

    // ---- DARMA (porter, satu manusia) ----
    const breath = 0.008 * Math.sin(t * 1.5);
    let dx = -0.55, dz = -3.7;
    const showDarma = id !== 1 && id !== 9;
    this.darma.mesh.visible = showDarma;
    this.shadowD.visible = showDarma;
    if (showDarma) {
      if (id === 2) {
        const u = smooth((f - 145) / 222);
        dx = -0.95 + u * 0.45; dz = -3.0 - u * 0.65;
        place(this.darma, dx, breath, dz, DARMA, "neutral", 43, { mode: "stroll", phase: 2.6 * u, yawOff: 0.25 });
      } else if (id === 3 || id === 10) {
        dx = -0.62; dz = -4.05;
        place(this.darma, dx, breath, dz, DARMA, this.exprDarma(id), 43, { mode: "stand", tilt: 2, yawOff: 0.35 });
      } else if (id === 7) {
        const u = smooth((f - 1105) / 136);
        dx = -0.55 - u * 0.32; dz = -3.7 - u * 0.35;
        place(this.darma, dx, breath, dz, DARMA, "shock", 43, { mode: u < 0.85 ? "stroll" : "stand", phase: 1.6 * u, yawOff: -0.3 });
      } else if (id === 13 || id === 14) {
        dx = -0.5; dz = -3.75;
        place(this.darma, dx, breath, dz, DARMA, this.exprDarma(id), 43, { mode: "stand", tilt: 5, headTilt: 9, yawOff: 0.4 });
      } else if (id === 11) {
        dx = -0.62; dz = -3.8;
        place(this.darma, dx, breath, dz, DARMA, "nervous", 43, { mode: "stand", tilt: -2, headTilt: -4, yawOff: 0.45 });
      } else {
        place(this.darma, dx, breath, dz, DARMA, this.exprDarma(id), 43, { mode: "stand", tilt: 3, yawOff: 0.35 });
      }
      this.shadowD.position.set(dx, 0.015, dz + 0.05);
    }

    // ---- PASTOR ----
    const showPastor = id === 1 || (id >= 4 && id <= 12);
    this.pastor.mesh.visible = showPastor;
    this.shadowP.visible = showPastor;
    if (showPastor) {
      const sway = 0.012 * Math.sin(t * 0.9);
      let px = 0.05, pz = -4.05, scale = 1.02, bow = 0;
      if (id === 1) { px = -0.05; pz = -4.15; bow = 14; }
      else if (id === 4) { px = 0.15; pz = -4.1; }
      else if (id === 5 || id === 6) { px = 0.05; pz = -3.95; scale = 1.08; }
      else if (id === 8) { px = 0.12; pz = -4.05; bow = 26; }
      else if (id === 9) { px = 0.05; pz = -4.1; bow = 10; }
      else if (id === 10 || id === 11) { px = 0.2; pz = -4.05; }
      else if (id === 12) {
        const u = smooth((f - 2164) / 186);
        px = 0.2 + u * 1.5; pz = -4.05 - u * 1.15; scale = 1.02 - u * 0.22;
      }
      place(this.pastor, px, sway, pz, PASTOR, "neutral", 61,
        { mode: "stand", veil: true, hideLegs: true, hideArms: true, scale, yawOff: -0.18, bow });
      this.shadowP.position.set(px, 0.015, pz + 0.05);
    }
    this.pool.flush();
    if (showPastor) this.pastor.bind();
    if (showDarma) this.darma.bind();
    return this.focusFor(id);
  }

  private focusFor(id: number) {
    switch (id) {
      case 5: case 6: return this.focus.set(0.1, 1.0, -3.9);
      case 13: case 14: return this.focus.set(0.0, 0.95, -3.95);
      default: return this.focus.set(-0.15, 1.05, -3.9);
    }
  }
}
