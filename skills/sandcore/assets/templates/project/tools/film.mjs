// node tools/film.mjs <story> <outDir> [--every n] [--from n] [--mode table] [--port p]  -- one jpg per `every` frames (24 fps story time)
import { findChrome } from './chrome.mjs';
import { createRequire } from 'node:module';
const require = createRequire(new URL('../package.json', import.meta.url));
const puppeteer = require('puppeteer-core');
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const [story, out] = process.argv.slice(2);
const opt = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const every = +opt('every', 1), port = +opt('port', 4351), from = +opt('from', 0);
const server = http.createServer((q, r) => { r.writeHead(200, { 'Content-Type': 'text/html' }); fs.createReadStream('dist/index.html').pipe(r); });
await new Promise((r) => server.listen(port, '127.0.0.1', r));
const b = await puppeteer.launch({ executablePath: findChrome(), headless: 'new', protocolTimeout: 3600000,
  args: ['--no-sandbox', '--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist', '--window-size=1920,1080', '--hide-scrollbars'],
  env: { ...process.env, __NV_PRIME_RENDER_OFFLOAD: '1', __GLX_VENDOR_LIBRARY_NAME: 'nvidia' } });
const p = await b.newPage(); await p.setViewport({ width: 1920, height: 1080 });
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(`http://127.0.0.1:${port}/index.html?capture=1&story=${story}${opt('mode', '') ? '&mode=' + opt('mode', '') : ''}`, { waitUntil: 'load' });
await p.waitForFunction('window.__ready === true', { timeout: 120000 });
if (!from) fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
let n = 0, f = 0, done = false; const t0 = Date.now();
while (!done) {
  const r = await p.evaluate((k) => window.__step(k), every);
  f += every; done = r.done;
  if (n < from) { n++; continue; }
  await p.evaluate((t) => window.__render(t), f / 24);
  await p.screenshot({ path: path.join(out, `f${String(n++).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 92 });
  if (n % 100 === 0) process.stdout.write(`${n} `);
}
console.log(`\n${story}: ${n} frames, ${f} story frames (${(f / 24).toFixed(1)} s), ${((Date.now() - t0) / 1000).toFixed(0)} s wall`, errs.slice(0, 4).join(' | ') || 'no errors');
await b.close(); server.close();
