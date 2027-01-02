// Procedural Gagan Shirish (Albizia richardiana): tall smooth pale bole, few high forks, wide feathery crown.
import * as THREE from 'three';
import { Geo, rng, lerp } from '../util.js';
import { campus } from './light.js';
import * as T from './textures.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function limb(from, dir, len, bend, r, n = 5) { // curved limb, bend > 0 lifts the tip, < 0 flattens it
  const pts = [from.clone()], d = dir.clone().normalize(), p = from.clone();
  for (let i = 0; i < n; i++) { d.y += bend / n; d.x += (r()-.5)*.3; d.z += (r()-.5)*.3; d.normalize(); p.addScaledVector(d, len / n); pts.push(p.clone()); }
  return { pts, dir: d };
}
const taper = (a, b, n) => Array.from({ length: n }, (_, i) => lerp(a, b, i / (n - 1)));

const WASH = [2, 2, 2], BAND = [3, 3, 3] /* codes read by the bark shader */, WOOD = [1, 1, 1];
/** Modelled on photos and video stills of the real avenue: a thick fluted bole that divides low (2.5-8 m)
 *  into 3-6 steep, almost parallel stems, with foliage in flat layered pads. Many boles are limewashed
 *  to about 1.3 m with a red band above. */
function shirish(seed, i0) {
  const r = rng(seed), H = 27 + r()*4, fork = 2.5 + Math.pow(r(), 1.5)*4.2, R0 = .43 + r()*.17, wash = i0 % 3 !== 2, w = WOOD;
  const bark = [new Geo(), new Geo(), new Geo()], pads = [], lean = V((r()-.5)*.8, 0, (r()-.5)*.8), lobes = 5 + (r()*3|0), ph = r()*6;
  const hs = [-.3, .12, .45, .9, 1.28, 1.29, 1.42, 1.43, 2.1, ...[.25, .5, .75, 1].map(t => 2.1 + (fork+.8-2.1)*t)];
  const col = i => wash && i <= 4 ? WASH : wash && (i === 5 || i === 6) ? BAND : w, at = y => V(lean.x*(y/fork)**2, y, lean.z*(y/fork)**2);
  const rad = y => { const flare = Math.exp(-Math.max(0, y)*1.25)*.62, top = Math.max(0, Math.min(1, (y - fork + 1.5)/2.3)); return a => R0*(.9 + flare*(.62 + .38*Math.cos(a*lobes + ph)))*(1 - .97*top*top)*(1 + .075*Math.cos(a*lobes + ph) + .04*Math.cos(a*3 + ph*2)); };
  bark[0].tube(hs.map(at), hs.map(rad), 16, col); const m1 = [0, 2, 4, 5, 6, 7, 10, 12]; bark[1].tube(m1.map(i => at(hs[i])), m1.map(i => rad(hs[i])), 8, i => col(m1[i])); const m2 = [0, 4, 5, 6, 7, 12]; bark[2].tube(m2.map(i => at(hs[i])), m2.map(i => R0*(i ? 1 : 1.4)), 5, i => col(m2[i]));
  const n = 4 + (r()*2.9|0), a0 = r()*6.28, C = at(fork);
  for (let i = 0; i < n; i++) {
    const a = a0 + i/n*6.283 + (r()-.5)*.55, inner = i === 0 && n > 3, h = (H-fork)*(inner ? 1 : .78 + r()*.2), out = inner ? 1 : 3.3 + r()*3.4, r1 = R0*(.62 - n*.045 + r()*.08), z0 = Math.min(fork - .6, 2.4), of = R0*.42, cx = Math.cos(a), cz = Math.sin(a), wob = r()*6;
    const P = t => V(C.x + cx*(of*(.7 + Math.min(.6, t*3)) + out*Math.pow(t, 1.3)) + Math.sin(t*5 + wob)*.3*t, C.y - z0 + (h+z0)*t, C.z + cz*(of*(.7 + Math.min(.6, t*3)) + out*Math.pow(t, 1.3)) + Math.cos(t*4.3 + wob)*.3*t);
    const N = 9, pts = Array.from({ length: N }, (_, k) => P(k/(N-1))), rs = pts.map((_, k) => r1*(1 - .88*Math.pow(k/(N-1), .72)));
    bark[0].tube(pts, rs, 8, w); const q1 = [0, 2, 4, 6, 8]; bark[1].tube(q1.map(k => pts[k]), q1.map(k => rs[k]), 5, w); bark[2].tube([0, 4, 8].map(k => pts[k]), [0, 4, 8].map(k => rs[k]*1.1), 3, w);
    pads.push([pts[8], 2.5 + r()*.8]);
    const m = 6 + (r()*2|0);
    for (let j = 0; j < m; j++) {
      const t = .2 + .72*(j + r()*.7)/m, st = P(t), b = a + (r()-.5)*(inner ? 6.2 : 2.7), len = lerp(4.6, 2.6, t)*(.8 + r()*.5), up = .3 + r()*.4;
      const L = limb(st, V(Math.cos(b), up + .5, Math.sin(b)), len, -.62, r, 4), r2 = r1*(1 - .88*Math.pow(t, .72))*.55 + .02; bark[0].tube(L.pts, taper(r2, r2*.28, 5), 5, w); bark[1].tube([L.pts[0], L.pts[2], L.pts[4]], [r2, r2*.7, r2*.3], 3, w);
      pads.push([L.pts[4], 1.9 + r()*1.25]); if (r() < .6) { const c = b + (r() < .5 ? 1 : -1)*(.6 + r()*.5), M = limb(L.pts[2], V(Math.cos(c), .45, Math.sin(c)), len*.6, -.5, r, 3); bark[0].tube(M.pts, taper(r2*.5, .015, 4), 4, w); pads.push([M.pts[3], 1.5 + r()*.8]); }
    }
  }
  const leaf = [[17, 1.5], [6, 2.7], [3, 4.6]].map(([k, sz]) => padCards(pads, k, sz, r));
  return { bark, leaf };
}
/** Flat, slightly domed foliage pads: dark underneath, brighter on top. */
function padCards(pads, per, size, r) {
  const g = new Geo(), q = new THREE.Quaternion(), y1 = new THREE.Quaternion(), a = V(0,0,0), UP = V(0,1,0);
  for (const [c, R] of pads) { const tone = .82 + r()*.3; for (let i = 0; i < per; i++) {
    const an = i*2.39996 + r(), d = Math.sqrt((i+.4)/per)*R, dome = (1 - (d/R)**2)*R*.26 + (r()-.5)*R*.26, o = V(c.x + Math.cos(an)*d, c.y + dome, c.z + Math.sin(an)*d), s = size*(.75 + r()*.5), cell = r()*4|0, cu = (cell%2)/2, cv = (cell>>1)/2;
    q.setFromEuler(new THREE.Euler(-1.5708 + (r()-.5)*1.25, 0, 0)); y1.setFromAxisAngle(UP, r()*6.283); q.premultiply(y1); const n = V(Math.cos(an)*d/R*.75, .8, Math.sin(an)*d/R*.75).normalize(), k = tone*(.56 + .38*clamp01(dome/(R*.3) + .35)), col = [k*(.95 + r()*.14), k, k*.84], b = g.n;
    for (const [x, y] of [[-1,-1],[1,-1],[1,1],[-1,1]]) { a.set(x*s/2, y*s/2, 0).applyQuaternion(q).add(o); g.v(a.x, a.y, a.z, n.x, n.y, n.z, cu + (x+1)/4, cv + (y+1)/4, col); } g.idx.push(b, b+1, b+2, b, b+2, b+3); } }
  return g;
}
const clamp01 = v => Math.max(0, Math.min(1, v));
/** Fan palm (tal), seen between the avenue trees. */
function palm(seed) {
  const r = rng(seed), H = 7.5 + r()*3, bark = [new Geo(), new Geo(), new Geo()], leaf = [new Geo(), new Geo(), new Geo()], w = [.36, .33, .29], tr = [V(0,-.2,0), V(.1,H*.4,0), V(.05,H*.8,.1), V(0,H,.1)]; bark[0].tube(tr, [.26,.2,.18,.2], 9, w); bark[1].tube(tr, [.25,.2,.18,.2], 5, w); bark[2].tube([tr[0], tr[3]], [.25,.18], 4, w);
  [24, 16, 9].forEach((n, l) => { for (let i = 0; i < n; i++) { const a = i*2.39996, e = 1.25 - 1.75*(i/n), L = 1.7, s = l === 2 ? 1.5 : 1.05, o = V(Math.cos(a)*Math.cos(e)*L, H + Math.sin(e)*L*.95, .1 + Math.sin(a)*Math.cos(e)*L), u = V(Math.cos(a)*Math.cos(e), Math.sin(e), Math.sin(a)*Math.cos(e)), t = V(-Math.sin(a), 0, Math.cos(a)), k = .75 + r()*.4, b = leaf[l].n; for (const [x, y] of [[-1,-1],[1,-1],[1,1],[-1,1]]) { const p = o.clone().addScaledVector(t, x*s).addScaledVector(u, y*s*.8); leaf[l].v(p.x, p.y, p.z, u.x*.6, .8, u.z*.6, (x+1)/2, (y+1)/2, [k, k, k]); } leaf[l].idx.push(b, b+1, b+2, b, b+2, b+3); if (l === 0) bark[0].tube([V(0,H-.1,.1), o], [.03,.02], 3, [.5,.55,.3]); } });
  return { bark, leaf };
}
/** Royal palm, the tall pale-trunked row in front of Zuberi Bhaban. */
function royal(seed) {
  const r = rng(seed), H = 12 + r()*2.5, bark = [new Geo(), new Geo(), new Geo()], leaf = [new Geo(), new Geo(), new Geo()], w = [.95, .93, .9], gr = [.28, .42, .16];
  [10, 6, 4].forEach((sg, l) => { bark[l].tube([V(0,-.2,0), V(0,1,0), V(.05,H*.45,0), V(.03,H*.8,0)], [.34,.25,.29,.2], sg, w); bark[l].tube([V(.03,H*.8,0), V(0,H,0)], [.18,.11], sg, gr); });
  [18, 13, 9].forEach((n, l) => { for (let i = 0; i < n; i++) { const a = i*2.39996, e0 = 1.15 - 1.2*(i/n), ca = Math.cos(a), sa = Math.sin(a), wd = l === 2 ? .75 : .55, k = .8 + r()*.4; let p = [0, H], e = e0; for (let j = 0; j < 4; j++) { const q = [p[0] + Math.cos(e), p[1] + Math.sin(e)], b = leaf[l].n; for (const [m, s, u] of [[p, -1, j/4], [p, 1, j/4], [q, 1, (j+1)/4], [q, -1, (j+1)/4]]) { const W = wd*Math.sin(Math.PI*Math.min(.97, u*.8+.2)); leaf[l].v(ca*m[0] - sa*W*s, m[1] - Math.abs(W)*.35, sa*m[0] + ca*W*s, ca*.3, .9, sa*.3, .02 + u*.46, .25 + s*.22, [k, k, k]); } leaf[l].idx.push(b, b+1, b+2, b, b+2, b+3); p = q; e -= .42; } } });
  return { bark, leaf };
}
/** Coconut palm: slim ringed trunk with a slight lean, long drooping fronds and a cluster of nuts. */
function coco(seed) {
  const r = rng(seed), H = 9.5 + r()*3, lx = (r()-.5)*1.1, bark = [new Geo(), new Geo(), new Geo()], leaf = [new Geo(), new Geo(), new Geo()], w = [.62, .56, .48], top = V(lx, H, 0);
  [9, 6, 4].forEach((sg, l) => { const n = l ? 4 : 14, p = [], q = []; for (let i = 0; i <= n; i++) { const t = i/n; p.push(V(lx*t*t, -.2 + (H+.2)*t, 0)); q.push(.2 - .09*Math.min(1, t*1.3) + (l === 0 && i%2 ? .012 : 0) + (i === 0 ? .08 : 0)); } bark[l].tube(p, q, sg, w); if (l < 2) for (let i = 0; i < 7; i++) { const a = i*.9; bark[l].ball(top.x + Math.cos(a)*.27, H - .25 - (i%2)*.14, Math.sin(a)*.27, .14, .17, .14, i%3 ? [.42, .5, .16] : [.62, .5, .2], 6, 5); } });
  [22, 15, 10].forEach((n, l) => { for (let i = 0; i < n; i++) { const a = i*2.39996, e0 = 1.25 - 1.75*(i/n), ca = Math.cos(a), sa = Math.sin(a), wd = l === 2 ? .85 : .62, k = .72 + r()*.45; let p = [0, H], e = e0; for (let j = 0; j < 5; j++) { const q = [p[0] + Math.cos(e)*.92, p[1] + Math.sin(e)*.92], b = leaf[l].n; for (const [m, s, u] of [[p, -1, j/5], [p, 1, j/5], [q, 1, (j+1)/5], [q, -1, (j+1)/5]]) { const W = wd*Math.sin(Math.PI*Math.min(.97, u*.8+.16)); leaf[l].v(top.x + ca*m[0] - sa*W*s, m[1] - Math.abs(W)*.55, sa*m[0] + ca*W*s, ca*.3, .9, sa*.3, .02 + u*.46, .25 + s*.22, [k, k, k*.85]); } leaf[l].idx.push(b, b+1, b+2, b, b+2, b+3); p = q; e -= .4 + (l === 0 ? r()*.08 : 0); } } });
  return { bark, leaf };
}
/** Leaf cards. Mostly near-horizontal, as the pinnate leaves of an umbrella crown lie. */
function cards(tips, per, size, r, centre, flat) {
  const g = new Geo(), q = new THREE.Quaternion(), e = new THREE.Euler(), a = V(0,0,0), n = V(0,0,0);
  for (const t of tips) for (let i = 0; i < per; i++) {
    const s = size*(.75 + r()*.55), o = V((r()-.5)*size*1.05, (r()-.5)*size*.5, (r()-.5)*size*1.05).add(t), cell = r()*4|0, cu = (cell%2)/2, cv = (cell>>1)/2;
    e.set((r() < flat ? (r()-.5)*1.1 : 1.57 + (r()-.5)*.8) - 1.5708, 0, r()*6.283, 'XYZ'); q.setFromEuler(e); const yaw = new THREE.Quaternion().setFromAxisAngle(V(0,1,0), r()*6.283); q.premultiply(yaw);
    n.subVectors(o, centre).normalize(); n.y += .45; n.normalize();
    const k = .72 + r()*.42, col = [k*(.92 + r()*.22), k, k*.86], b = g.n;
    for (const [x, y] of [[-1,-1],[1,-1],[1,1],[-1,1]]) { a.set(x*s/2, y*s/2, 0).applyQuaternion(q).add(o); g.v(a.x, a.y, a.z, n.x, n.y, n.z, cu + (x+1)/4, cv + (y+1)/4, col); }
    g.idx.push(b, b+1, b+2, b, b+2, b+3);
  }
  return g;
}
/** Rounded, dense, dark tree for orchards and background planting (mango-like). */
function mango(seed) {
  const r = rng(seed), H = 9.5 + r()*3.5, bark = [new Geo(), new Geo(), new Geo()], tips = [], w = [.42, .36, .30], h0 = 1.8 + r()*.7;
  const tr = [V(0,-.2,0), V(.05,h0*.5,.05), V((r()-.5)*.4,h0,(r()-.5)*.4)]; bark[0].tube(tr, [.42,.3,.27], 8, w); bark[1].tube(tr, [.4,.3,.27], 5, w); bark[2].tube([tr[0], tr[2], V(0, H*.5, 0)], [.4,.27,.12], 4, w); bark[1].tube([tr[2], V(0, H*.5, 0)], [.25,.1], 4, w);
  for (let i = 0; i < 5; i++) { const a = i*1.257 + r()*.6, L = limb(tr[2], V(Math.cos(a)*.95, .85, Math.sin(a)*.95), 3.4 + r(), .1, r, 3); bark[0].tube(L.pts, [.17,.13,.09,.05], 5, w); if (i%2) bark[1].tube([L.pts[0], L.pts[3]], [.17,.05], 3, w); }
  const R = H*.5, cy = h0 + (H-h0)*.5; for (let i = 0; i < 74; i++) { const y = 1 - 1.72*(i+.5)/74, s = Math.sqrt(1-y*y), a = i*2.39996, k = .74 + r()*.26; tips.push(V(Math.cos(a)*s*R*k, cy + y*(H-h0)*.5*k, Math.sin(a)*s*R*k)); }
  for (let i = 0; i < 22; i++) { const y = .9 - 1.5*(i+.5)/22, q = Math.sqrt(1-y*y), a = i*2.39996; tips.push(V(Math.cos(a)*q*R*.42, cy + y*(H-h0)*.24, Math.sin(a)*q*R*.42)); }
  const c = V(0, cy-1.2, 0), core = [.13, .27, .06]; [[10, 7], [7, 5], [6, 4]].forEach(([a, b2], l) => { if (l === 2) bark[l].ball(0, cy + .3, 0, R*.5, (H-h0)*.24, R*.5, core, a, b2); }); return { bark, leaf: [cards(tips, 5, 2.0, r, c, .45), cards(tips.filter((_, i) => i%2 === 0), 3, 3.2, r, c, .35), cards(tips.filter((_, i) => i%4 === 0), 2, 5.0, r, c, .35)] };
}

