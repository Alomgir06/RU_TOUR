// Real footprints -> detailed facades. Heights use building:levels when mapped, otherwise an estimate.
import * as THREE from 'three';
import { Geo, rng, rgb, inPoly, lerp } from '../util.js';
import { flat } from './ground.js';
import { campus } from './light.js';
import { atlas, CELL, edge, facade, PHOTO, PHOTO_LEVELS } from './facades.js';
import { STYLE, SCHEMES, schemeOf } from './styles.js';
import { claim } from './porches.js';
const DOOR = CELL.door;
export const FLOOR = 3.3;
/** Storeys: map tag, then a count made on a photograph, then the satellite height divided by 3.45 m (checked against tagged halls), then a guess. */
export function levelsOf(b) {
  const p = PHOTO_LEVELS[b.id] || STYLE[b.id]?.n; if (p) return { n: p, known: true, photo: true };
  if (b.levels) return { n: b.levels, known: true }; if (b.height) return { n: Math.max(1, Math.round(b.height/FLOOR)), known: true };
  if (b.sat) return { n: Math.max(1, Math.min(12, Math.round(b.sat/3.45))), known: true, sat: true };
  return { n: b.area < 160 ? 1 : 2, known: false };
}
/** Walls are drawn twice: a light version of every building that is always there, and a detailed one
 *  (window reveals, sunshades, galleries, railings, porches) that is made only for the 110 m cells around the visitor. */
