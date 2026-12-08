# CATATAN — Render Farm GitHub Actions (kartun Mike)

Repo: https://github.com/CerminRetak/cermin-retak-render (publik, akun CerminRetak)
Proyek: "Ayam Tanpa Kepala yang Tetap Hidup" — 1505 frame @30fps, 1080x1920, VO v3.

## 0. Status penyiapan (2026-12-08)

- File-file di folder ini SUDAH disiapkan dan siap upload. Total ±1,6 MB.
- Yang SUDAH dites lokal (tanpa render panjang):
  - YAML workflow tervalidasi sintaksnya (parser YAML + actionlint, lihat §6).
  - Logika pembagian range dites: 1505 frame / 15 chunk → 15 chunk
    (0-100, 101-201, …, 1414-1504), total pas 1505, tanpa celah/tumpang tindih.
  - Render 2 frame (f0000–f0001) dari salinan bersih folder ini BERHASIL
    (Chromium + SwiftShader jalan, frame JPG valid).
- Yang BELUM dites: run workflow ASLI di GitHub (belum ada file di repo).
  Ikuti rencana tes §4 dulu sebelum render penuh.

## 1. Cara upload file-file ini ke repo (via web UI)

Repo sekarang baru berisi README. Upload folder ini apa adanya (struktur sama):

1. Buka https://github.com/CerminRetak/cermin-retak-render
2. Klik **Add file > Upload files**.
3. Drag folder `web/` ke halaman upload (berisi `index.html`, `main.js`,
   `story.js`, `roman.js`, `toon.js`, `toonbase.js`, `paint.js`, `motion.js`,
   `lib/three.module.js`). Commit.
4. Drag file-file root: `render.mjs`, `package.json`, `package-lock.json`,
   `script.txt`, `phrases.json`, `.gitignore`, `README.md`, `CATATAN.md`.
   Commit.
5. Workflow: GitHub web UI tidak selalu menerima drag folder `.github`
   (folder hidden). Cara paling aman: klik **Add file > Create new file**,
   ketik path `.github/workflows/render.yml`, paste isi file
   `.github/workflows/render.yml` dari folder ini, commit.
   (Alternatif: pakai `git` dari terminal kalau ada akses — clone repo,
   salin semua file, `git add -A && git commit && git push`.)

Yang TIDAK boleh di-upload: folder `frames/` (1505 JPG, ±442 MB),
`node_modules/`, file audio/VO (`*.mp3`, `*.wav`), file `out/*.mp4`.
Semuanya sudah ada di `.gitignore`.

## 2. Cara menjalankan workflow

1. Tab **Actions** > workflow **Render kartun** (di sidebar kiri) >
   **Run workflow** (tombol kanan atas).
2. Isi input (default sudah benar untuk render penuh rev4):
   - `total_frames`: `1505`
   - `chunks`: `15` (jumlah job paralel)
   - `first_frame`: `0`
   - `last_frame`: `-1` (artinya: sampai frame terakhir)
   - `quality`: `0.96`
   - `label`: `rev4` (dipakai di nama artifact; ganti per revisi, mis. `rev5`)
3. Klik **Run workflow**. Job `prepare` menghitung pembagian, lalu 15 job
   `render` jalan barengan, lalu job `combine` menggabungkan hasilnya.
4. Estimasi: setup tiap job ±2–3 menit (npm ci + download Chromium),
   render ±100 frame × ±10 detik ≈ 17 menit. **Total wall time ±20 menit**
   (bandingkan render lokal di VM: ±4 jam).

## 3. Cara mengambil hasil + finishing lokal

1. Setelah run selesai, buka halaman run itu > bagian **Artifacts**:
   - `frames-rev4-0-100`, `frames-rev4-101-201`, … (15 file zip, ±30 MB tiap
     satu) — frame JPG hasil render.
   - `preview-rev4` — MP4 **tanpa suara** (cek visual cepat saja).
2. Download semua zip `frames-*`, ekstrak ke SATU folder `frames/` di proyek
   lokal (`~/shorts/mike-ayam-tanpa-kepala/frames/`). Pastikan jumlahnya
   1505 file `f0000.jpg` … `f1504.jpg`:
   `ls frames/f*.jpg | wc -l` → harus `1505`.
3. Preview cepat (tanpa suara):
   `ffmpeg -v error -y -framerate 30 -i frames/f%04d.jpg -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -movflags +faststart preview.mp4`
