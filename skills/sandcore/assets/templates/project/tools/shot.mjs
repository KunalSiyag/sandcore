// node tools/shot.mjs <story> <out-prefix> [views json array: [[cx,cy,h],...]] -- finish and screenshot each view
import { findChrome } from './chrome.mjs';
import { createRequire } from 'node:module';
const require = createRequire(new URL('../package.json', import.meta.url));
const puppeteer = require('puppeteer-core');
import http from 'node:http'; import fs from 'node:fs';
const [story, out, viewsJson] = process.argv.slice(2);
import path from 'node:path'; fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
const port = +(process.env.PORT || 4341);
const server = http.createServer((q, r) => { r.writeHead(200, { 'Content-Type': 'text/html' }); fs.createReadStream('dist/index.html').pipe(r); });
await new Promise((r) => server.listen(port, '127.0.0.1', r));
const b = await puppeteer.launch({ executablePath: findChrome(), headless: 'new', protocolTimeout: 3600000,
  args: ['--no-sandbox', '--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist', '--window-size=1920,1080', '--hide-scrollbars'],
  env: { ...process.env, __NV_PRIME_RENDER_OFFLOAD: '1', __GLX_VENDOR_LIBRARY_NAME: 'nvidia' } });
const p = await b.newPage(); await p.setViewport({ width: 1920, height: 1080 });
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(`http://127.0.0.1:${port}/index.html?capture=1&mode=table&story=${story}`, { waitUntil: 'load' });
await p.waitForFunction('window.__ready === true', { timeout: 120000 });
const t0 = Date.now();
const frames = await p.evaluate(() => window.__finish());
const t1 = Date.now();
const views = [[24, 13.5, 27], ...(viewsJson ? JSON.parse(viewsJson) : await p.evaluate(() => window.__story().closeups || []))];
let k = 0;
for (const [cx, cy, h] of views) {
  await p.evaluate((v) => { window.__view({ center: [v[0], v[1]], height: v[2] }); window.__render(1); window.__render(1.04); }, [cx, cy, h]);
  await p.screenshot({ path: `${out}-${k++}.jpg`, type: 'jpeg', quality: 93 });
}
console.log(story, 'frames', frames, 'ms', t1 - t0, errs.slice(0, 5).join(' | ') || 'no errors');
await b.close(); server.close();