/** Broad timber/roadside tree of 10-18 m: clear bole, taller than wide. */
function tall(seed) {
  const r = rng(seed), H = 13 + r()*2.4, bark = [new Geo(), new Geo(), new Geo()], tips = [], w = [.5, .44, .37], h0 = 3.4 + r()*1.4, bend = (r()-.5)*.8;
  const tr = [V(0,-.2,0), V(bend*.3,h0*.6,0), V(bend,h0*1.4,bend*.4), V(bend*.7,H*.72,0)]; bark[0].tube(tr, [.36,.25,.2,.07], 8, w); bark[1].tube(tr, [.34,.25,.2,.07], 5, w); bark[2].tube([tr[0], tr[2]], [.34,.18], 4, w);
  for (let i = 0; i < 7; i++) { const a = i*2.4 + r(), y = h0 + (H-h0)*.1*i, L = limb(V(bend*.8, y, 0), V(Math.cos(a), .8, Math.sin(a)), 3.2 - i*.2, .15, r, 3); bark[0].tube(L.pts, [.12,.09,.06,.03], 5, w); if (i%3 === 0) bark[1].tube([L.pts[0], L.pts[3]], [.12,.04], 3, w); }
  const R = H*.31, cy = (h0 + H)/2 + .6; for (let i = 0; i < 80; i++) { const y = 1 - 1.86*(i+.5)/80, s = Math.sqrt(1-y*y), a = i*2.39996, k = .7 + r()*.34; tips.push(V(bend*.6 + Math.cos(a)*s*R*k*(1.05 - y*.2), cy + y*(H-h0)*.5*k, Math.sin(a)*s*R*k*(1.05 - y*.2))); }
  const c = V(0, cy-1.5, 0); bark[2].ball(0, cy, 0, R*.5, (H-h0)*.27, R*.5, [.13,.27,.06], 6, 4); return { bark, leaf: [cards(tips, 5, 1.9, r, c, .4), cards(tips.filter((_, i) => i%2 === 0), 3, 3.0, r, c, .35), cards(tips.filter((_, i) => i%4 === 0), 2, 4.6, r, c, .3)] };
}
/** Rain tree / old koroi beside the inner roads: short thick bole, heavy limbs thrown outwards, one wide flat umbrella. */
function rain(seed) {
  const r = rng(seed), H = 14.5 + r()*2.5, h0 = 2.7 + r()*1.5, R0 = .33 + r()*.13, w = [.47, .44, .39], bark = [new Geo(), new Geo(), new Geo()], pads = [], lobes = 5, ph = r()*6, lean = (r()-.5)*.7, C = V(lean, h0, lean*.4);
  const hs = [-.3, .15, .6, 1.3, h0*.75, h0 + .5], rad = y => { const f = Math.exp(-Math.max(0, y)*2.7)*.62, top = Math.max(0, (y - h0 + .4)/1.1); return a => R0*(1 + f*(.6 + .4*Math.cos(a*lobes + ph)))*(1 - .55*top)*(1 + .06*Math.cos(a*3 + ph)); }, at = y => V(lean*(y/h0)**2, y, lean*.4*(y/h0)**2); bark[0].tube(hs.map(at), hs.map(rad), 14, w); bark[1].tube([0, 2, 5].map(i => at(hs[i])), [R0*1.6, R0, R0*.5], 7, w); bark[2].tube([at(-.3), at(h0)], [R0*1.3, R0*.7], 4, w);
  const n = 5 + (r()*2|0), a0 = r()*6.28; for (let i = 0; i < n; i++) { const a = a0 + i/n*6.283 + (r()-.5)*.5, L = limb(V(C.x, C.y - .9 + r()*.7, C.z), V(Math.cos(a), 1.7 + r()*1.1, Math.sin(a)), 10.6 + r()*2.4, -1.05 - r()*.3, r, 6), r1 = R0*(.6 - n*.035 + r()*.14); bark[0].tube(L.pts, taper(r1, r1*.16, 7), 7, w); bark[1].tube([0, 2, 4, 6].map(k => L.pts[k]), [r1, r1*.7, r1*.4, r1*.16], 4, w); if (i%2) bark[2].tube([L.pts[0], L.pts[3], L.pts[6]], [r1, r1*.55, r1*.2], 3, w); pads.push([L.pts[6], 2.5 + r()*.7]);
    for (let j = 0; j < 4; j++) { const s = L.pts[2 + j], b = a + (j%2 ? 1 : -1)*(.6 + r()*.7), M = limb(s, V(Math.cos(b), .8, Math.sin(b)), 3.8 + r()*1.6, -.4, r, 4), r2 = r1*(.42 - j*.05); bark[0].tube(M.pts, taper(r2, r2*.25, 5), 5, w); pads.push([M.pts[4], 1.9 + r()*.8]); } }
  for (const [k, q] of [[1, 0], [6, 3.4], [10, 6.6], [13, 9]]) for (let i = 0; i < k; i++) { const a = i/k*6.283 + q, d = q*(.9 + r()*.2); if (r() < .14) continue; pads.push([V(C.x + Math.cos(a)*d, H*(1 - .3*(d/9.4)**2) - .6 + (r()-.5)*1.2, C.z + Math.sin(a)*d), 2 + r()*.9]); }
  return { bark, leaf: [[13, 1.7], [5, 3], [2, 5.2]].map(([k, sz]) => padCards(pads, k, sz, r)) };
}
/** Tall slim tree quite covered by creepers: shaggy hanging masses from top to bottom (the row behind Shabash Bangladesh). */
function vine(seed) {
  const r = rng(seed), H = 14.5 + r()*3, bark = [new Geo(), new Geo(), new Geo()], tips = [], w = [.4, .33, .26], bx = (r()-.5)*1.1, bz = (r()-.5)*.9, at = t => V(bx*Math.sin(t*2.6), -.2 + H*t, bz*Math.sin(t*2.1)), ts = [0, .15, .35, .55, .78, .97];
  bark[0].tube(ts.map(at), [.32, .25, .21, .17, .11, .04], 8, w); bark[1].tube(ts.map(at), [.32, .25, .21, .17, .11, .04], 5, w); bark[2].tube([at(0), at(.5), at(.95)], [.3, .18, .05], 4, w);
  const n = 11; for (let i = 0; i < n; i++) { const t = .2 + .78*i/(n-1), c = at(t), a = i*2.4 + r()*1.2, out = (1.5 - t*.95)*(.55 + r()*.6), R = (1.28 - t*.72)*(.78 + r()*.42), o = V(c.x + Math.cos(a)*out, c.y, c.z + Math.sin(a)*out); if (i%2 && out > .5) bark[0].tube([at(t-.04), o], [.07, .03], 4, w); // one shaggy clump: domed on top, trailing below
    const m = 12; for (let j = 0; j < m; j++) { const y = .7 - 2.5*(j+.5)/m, q = R*(y > 0 ? Math.sqrt(1-y*y) : 1 + y*.36)*(.72 + r()*.4), b = j*2.39996 + i; tips.push(V(o.x + Math.cos(b)*q, o.y + y*1.15*(y > 0 ? R : 1), o.z + Math.sin(b)*q)); } const k = at(t - .03); tips.push(V(k.x, k.y, k.z)); }
  for (let i = 0; i < 9; i++) { const c = at(.04 + i*.022), b = i*2.4; tips.push(V(c.x + Math.cos(b)*.45, c.y + .3, c.z + Math.sin(b)*.45)); } const c = V(0, H*.4, 0), core = [.05, .1, .025]; bark[2].tube([at(.18), at(.5), at(.92)], [.34, .26, .1], 5, core); 
  return { bark, leaf: [cards(tips, 5, 1.15, r, c, .12), cards(tips.filter((_, i) => i%2 === 0), 3, 1.9, r, c, .12), cards(tips.filter((_, i) => i%4 === 0), 2, 3, r, c, .12)] };
}
/** Weeping tree: short crooked bole, long thin hanging strands. */
function weep(seed) {
  const r = rng(seed), H = 7.6 + r(), bark = [new Geo(), new Geo(), new Geo()], leaf = [new Geo(), new Geo(), new Geo()], w = [.4, .33, .27], tr = [V(0,-.2,0), V(.15,1.3,.05), V(-.1,2.5,0), V(.1,4,.1)]; [8, 5, 4].forEach((s, l) => bark[l].tube(tr, [.3,.22,.2,.12], s, w)); const src = [];
  for (let i = 0; i < 9; i++) { const a = i*2.4 + r()*.5, L = limb(tr[2 + i%2], V(Math.cos(a), 1.7 - (i%3)*.35, Math.sin(a)), 4.1 + r()*1.1, -1.5, r, 6); bark[0].tube(L.pts, taper(.1, .015, 7), 5, w); if (i%2) bark[1].tube([L.pts[0], L.pts[3], L.pts[6]], [.1,.06,.02], 3, w); src.push(...L.pts.slice(2)); }
  [[9, .34], [4, .62], [2, 1.15]].forEach(([per, wd], l) => { for (const p of src) for (let i = 0; i < per; i++) { const a = r()*6.283, d = r()*.75, x = p.x + Math.cos(a)*d, z = p.z + Math.sin(a)*d, y1 = p.y + .25 + r()*.3, len = Math.min(y1 - .5, 1.5 + r()*1.9), y = r()*3.14, c = Math.cos(y)*wd/2, s = Math.sin(y)*wd/2, k = .8 + r()*.45, col = [k*1.08, k, k*.7], cell = r()*4|0, cu = (cell%2)/2, cv = (cell>>1)/2, b = leaf[l].n, nx = x/3, nz = z/3; for (const [m, t] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) leaf[l].v(x + c*m + (1-t)*(r()-.5)*.1, y1 - len*(1-t), z + s*m, nx, .6, nz, cu + .12 + (m+1)*.13, cv + .02 + t*.46, col); leaf[l].idx.push(b, b+1, b+2, b, b+2, b+3); } });
  return { bark, leaf };
}
/** Norfolk-pine-like conifer in neat tiers. */
function pine(seed) {
  const r = rng(seed), H = 7.4 + r()*1.2, bark = [new Geo(), new Geo(), new Geo()], leaf = [new Geo(), new Geo(), new Geo()], w = [.36, .3, .25]; [7, 5, 4].forEach((s, l) => bark[l].tube([V(0,-.2,0), V(0,H*.5,0), V(0,H,0)], [.15,.09,.015], s, w));
  [[13, 7], [10, 6], [7, 5]].forEach(([N, M], l) => { for (let i = 0; i < N; i++) { const t = i/(N-1), y = .7 + (H-.9)*Math.pow(t, .92), L = 2.15*(1 - t) + .22; for (let j = 0; j < M; j++) { const a = j/M*6.283 + i*.55, ca = Math.cos(a), sa = Math.sin(a), wd = (L*.26 + .12)*(l + 2)/2, k = .62 + r()*.25, b = leaf[l].n; for (const [q, s] of [[0, -1], [0, 1], [.5, 1], [.5, -1], [1, 1], [1, -1]]) leaf[l].v(ca*L*q - sa*wd*s, y + (q === 1 ? .14*L : q ? -.02 : 0), sa*L*q + ca*wd*s, ca*.35, .85, sa*.35, .02 + q*.46, .25 + s*.22, [k*.8, k, k*.9]); leaf[l].idx.push(b, b+1, b+2, b, b+2, b+3, b+3, b+2, b+4, b+3, b+4, b+5); } } });
  return { bark, leaf };
}
/** Farthest detail: a few lumpy solid shapes, no transparency. Used from the drone and at the end of long views. */
function blob(kind) {
  const g = new Geo(), r = rng(kind.length*7), up = (x, y, z, rx, ry, rz, k = 1, w = 7, h = 5) => { const s = g.n; g.ball(x, y, z, rx, ry, rz, [1,1,1], w, h); for (let i = s; i < g.n; i++) { const ny = g.nor[i*3+1], j = 1 + (Math.sin(g.pos[i*3]*2.3 + g.pos[i*3+2]*1.7 + kind.length)*.09), t = k*(.52 + .34*(ny*.5+.5))*j; g.pos[i*3] = x + (g.pos[i*3]-x)*j; g.pos[i*3+2] = z + (g.pos[i*3+2]-z)*j; g.col[i*3] = t*.17; g.col[i*3+1] = t*.27; g.col[i*3+2] = t*.075; } };
  const bole = (h, R, c) => g.tube([V(0,0,0), V(0,h,0)], [R, R*.7], 4, c);
  if (kind === 'shirish') { bole(17, .55, [.42,.4,.34]); for (let i = 0; i < 6; i++) { const a = i*1.047, q = i%2 ? 6.4 : 5; up(Math.cos(a)*q, 19.5 + (i%3)*1.9, Math.sin(a)*q, 4.6, 2.2, 4.6, .95 + r()*.25, 6, 4); } up(0, 25, 0, 5.2, 2.6, 5.2, 1.25, 7, 4); }
  else if (kind === 'rain') { bole(9, .5, [.23,.2,.16]); for (let i = 0; i < 4; i++) { const a = i*1.571; up(Math.cos(a)*5, 11.8, Math.sin(a)*5, 5.2, 2, 5.2, .95 + r()*.2, 6, 3); } up(0, 13.4, 0, 5.6, 2.3, 5.6, 1.15, 6, 3); }
  else if (kind === 'mango') { bole(3, .4, [.2,.17,.13]); up(0, 6.4, 0, 5, 4.4, 5, .95, 8, 6); }
  else if (kind === 'tall') { bole(6, .3, [.25,.21,.16]); up(.2, 9.2, 0, 3.9, 4.9, 3.9, 1, 7, 6); }
  else if (kind === 'vine') { bole(5, .3, [.2,.17,.13]); up(0, 4.6, 0, 2, 3.4, 2, .9, 7, 5); up(.3, 9, .2, 1.6, 3.6, 1.6, 1, 7, 5); up(-.1, 13, 0, .95, 3, .95, 1.1, 6, 5); }
  else if (kind === 'weep') { bole(3, .2, [.2,.17,.13]); up(0, 4.2, 0, 3, 3, 3, 1.25, 7, 5); }
  else if (kind === 'pine') { bole(2, .12, [.2,.17,.13]); up(0, 2.4, 0, 1.8, 1.9, 1.8, .7, 7, 4); up(0, 4.8, 0, 1, 2.6, 1, .8, 6, 4); }
  else { bole(kind === 'royal' ? 12 : 8, .22, [.4,.38,.33]); up(0, kind === 'royal' ? 13 : 8.6, 0, 1.9, 1.3, 1.9, 1.15, 6, 4); }
  return g;
}
const CHUNK = 64;
export class Forest {
  /** trees: [{x,z,kind,s,rot,lean}] ; grouped in 64 m chunks so that whole groups can be skipped */
  constructor(scene, trees) {
    this.trees = trees; this.dist = [42, 120]; this.max = 420; this.far = 1500; this.key = '';
    const barkT = T.bark(); barkT.repeat.set(3, .16);
    const barkM = campus(new THREE.MeshLambertMaterial({ map: barkT, vertexColors: true }), { bark: 1 });
    const mk = t => campus(new THREE.MeshLambertMaterial({ map: t, vertexColors: true, alphaTest: .42, side: THREE.DoubleSide }), { leaf: 1 }), blobM = campus(new THREE.MeshLambertMaterial({ vertexColors: true }), { blob: 1 });
    const leafM = { shirish: mk(T.leaves()), mango: mk(T.leaves(true)) }; leafM.tall = leafM.mango; leafM.rain = leafM.shirish; this.leafMats = Object.values(leafM);
    leafM.palm = mk(T.fan()); leafM.royal = leafM.coco = leafM.pine = mk(T.frond()); leafM.vine = leafM.weep = leafM.mango; const kinds = { shirish: [101, 202, 303, 404, 505, 606, 707, 808].map(shirish), mango: [11, 22, 33, 44].map(mango), tall: [61, 62, 63, 64].map(tall), rain: [71, 72, 73, 74, 75].map(rain), palm: [5, 6].map(palm), royal: [7].map(royal), coco: [31, 32, 33].map(coco), vine: [41, 42, 43, 44].map(vine), weep: [51, 52].map(weep), pine: [56].map(pine) }; this.sets = [];
    const byKey = {}, count = {}; trees.forEach((t, i) => { t.v = i % kinds[t.kind].length; const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(t.lx || 0, t.rot, t.lz || 0, 'XZY')); t.m = new THREE.Matrix4().compose(V(t.x, 0, t.z), q, V(t.s*(t.w || 1), t.s, t.s*(t.w || 1))).elements; t.c = new THREE.Color().setHSL(.2 + (t.h || 0), .22, .87 + (t.l || 0)); count[t.kind] = (count[t.kind] || 0) + 1; });
    const inst = (g, m, cap, cast, recv, col) => { const me = new THREE.InstancedMesh(g, m, cap); me.frustumCulled = false; me.castShadow = cast; me.receiveShadow = recv; me.count = 0; me.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (col) { me.setColorAt(0, new THREE.Color(1,1,1)); me.instanceColor.setUsage(THREE.DynamicDrawUsage); } scene.add(me); return me; };
    for (const [kind, vs] of Object.entries(kinds)) { if (!count[kind]) continue; const cap = [260, 620, 1500], far = { lod: [], n: 0 }; const bm = inst(blob(kind).build(), blobM, count[kind], false, false, true);
      vs.forEach((g, vi) => { const per = Math.ceil(count[kind]/vs.length) + 1, N = trees.reduce((a, t) => a + (t.kind === kind && t.v === vi), 0); if (!N) return; byKey[kind+vi] = { n: [0,0,0], lod: [0, 1, 2].map(l => { const c = Math.min(N, cap[l]); return ['bark', 'leaf'].map(p => inst(g[p][l].build(), p === 'bark' ? barkM : leafM[kind], c, p === 'bark', p === 'bark' && l === 0, p === 'leaf')); }) }; this.sets.push(byKey[kind+vi]); });
      byKey[kind] = { blob: bm, n: 0 }; }
    this.blobs = Object.values(byKey).filter(s => s.blob); const ch = new Map(); for (const t of trees) { const k = Math.floor(t.x/CHUNK) + ',' + Math.floor(t.z/CHUNK); if (!ch.has(k)) ch.set(k, { x: (Math.floor(t.x/CHUNK)+.5)*CHUNK, z: (Math.floor(t.z/CHUNK)+.5)*CHUNK, l: [] }); t.set = byKey[t.kind + t.v]; t.bs = byKey[t.kind]; ch.get(k).l.push(t); } this.chunks = [...ch.values()];
  }
  update(cam, force) {
    const p = cam.position, e = cam.matrixWorld.elements, dx0 = -e[8], dy0 = -e[9], dz0 = -e[10];
    const key = [p.x, p.y, p.z].map(v => v.toFixed(1)).join() + dx0.toFixed(2) + dy0.toFixed(2) + dz0.toFixed(2); if (!force && key === this.key) return; this.key = key;
    const fr = FR.setFromProjectionMatrix(MX.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)), hy = Math.max(0, p.y - 22), air = p.y > 30, M = this.max*(air ? 1.25 : 1), d0 = this.dist[0], d1 = this.dist[1];
    for (const s of this.sets) s.n[0] = s.n[1] = s.n[2] = 0; for (const s of this.blobs) s.n = 0;
    const near = []; for (const c of this.chunks) { const D = Math.hypot(c.x - p.x, c.z - p.z); if (D > this.far) continue; SP.center.set(c.x, 12, c.z); SP.radius = CHUNK*.75 + 12; if (D > 90 && !fr.intersectsSphere(SP)) continue; c.D = D; near.push(c); }
    near.sort((a, b) => a.D - b.D);
    for (const c of near) { const allFar = Math.hypot(c.D - CHUNK*.75, hy) > M && c.D > CHUNK*.75;
      for (const t of c.l) { let l = 3; const S = t.set;
        if (!allFar) { const D = Math.hypot(t.x - p.x, t.z - p.z, hy), sh = t.kind === 'shirish' || t.kind === 'rain', big = t.kind === 'rain' ? .8 : sh ? t.s : t.kind === 'tall' || t.kind === 'vine' ? .72 : .6; if (D > 34) { SP.center.set(t.x, sh ? 16*t.s : 6, t.z); SP.radius = sh ? 20*t.s : 9; if (!fr.intersectsSphere(SP)) continue; } l = D < d0*big ? 0 : D < d1*big ? 1 : D < M*(sh ? 1 : air ? .85 : .55) ? 2 : 3; }
        while (l < 3 && S.n[l] >= S.lod[l][0].instanceMatrix.count) l++;
        if (l === 3) { const B = t.bs, i = B.n++; B.blob.instanceMatrix.array.set(t.m, i*16); t.c.toArray(B.blob.instanceColor.array, i*3); continue; }
        const i = S.n[l]++, [a, b] = S.lod[l]; a.instanceMatrix.array.set(t.m, i*16); b.instanceMatrix.array.set(t.m, i*16); t.c.toArray(b.instanceColor.array, i*3); } }
    const up = (me, n) => { me.count = n; me.visible = n > 0; if (!n) return; for (const [a, k] of [[me.instanceMatrix, 16], [me.instanceColor, 3]]) if (a) { a.clearUpdateRanges(); a.addUpdateRange(0, n*k); a.needsUpdate = true; } };
    for (const s of this.sets) s.lod.forEach((ms, l) => ms.forEach(me => up(me, s.n[l]))); for (const s of this.blobs) up(s.blob, s.n);
  }
}
const FR = new THREE.Frustum(), MX = new THREE.Matrix4(), SP = new THREE.Sphere();
