// node tools/shot3.mjs <story> <out-prefix> [views json: [{pos,target,fov,focus}, ...]] [--at frame]
// Plays the story to the end (or to --at), then screenshots the story's camera and each extra view.
import { findChrome } from './chrome.mjs';
import { createRequire } from 'node:module';
const require = createRequire(new URL('../package.json', import.meta.url));
const puppeteer = require('puppeteer-core');
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const args = process.argv.slice(2);
const atI = args.indexOf('--at'); const at = atI >= 0 ? +args[atI + 1] : 0; if (atI >= 0) args.splice(atI, 2);
const [story, out, viewsJson] = args;
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
const port = +(process.env.PORT || 4341);
const server = http.createServer((q, r) => { r.writeHead(200, { 'Content-Type': 'text/html' }); fs.createReadStream('dist/index.html').pipe(r); });
await new Promise((r) => server.listen(port, '127.0.0.1', r));
const b = await puppeteer.launch({ executablePath: findChrome(), headless: 'new', protocolTimeout: 3600000,
  args: ['--no-sandbox', '--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist', '--window-size=1920,1080', '--hide-scrollbars'],
  env: { ...process.env, __NV_PRIME_RENDER_OFFLOAD: '1', __GLX_VENDOR_LIBRARY_NAME: 'nvidia' } });
const p = await b.newPage(); await p.setViewport({ width: 1920, height: 1080 });
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 1500)); });
await p.goto(`http://127.0.0.1:${port}/index.html?capture=1&story=${story}`, { waitUntil: 'load' });
await p.waitForFunction('window.__ready === true', { timeout: 120000 });
const t0 = Date.now();
const frames = at ? (await p.evaluate((k) => window.__step(k), at)).frame : await p.evaluate(() => window.__finish());
const t1 = Date.now();
const views = [null, ...(viewsJson ? JSON.parse(viewsJson) : [])];
let k = 0, tr = 0;
for (let w = 0; w < 2; w++) await p.evaluate(() => { window.__render(1); });
{ const a = Date.now(); for (let w = 0; w < 3; w++) { await p.evaluate(() => { window.__render(1); }); await p.screenshot({ type: 'jpeg', quality: 50 }); } console.log('frame ms', (Date.now() - a) / 3); }
for (const v of views) {
  const r0 = Date.now();
  await p.evaluate((v) => { if (v) window.__view(v); window.__step(1); window.__render(1); }, v);
  const r1 = Date.now(); await p.evaluate(() => { window.__render(1.04); return window.__ctx ? 1 : 0; }); await p.evaluate(() => new Promise(requestAnimationFrame));
  tr = Date.now() - r1;
  await p.screenshot({ path: `${out}-${k++}.jpg`, type: 'jpeg', quality: 93 });
}
console.log(story, 'frames', frames, 'ms', t1 - t0, 'render ms', tr, errs.slice(0, 3).join(' | ') || 'no errors');
await b.close(); server.close();
