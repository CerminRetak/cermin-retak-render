// The "Terowongan Casablanca" world: a road tunnel at night — repeating
// concrete arches to ONE vanishing point, asphalt road with centre dashes,
// raised sidewalks at both edges, rows of yellow sodium wall lamps (STATIC
// light pools only), and the guard post (gardu) at the left mouth where Andi
// sits. One three.js scene, posed per frame from the flow timeline (story.ts).
//
// ANTI-DEFECT: NO fog/mist cards anywhere (C1 TANPA kabut); NO held props at
// all (C2 — TANPA pengecualian Ep 32); NO beams/cones (C3 — tunnel lamps are
// static pools on wall/asphalt, never a cone). Salam is narration only (Andi
// raises a hand, wave); the child's accident is narration memory, NO visual
// flashback. Small footprints = static marks on the asphalt (F12/F13 only).
// Ghost rig = veil pola kuntilanak/pocong (long black hair, white dress, two
// big sad dark eyes (C15) + exactly 2 thick arms (C14, hideArms)).
import * as THREE from "three";
import { bodyFront, ANDI, PEREMPUAN, Expr } from "./toon";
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

/** blink 0..1 (C16): close-up = 7-frame blink every ~1.2 s; wide = 4-frame every ~1.7 s. */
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

// ---- layout: TEROWONGAN jalan raya, sumbu jalan = z, vanishing point tengah ----
// Jalan aspal x -1.6..1.6; trotoar tepi x +-1.6..3.0 (tinggi 0.12); dinding
// x +-3.15; lengkung beton z -2.5/-5/-7.5/-10/-12.5; lampu dinding kuning
// y 2.45 z -3/-6/-9/-12 kedua sisi; gardu pos kiri x -2.85..-1.75 z -4.3..-3.3;
// bangku Andi (-1.85, -3.0) di trotoar depan gardu; tepi jalan perempuan x 1.85.
const EDGE_X = 1.85; // tepi jalan tempat perempuan berjalan (di atas trotoar)
const SIT_Y = 0; // permukaan trotoar = tanah (telapak/hem di trotoar, C10; jalan aspal di -0.12)
const SIT_Z = -4.0; // patokan kartu duduk base (kartu di DEPAN tepi bangku)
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
/** aspal: abu gelap + kerikil + retak halus (tekstur material B1). */
const asphaltTex = () => ctex("asphalt32", 256, 256, (g, r) => {
  g.fillStyle = "#33363d"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(200,205,215,0.13)" : "rgba(10,12,16,0.20)";
    g.fillRect(r() * 256, r() * 256, 1.6, 1.6);
  }
  g.strokeStyle = "rgba(12,14,18,0.5)"; g.lineWidth = 1.6;
  for (let i = 0; i < 4; i++) {
    g.beginPath(); let x = r() * 256, y = r() * 256; g.moveTo(x, y);
    for (let s = 0; s < 5; s++) { x += (r() - 0.5) * 70; y += r() * 36; g.lineTo(x, y); }
    g.stroke();
  }
});
/** beton dinding terowongan: panel + noda air + garis kuning-hitam di bawah. */
const concreteTex = () => ctex("tunnelWall32", 256, 256, (g, r) => {
  g.fillStyle = "#8d929c"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1100; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(70,76,86,0.12)" : "rgba(235,238,242,0.10)";
    g.fillRect(r() * 256, r() * 256, 2, 2);
  }
  g.strokeStyle = "rgba(52,57,66,0.65)"; g.lineWidth = 3;
  g.strokeRect(0, 0, 256, 256);
  g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke();
  for (let i = 0; i < 7; i++) { // noda rembesan vertikal
    const x = r() * 256, w = 6 + r() * 16;
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, "rgba(48,52,58,0.30)"); gr.addColorStop(1, "rgba(48,52,58,0)");
    g.fillStyle = gr; g.fillRect(x, 0, w, 256);
  }
});
/** trotoar: paving abu + nat. */
const paveTex = () => ctex("pave32", 256, 256, (g, r) => {
  g.fillStyle = "#6e7278"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 700; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(40,44,50,0.12)" : "rgba(220,224,228,0.08)";
    g.fillRect(r() * 256, r() * 256, 2, 2);
  }
  g.strokeStyle = "rgba(38,42,48,0.7)"; g.lineWidth = 4;
  g.strokeRect(0, 0, 256, 256);
  g.beginPath(); g.moveTo(0, 85); g.lineTo(256, 85); g.moveTo(0, 170); g.lineTo(256, 170); g.stroke();
});
/** papan nama gardu. */
const posTex = () => ctex("posJaga32", 512, 160, (g) => {
  g.fillStyle = "#24304a"; g.fillRect(0, 0, 512, 160);
  g.strokeStyle = "#f2e3c8"; g.lineWidth = 6; g.strokeRect(8, 8, 496, 144);
  g.fillStyle = "#f7ecd2"; g.font = "bold 62px Georgia, serif"; g.textAlign = "center";
  g.fillText("POS JAGA", 256, 104);
});
/** jejak kaki kecil: pasangan telapak kecil gelap di aspal, mengarah keluar (+z). */
const footTex = () => ctex("jejak32", 256, 1024, (g) => {
  g.clearRect(0, 0, 256, 1024);
  g.fillStyle = "rgba(18,16,14,0.88)";
  for (let i = 0; i < 9; i++) {
    const y = 60 + i * 112, x = 128 + (i % 2 ? 34 : -34);
    g.beginPath(); g.ellipse(x, y, 17, 30, (i % 2 ? -0.08 : 0.08), 0, 7); g.fill(); // telapak
    g.beginPath(); g.ellipse(x, y + 38, 13, 12, 0, 0, 7); g.fill(); // tumit
    for (let toe = 0; toe < 4; toe++) { // jari kaki kecil di sisi keluar (atas = ke mulut)
      g.beginPath(); g.ellipse(x - 14 + toe * 9, y - 38, 4.5, 6, 0, 0, 7); g.fill();
    }
  }
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private perempuan = new Actor(this.root);
  private andi = new Actor(this.root);
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private lampLights: THREE.PointLight[] = [];
  private lampBulbs: THREE.Mesh[] = [];
  private lampGlows: THREE.Sprite[] = [];
  private lampPools: THREE.Mesh[] = [];
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private mouthGlow: THREE.Mesh; // cahaya di ujung/mulut terowongan (malam biru, pagi hangat)
  private car = new THREE.Group();
  private footprints: THREE.Mesh;
  private clouds: THREE.Mesh[] = [];
  private focus = new THREE.Vector3();
  private v = new THREE.Vector3();

  constructor() {
    const R = this.root, K = LOOK.night;
    // ---- sky + moon light (terlihat hanya di mulut terowongan) ----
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
    const cloudMaps = [0, 1, 2].map((k) => cloudHD(k, K.cloud));
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4, d = 560 + (i % 3) * 70;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cloudMaps[i % 3], color: new THREE.Color(0.85, 0.9, 1.0), transparent: true, depthWrite: false, fog: false, opacity: 0.55 }));
      const w = 120 + (i % 3) * 50;
      m.position.set(Math.cos(a) * d, 190 + (i % 3) * 40, Math.sin(a) * d - 10); m.scale.set(w, w / 2.4, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ================= TEROWONGAN (z 2.5 .. -15, dinding x +-3.15) =================
    // jalan aspal tengah
    const road = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 18),
      lam("road32", () => ({ map: asphaltTex(), color: "#ffffff" })));
    (road.material as THREE.MeshLambertMaterial).map!.repeat.set(1.6, 9);
    road.rotation.x = -Math.PI / 2; road.position.set(0, -0.12, -6.2); road.receiveShadow = true;
    R.add(road);
    // marka tengah putus-putus (mengecil ke vanishing point secara perspektif)
    const dashM = new THREE.MeshBasicMaterial({ color: "#e8d98a" });
    for (let i = 0; i < 9; i++) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.9), dashM);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(0, -0.114, 1.6 - i * 1.9);
      R.add(dash);
    }
    // garis tepi jalan putih
    const edgeM = new THREE.MeshBasicMaterial({ color: "#cfd4da" });
    for (const s of [-1, 1]) {
      const line = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 18), edgeM);
      line.rotation.x = -Math.PI / 2;
      line.position.set(s * 1.5, -0.114, -6.2);
      R.add(line);
    }
    // trotoar tepi (tempat perempuan berjalan + gardu berdiri)
    for (const s of [-1, 1]) {
      const walk = new THREE.Mesh(boxGeo(V(s > 0 ? 1.6 : -3.05, -0.12, -15.2), V(s > 0 ? 3.05 : -1.6, SIT_Y, 2.8)),
        lam("walk32", () => ({ map: paveTex(), color: "#ffffff" })));
      walk.receiveShadow = true; walk.castShadow = false;
      R.add(walk);
      // kerb kuning-hitam di bibir trotoar
      for (let i = 0; i < 12; i++) {
        const kerb = new THREE.Mesh(boxGeo(V(s > 0 ? 1.6 : -1.72, -0.12, 2.2 - i * 1.5), V(s > 0 ? 1.72 : -1.6, SIT_Y + 0.005, 2.95 - i * 1.5)),
          new THREE.MeshLambertMaterial({ color: i % 2 ? "#20222a" : "#d9a82e" }));
        R.add(kerb);
      }
    }
    // dinding beton kedua sisi + langit-langit gelap
    const wallM = lam("tunnelWallM32", () => ({ map: concreteTex(), color: "#aeb4be" }));
    for (const s of [-1, 1]) {
      const wall = new THREE.Mesh(boxGeo(V(s > 0 ? 3.05 : -3.3, 0, -15.2), V(s > 0 ? 3.3 : -3.05, 3.1, 2.8)), wallM);
      wall.receiveShadow = true;
      R.add(wall);
      // strip reflektor merah-putih di dinding (identitas terowongan jalan raya)
      for (let i = 0; i < 6; i++) {
        const refl = new THREE.Mesh(boxGeo(V(s > 0 ? 3.0 : -3.06, 0.95, -1.5 - i * 2.4), V(s > 0 ? 3.06 : -3.0, 1.12, -1.2 - i * 2.4)),
          new THREE.MeshBasicMaterial({ color: i % 2 ? "#e8e8e8" : "#c93a30" }));
        R.add(refl);
      }
    }
    const slab = new THREE.Mesh(boxGeo(V(-3.3, 3.1, -15.2), V(3.3, 3.35, 2.8)),
      lam("ceil32", () => ({ map: concreteTex(), color: "#565c66" })));
    slab.castShadow = false; // slab langit-langit tidak melempar bayangan (kotak biru, C13)
    R.add(slab);
    // lengkung beton berulang (arch ribs) -> satu vanishing point di tengah
    const archM = lam("arch32", () => ({ map: concreteTex(), color: "#c2c8d2" }));
    for (const az of [-2.5, -5, -7.5, -10, -12.5]) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(3.05, 0.14, 8, 28, Math.PI), archM);
      arch.position.set(0, 0.1, az);
      arch.scale.set(1, 1.02, 1);
      R.add(arch);
    }
    // ujung terowongan: bidang cahaya mulut jauh (malam biru gelap / pagi hangat)
    this.mouthGlow = new THREE.Mesh(new THREE.CircleGeometry(2.9, 28),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.01, 0.02, 0.05) }));
    this.mouthGlow.position.set(0, 1.45, -15.1);
    this.mouthGlow.scale.set(1.05, 1.05, 1);
    R.add(this.mouthGlow);

    // ---- lampu dinding kuning berderet (pool statis, TANPA beam C3) ----
    for (const s of [-1, 1]) for (const lz of [-3, -6, -9, -12]) {
      const fix = new THREE.Mesh(boxGeo(V(s > 0 ? 2.92 : -3.05, 2.38, lz - 0.22), V(s > 0 ? 3.05 : -2.92, 2.56, lz + 0.22)),
        new THREE.MeshLambertMaterial({ color: "#2a2c33" }));
      R.add(fix);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 1.9, 0.65) }));
      bulb.position.set(s * 2.9, 2.47, lz);
      bulb.scale.set(0.7, 0.8, 1.6);
      R.add(bulb);
      this.lampBulbs.push(bulb);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.9, 1.2, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55 }));
      glow.position.set(s * 2.82, 2.47, lz); glow.scale.setScalar(1.15); glow.layers.set(NOINK);
      R.add(glow);
      this.lampGlows.push(glow);
      // pool cahaya statis di trotoar/aspal di bawah lampu (bukan cone)
      const pool = new THREE.Mesh(new THREE.CircleGeometry(0.8, 24),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(0.34, 0.22, 0.07), transparent: true, opacity: 0.3, depthWrite: false }));
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(s * 2.15, SIT_Y + 0.008, lz);
      pool.scale.set(1, 1.5, 1);
      pool.layers.set(NOINK);
      R.add(pool);
      this.lampPools.push(pool);
    }
    // dua point light kuning saja (dekat gardu + tengah) — sisanya emissive/pool
    for (const [lx, lz] of [[-2.6, -3], [2.6, -6]] as const) {
      const pl = new THREE.PointLight("#ffb45e", 5, 11, 1.6);
      pl.position.set(lx, 2.45, lz);
      R.add(pl);
      this.lampLights.push(pl);
    }

    // ---- gardu pos jaga kiri (x -2.85..-1.75, z -4.3..-3.3) ----
    const garduM = lam("gardu32", () => ({ map: planksHD(), color: "#7a8a7d" }));
    const gBack = new THREE.Mesh(boxGeo(V(-2.9, SIT_Y, -4.35), V(-1.72, 2.35, -4.22)), garduM);
    const gLeft = new THREE.Mesh(boxGeo(V(-2.9, SIT_Y, -4.35), V(-2.78, 2.35, -3.28)), garduM);
    const gRight = new THREE.Mesh(boxGeo(V(-1.84, SIT_Y, -4.35), V(-1.72, 2.35, -3.28)), garduM);
    const gFrontLow = new THREE.Mesh(boxGeo(V(-2.9, SIT_Y, -3.4), V(-1.72, 1.0, -3.28)), garduM);
    const gFrontTop = new THREE.Mesh(boxGeo(V(-2.9, 1.95, -3.4), V(-1.72, 2.35, -3.28)), garduM);
    const gRoof = new THREE.Mesh(boxGeo(V(-3.02, 2.35, -4.48), V(-1.6, 2.5, -3.15)),
      lam("garduRoof32", () => ({ map: planksHD(), color: "#4a3a2c" })));
    for (const m of [gBack, gLeft, gRight, gFrontLow, gFrontTop, gRoof]) { m.castShadow = false; m.receiveShadow = true; R.add(m); }
    // jendela gardu: kaca hangat dari lampu dalam
    const gGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.92),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.15, 0.78, 0.38) }));
    gGlass.position.set(-2.31, 1.48, -3.34);
    R.add(gGlass);
    const gMullV = new THREE.Mesh(boxGeo(V(-2.35, 1.0, -3.36), V(-2.27, 1.95, -3.3)), garduM);
    const gMullH = new THREE.Mesh(boxGeo(V(-2.9, 1.44, -3.36), V(-1.72, 1.52, -3.3)), garduM);
    R.add(gMullV, gMullH);
    // papan POS JAGA di atas jendela
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.33),
      new THREE.MeshBasicMaterial({ map: posTex() }));
    sign.position.set(-2.31, 2.16, -3.27);
    R.add(sign);
    // bangku panjang di trotoar depan gardu (Andi duduk, kaki terlihat C10)
    const benchM = lam("bench32", () => ({ map: planksHD(), color: "#6a4a30" }));
    const benchSeat = new THREE.Mesh(boxGeo(V(-2.45, SIT_Y + 0.28, -3.3), V(-1.25, SIT_Y + 0.34, -3.02)), benchM);
    benchSeat.castShadow = false; benchSeat.receiveShadow = true;
    R.add(benchSeat);
    for (const bx of [-2.35, -1.35]) {
      const leg = new THREE.Mesh(boxGeo(V(bx, SIT_Y, -3.26), V(bx + 0.09, SIT_Y + 0.28, -3.06)), benchM);
      R.add(leg);
    }
    // rambu kecil di dinding kanan dekat mulut (identitas jalan raya)
    const rambu = new THREE.Mesh(new THREE.CircleGeometry(0.21, 24),
      new THREE.MeshBasicMaterial({ color: "#c93a30" }));
    rambu.position.set(3.02, 1.85, -2.2);
    rambu.rotation.y = -Math.PI / 2;
    R.add(rambu);
    const rambuIn = new THREE.Mesh(new THREE.CircleGeometry(0.15, 24),
      new THREE.MeshBasicMaterial({ color: "#f2f2f2" }));
    rambuIn.position.set(3.01, 1.85, -2.2);
    rambuIn.rotation.y = -Math.PI / 2;
    R.add(rambuIn);

    // ---- kendaraan lewat sesekali (F3 saja): siluet mobil datar, TANPA beam ----
    const carM = new THREE.MeshLambertMaterial({ color: "#5a7ea6" });
    const carBody = new THREE.Mesh(boxGeo(V(-0.85, 0.28, -0.42), V(0.85, 0.72, 0.42)), carM);
    const carTop = new THREE.Mesh(boxGeo(V(-0.45, 0.72, -0.38), V(0.4, 1.08, 0.38)),
      new THREE.MeshLambertMaterial({ color: "#44688c" }));
    this.car.add(carBody, carTop);
    const wheelM = new THREE.MeshBasicMaterial({ color: "#14161c" });
    for (const [wx, wz] of [[-0.55, 0.43], [0.55, 0.43], [-0.55, -0.43], [0.55, -0.43]] as const) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.08, 14), wheelM);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.19, wz);
      this.car.add(wheel);
    }
    for (const hz of [-0.28, 0.28]) { // lampu depan = titik saja, tanpa cone (C3)
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.2, 1.4) }));
      hl.position.set(0.86, 0.5, hz);
      this.car.add(hl);
    }
    this.car.visible = false;
    R.add(this.car);

    // ---- jejak kaki kecil statis di aspal (payoff pagi F12/F13) ----
    this.footprints = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 3.4),
      new THREE.MeshBasicMaterial({ map: footTex(), transparent: true, depthWrite: false }));
    this.footprints.rotation.x = -Math.PI / 2;
    this.footprints.rotation.z = Math.PI; // jari mengarah keluar (+z, ke kamera/mulut)
    this.footprints.position.set(0.75, -0.108, -2.6);
    this.footprints.visible = false;
    R.add(this.footprints);
  }

  /** Andi expressions per flight */
  private exprAndi(id: number, f: number): Expr {
    switch (id) {
      case 2: return "neutral"; // jaga rutin
      case 6: return "nervous"; // menunduk, pura-pura memeriksa lampu
      case 7: return "neutral"; // membalas salam
      case 9: return f < 1980 ? "shock" : "neutral"; // mengerti
      case 11: return "relief"; // tenang sendirian
      case 13: return "nervous"; // melihat jejak kaki kecil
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
    // ---- lampu kuning: menyala malam (F3 berpendar redup), pagi meredup ----
    const dim = id === 3 ? 0.45 + 0.1 * Math.sin(t * 7) : 1; // F3 "berpendar redup"
    const lampOn = (light === "night" ? 1 : 0.25) * dim;
    for (const b of this.lampBulbs)
      (b.material as THREE.MeshBasicMaterial).color.setRGB(3.0 * lampOn, 1.9 * lampOn, 0.65 * lampOn);
    for (const g of this.lampGlows) {
      g.visible = lampOn > 0.3;
      (g.material as THREE.SpriteMaterial).opacity = 0.55 * lampOn;
    }
    for (const p of this.lampPools)
      (p.material as THREE.MeshBasicMaterial).opacity = 0.3 * lampOn;
    for (const pl of this.lampLights) pl.intensity = 5 * lampOn;
    // mulut jauh: malam biru gelap, pagi cahaya hangat masuk
    if (light === "night") {
      (this.mouthGlow.material as THREE.MeshBasicMaterial).color.setRGB(0.01, 0.02, 0.05);
      this.mouthGlow.position.x = 0;
    } else {
      // pagi: cahaya mulut berdenyut halus (gerak ambient — shot jejak F12
      // tanpa karakter tidak boleh beku; qc-final frozen 2658-2690)
      const pulse = 1 + 0.09 * Math.sin(t * 2.3);
      (this.mouthGlow.material as THREE.MeshBasicMaterial).color.setRGB(1.25 * pulse, 0.92 * pulse, 0.58 * pulse);
      this.mouthGlow.position.x = 0.18 * Math.sin(t * 0.9);
    }
    // ---- kendaraan lewat F3 (sekali, jauh di tengah jalan) ----
    if (id === 3) {
      const cu = clamp01((f - 380) / 110);
      this.car.visible = cu > 0 && cu < 1;
      this.car.position.set(-0.75, -0.12, -13.5 + cu * 9.5); // mendekat lalu keluar frame bawah
      this.car.rotation.y = -Math.PI / 2; // hidung mengarah +z (keluar terowongan)
    } else this.car.visible = false;
    // ---- jejak kaki kecil: hanya pagi F12/F13, statis ----
    this.footprints.visible = id >= 12;
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof ANDI, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; veil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; headTilt?: number; yawOff?: number; wave?: number; sad?: boolean } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const key = `F|${outfit === PEREMPUAN ? "per" : "and"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.veil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0, headTilt: opts.headTilt ?? 0, wave: opts.wave === undefined ? -1 : q(opts.wave, 30), sad: !!opts.sad })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, headTilt: opts.headTilt ?? 0, wave: opts.wave, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.veil) {
          // PEREMPUAN VEIL (pola kuntilanak/pocong — patokan C14/C15): rambut
          // hitam panjang, gaun PUTIH sampai lantai. Wajah = oval pucat + DUA
          // MATA BESAR GELAP sedih (C15). Lengan HANYA dua yang digambar di
          // sini, tergantung di sisi badan, berayun halus saat berjalan
          // (hideArms: true menekan pasangan stik bodyFront — C14).
          const swing = opts.phase ? Math.sin(opts.phase * Math.PI * 2) * 14 : 0;
          // massa rambut panjang: mahkota + bahu, jatuh ke pinggang (~y710)
          p.poly([[218, 384], [240, 338], [264, 316], [286, 334], [300, 310], [316, 332], [338, 316], [362, 340], [384, 384], [402, 430], [388, 472], [408, 514], [390, 556], [412, 598], [396, 640], [414, 682], [398, 716], [300, 728], [202, 716], [186, 682], [204, 640], [188, 598], [210, 556], [192, 514], [212, 472], [198, 430]], "#14161c", 4);
          // gaun putih: bahu ke pinggang (~y680)
          p.poly([[194, 602], [232, 580], [300, 570], [368, 580], [406, 602], [424, 646], [414, 680], [300, 686], [186, 680], [176, 646]], "#f4f1ea", 3);
          // WAJAH (C15): oval pucat + dua mata besar gelap
          p.ell(300, 452, 60, 72, "#f2ece2", 2.5);
          // untaian rambut membingkai wajah (tidak menutup mata)
          p.line([[242, 376], [238, 548]], "#14161c", 12, false);
          p.line([[358, 376], [362, 548]], "#14161c", 12, false);
          // alis sedih miring ke dalam (F8/F9/F10)
          if (opts.sad) {
            p.stroke([[236, 408], [276, 396]], 5, "#3a2e33");
            p.stroke([[364, 408], [324, 396]], 5, "#3a2e33");
          }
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
          // mulut: lengkung sedih kecil (sad) atau garis datar tenang
          if (opts.sad) p.stroke([[284, 518], [300, 510], [316, 518]], 3, "#7a4a4a");
          else p.stroke([[290, 514], [310, 514]], 3, "#7a4a4a");
          // rok gaun putih panjang sampai lantai (kaki tidak pernah digambar)
          p.poly([[212, 680], [388, 680], [400, 820], [396, 960], [204, 960], [200, 820]], "#f4f1ea", 3);
          // panel rambut panjang di samping rok, sampai lantai
          p.poly([[208, 606], [236, 606], [232, 780], [228, 958], [202, 958], [198, 780]], "#14161c", 3);
          p.poly([[364, 606], [392, 606], [402, 780], [398, 958], [372, 958], [368, 780]], "#14161c", 3);
          // lengan: tepat DUA, tebal, tergantung di sisi gaun (ayun halus saat jalan)
          p.line([[218, 606], [206, 700], [214 + swing, 778]], "#f2ece2", 24);
          p.line([[382, 606], [394, 700], [386 - swing, 778]], "#f2ece2", 24);
          p.dot(214 + swing, 778, 12, "#f2ece2");
          p.dot(386 - swing, 778, 12, "#f2ece2");
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };
    // ---- PEREMPUAN: berjalan di tepi (F1 hook, F4-F6), berhenti (F7-F10) ----
    const showPer = id === 1 || id === 4 || id === 5 || id === 6 || id === 8 || id === 9 || id === 10;
    this.perempuan.mesh.visible = showPer;
    if (showPer) {
      const sway = 0.012 * Math.sin(t * 0.9);
      if (id === 1) {
        // hook: berjalan pelan di tepi, mendekat sedikit
        const u = clamp01(f / 103);
        place(this.perempuan, EDGE_X, SIT_Y + sway, -5.4 + u * 0.9, PEREMPUAN, "neutral", 71,
          { mode: "sit", phase: t * 0.55, veil: true, hideLegs: true, hideArms: true, yawOff: -0.15 });
      } else if (id === 4) {
        // datang dari dalam terowongan di bawah lampu kuning
        const u = smooth((f - 522) / 257);
        place(this.perempuan, EDGE_X, SIT_Y + sway, -6.4 + u * 1.7, PEREMPUAN, "neutral", 71,
          { mode: "sit", phase: t * 0.55, veil: true, hideLegs: true, hideArms: true, yawOff: -0.1 });
      } else if (id === 5) {
        // mencari: menoleh ke dinding lalu ke aspal (tilt kepala/badan)
        const look = Math.sin(t * 0.7);
        place(this.perempuan, EDGE_X, SIT_Y + sway, -4.35, PEREMPUAN, "neutral", 71,
          { mode: "sit", phase: t * 0.4, veil: true, hideLegs: true, hideArms: true, yawOff: 0.35 * look, sad: true });
      } else if (id === 6) {
        // lewat di depan gardu, menoleh ke Andi (salam = narasi saja)
        const u = smooth((f - 1027) / 327);
        place(this.perempuan, 0.85 - u * 0.55, SIT_Y + sway, -4.15 + u * 0.35, PEREMPUAN, "neutral", 71,
          { mode: "sit", phase: t * 0.45, veil: true, hideLegs: true, hideArms: true, yawOff: -0.45, sad: true });
      } else {
        // F8/F9/F10: berhenti, menatap Andi, mata besar sedih (F9 lebih ke tengah untuk two-shot)
        place(this.perempuan, id === 9 ? 0.75 : 1.45, SIT_Y + sway, -4.05, PEREMPUAN, "neutral", 71,
          { mode: "sit", veil: true, hideLegs: true, hideArms: true, yawOff: -0.3, sad: id !== 10 });
      }
    }
    // ---- ANDI: duduk gardu (F2/F6/F11), berdiri balas salam (F7), two-shot (F9), pagi (F13) ----
    const showAndi = id === 2 || id === 6 || id === 7 || id === 9 || id === 11 || id === 13;
    this.andi.mesh.visible = showAndi;
    if (showAndi) {
      if (id === 2 || id === 11) {
        // duduk di bangku depan gardu, kaki terlihat menapak trotoar (C10)
        place(this.andi, -1.85, SIT_Y + 0.008 * Math.sin(t * 1.4), -2.97, ANDI, this.exprAndi(id, f), 53,
          { mode: "sit", tilt: 2, yawOff: 0.15 });
      } else if (id === 6) {
        // menunduk pura-pura memeriksa lampu (kepala turun)
        place(this.andi, -1.85, SIT_Y, -2.97, ANDI, this.exprAndi(id, f), 53,
          { mode: "sit", tilt: 10, headTilt: 16, yawOff: 0.3 });
      } else if (id === 7) {
        // berdiri di depan gardu, angkat tangan menyapa (salam = narasi)
        const wave = 0.5 + 0.5 * Math.sin(t * 3.2);
        place(this.andi, -1.7, SIT_Y, -2.95, ANDI, this.exprAndi(id, f), 53,
          { mode: "stand", tilt: 1, yawOff: 0.35, wave });
      } else if (id === 9) {
        // berdiri mengerti, menatap perempuan (tanpa flashback)
        place(this.andi, -0.85, SIT_Y, -3.1, ANDI, this.exprAndi(id, f), 53,
          { mode: "stand", tilt: 3, yawOff: 0.4 });
      } else {
        // F13 pagi: berdiri menatap jejak kaki kecil di aspal
        place(this.andi, -0.8, SIT_Y, -3.0, ANDI, this.exprAndi(id, f), 53,
          { mode: "stand", tilt: 8, headTilt: 14, yawOff: 0.45 });
      }
    }
    this.pool.flush();
    if (showPer) this.perempuan.bind();
    if (showAndi) this.andi.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 1: return this.focus.set(1.6, 1.25, -4.6); // hook tepi
      case 2: return this.focus.set(-1.85, 1.1, -3.2); // Andi di gardu
      case 3: return this.focus.set(0, 1.25, -6); // terowongan sepi
      case 4: return this.focus.set(1.7, 1.25, -5.2); // perempuan datang
      case 5: return this.focus.set(1.85, 1.15, -4.35); // mencari
      case 6: return this.focus.set(-0.2, 1.15, -3.8); // salam two-shot
      case 7: return this.focus.set(-1.6, 1.3, -3.1); // balas salam
      case 8: return this.focus.set(1.5, 1.3, -4.05); // mata besar sedih
      case 9: return this.focus.set(0, 1.15, -3.8); // mengerti two-shot
      case 10: return this.focus.set(1.5, 1.25, -4.05); // menunggu salam
      case 11: return this.focus.set(-1.5, 1.15, -3.3); // tenang sendiri
      case 12: return this.focus.set(0.6, 0.7, -3.2); // pagi jejak
      case 13: return this.focus.set(-0.6, 1.0, -3.2); // pagi Andi + jejak
      default: return this.focus.set(0, 1.2, -4);
    }
  }
}
