// node scripts/every-place.mjs <outdir> <part> <parts> : small screenshot from every entry of the place list (needs dist/)
import { open } from './serve.mjs';
const [out, k = 0, n = 1, only] = process.argv.slice(2), { p, close } = await open('?q=0', false, 1, [640, 360]);
await p.click('#go'); await p.addStyleTag({ content: '#map,#bar,#panel,nav,#credit{visibility:hidden!important}' }); const N = await p.evaluate(() => __tour.PL.length);
for (let i = +k; i < N; i += +n) { if (only && !only.split(',').includes(String(i))) continue; const s = await p.evaluate(i => { const q = __tour.PL[i]; __tour.goTo(q); const { pl } = __tour; return (q.en || q.key) + ' ' + Math.round(pl.x) + ',' + Math.round(-pl.z); }, i); const f = await p.evaluate(() => __tour.renderer.info.render.frame); await p.waitForFunction(f => __tour.renderer.info.render.frame > f + 3, f, { timeout: 30000 }).catch(() => {}); await p.screenshot({ path: `${out}/${String(i).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 80 }); console.log(i, s); }
await close();
