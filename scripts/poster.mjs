// node scripts/poster.mjs wide|tall|share <out.png> : renders the start picture from the model itself (needs dist/); convert to public/start-*.webp and share.jpg
import { open } from './serve.mjs';
const [kind, out] = process.argv.slice(2), size = { wide: [1600, 900], tall: [600, 1200], share: [1200, 630] }[kind], { p, close } = await open('?q=3', false, 1, size);
await p.addStyleTag({ content: (kind === 'share' ? '.card > p, .who, .card .row { display: none !important; }' : '#start, #credit { display: none !important; }') + '#poster { display: none; }' });
await p.evaluate(tall => { const { L } = __tour, a = L.at(60, .4), e = L.at(100, -1); __tour.shot([a.x, 2.1, a.z], [e.x, 7.6 - (tall ? 5 : 0), e.z]); }, kind === 'tall'); await p.waitForTimeout(6000); await p.screenshot({ path: out }); await close();
