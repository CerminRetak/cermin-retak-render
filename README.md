# cermin-retak-render — Render Farm Kartun

Repo ini berisi proyek kartun **"Ayam Tanpa Kepala yang Tetap Hidup"** (Mike the
Headless Chicken) + workflow GitHub Actions yang me-render frame-frame video
secara paralel, gratis, di runner GitHub.

## Isi repo

| File | Keterangan |
|---|---|
| `web/` | Engine kartun: `index.html`, `main.js`, `story.js`, `roman.js`, `toon.js`, `toonbase.js`, `paint.js`, `motion.js`, `lib/three.module.js` (three.js r160, lokal — tanpa CDN) |
| `render.mjs` | Script render: `node render.mjs <outdir> "<awal>-<akhir>" [step] [quality]` — render range frame jadi `fNNNN.jpg` (1080x1920) |
| `package.json` / `package-lock.json` | Dependensi: Playwright 1.65.2 |
| `script.txt` | Naskah narasi (VO v3, 50,16 detik) — referensi saja |
| `phrases.json` | Timing frasa VO per frame — referensi saja |
| `.github/workflows/render.yml` | Workflow render farm (lihat bawah) |
| `CATATAN.md` | **Runbook lengkap**: cara upload, menjalankan, download hasil, batasan |

## Cara render (singkat)

1. Buka tab **Actions** > **Render kartun** > **Run workflow**.
2. Isi input (default: 1505 frame, 15 chunk paralel, label `rev4`) > **Run workflow**.
3. Tunggu ±20 menit. Tiap chunk upload frame-nya sebagai artifact
   `frames-<label>-<awal>-<akhir>`; job `combine` menggabungkannya jadi
   `preview-<label>` (MP4 **tanpa suara**).
4. Download semua artifact `frames-*`, gabungkan di komputer lokal, lalu
   finishing dengan audio via `finish.sh` (lihat `CATATAN.md`).

## Kenapa ini cepat

Render lokal di VM (1.5 CPU) butuh ~10 detik/frame → 1505 frame ≈ 4 jam.
Di sini 1505 frame dibagi 15 job yang jalan barengan di runner GitHub
(2 vCPU tiap job) → wall time ±20 menit. Runner GitHub CPU-only
(SwiftShader, sama seperti lokal), jadi per-frame tetap ~10 detik — yang
dipotong adalah waktu tunggu total, bukan kecepatan per frame.

Gratis untuk repo publik. Detail + batasan: lihat `CATATAN.md`.
