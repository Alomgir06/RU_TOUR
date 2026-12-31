// Serves dist/ from a sub-folder (as GitHub Pages does) and opens it in headless Chromium.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
export const { chromium, devices } = createRequire(import.meta.url)('playwright'); const root = path.resolve(import.meta.dirname, '../dist');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
export async function open(query = '', phone = false, scale = 1, size = [1440, 810]) {
  const log = [], bytes = { n: 0 }, srv = http.createServer((q, r) => { const u = q.url.split('?')[0].replace(/^\/ru-campus/, ''), f = path.join(root, u === '/' ? 'index.html' : u); if (!q.url.startsWith('/ru-campus/') || !fs.existsSync(f)) { log.push('404 ' + q.url); r.writeHead(404); return r.end(); } const b = fs.readFileSync(f); bytes.n += b.length; r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); }).listen(0);
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), c = await br.newContext(phone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: size[0], height: size[1] }, deviceScaleFactor: scale }), p = await c.newPage();
  p.on('console', m => { if (/error|warn/.test(m.type()) && !/ReadPixels|GPU stall/.test(m.text())) log.push(m.type() + ': ' + m.text().slice(0, 400)); }); p.on('pageerror', e => log.push('pageerror: ' + e.message)); p.on('requestfailed', r => log.push('failed: ' + r.url()));
  await p.goto(`http://localhost:${srv.address().port}/ru-campus/${query ? query + '&debug' : '?debug'}`); await p.waitForFunction(() => document.body.dataset.ready, null, { timeout: 90000 });
  return { p, c, log, bytes, close: async () => { await br.close(); srv.close(); } };
}
