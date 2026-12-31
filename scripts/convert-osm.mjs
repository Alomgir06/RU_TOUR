// Converts data/osm-campus.xml (OpenStreetMap API 0.6 "map" output) to src/data/scene.json.
// Local metres: [east, north], origin = middle of Paris Road (by arc length). North is true north.
// data/satellite/derived.json (see scripts/satellite.py) adds courtyards, building heights, buildings missing in OSM and tree positions.
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');
const RAW = path.join(root, 'data/osm-campus.xml');
const OUT = path.join(root, 'src/data/scene.json');
const PARIS = '204839297';
const CENTRE = [[24.3676847,88.6322221],[24.3677020,88.6330493],[24.3677082,88.6339147],[24.3677091,88.6340450],[24.3677115,88.6345401],[24.3677244,88.6347127],[24.3677300,88.6353172],[24.3677342,88.6356810],[24.3677519,88.6365299],[24.3677633,88.6373108]];

const unesc = s => s.replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16))).replace(/&amp;/g,'&');
const attrs = s => Object.fromEntries([...s.matchAll(/([\w:]+)=("([^"]*)"|'([^']*)')/g)].map(m => [m[1], unesc(m[3] ?? m[4])]));

function parse(xml) {
  const nodes = new Map(), ways = new Map(), rels = [];
  let cur = null;
  for (const m of xml.matchAll(/<(\/?)(node|way|relation|tag|nd|member)\b([^>]*?)(\/?)>/g)) {
    const [, close, tag, body, self] = m;
    if (close) { cur = null; continue; }
    const a = attrs(body);
    if (tag === 'node') { cur = { id: a.id, lat: +a.lat, lon: +a.lon, tags: {} }; nodes.set(a.id, cur); if (self) cur = null; }
    else if (tag === 'way') { cur = { id: a.id, nds: [], tags: {} }; ways.set(a.id, cur); }
    else if (tag === 'relation') { cur = { id: a.id, members: [], tags: {} }; rels.push(cur); }
    else if (!cur) continue;
    else if (tag === 'tag') cur.tags[a.k] = a.v;
    else if (tag === 'nd') cur.nds.push(a.ref);
    else if (tag === 'member') cur.members.push(a);
  }
  return { nodes, ways, rels };
}

const osm = fs.existsSync(RAW) ? parse(fs.readFileSync(RAW, 'utf8')) : null;
const parisWay = osm?.ways.get(PARIS);
let cl = parisWay ? parisWay.nds.map(n => osm.nodes.get(n)).map(n => [n.lat, n.lon]) : CENTRE;
if (cl[0][1] > cl.at(-1)[1]) cl = [...cl].reverse();

// WGS84 metres per degree at this latitude
const latR = cl[0][0] * Math.PI / 180;
const MLAT = 111132.92 - 559.82 * Math.cos(2 * latR) + 1.175 * Math.cos(4 * latR);
const MLON = 111412.84 * Math.cos(latR) - 93.5 * Math.cos(3 * latR);
const raw = cl.map(([la, lo]) => [(lo - cl[0][1]) * MLON, (la - cl[0][0]) * MLAT]);
const seg = raw.slice(1).map((p, i) => Math.hypot(p[0] - raw[i][0], p[1] - raw[i][1]));
const total = seg.reduce((a, b) => a + b, 0);
let o = null, acc = 0;
for (let i = 0; i < seg.length && !o; i++) {
  if (acc + seg[i] >= total / 2) { const t = (total / 2 - acc) / seg[i]; o = [cl[i][0] + (cl[i+1][0] - cl[i][0]) * t, cl[i][1] + (cl[i+1][1] - cl[i][1]) * t]; }
  acc += seg[i];
}
const r2 = v => Math.round(v * 100) / 100;
const loc = (la, lo) => [r2((lo - o[1]) * MLON), r2((la - o[0]) * MLAT)];
const xy = id => { const n = osm.nodes.get(id); return n ? loc(n.lat, n.lon) : null; };
const line = w => w.nds.map(xy).filter(Boolean);
const names = t => ({ name: t.name || null, bn: t['name:bn'] || (/[\u0980-\u09ff]/.test(t.name || '') ? t.name : null), en: t['name:en'] || (/^[\x20-\x7e]+$/.test(t.name || '') ? t.name : null) });
const area = p => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; };
const openRing = p => { const c = p.slice(); if (c.length > 1 && c[0][0] === c.at(-1)[0] && c[0][1] === c.at(-1)[1]) c.pop(); return area(c) < 0 ? c.reverse() : c; };

const out = {
  meta: { source: osm ? 'openstreetmap' : 'centreline-only', attribution: 'Map data © OpenStreetMap contributors (ODbL)', origin: { lat: o[0], lon: o[1] }, metresPerDegree: { lat: MLAT, lon: MLON }, parisRoadLength: r2(total), axes: '[east, north] metres' },
  centreline: cl.map(p => loc(...p)), buildings: [], roads: [], paths: [], water: [], green: [], walls: [], gates: [], trees: [], names: [], areas: [], rails: [], monuments: [],
};

const SAT = JSON.parse(fs.readFileSync(path.join(root, 'data/satellite/derived.json'))), DROP = new Set(SAT.drop);
const inP = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0]) c = !c; return c; };
const sd = (px, py, a, b) => { const dx = b[0]-a[0], dy = b[1]-a[1], l = dx*dx+dy*dy, t = l ? Math.max(0, Math.min(1, ((px-a[0])*dx+(py-a[1])*dy)/l)) : 0; return Math.hypot(px-a[0]-dx*t, py-a[1]-dy*t); };
const CAMP = openRing(line(osm.ways.get('204853987'))), near = (p, m) => inP(p[0], p[1], CAMP) || CAMP.some((a, i) => sd(p[0], p[1], a, CAMP[(i+1)%CAMP.length]) < m), mid = p => [p.reduce((a, q) => a + q[0], 0)/p.length, p.reduce((a, q) => a + q[1], 0)/p.length];
out.campus = CAMP;
// a few joke names and test entries in the map are left out
const JOKE = /boy and girl|refresh here|^tyu$|^hgh$|nbkjbjb|^tufa$|bidyasagor|^em road$|emon bridge|^bp lake$|iftekar|gladiator|shongi|corridor garden|mader bux hall, ru|y6205|^onkar$/i;
for (const o of [...osm.nodes.values(), ...osm.ways.values()]) if (JOKE.test(o.tags.name || o.tags['name:en'] || '')) { delete o.tags.name; delete o.tags['name:en']; delete o.tags['name:bn']; if (o.tags.leisure && !/pitch/.test(o.tags.leisure)) delete o.tags.leisure; if (o.tags.fixme === 'tfuyfvjb') o.tags = {}; }
const ROAD = /^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|service|living_street|road)(_link)?$/;
const PATH = /^(footway|path|pedestrian|cycleway|steps|track)$/;
const WIDTH = { trunk: 11, primary: 10, secondary: 8, tertiary: 7, unclassified: 6, residential: 5, living_street: 5, service: 4, pedestrian: 4, track: 2.5, footway: 1.8, path: 1.4, cycleway: 2, steps: 2 };
const GREEN = t => t.leisure?.match(/^(park|garden|pitch|playground|sports_centre|stadium)$/)?.[0] || t.landuse?.match(/^(grass|forest|orchard|meadow|farmland|recreation_ground|village_green|plant_nursery|cemetery|flowerbed)$/)?.[0] || t.natural?.match(/^(wood|scrub|grassland|heath|tree_row)$/)?.[0];

