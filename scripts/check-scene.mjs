// node scripts/check-scene.mjs : geometry checks on the plan (no browser)
import fs from 'node:fs'; import path from 'node:path';
const { plan, D, Collider } = await import('../src/layout.js'); const { lineDist, polyDist, inPoly } = await import('../src/util.js');
const data = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, '../src/data/scene.json'))), P = plan(data), L = P.line; let bad = 0;
const t = (name, list, info = x => JSON.stringify(x)) => { const n = list.length; if (n) bad++; console.log(`${n ? 'FAIL' : 'ok  '} ${name}${n ? `: ${n}  e.g. ${list.slice(0, 3).map(info).join(' | ')}` : ''}`); };
// a coarse grid keeps the pair tests quick with 23 000 trees
const G = 8, grid = new Map(); P.trees.forEach((o, i) => { const k = Math.floor(o.x/G) + ',' + Math.floor(o.z/G); (grid.get(k) || grid.set(k, []).get(k)).push(i); });
const trunks = (x, z) => { const o = [], i = Math.floor(x/G), j = Math.floor(z/G); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) o.push(...(grid.get((i+a) + ',' + (j+b)) || [])); return o; };
const box = l => l.map(b => ({ b, x0: Math.min(...b.poly.map(p => p[0]))-1, x1: Math.max(...b.poly.map(p => p[0]))+1, z0: Math.min(...b.poly.map(p => p[1]))-1, z1: Math.max(...b.poly.map(p => p[1]))+1 })), BB = box(P.buildings), WB = box(P.water), at = (L, x, z) => L.filter(q => x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1).map(q => q.b);
const pos = o => `${o.kind || ''}(${o.x.toFixed(1)}, ${(-o.z).toFixed(1)})`, R = x => x.kind === 'shirish' ? .75*x.s : .45, near = (x, z) => P.roads.filter(q => lineDist(x, z, q.pts) < q.width/2);
t('road length matches way 204839297 (516 m)', Math.abs(L.length - 516.4) < 1 ? [] : [L.length]);
t('no tree trunk on Paris Road', P.trees.filter(o => L.project(o.x, o.z).d < D.half + R(o)), pos);
t('no tree trunk on another road', P.trees.filter(o => P.onRoad(o.x, o.z, R(o)*.8)), pos);
t('no tree trunk on a mapped path', P.trees.filter(o => P.onPath(o.x, o.z, 0)), pos);
t('no tree on either footpath', P.trees.filter(o => P.walks.some(q => { const p = L.project(o.x, o.z), a = L.at(p.s), s = Math.sign((o.x-a.x)*-a.dz + (o.z-a.z)*a.dx), [w0, w1] = q.side < 0 ? D.walkN : D.walkS; return s === q.side && p.s > q.a && p.s < q.b && p.d > w0 - R(o)*.7 && p.d < w1 + R(o)*.7; })), pos);
t('no tree inside a building or water', P.trees.filter(o => at(BB, o.x, o.z).some(b => polyDist(o.x, o.z, b.poly) < R(o) && !b.holes.some(h => inPoly(o.x, o.z, h) && h.every((p, i) => lineDist(o.x, o.z, [p, h[(i+1)%h.length]]) >= R(o)))) || at(WB, o.x, o.z).some(b => inPoly(o.x, o.z, b.poly))), pos);
t('no two trunks closer than 1.6 m', P.trees.filter((o, i) => trunks(o.x, o.z).some(j => j < i && Math.hypot(o.x-P.trees[j].x, o.z-P.trees[j].z) < 1.6)), pos);
const furn = [...P.lamps.map(o => ({ ...o, kind: 'lamp' })), ...P.benches.map(o => ({ ...o, kind: 'bench' })), ...P.bushes.map(o => ({ ...o, kind: 'bush' }))];
t('lamps, benches and bushes off every carriageway', furn.filter(o => L.project(o.x, o.z).d < D.half + .3 || near(o.x, o.z).length), pos);
t('lamps, benches and bushes clear of trunks', furn.filter(o => trunks(o.x, o.z).map(i => P.trees[i]).some(q => Math.hypot(o.x-q.x, o.z-q.z) < R(q) + .25)), pos);
t('lamps and benches clear of buildings and water', furn.filter(o => at(BB, o.x, o.z).some(b => polyDist(o.x, o.z, b.poly) < .3) || at(WB, o.x, o.z).some(b => inPoly(o.x, o.z, b.poly))), pos);
t('no building footprint on Paris Road', P.buildings.filter(b => b.poly.some(p => L.project(...p).d < D.half + 1)), b => b.id);
t('no estimated wall through a road or building', P.estWalls.filter(q => { for (let s = q.a; s < q.b; s += 1) { const p = L.at(s, q.side*D.wall); if (P.onRoad(p.x, p.z, 0) || P.buildings.some(b => inPoly(p.x, p.z, b.poly))) return true; } return false; }));
const C = new Collider(P.segs, P.circles), esc = []; for (let s = 5; s < L.length - 5; s += 4) { const p = L.at(s, 0), [x, z] = C.move(p.x, p.z, 0, .01); if (Math.hypot(x-p.x, z-p.z) > .1) esc.push(p); } t('the middle of Paris Road is walkable end to end', esc, pos);
const hole = []; for (const o of P.trees.filter(o => o.kind === 'shirish')) { let x = o.x - 3, z = o.z; for (let i = 0; i < 60; i++) [x, z] = C.move(x, z, .1, 0); if (Math.hypot(x-o.x, z-o.z) < .7) hole.push(o); } t('walking into an avenue trunk is stopped', hole, pos);
{ const block = []; for (const q of [...P.roads, ...P.paths]) { if (q.kind === 'trunk') continue; let len = 0; for (let i = 1; i < q.pts.length; i++) { const [ax, az] = q.pts[i-1], [bx, bz] = q.pts[i], l = Math.hypot(bx-ax, bz-az); for (let s = 0; s < l; s += 3) { const x = ax+(bx-ax)*s/l, z = az+(bz-az)*s/l; if (!P.inCampus(x, z, 0)) continue; const [X, Z] = C.move(x, z, 0, .001); if (Math.hypot(X-x, Z-z) > .4) len += 3; } } if (len > 6) block.push({ id: q.id, len }); } t('campus roads and paths are not blocked (over 6 m)', block); }
console.log(`\n${P.trees.filter(o => o.kind === 'shirish').length} avenue trees, ${P.trees.length} trees in all, ${P.lamps.length} lamps, ${P.benches.length} benches (${P.benches.filter(b => b.real).length} at mapped seats), ${P.buildings.length} buildings`); process.exit(bad ? 1 : 0);