4. Finishing final (dengan suara, seperti biasa — audio TIDAK ada di repo,
   jadi langkah ini tetap lokal):
   `cd ~/shorts/mike-ayam-tanpa-kepala && bash finish.sh "Ayam Tanpa Kepala yang Tetap Hidup rev4"`
   lalu salin MP4 ke `~/workspace/your_files/`.

## 4. Rencana tes (WAJIB sebelum render penuh)

Tes kecil dulu — 1 job, 30 frame:

1. Run workflow dengan input: `total_frames` = `1505`, `chunks` = `1`,
   `first_frame` = `0`, `last_frame` = `29`, `label` = `test30`.
2. Harapan: 1 job render selesai ±5 menit, artifact `frames-test30-0-29`
   berisi 30 JPG (`f0000.jpg` … `f0029.jpg`), job `combine` menghasilkan
   `preview-test30` (MP4 1 detik).
3. Download artifact, buka 2–3 frame: Mike harus kelihatan benar (badan
   teardrop horizontal hasil rev4, bukan telur), tidak ada frame hitam.
4. Kalau tes lolos → jalankan render penuh (§2). Kalau gagal → lihat log
   job yang merah, perbaiki, ulangi tes.

## 5. Batasan yang ditemukan

- **Runner CPU-only, tanpa GPU.** Frame di-render pakai SwiftShader
  (software WebGL), sama seperti VM lokal. Per-frame tetap ±6–15 detik;
  yang dipercepat adalah waktu total berkat paralelisme, bukan per frame.
- **Maks 20 job paralel** (akun gratis). Default 15 chunk aman. Jangan isi
  `chunks` > 20.
- **Maks 6 jam per job.** 1 chunk (±100 frame) butuh ±20 menit — jauh dari
  batas. Kalau suatu hari 1 chunk > 6 jam, naikkan jumlah chunk.
- **Penyimpanan artifact: total 10 GB per akun** (repo publik gratis menit
  Actions-nya; artifact tetap dihitung ke kuota penyimpanan). Satu run penuh
  ≈ 442 MB frame + ±30 MB preview. `retention-days: 7` di workflow
  otomatis menghapus artifact setelah 7 hari — download segera setelah run.
- **Ukuran per artifact:** tiap chunk ±30 MB, jauh di bawah batas.
- **Tidak ada audio di repo.** `finish.sh` + `mix_raw.wav` tetap lokal.
  Job `combine` hanya membuat preview bisu.
- **Repo publik = kode terlihat semua orang.** Jangan taruh secret,
  password, atau token di file mana pun. Workflow ini tidak memakai secret
  sama sekali.
- **Concurrency:** 2 run dengan `label` yang sama tidak boleh barengan
  (nama artifact bentrok) — workflow mengantrekan otomatis.
- **Kalau 1 chunk gagal** (mis. timeout / Chromium crash): jangan ulang
  semua — di halaman run, klik **Re-run failed jobs**. Chunk yang sudah
  sukses tidak di-render ulang.
- **Per-frame bisa sedikit berbeda waktunya** antar runner (kecepatan CPU
  bervariasi), tapi isi frame deterministik — hasil akhirnya sama.

## 6. Validasi yang dilakukan saat penyiapan

- `render.mjs` TIDAK butuh wrapper: script asli sudah mendukung range
  (`node render.mjs <outdir> "awal-akhir" [step] [quality]`) dan RESUME.
  Script asli proyek tidak diubah.
- `web/` self-contained: semua import lokal (`./lib/three.module.js`,
  `./toon.js`, `./paint.js`, `./story.js`) — tanpa CDN/internet saat render.
- YAML: lolos parser `pyyaml` dan `actionlint` 1.7.7 (0 error).
- Logika pembagian range dites untuk 5 kasus (1505/15, 1505/1, range
  sebagian 0-859 dan 1045-1504): semua kontigu, tanpa celah/tumpang tindih.
- Render 2 frame (f0000–f0001) dari salinan bersih folder ini BERHASIL:
  JPEG valid 1080x1920 (±241 KB), isi frame benar (intro rev4: Lloyd
  melambai + Mike badan teardrop baru). Terukur 21,16 dtk/frame — lebih
  lambat dari ±10 dtk/frame biasa karena render rev4 sedang jalan barengan
  di VM yang sama saat tes; di runner GitHub yang bersih perkiraannya
  kembali ±10 dtk/frame.
- File repo minimal: `web/` 1,53 MB (three.module.js 1,27 MB paling besar),
  total repo ±1,6 MB. Tanpa frame/audio/node_modules.