if (osm) {
  const poly = (t, id, outer, holes) => {
    const p = openRing(outer); if (p.length < 3 || !near(mid(p), t.building ? 70 : 130)) return;
    const n = names(t), base = { id, ...n, area: Math.round(area(p)), poly: p, ...(holes?.length ? { holes: holes.map(openRing) } : {}) };
    if (/monument|memorial/.test(t.historic || '')) out.monuments.push(base);
    else if (t.leisure === 'stadium') out.stadium = base;
    else if (t.building && t.building !== 'no') { if (DROP.has(id)) return; const e = SAT.buildings[id], b0 = { ...base, kind: t.building, levels: +t['building:levels'] || null, height: parseFloat(t.height) || null, sat: e?.h ?? null, use: t.amenity || t.office || t.tourism || t.shop || t.leisure || null };
      if (e?.polys?.length) { const ps = e.polys.map(q => q.map(openRing)).sort((a, b) => Math.abs(area(b[0])) - Math.abs(area(a[0]))); ps.forEach((q, i) => out.buildings.push({ ...b0, id: i ? id + '_' + i : id, part: i ? id : undefined, shape: e.src, area: Math.round(Math.abs(area(q[0]))), poly: q[0], holes: q.length > 1 ? q.slice(1) : undefined })); } else out.buildings.push(b0); }
    else if (t.building && t.building !== 'no') out.buildings.push({ ...base, kind: t.building, levels: +t['building:levels'] || null, height: parseFloat(t.height) || null, use: t.amenity || t.office || t.tourism || t.shop || t.leisure || null });
    else if (t.natural === 'water' || t.waterway === 'riverbank' || t.landuse === 'reservoir' || t.landuse === 'basin') out.water.push(base);
    else if (GREEN(t)) out.green.push({ ...base, kind: GREEN(t) });
    else if (n.name) out.areas.push({ ...base, kind: t.amenity || t.landuse || t.tourism || t.historic || t.place || 'area' });
  };
  for (const r of osm.rels) if (r.tags.type === 'multipolygon') {
    const ring = role => {
      const parts = r.members.filter(m => m.type === 'way' && (m.role || 'outer') === role && osm.ways.has(m.ref)).map(m => osm.ways.get(m.ref).nds.slice());
      const rings = [];
      while (parts.length) {
        const c = parts.shift(); let grew = true;
        while (c[0] !== c.at(-1) && grew) {
          grew = false;
          for (let i = 0; i < parts.length; i++) {
            const p = parts[i];
            if (p[0] === c.at(-1)) c.push(...p.slice(1)); else if (p.at(-1) === c.at(-1)) c.push(...p.reverse().slice(1)); else continue;
            parts.splice(i, 1); grew = true; break;
          }
        }
        if (c[0] === c.at(-1)) rings.push(c.map(xy).filter(Boolean));
      }
      return rings;
    };
    const outer = ring('outer'); outer.forEach((q, i) => poly(r.tags, `r${r.id}${i ? '-' + i : ''}`, q, i ? [] : ring('inner')));
  }
  for (const w of osm.ways.values()) {
    const t = w.tags, closed = w.nds.length > 3 && w.nds[0] === w.nds.at(-1), pts = line(w); if (pts.length < 2) continue;
    if (t.highway && !(closed && t.area === 'yes')) {
      if (!pts.some(p => near(p, 60))) continue; let a0 = pts.findIndex(p => near(p, 160)), a1 = pts.findLastIndex(p => near(p, 160)); const PT = pts.slice(Math.max(0, a0-1), a1+2); const rec = { id: w.id, ...names(t), kind: t.highway, width: parseFloat(t.width) || WIDTH[t.highway.replace('_link', '')] || 4, widthKnown: !!t.width, surface: t.surface || null, pts: PT };
      if (w.id === PARIS) rec.paris = true;
      if (ROAD.test(t.highway)) out.roads.push(rec); else if (PATH.test(t.highway)) out.paths.push(rec);
    } else if (t.railway === 'rail') { const q = pts.filter(p => near(p, 900)); if (q.length > 1) out.rails.push(q); } else if (t.barrier && pts.some(p => near(p, 40)) && /wall|fence|hedge|retaining/.test(t.barrier)) out.walls.push({ id: w.id, kind: t.barrier, height: parseFloat(t.height) || null, pts });
        else if (closed) poly(t, w.id, pts);
  }
  for (const n of osm.nodes.values()) {
    const t = n.tags, p = loc(n.lat, n.lon);
    if (!near(p, 60)) continue;
    if (/gate|entrance/.test(t.barrier || '') || t.entrance === 'main') out.gates.push({ id: n.id, ...names(t), pos: p });
    if (t.name) out.names.push({ id: n.id, ...names(t), kind: t.amenity || t.tourism || t.historic || t.shop || t.office || t.place || t.barrier || t.highway || t.man_made || 'place', pos: p });
  }
}
// three campus buildings are multipolygon relations: keep the mapped outline, take the height from the satellite twin
const twin = new Set(); for (const b of out.buildings) if (/^r/.test(b.id)) { const m = mid(b.poly); let best = null; for (const x of SAT.extra) { const q = mid(x.polys[0][0]), d = Math.hypot(q[0]-m[0], q[1]-m[1]), a = Math.abs(area(openRing(x.polys[0][0]))); if (d < 25 && a > 300 && (!best || d < best.d)) best = { d, x }; } if (best) { b.sat = best.x.h; twin.add(best.x); } }
for (const x of SAT.extra) if (!twin.has(x)) x.polys.forEach((q, i) => out.buildings.push({ id: x.id + (i ? '_' + i : ''), name: null, bn: null, en: null, part: i ? x.id : undefined, shape: x.src, unmapped: true, kind: 'yes', levels: null, height: null, sat: x.h, use: null, area: Math.round(Math.abs(area(openRing(q[0])))), poly: openRing(q[0]), holes: q.length > 1 ? q.slice(1).map(openRing) : undefined }));
{ const b = Buffer.alloc(SAT.trees.length*5); SAT.trees.forEach(([x, y, h], i) => { b.writeInt16LE(Math.round(x*10), i*5); b.writeInt16LE(Math.round(y*10), i*5+2); b.writeUInt8(h, i*5+4); }); out.treesB64 = b.toString('base64'); delete out.trees; }
const r1 = a => a.map(p => Array.isArray(p[0]) ? r1(p) : [Math.round(p[0]*10)/10, Math.round(p[1]*10)/10]); for (const b of out.buildings) { b.poly = r1(b.poly); if (b.holes) b.holes = r1(b.holes); for (const k in b) if (b[k] === null || b[k] === undefined) delete b[k]; }
for (const k of ['roads', 'paths', 'names', 'water', 'green', 'walls', 'areas', 'monuments']) for (const o of out[k]) for (const j in o) if (o[j] === null) delete o[j];
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, '{\n' + Object.entries(out).map(([k, v]) => `${JSON.stringify(k)}:` + (Array.isArray(v) && v.length && typeof v[0] === 'object' && !Array.isArray(v[0]) ? '[\n' + v.map(x => JSON.stringify(x)).join(',\n') + '\n]' : JSON.stringify(v))).join(',\n') + '\n}\n');
console.log('source:', out.meta.source, '| length', out.meta.parisRoadLength, 'm | origin', o);
for (const k of ['buildings','roads','paths','water','green','walls','gates','names','areas','rails','monuments']) console.log(k.padEnd(10), out[k].length);
