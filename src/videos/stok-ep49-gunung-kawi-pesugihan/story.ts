// "Gunung Kawi: Pesugihan" — Stok 50 Ep 49 (Legenda lokal), kartun 2D Remotion ricksclips.
// Naskah+VO buffer ~/shorts/stok-ep49-gunung-kawi-pesugihan/: 223 kata, VO 97,98 s,
// voice md5 77b4779b2af4faa7da1932ed7b0bd111. TOTAL 2982 (VO+ekor 1,42 dtk).
// Hook: "Lelaki itu menawarkan kekayaan. Harganya satu janji."
// Pak Rudi montir lembur di bengkel kaki Gunung Kawi (senja), pulang memotong
// lereng sepi, motor mogok di tanjakan bawah lampu jalan, kotak perkakas
// terbuka di tanah (STATIS, tanpa prop dipegang C2); lelaki tua berpakaian
// lama muncul dari balik pohon (2 mata besar + tepat 2 lengan diam, kedip
// C16 — narasi tidak menyebut tidak berkedip), menawarkan kaya dengan syarat
// tangan takkan pernah memperbaiki motor lagi; jari Rudi kaku, lupa urutan
// alat; ia menolak, lelaki mengangguk pergi ke kegelapan lereng, jari pulih.
// Pagi: motor masih parkir statis, mesin/lampu menyala sendiri antar-shot
// (motor tidak bergerak/dikendarai), jejak kaki ke pohon lalu hilang. Malam
// berikutnya Rudi memutar, lelaki sudah menunggu di ujung lereng, diam.
// Anti-template: identitas lokasi lereng/pesarean Gunung Kawi — jalan
// tanjakan satu vanishing point, gapura pesarean + papan GUNUNG KAWI jauh,
// pinus lereng, bengkel kecil, lampu jalan; waktu bervariasi senja/malam/
// pagi/malam (malam bukan default). C1 TANPA kabut, tanpa beam (lampu =
// pool elips), kamera DIAM rate 0, close 40-70%, mata besar, outline putih,
// flat 2D tekstur, subtitle words, NO_DOF, ambient halus semua shot.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";
export { FPS };
export type { V3 };
export const TOTAL = 2982; // 99,4 s @30fps; VO 97,98 s + ekor 1,42 dtk
export const D0 = 0;
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 137, light: "night", place: "hook-lelaki-tawaran", blink: "close" },
  { id: 2, a: 137, b: 293, light: "golden", place: "bengkel-kaki-gunung-senja", blink: "close" },
  { id: 3, a: 293, b: 463, light: "night", place: "lereng-sepi-motor-mogok", blink: "wide" },
  { id: 4, a: 463, b: 694, light: "night", place: "parkir-lampu-perkakas-tanah", blink: "close" },
  { id: 5, a: 694, b: 880, light: "night", place: "lelaki-balik-pohon", blink: "close" },
  { id: 6, a: 880, b: 1055, light: "night", place: "dua-mata-dua-lengan-kaya", blink: "close" },
  { id: 7, a: 1055, b: 1172, light: "night", place: "utang-lunas-satu-janji", blink: "close" },
  { id: 8, a: 1172, b: 1265, light: "night", place: "rudi-gemetar-namanya", blink: "close" },
  { id: 9, a: 1265, b: 1470, light: "night", place: "janji-apa-tersenyum", blink: "close" },
  { id: 10, a: 1470, b: 1690, light: "night", place: "tangan-tak-perbaiki-motor", blink: "close" },
  { id: 11, a: 1690, b: 1799, light: "night", place: "jari-kaku-lupa-alat", blink: "close" },
  { id: 12, a: 1799, b: 1968, light: "night", place: "menolak-tangan-keluarga", blink: "close" },
  { id: 13, a: 1968, b: 2245, light: "night", place: "lelaki-pergi-jari-pulih", blink: "wide" },
  { id: 14, a: 2245, b: 2510, light: "golden", place: "pagi-motor-masih-parkir", blink: "close" },
  { id: 15, a: 2510, b: 2666, light: "golden", place: "mesin-menyala-jejak-hilang", blink: "close" },
  { id: 16, a: 2666, b: 2982, light: "night", place: "malam-berikutnya-menunggu", blink: "wide" },
];
export const blinkForFlight = (id: number): BlinkProfile => FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = Object.fromEntries(FLIGHTS.slice(1).map((f) => [f.id, 8]));
export const timeline = makeTimeline(FLIGHTS, XFADE);
export const lightForFlight = (id: number): Light => FLIGHTS.find((fl) => fl.id === id)?.light ?? "night";
export const lightAt = (f: number): Light => lightForFlight(FLIGHTS.find((fl) => f >= fl.a && f < fl.b)?.id ?? 16);
// Layout: jalan tanjakan tengah vanishing point ke gapura pesarean jauh,
// motor parkir statis kanan (0,95,-4,95) bawah lampu jalan (1,55,-5,3),
// pohon besar kiri (-1,6,-5,6) tempat lelaki muncul, kotak perkakas +
// alat statis di tanah (0,15,-4,35), batu duduk (-0,35,-4,3), bengkel
// kecil kiri-belakang. Kamera diam per flight, close dominan.
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [-0.15, 1.5, -0.20], [-0.75, 1.05, -5.0], 46, 0, 0))],
  2: [key(137, K(137, [0.65, 1.5, -0.20], [-0.35, 1.0, -4.7], 46, 0, 0))],
  3: [key(293, K(293, [1.15, 1.95, 1.7], [-0.25, 0.95, -4.8], 48, 0, 0))],
  4: [key(463, K(463, [-0.60, 1.42, 0.15], [-0.78, 0.9, -4.45], 46, 0, 0))],
  5: [key(694, K(694, [0.25, 1.5, -0.15], [-0.85, 1.05, -5.1], 46, 0, 0))],
  6: [key(880, K(880, [-0.35, 1.5, 0.00], [-0.7, 1.05, -5.05], 46, 0, 0))],
  7: [key(1055, K(1055, [0.45, 1.48, -0.25], [-0.45, 1.02, -4.95], 46, 0, 0))],
  8: [key(1172, K(1172, [-0.85, 1.45, -0.10], [0.05, 1.0, -4.65], 46, 0, 0))],
  9: [key(1265, K(1265, [0.1, 1.5, -0.10], [-0.65, 1.05, -5.0], 46, 0, 0))],
  10: [key(1470, K(1470, [-0.55, 1.5, 0.05], [-0.35, 1.02, -4.9], 46, 0, 0))],
  11: [key(1690, K(1690, [-0.60, 1.4, 0.10], [-0.80, 0.88, -4.4], 46, 0, 0))],
  12: [key(1799, K(1799, [0.65, 1.48, -0.15], [-0.2, 1.0, -4.8], 46, 0, 0))],
  13: [key(1968, K(1968, [1.0, 1.85, 1.45], [-0.35, 0.95, -4.9], 48, 0, 0))],
  14: [key(2245, K(2245, [-0.7, 1.5, 0.00], [0.35, 0.95, -4.8], 46, 0, 0))],
  15: [key(2510, K(2510, [-0.35, 1.45, -0.15], [0.55, 0.9, -4.85], 46, 0, 0))],
  16: [key(2666, K(2666, [1.05, 1.9, 1.60], [-0.3, 0.95, -4.9], 48, 0, 0))],
};
export const KICKS: [number, number][] = [[710, 0.5], [2525, 0.45]];
export const rig = makeCameraRig(CAMS, KICKS);
export const dofAt = (_f: number): { cInf: number; focus?: (f: number) => V3 } => ({ cInf: 0 });