let onRoad = () => false;
export function buildings(scene, P) {
  onRoad = P.onRoad;
  const cells = new Map(), wall = campus(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .93 }), { grime: .55 }), glass = campus(new THREE.MeshStandardMaterial({ map: atlas(), roughness: .32, metalness: .1 }), { window: 1 }), S = 110;
  const cell = (x, z) => { const i = Math.floor(x/S), j = Math.floor(z/S), k = i + ',' + j; if (!cells.has(k)) cells.set(k, { x: (i+.5)*S, z: (j+.5)*S, fix: [new Geo(), new Geo()], low: [new Geo(), new Geo()], list: [], hi: null }); return cells.get(k); };
  const meshes = ([g, w]) => { const o = new THREE.Group(); for (const [q, m] of [[g, wall], [w, glass]]) if (q.n) { const geo = q.build(); if (m === glass && !geo.attributes.extra) geo.setAttribute('extra', new THREE.Float32BufferAttribute(new Float32Array(q.n), 1)); const me = new THREE.Mesh(geo, m); me.castShadow = m === wall; me.receiveShadow = true; o.add(me); } scene.add(o); return o; };
  for (const b of P.buildings) {
    let cx = 0, cz = 0; b.poly.forEach(p => { cx += p[0]/b.poly.length; cz += p[1]/b.poly.length; }); const c = cell(cx, cz);
    const st = STYLE[b.id] || STYLE[b.part]; if (st) Object.assign(b, st); claim(b); const lv = levelsOf(b); b.nLevels = lv.n; b.levelsKnown = lv.known; b.centre = [cx, cz]; b.top = lv.n*(b.floor || FLOOR) + .5 + .9; b.dist = P.line.project(cx, cz).d;
    // front: the long side nearest to a road
    let best = 1e9; const N = b.poly.length, lens = b.poly.map((p, i) => { const q = b.poly[(i+1)%N]; return Math.hypot(q[0]-p[0], q[1]-p[1]); }), M = Math.max(...lens); b.front = 0; b.lens = lens;
    b.poly.forEach((p, i) => { if (lens[i] < M*.45) return; const q = b.poly[(i+1)%N], mx = (p[0]+q[0])/2, mz = (p[1]+q[1])/2, s = Math.min(P.line.project(mx, mz).d, P.roadD(mx, mz)) - lens[i]*.12; if (s < best) { best = s; b.front = i; } }); if (b.frontAt) { let d0 = 1e9; b.poly.forEach((p, i) => { const q = b.poly[(i+1)%N], d = Math.hypot((p[0]+q[0])/2-b.frontAt[0], (p[1]+q[1])/2-b.frontAt[1]); if (lens[i] > 7 && d < d0) { d0 = d; b.front = i; } }); }
    { const e = edge(null, null, b.poly[b.front], b.poly[(b.front+1)%N], b.poly), n = Math.max(1, Math.floor((e.L-.9)/3.1)), s = .45 + ((n >> 1)+.5)*(e.L-.9)/n; b.door = b.canopy ? { at: (y, o) => { const hw = b.canopy[0], s = Math.max(hw+.3, Math.min(e.L-hw-.3, .45 + ((n >> 1)+.5)*(e.L-.9)/n)); return e.A(s, 3.83, b.canopy[1]+.03); }, nx: e.nx, nz: e.nz, L: e.L } : { at: (y, o) => e.A(s, y, o), nx: e.nx, nz: e.nz, L: e.L }; }
    if (PHOTO[b.id]) facade(PHOTO[b.id], ...c.fix, b, scene); else if (!b.skip) { one(...c.low, b, 0); c.list.push(b); for (const p of b.poly) { c.x0 = Math.min(c.x0 ?? 1e9, p[0]); c.x1 = Math.max(c.x1 ?? -1e9, p[0]); c.z0 = Math.min(c.z0 ?? 1e9, p[1]); c.z1 = Math.max(c.z1 ?? -1e9, p[1]); } }
  }
  for (const c of cells.values()) { meshes(c.fix); c.lo = meshes(c.low); c.fix = c.low = null; }
  const all = [...cells.values()], signs = [];
  return { /** Bangla name over the entrance of named buildings */ name(list) { for (const b of P.buildings) { const t = list[b.id]; if (!t || PHOTO[b.id] || b.nosign || b.area < 200) continue; const wd = Math.min(b.door.L*.8, 4.6), h = .5, c = document.createElement('canvas'); c.width = 768; c.height = 64; const g = c.getContext('2d'); g.fillStyle = b.signBg || '#f2efe4'; g.fillRect(0, 0, 768, 64); g.fillStyle = b.signFg || '#1f3a5f'; g.textAlign = 'center'; g.textBaseline = 'middle'; let z = 44; do { g.font = `700 ${z}px "Hind Siliguri"`; z -= 2; } while (g.measureText(t).width > 740); g.fillText(t, 384, 35); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(wd, h), campus(new THREE.MeshStandardMaterial({ map: x, roughness: .7 }), { n: 1 })); m.position.set(...b.door.at(.5+3.3, b.door.L > 7 ? 2.36 : .12)); m.rotation.y = Math.atan2(b.door.nx, b.door.nz); m.visible = false; scene.add(m); signs.push(m); } },
     update(p, reach) { // one cell is built per frame at most, so that walking stays smooth
      if (this.hold) return false;
      let built = false; for (const m of signs) m.visible = Math.abs(m.position.x-p.x) < 120 && Math.abs(m.position.z-p.z) < 120; for (const c of all) { if (!c.list.length) continue; const d = Math.max(0, Math.hypot(Math.max(0, c.x0-p.x, p.x-c.x1), Math.max(0, c.z0-p.z, p.z-c.z1)), p.y > 45 ? 999 : 0);
        if (d < reach && !c.hi && !built) { const G = [new Geo(), new Geo()]; for (const b of c.list) one(...G, b, 2); c.hi = meshes(G); c.lo.visible = false; built = true; }
        else if (c.hi && d > reach + 60) { c.hi.traverse(o => o.geometry?.dispose()); scene.remove(c.hi); c.hi = null; c.lo.visible = true; built = true; } } return built; } };
}
function one(g, w, b, det) {
  const r = rng(Number(String(b.part || b.id).replace(/\D/g, '').slice(-8)) || 1), st = b.style || schemeOf(b, r), wall = rgb(st.wall), trim = rgb(st.trim), base = rgb(st.base), dark = rgb(st.wall, .62), n = b.nLevels, FLOOR = b.floor || 3.3, plinth = .5, H = plinth + n*FLOOR;
  const small = b.area < 60, veranda = b.veranda ?? (!small && r() < .5), band = r() < .55, poly = b.poly, rings = [poly, ...(b.holes || [])];
  const WIN = b.arched ? CELL.cream : CELL.win, pier = b.pier ? rgb(b.pier) : trim, wj = b.rail === 'jali', ws = b.rail === 'solid';
  if (b.frame) { // unfinished: bare slabs and columns, brick infill on the lower floors
    const co = rgb(0x9f9b92), bk = rgb(0x9a5f4c), xs = poly.map(p => p[0]), zs = poly.map(p => p[1]), cols = []; for (let x = Math.min(...xs)+1; x < Math.max(...xs); x += 6) for (let z = Math.min(...zs)+1; z < Math.max(...zs); z += 6) if (inPoly(x, z, poly) && !(b.holes || []).some(h => inPoly(x, z, h))) cols.push([x, z]); for (const [x, z] of cols) g.box(x, H/2, z, .3, H/2, .3, co);
    for (let f = 0; f <= n; f++) { const y = f ? .3 + f*FLOOR : .3; { const i0 = g.idx.length; flat(g, poly, y, 40, b.holes || [], co); const under = g.idx.slice(i0), m = new Map(); for (let i = 0; i < under.length; i += 3) for (const j of [0, 2, 1]) { const v = under[i+j]; if (!m.has(v)) m.set(v, g.v(g.pos[v*3], y-.3, g.pos[v*3+2], 0, -1, 0, 0, 0, co)); g.idx.push(m.get(v)); } } for (const ring of rings) ring.forEach((p, i) => { const q = ring[(i+1)%ring.length], L = Math.hypot(q[0]-p[0], q[1]-p[1]); if (L < .3) return; const dx = (q[0]-p[0])/L, dz = (q[1]-p[1])/L; g.box((p[0]+q[0])/2, y-.15, (p[1]+q[1])/2, L/2, .2, .2, co, dx, dz, true); if (f < n*.5 && L > 4) for (let s = .6; s < L-3; s += 3.6) if (r() < .75) g.box(p[0]+dx*(s+1.4), y+.75, p[1]+dz*(s+1.4), 1.4, .75, .1, bk, dx, dz); }); } if (n > 6) for (let i = 0; i < 12; i++) { const c = cols[r()*cols.length|0]; g.box(c[0], H+.6, c[1], .04, .7, .04, rgb(0x5a4436)); } return; }
  const lens = b.lens, maxL = Math.max(...lens), front = b.front;
  rings.forEach((ring, ri) => ring.forEach((p, i) => {
    const q = ring[(i+1)%ring.length], L = Math.hypot(q[0]-p[0], q[1]-p[1]); if (L < .15) return; const dx = (q[0]-p[0])/L, dz = (q[1]-p[1])/L;
    // outward normal: test a point just off the edge
    let nx = dz, nz = -dx; const mx = (p[0]+q[0])/2, mz = (p[1]+q[1])/2, solid = inPoly(mx + nx*.05, mz + nz*.05, poly) && !(b.holes || []).some(h => inPoly(mx + nx*.05, mz + nz*.05, h)); if (solid) { nx = -nx; nz = -nz; }
    const flip = nx*dz - nz*dx < 0; // keep quads facing outward
    const A = (s, y, o = 0) => [p[0] + dx*s + nx*o, y, p[1] + dz*s + nz*o];
    const quad = (G, s0, y0, s1, y1, o, col, uv, e) => flip ? G.quad(A(s0, y0, o), A(s1, y0, o), A(s1, y1, o), A(s0, y1, o), col, uv, e) : G.quad(A(s1, y0, o), A(s0, y0, o), A(s0, y1, o), A(s1, y1, o), col, uv, e);
    const bx = (s0, s1, y0, y1, o0, o1, col, bot) => { const c = A((s0+s1)/2, (y0+y1)/2, (o0+o1)/2); g.box(c[0], c[1], c[2], Math.abs(s1-s0)/2, (y1-y0)/2, Math.abs(o1-o0)/2, col, dx, dz, bot); };
    const isFront = ri === 0 && i === front;
    quad(g, 0, -.1, L, plinth, .06, base); if (det) bx(0, L, plinth-.06, plinth, 0, .09, base);
    const bays = Math.max(0, Math.floor((L - .9)/3.1)), bw = bays ? (L - .9)/bays : 0, ver0 = (ri === 0 ? veranda && L > maxL*(b.pier ? .3 : .6) : b.court ?? b.area > 1500) && L > 9 && b.area/maxL > 7, ver = ver0 && det > 0;
    const mid = bays >> 1;
    for (let f = 0; f < n; f++) {
      const y0 = plinth + f*FLOOR, y1 = y0 + FLOOR;
      if (b.panel && ri === 0 && L > 3 && L < b.panel) { quad(g, 0, y0, L, y1, 0, wall); if (det && L > 3.6) { const e = Math.min(1.3, L*.18); quad(w, e, y0+.35, L-e, y1-.35, .04, wall, CELL.mesh, 0); bx(e-.14, e, y0, y1, 0, .16, trim); bx(L-e, L-e+.14, y0, y1, 0, .16, trim); bx(e, L-e, y1-.35, y1-.2, 0, .16, trim); } continue; }
      if (ver) { // recessed open gallery with railing and columns, common on 1960s campus blocks
        const D = 1.7, h0 = y0 + .95, h1 = y1 - .5, s0 = .45, s1 = L - .45;
        quad(g, 0, y0, s0, y1, 0, wall); quad(g, s1, y0, L, y1, 0, wall); quad(g, s0, h1, s1, y1, 0, trim);
        quad(g, s0, y0, s1, y1, -D, dark); g.quad(A(s0, h1, 0), A(s1, h1, 0), A(s1, h1, -D), A(s0, h1, -D), dark); g.quad(A(s0, h1, -D), A(s1, h1, -D), A(s1, h1, 0), A(s0, h1, 0), dark);
        const fy = y0 + .02; g.quad(A(s0, fy, 0), A(s1, fy, 0), A(s1, fy, -D), A(s0, fy, -D), base); g.quad(A(s0, fy, -D), A(s1, fy, -D), A(s1, fy, 0), A(s0, fy, 0), base);
        for (const s of [s0, s1]) { g.quad(A(s, y0, 0), A(s, y0, -D), A(s, y1, -D), A(s, y1, 0), dark); g.quad(A(s, y0, -D), A(s, y0, 0), A(s, y1, 0), A(s, y1, -D), dark); }
        for (let k = 0; k <= bays; k++) { const s = .45 + k*bw; bx(s-.15, s+.15, y0, b.pier ? y1 : h1, -.3, b.pier ? .42 : .04, pier); }
        for (let k = 0; k < bays; k++) { const s = .45 + (k+.5)*bw, door = k%2 === 0; if (isFront && f === 0 && k === mid) { quad(w, s-.85, y0, s+.85, y0+2.3, -D+.03, wall, DOOR, 0); continue; }
          const a = .45 + k*bw + .15, c = a + bw - .3; if (wj) quad(w, a, y0+.05, c, h0, -.02, wall, CELL.wjali, 0); else if (ws) { bx(a-.15, c+.15, y0-.35, h0+.05, -.1, .1, trim, true); if (det > 1) for (let x = a+.3; x < c-.2; x += .55) bx(x, x+.22, y0+.02, y0+.12, .1, .115, dark); } else if (det > 1) { bx(a, c, h0-.08, h0, -.12, .0, trim); bx(a, c, y0+.12, y0+.2, -.1, -.02, trim); for (let x = a+.18; x < c; x += .3) bx(x-.03, x+.03, y0+.2, h0-.08, -.09, -.03, trim); } else bx(a, c, y0, h0, -.12, 0, trim);
          quad(w, s-.95, y0+(door ? .02 : .9), s-.05, y0+2.2, -D+.03, wall, door ? DOOR : WIN, door ? 0 : .001 + r()*.999); quad(w, s+.2, y0+.9, s+1.1, y0+2.2, -D+.03, wall, WIN, .001 + r()*.999); }
      } else if (det === 0) { if (ver0) { if (wj) for (let k = 0; k < bays; k++) quad(w, .45+k*bw, y0, .45+(k+1)*bw, y0+.95, .01, wall, CELL.wjali, 0); quad(g, 0, y0, L, y0+.95, 0, trim); quad(g, 0, y0+.95, L, y1-.5, 0, dark); quad(g, 0, y1-.5, L, y1, 0, trim); for (let k = 0; k <= bays; k++) { const s = .45 + k*bw; quad(g, s-.16, b.pier ? y0 : y0+.95, s+.16, b.pier ? y1 : y1-.5, b.pier ? .3 : .04, pier); } continue; } quad(g, 0, y0, L, y1, 0, wall); for (let k = 0; k < bays; k++) { const s = .45 + (k+.5)*bw; quad(w, s-.75, y0+.95, s+.75, y0+2.35, .03, wall, WIN, .001 + r()*.999); } }
      else {
        const ww = small ? .5 : .78, s0 = .45; quad(g, 0, y0, bays ? s0 : L, y1, 0, wall); if (bays) quad(g, L-.45, y0, L, y1, 0, wall);
        for (let k = 0; k < bays; k++) {
          const a = s0 + k*bw, c = a + bw, m = (a+c)/2, door = isFront && f === 0 && k === mid, wa = door ? .85 : ww, y2 = y0 + (door ? 0 : .95), y3 = y0 + (door ? 2.3 : 2.4), R = det > 1 ? .2 : .08;
          quad(g, a, y0, m-wa, y1, 0, wall); quad(g, m+wa, y0, c, y1, 0, wall); if (!door) quad(g, m-wa, y0, m+wa, y2, 0, wall); quad(g, m-wa, y3, m+wa, y1, 0, wall);
          if (det > 1) { for (const [s, t] of [[m-wa, 1], [m+wa, -1]]) { const u = [A(s, y2, 0), A(s, y2, -R), A(s, y3, -R), A(s, y3, 0)]; g.quad(...(flip === (t > 0) ? u : [u[1], u[0], u[3], u[2]]), trim); } bx(m-wa-.06, m+wa+.06, y2-.07, y2, -R, .07, trim); }
          quad(w, m-wa, y2, m+wa, y3, -R, wall, door ? DOOR : WIN, door ? 0 : .001 + r()*.999);
          if (!band || door) bx(m-wa-.18, m+wa+.18, y3+.08, y3+.17, 0, .6, trim, true); // sunshade
        }
        if (b.fins && det) for (let k = 0; k <= bays; k++) { const s = .45 + k*bw; bx(s-.09, s+.09, y0-(f ? .1 : 0), y1, 0, .55, pier); }
        if (band && bays) bx(.1, L-.1, y0+2.48, y0+2.57, 0, .62, trim, true);
      }
      if (det && f < n-1) bx(0, L, y1-.12, y1+.06, 0, .07, trim);
    }
    // roof slab edge + parapet (two faces and a coping)
    bx(-.25, L+.25, H-.02, H+.16, -.2, .38, trim, true); quad(g, 0, H+.16, L, H+.95, 0, wall); const inn = [A(0, H+.1, -.16), A(L, H+.1, -.16), A(L, H+.95, -.16), A(0, H+.95, -.16)]; g.quad(...(flip ? [inn[1], inn[0], inn[3], inn[2]] : inn), wall); bx(0, L, H+.93, H+1.02, -.2, .05, trim);
    if (isFront && det && b.canopy) { // wide flat canopy on round columns, with its name board
      const [hw, dp] = b.canopy, s = Math.max(hw+.3, Math.min(L-hw-.3, .45 + (mid+.5)*bw)); bx(s-hw, s+hw, 3.5, 4.15, 0, dp, trim, true); for (const o of [-hw+.6, 0, hw-.6]) for (const d of [dp-.7, dp*.45]) if (o || d > dp*.5) { const c = A(s+o, 0, d); g.tube([new THREE.Vector3(...c), new THREE.Vector3(c[0], 3.5, c[2])], [.2, .2], 10, trim); } bx(s-hw, s+hw, 0, .3, 0, dp-1.2, base); bx(s-1.6, s+1.6, .3, 3, .02, .06, rgb(0x26282a));
    } else if (isFront && det > 1 && L > 7 && !b.noporch && !(c => onRoad(c[0], c[2], .3))(A(.45 + (mid+.5)*bw, 0, 2.6))) { // porch, unless a road runs right there
      const s = .45 + (mid+.5)*bw; bx(s-1.9, s+1.9, plinth+2.75, plinth+2.95, 0, 2.3, trim, true); for (const t of [-1.65, 1.65]) bx(s+t-.13, s+t+.13, 0, plinth+2.75, 1.95, 2.2, trim); bx(s-1.7, s+1.7, 0, plinth-.04, .05, 2.25, base); bx(s-1.4, s+1.4, 0, .3, 2.25, 2.6, base); bx(s-1.4, s+1.4, 0, .15, 2.6, 2.95, base);
    }
    if (det > 1 && L > 5) { const c = A(L-.22, H/2, .07); g.box(c[0], c[1], c[2], .045, H/2, .045, rgb(0x8f8b80), dx, dz); }
  }));
  flat(g, poly, H+.12, 4, b.holes || [], rgb(0x7f7a70));
  if (b.kind === 'mosque') { const [x, z] = b.centre, w2 = rgb(0xf4f2ea), gr = rgb(0x6f9a86), V = (a, y, c) => new THREE.Vector3(a, y, c); g.tube([V(x,H,z), V(x,H+1.6,z)], [4.6,4.6], 24, w2); const pr = Array.from({ length: 10 }, (_, i) => i/9*1.5); g.tube(pr.map(a => V(x, H+1.6+Math.sin(a)*4.8, z)), pr.map(a => Math.cos(a)*4.5+.02), 24, gr); g.tube([V(x,H+6.2,z), V(x,H+8,z)], [.12,.03], 6, w2); return; }
  if (!small && det) { // stair-head room and water tank, both typical and both set well inside the outline
    let c = b.centre; if (!inPoly(c[0], c[1], poly) || (b.holes || []).some(h => inPoly(c[0], c[1], h))) { for (let i = 0; i < 60; i++) { const p = poly[i%poly.length], q = poly[(i*3+1)%poly.length], k = .3 + r()*.4, m = [lerp(p[0], q[0], k), lerp(p[1], q[1], k)]; if ([[-3,-3],[3,3],[-3,3],[3,-3]].every(o => inPoly(m[0]+o[0], m[1]+o[1], poly)) && !(b.holes || []).some(h => inPoly(m[0], m[1], h))) { c = m; break; } } }
    const e = poly[(front+1)%poly.length], f = poly[front], l = lens[front], dx = (e[0]-f[0])/l, dz = (e[1]-f[1])/l, fits = (x, z, m) => [[-m,-m],[m,m],[-m,m],[m,-m]].every(o => inPoly(x+o[0], z+o[1], poly));
    if (fits(c[0], c[1], 3)) { g.box(c[0], H+1.4, c[1], 1.9, 1.3, 1.6, wall, dx, dz); g.box(c[0], H+2.76, c[1], 2.15, .08, 1.85, trim, dx, dz, true); const t = [c[0]+dx*3.2, c[1]+dz*3.2]; if (fits(t[0], t[1], 1.2)) { g.tube([new THREE.Vector3(t[0], H+.1, t[1]), new THREE.Vector3(t[0], H+1.5, t[1]), new THREE.Vector3(t[0], H+1.75, t[1])], [.62, .62, .3], 10, rgb(0x20211f), true); } }
  }
}
