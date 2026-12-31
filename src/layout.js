// Turns scene.json (real data) into a full plan. Everything created here that is NOT in the
// map data is "dressing" with estimated positions; it is always kept clear of mapped features.
import { Line, rng, lineDist, polyDist, segDist, inPoly } from './util.js';
const ringDist = (x, y, p) => { let m = 1e9; for (let i = 0; i < p.length; i++) { const q = p[(i+1)%p.length]; m = Math.min(m, segDist(x, y, p[i][0], p[i][1], q[0], q[1]).d); } return m; };
// main avenue, square and Kazla road: two buses pass each other there in the video stills
const WIDE = { 204835254: 5.4, 281987735: 5.4, 281987736: 7, 204852238: 5.6 };
export const SPECIAL = new Set(['1117638178', 's1555_659', 's287_952', 's343_105', '1117638177', 's347_68', 'x875_277', 's875_243', 's910_259', 's854_259', 's514_92']); // swimming pool and the platform of the Shaheed Minar: both are modelled in marks.js
// Cross-section read from photos and video stills (offsets in metres from the centreline, estimated from people and vehicles in frame).
// North: kerb and red footpath tight against the road, drain, bushes, trees. South: dusty edge, poles, bushes, trees, a second footpath behind them, brick wall.
export const D = { half: 3.3, kerb: 4.35, walkN: [4.45, 5.85], drain: 6.75, treeN: 8.4, pole: 5.3, bush: 6.9, treeS: 8.2, walkS: [11, 12.45], wall: 20.5 };
// Real ways that continue Paris Road at each end (kept separate: OSM names only way 204839297 "Paris Road").
export const PHOTO_IDS = ['553976143', '553976144', '553976145', '553976136', '553499543', '553499545', '204839300', '204833652', '553682530'];
export const LINKS = { gate: '204852238', east: ['1559288473', '326480304'] };
/** Buckets features by bounding box so that "is this spot free?" stays fast on a 3 km wide campus. */
class Index {
  constructor(list, box, c = 24) { this.c = c; this.g = new Map(); this.big = []; for (const o of list) { const [x0, z0, x1, z1] = box(o); if ((x1-x0)*(z1-z0) > 4e6) { this.big.push(o); continue; } for (let i = Math.floor(x0/c); i <= Math.floor(x1/c); i++) for (let j = Math.floor(z0/c); j <= Math.floor(z1/c); j++) { const k = i*4096 + j; let l = this.g.get(k); if (!l) this.g.set(k, l = []); l.push(o); } } }
  at(x, z) { return this.g.get(Math.floor(x/this.c)*4096 + Math.floor(z/this.c)) || NONE; }
}
const NONE = [], bbox = (p, m) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const q of p) { if (q[0] < a) a = q[0]; if (q[0] > c) c = q[0]; if (q[1] < b) b = q[1]; if (q[1] > d) d = q[1]; } return [a-m, b-m, c+m, d+m]; };
const M = 12; // largest clearance that may be asked of free()
export function trees64(b64) { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); const v = new DataView(u.buffer), o = []; for (let i = 0; i < u.length; i += 5) o.push([v.getInt16(i, true)/10, -v.getInt16(i+2, true)/10, u[i+4]]); return o; }
export function plan(data) {
  const w = p => [p[0], -p[1]], ws = a => a.map(w), r = rng(1953);
  const line = new Line(ws(data.centreline)), bounds = { x0: -1000, x1: 2300, z0: -1250, z1: 500 }, site = { x0: -980, x1: 1720, z0: -1240, z1: 480 }, campus = ws(data.campus);
  const mon = data.monuments.map(b => ({ ...b, poly: ws(b.poly) })), monument = mon.find(b => b.id === '553682530'), stadium = { ...data.stadium, poly: ws(data.stadium.poly) }; // sculptures and the stadium are not ordinary buildings
  const buildings = data.buildings.filter(b => !SPECIAL.has(b.id)).map(b => ({ ...b, poly: ws(b.poly).reverse(), holes: (b.holes || []).map(h => ws(h).reverse()) }));
  const roads = data.roads.filter(q => !q.paris).map(q => ({ ...q, pts: ws(q.pts), width: WIDE[q.id] || (q.kind === 'trunk' ? 7.2 : q.kind === 'secondary' ? 7 : q.width) }));
  const paths = data.paths.map(q => ({ ...q, pts: ws(q.pts) })), rails = data.rails.map(ws);
  const water = data.water.map(q => ({ ...q, poly: ws(q.poly) })), green = data.green.map(q => ({ ...q, poly: ws(q.poly) })), areas = data.areas.map(q => ({ ...q, poly: ws(q.poly) }));
  const iR = new Index(roads, q => bbox(q.pts, q.width/2 + M)), iP = new Index(paths, q => bbox(q.pts, q.width/2 + M)), iB = new Index(buildings, q => bbox(q.poly, M)), iW = new Index(water, q => bbox(q.poly, M)), iL = new Index(rails, q => bbox(q, M));
  const inCampus = (x, z, m = 0) => m ? polyDist(x, z, campus) < m : inPoly(x, z, campus);
  // The mapped campus wall: cut into short pieces, opened where a road or path passes through (gates)
  const walls = [];
  for (const q of data.walls) { const l = new Line(ws(q.pts)); let cur = null; const flush = () => { if (cur?.length > 1) walls.push({ id: q.id, kind: q.kind, height: q.height, pts: cur, real: true }); cur = null; };
    for (let s = 0; s < l.length; s += 3) { const p = l.at(s); const open = iR.at(p.x, p.z).some(g => lineDist(p.x, p.z, g.pts) < g.width/2 + (g.kind === 'trunk' ? .6 : 2.2)) || iP.at(p.x, p.z).some(g => lineDist(p.x, p.z, g.pts) < 1.6) || iL.at(p.x, p.z).some(g => lineDist(p.x, p.z, g) < 5) || iB.at(p.x, p.z).some(b => polyDist(p.x, p.z, b.poly) < .5); if (open || (p.x > 274 && p.x < 309 && Math.abs(p.z-166) < 30) || Math.hypot(p.x-1021, p.z+45) < 15 || iB.at(p.x, p.z).some(b => /^10468151(5[6-9]|6[0-5])$/.test(b.id) && polyDist(p.x, p.z, b.poly) < 9)) { flush(); continue; } (cur ||= []).push([p.x, p.z]); if (cur.length > 16) { const e = cur.at(-1); flush(); cur = [e]; } } flush(); }
  const iK = new Index(walls, q => bbox(q.pts, M)), gates = data.gates.map(g => ({ ...g, pos: w(g.pos) })), names = data.names.map(g => ({ ...g, pos: w(g.pos) }));
  const onRoad = (x, z, m) => iR.at(x, z).some(q => lineDist(x, z, q.pts) < q.width/2 + m), onPath = (x, z, m) => iP.at(x, z).some(q => lineDist(x, z, q.pts) < q.width/2 + m), onRail = (x, z, m) => iL.at(x, z).some(q => lineDist(x, z, q) < 1.6 + m);
  const inB = (x, z, m) => iB.at(x, z).some(b => polyDist(x, z, b.poly) < m && !(b.holes.length && b.holes.some(h => inPoly(x, z, h) && ringDist(x, z, h) >= m))), inW = (x, z, m) => iW.at(x, z).some(b => polyDist(x, z, b.poly) < m), onWall = (x, z, m) => iK.at(x, z).some(q => lineDist(x, z, q.pts) < m);
  const inS = (x, z, m) => polyDist(x, z, stadium.poly) < m + 7 || mon.some(q => q.area > 100 && polyDist(x, z, q.poly) < m + 1);
  const free = (x, z, m) => !onRoad(x, z, m) && !onPath(x, z, m) && !inB(x, z, m) && !inW(x, z, m) && !onWall(x, z, Math.min(m, .6)) && !onRail(x, z, m) && !inS(x, z, Math.min(m, 1));

  const roadD = (x, z) => { let m = 60; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of iR.at(x + i*22, z + j*22)) m = Math.min(m, lineDist(x, z, q.pts)); return m; };
  // Avenue trees on Paris Road: rows and spacing estimated from photographs
  const trees = [], real = trees64(data.treesB64);
  for (const side of [-1, 1]) for (let s = 3 + (side > 0 ? 4 : 0); s < line.length - 2; s += 9.2 + (r()-.5)*3) {
    const p = line.at(s, side*((side > 0 ? D.treeS : D.treeN) + (r()-.5)*1.1)), gap = r() < .04;
    if (gap || !free(p.x, p.z, 1.3)) continue;
    trees.push({ x: p.x, z: p.z, kind: 'shirish', avenue: true, s: .92 + r()*.26, w: .95 + r()*.22, rot: r()*6.283, lx: (r()-.5)*.05 + side*.012, lz: (r()-.5)*.06, h: (r()-.5)*.03, l: (r()-.5)*.12, side, at: s });
  }
  // The connecting ways are planted too (news reports), but only where the satellite canopy model shows a tree
  const road = id => roads.find(q => q.id === id), gateRoad = road(LINKS.gate) && new Line(road(LINKS.gate).pts), eastRoad = road(LINKS.east[0]) && new Line([...road(LINKS.east[0]).pts, ...road(LINKS.east[1]).pts.slice(1).filter(p => p[0] < 640)]);
  const nearReal = real.filter(t => [gateRoad, eastRoad].some(l => l && l.project(t[0], t[1]).d < 14));
  for (const l of [gateRoad, eastRoad]) if (l) for (const side of [-1, 1]) for (let s = 10; s < l.length - 3; s += 11.5 + (r()-.5)*3) { const p = l.at(s, side*(5.6 + (r()-.5)*1.2)), h = nearReal.reduce((a, t) => Math.hypot(t[0]-p.x, t[1]-p.z) < 8 ? Math.max(a, t[2]) : a, 0); if (h < 7 || !free(p.x, p.z, 1.1) || trees.some(t => Math.hypot(t.x-p.x, t.z-p.z) < 6)) continue; trees.push({ x: p.x, z: p.z, kind: 'shirish', avenue: true, s: Math.min(1.05, .5 + h*.028), w: .92 + r()*.2, rot: r()*6.283, lx: (r()-.5)*.05, lz: (r()-.5)*.06, h: (r()-.5)*.03, l: (r()-.5)*.12, side }); }
  // Verge segments: stretches where kerb, footpath and walls are not interrupted
  const runs = (off, clear, step = 1.5) => { const o = []; for (const side of [-1, 1]) { let a = null; for (let s = 0; s <= line.length + .01; s += step) { const p = line.at(Math.min(s, line.length), side*off), ok = clear(p.x, p.z); if (ok && a === null) a = s; if ((!ok || s + step > line.length + .01) && a !== null) { if (s - a > 3) o.push({ side, a, b: Math.min(s - (ok ? 0 : step), line.length) }); a = null; } } } return o; };
  const only = (list, side) => list.filter(q => q.side === side);
  const kerbs = only(runs(D.kerb, (x, z) => !onRoad(x, z, .8) && !onPath(x, z, .1)), -1);
  const walks = [...only(runs((D.walkN[0]+D.walkN[1])/2, (x, z) => !onRoad(x, z, .8) && !inB(x, z, .8) && !inW(x, z, .8)), -1), ...only(runs((D.walkS[0]+D.walkS[1])/2, (x, z) => !onRoad(x, z, .5) && !inB(x, z, .9) && !inW(x, z, 1)), 1)];
  const drains = only(runs(D.drain, (x, z) => !onRoad(x, z, 1) && !onPath(x, z, .6) && !inW(x, z, 1.5) && !inB(x, z, 1)), -1);
  const estWalls = only(runs(D.wall, (x, z) => free(x, z, 1.4) && !onWall(x, z, 7) && x < 100), 1).filter(q => q.b - q.a > 12);
  const bushes = []; for (const [side, off, st] of [[1, D.bush, 2.1], [-1, 7.6, 3.3]]) for (let s = 4; s < line.length - 6; s += st*(.85 + r()*.4)) { const run = Math.sin(s*.043 + side*1.7) > -.45, p = line.at(s, side*(off + (r()-.5)*.35)); if (run && r() < .86 && free(p.x, p.z, 1) && !trees.some(t => Math.hypot(t.x-p.x, t.z-p.z) < 1.35)) bushes.push({ x: p.x, z: p.z, s: .78 + r()*.42 }); }
  // Lamps and benches
  const lamps = [], benches = [], nearTree = (x, z, m) => trees.some(t => Math.hypot(t.x - x, t.z - z) < m);
  let k = 0; for (let s = 14; s < line.length - 4; s += 27, k++) for (const ds of [0, 2, -2, 4, -4]) { const side = 1, p = line.at(s + ds, D.pole); if (free(p.x, p.z, .6) && !nearTree(p.x, p.z, 1.6)) { lamps.push({ x: p.x, z: p.z, rot: Math.atan2(side*p.dx, side*p.dz), side, wire: true }); break; } }
  for (let s = 40; s < line.length - 10; s += 61) { const p = line.at(s, -9.8); if (free(p.x, p.z, .6) && !nearTree(p.x, p.z, 1.6)) lamps.push({ x: p.x, z: p.z, rot: Math.atan2(-p.dx, -p.dz), side: -1, small: true }); }
  // Seating mapped in OSM as picnic_site points: real positions, snapped off the carriageway where they sit on it
  for (const n of data.names) if (n.kind === 'picnic_site') { const [x, z] = w(n.pos), q = line.project(x, z);
    if (q.d < 13 && x < 245 && x > -265) { const p = line.at(q.s, -10.8); if (free(p.x, p.z, .8)) benches.push({ x: p.x, z: p.z, dx: p.dx, dz: p.dz, side: -1, real: true }); }
    else if (free(x, z, .7)) { const t = [...water, ...green].reduce((a, g) => { const d = polyDist(x, z, g.poly); return d < a.d ? { d, g } : a; }, { d: 30, g: null }).g; if (!t) continue; const c = t.poly.reduce((a, p) => [a[0] + p[0]/t.poly.length, a[1] + p[1]/t.poly.length], [0, 0]), l = Math.hypot(c[0]-x, c[1]-z) || 1; benches.push({ x, z, dx: -(c[1]-z)/l, dz: (c[0]-x)/l, side: 1, real: true }); } }
  k = 0; for (let s = 20; s < line.length - 6; s += 46, k++) for (const ds of [0, 2.5, -2.5, 5]) { const side = 1, p = line.at(s + ds, side*(D.walkS[1] + .9)); if (free(p.x, p.z, 1)) { benches.push({ x: p.x, z: p.z, dx: p.dx, dz: p.dz, side }); break; } }
  // Other lit roads get sparse lamps
  for (const q of roads) { const l = new Line(q.pts); for (let s = 15; s < l.length - 5; s += 42) { const p = l.at(s, q.width/2 + 1); if (inCampus(p.x, p.z, 8) && line.project(p.x, p.z).d > 14 && !(Math.abs(p.x-291) < 12 && p.z < 60 && p.z > -40) && free(p.x, p.z, .4) && !lamps.some(o => o.minor && Math.hypot(o.x-p.x, o.z-p.z) < 18)) lamps.push({ x: p.x, z: p.z, rot: Math.atan2(p.dx, p.dz), side: 1, minor: true }); } }
  // Every other tree stands where the 1 m satellite canopy height model has one, at the height it gives.
  // Species are not in the data: the mix of rounded, tall and palm shapes is an estimate.
  const b = bounds, clear = buildings.filter(q => PHOTO_IDS.includes(q.id)), minor = [], open = green.filter(g => /pitch|playground|stadium/.test(g.kind) || /play ?ground|field/i.test(g.name || ''));
  const rows = [[285.5, 48, 150], [293.5, 48, 150]], cell = new Map(), key = (x, z) => Math.floor(x/4)*4096 + Math.floor(z/4), crowd = (x, z) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const t of cell.get(key(x + i*4, z + j*4)) || NONE) if (Math.hypot(t.x-x, t.z-z) < 2.4) return true; return false; }, reg = t => { const k = key(t.x, t.z); if (!cell.has(k)) cell.set(k, []); cell.get(k).push(t); }; trees.forEach(reg);
  for (const [x, z, h0] of real) { const h = Math.max(3.2, h0*1.12), m = h > 9 ? 1.2 : .8; // the canopy model reads slightly low on isolated crowns
    if (line.project(x, z).d < 14.6 || [gateRoad, eastRoad].some(l => l && l.project(x, z).d < 9) || Math.hypot(x-291, z+4.3) < 34 || (Math.abs(x-289.5) < 11 && z > 28 && z < 172) || !free(x, z, m) || crowd(x, z) || benches.some(q => Math.hypot(q.x-x, q.z-z) < 1.8) || lamps.some(q => Math.abs(q.x-x) < 1.5 && Math.abs(q.z-z) < 1.5) || clear.some(q => polyDist(x, z, q.poly) < (q.id === '204833652' ? 10 : 6)) || open.some(q => inPoly(x, z, q.poly) && ringDist(x, z, q.poly) > 9)) { r(); continue; }
    const u = r(), kind = h > 15 ? (u < .62 ? 'shirish' : 'tall') : h > 8.5 ? (u < .5 ? 'mango' : u < .95 ? 'tall' : 'palm') : u < .04 ? 'palm' : 'mango', H = { shirish: 29, tall: 14, mango: 11.2, palm: 9 }[kind], sc = kind === 'shirish' ? Math.max(.62, h*1.18/H) : kind === 'palm' ? Math.min(1.15, Math.max(.55, h/H)) : h/H;
    const t = { x, z, kind, s: sc, w: kind === 'shirish' ? .95 + r()*.2 : kind === 'palm' ? 1 : 1 + r()*.3, rot: r()*6.283, h: (r()-.5)*.045, l: (r()-.5)*.16 }; reg(t); minor.push(t); }
  // Palms in the median between the two main-gate roads (seen in aerial stills)
  for (let z = 48; z < 150; z += 7.5) for (const x of [285.5, 293.5]) if (free(x, z, .9)) minor.push({ x: x + (r()-.5), z: z + (r()-.5), kind: 'palm', s: .5 + r()*.18, w: 1.1, rot: r()*6.28 });
  // Royal palms in front of Zuberi Bhaban (photographed row; exact spacing estimated)
  const zb = buildings.find(q => q.id === '553499545'); if (zb) { const x0 = Math.min(...zb.poly.map(p => p[0])), z1 = Math.max(...zb.poly.map(p => p[1])); for (let x = x0 - 2; x < x0 + 84; x += 7) { const z = z1 - 24.5; if (!free(x, z + 32, 1)) continue; for (let i = minor.length - 1; i >= 0; i--) if (Math.hypot(minor[i].x - x, minor[i].z - z - 32) < 7) minor.splice(i, 1); minor.push({ x, z: z + 32, kind: 'royal', s: .9 + r()*.2, w: 1, rot: r()*6.28 }); } }
  trees.push(...minor);
  // Collision
  const segs = []; const ring = (p, kind) => p.forEach((a, i) => { const c = p[(i+1)%p.length]; segs.push([a[0], a[1], c[0], c[1], kind]); });
  buildings.forEach(q => { ring(q.poly, 'b'); q.holes.forEach(h => ring(h, 'b')); }); water.forEach(q => ring(q.poly, 'w'));
  mon.forEach(q => { if (q.id !== '1096871575' && q.area > 20) ring(q.poly, 'b'); });
  walls.forEach(q => { for (let i = 1; i < q.pts.length; i++) segs.push([...q.pts[i-1], ...q.pts[i], 'l']); });
  for (const q of estWalls) for (let s = q.a; s < q.b - .1; s += 6) { const a = line.at(s, q.side*D.wall), c = line.at(Math.min(s + 6, q.b), q.side*D.wall); segs.push([a.x, a.z, c.x, c.z, 'l']); }
  const circles = [...trees.map(t => [t.x, t.z, t.kind === 'shirish' ? .85*Math.min(1, t.s) : Math.min(.4, .36*t.s + .05)]), ...lamps.map(l => [l.x, l.z, .15]), ...benches.map(q => [q.x, q.z, .55])];
  return { line, gateRoad, eastRoad, drains, bushes, monument, mon, stadium, campus, inCampus, rails, site, areas0: areas, buildings, roads, paths, water, green, areas, walls, gates, names, trees, kerbs, walks, estWalls, lamps, benches, segs, circles, bounds: b, free, roadD, onRoad, onPath, meta: data.meta };
}
/** Grid-accelerated circle-vs-world collision. */
export class Collider {
  constructor(segs, circles, cell = 10) {
    this.c = cell; this.g = new Map(); const add = (x, z, o) => { const k = x*8192 + z; if (!this.g.has(k)) this.g.set(k, []); this.g.get(k).push(o); };
    for (const s of segs) { const n = Math.ceil(Math.hypot(s[2]-s[0], s[3]-s[1]) / (cell/3)) + 1, seen = new Set(); for (let i = 0; i <= n; i++) { const x = Math.floor((s[0] + (s[2]-s[0])*i/n)/cell), z = Math.floor((s[1] + (s[3]-s[1])*i/n)/cell), k = x + ',' + z; if (!seen.has(k)) { seen.add(k); add(x, z, s); } } }
    for (const q of circles) add(Math.floor(q[0]/cell), Math.floor(q[1]/cell), q);
  }
  /** What stands in the nine cells around a point; the answer is kept per cell, as nothing moves. */
  near(x, z) { const a = Math.floor(x/this.c), b = Math.floor(z/this.c), k = a*8192 + b; this.m ||= new Map(); let l = this.m.get(k); if (!l) { const o = new Set(); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of this.g.get((a+i)*8192 + b+j) || []) o.add(q); this.m.set(k, l = [...o]); } return l; }
  move(x, z, dx, dz, r = .35) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (r*.6))), Y = this.y || 0; 
    for (let i = 0; i < n; i++) { x += dx/n; z += dz/n; const list = this.near(x, z);
      for (let k = 0; k < 3; k++) for (const q of list) { if (q.length > 5 && (Y < q[5] || Y > q[6])) continue; let cx, cz, R; if (q.length === 3) [cx, cz, R] = [q[0], q[1], q[2] + r]; else { const s = segDist(x, z, q[0], q[1], q[2], q[3]); cx = s.x; cz = s.y; R = r + (q[4] === 'l' ? .14 : .1); } const d = Math.hypot(x-cx, z-cz); if (d < R && d > 1e-6) { x = cx + (x-cx)/d*R; z = cz + (z-cz)/d*R; } } }
    return [x, z];
  }
}
