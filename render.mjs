// render.mjs — render frame kartun "Ayam Tanpa Kepala yang Tetap Hidup" (Mike)
// Usage: node render.mjs <outdir> "<awal>-<akhir>" [step] [quality]
//   outdir  : folder output, mis. "frames"
//   range   : "0-29" -> frame 0 s.d. 29
//   step    : default 1
//   quality : JPEG 0..1, default 0.96
// Env: RESUME=1 -> lewati frame yang file JPG-nya sudah ada.
// Cara kerja: sajikan folder web/ lewat HTTP lokal, buka index.html di
// Chromium (Playwright, SwiftShader/software WebGL), tunggu window.ready,
// lalu per frame panggil window.renderFrame(f) dan screenshot canvas
// 1080x1920 ke fNNNN.jpg.
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const webDir = path.join(root, 'web');

const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.json': 'application/json',
  '.css': 'text/css',
};

const [outDir, range, stepArg, qualityArg] = process.argv.slice(2);
if (!outDir || !range) {
  console.error('Usage: node render.mjs <outdir> "<awal>-<akhir>" [step] [quality]');
  process.exit(2);
}
const m = range.match(/^(\d+)-(\d+)$/);
if (!m) {
  console.error('Range harus "<awal>-<akhir>", contoh: "0-29"');
  process.exit(2);
}
const start = Number(m[1]);
const end = Number(m[2]);
const step = Number(stepArg ?? '1') || 1;
const quality = Math.round(Number(qualityArg ?? '0.96') * 100);
const resume = process.env.RESUME === '1';
if (!(start <= end) || quality < 1 || quality > 100) {
  console.error(`Argumen tidak valid: range ${start}-${end}, quality ${quality}`);
  process.exit(2);
}

fs.mkdirSync(outDir, { recursive: true });

// Server statis untuk web/ (semua import lokal, tanpa internet).
const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent(String(req.url).split('?')[0]);
  const fp = path.join(webDir, urlPath === '/' ? 'index.html' : urlPath);
  if (!fp.startsWith(webDir)) {
    res.writeHead(403);
    res.end();
    return;
  }
  fs.readFile(fp, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' });
    res.end(data);
  });
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;

const browser = await chromium.launch({
  args: ['--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('pageerror', (e) => console.error('pageerror:', e.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.error('console.error:', msg.text());
  });
  await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.ready === true, null, { timeout: 120000 });
  let done = 0;
  let skipped = 0;
  for (let f = start; f <= end; f += step) {
    const name = `f${String(f).padStart(4, '0')}.jpg`;
    const dest = path.join(outDir, name);
    if (resume && fs.existsSync(dest)) {
      skipped++;
      continue;
    }
    await page.evaluate((frame) => window.renderFrame(frame), f);
    const err = await page.evaluate(() => window.err || null);
    if (err) throw new Error(`frame ${f}: ${err}`);
    await page.screenshot({ path: dest, type: 'jpeg', quality });
    done++;
    console.log(`${name} ok`);
  }
  console.log(`selesai: ${done} frame di-render, ${skipped} dilewati (RESUME), range ${start}-${end}`);
} finally {
  await browser.close();
  server.close();
}
