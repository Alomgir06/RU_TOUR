// Facades modelled by eye on published photographs (see NOTES.md). Footprints are OSM; heights,
// bay widths and colours are read off the photos, so they are close approximations, not surveys.
import * as THREE from 'three';
import { Geo, rng, rgb, inPoly } from '../util.js';
import { flat } from './ground.js';
import { campus } from './light.js';
import { real, REAL, REAL_LEVELS } from './real.js';
const N = 13, uv = i => { const a = (i + .02)/N, b = (i + .98)/N; return [a, .004, b, .004, b, .996, a, .996]; };
export const CELL = { win: uv(0), door: uv(1), jali: uv(2), mesh: uv(3), grill: uv(4), brown: uv(5), lib: uv(6), arch: uv(7), wjali: uv(8), cream: uv(9), bjali: uv(10), shut: uv(11), gwin: uv(12) };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export function atlas() {
  const c = document.createElement('canvas'); c.width = 3328; c.height = 256; const g = c.getContext('2d'), W = 256, r = rng(4), at = (i, f) => { g.save(); g.translate(i*W, 0); g.beginPath(); g.rect(0, 0, W, 256); g.clip(); f(); g.restore(); }, R = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const sky = () => { const q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, '#4d6470'); q.addColorStop(.5, '#2b3a42'); q.addColorStop(1, '#1d282d'); R(q, 0, 0, W, 256); };
  at(0, () => { sky(); g.fillStyle = 'rgba(170,196,200,.2)'; g.beginPath(); g.moveTo(20, 150); g.lineTo(120, 30); g.lineTo(180, 30); g.lineTo(68, 170); g.fill(); const f = '#d9d3c4'; R(f, 0, 0, W, 9); R(f, 0, 247, W, 9); R(f, 0, 0, 14, 256); R(f, 242, 0, 14, 256); R(f, 121, 0, 14, 256); R(f, 0, 74, W, 7); for (let x = 32; x < 240; x += 22) if (Math.abs(x-128) > 10) R('rgba(28,30,30,.85)', x, 9, 4, 238); for (const y of [110, 150, 190, 226]) R('rgba(28,30,30,.85)', 14, y, 228, 2); });
  at(1, () => { R('#5d3a25', 0, 0, W, 256); for (const x of [18, 140]) for (const y of [14, 134]) { R('#472a19', x, y, 98, 106); R('#6d4830', x+12, y+6, 74, 94); } R('#2b1a10', 125, 0, 6, 256); });
  at(2, () => { R('#2a1110', 0, 0, W, 256); const hw = 256/9, hr = hw/Math.sqrt(3); for (const [c, w, o] of [['#7e2b24', 11, 0], ['#a8443a', 4, -2]]) { g.strokeStyle = c; g.lineWidth = w; for (let j = -1; j < 12; j++) for (let i = -1; i < 11; i++) { const X = (i + (j & 1 ? .5 : 0))*hw, Y = j*256/10.4 + o; g.beginPath(); for (let k = 0; k < 6; k++) { const a = k*Math.PI/3 + Math.PI/6; g[k ? 'lineTo' : 'moveTo'](X + Math.cos(a)*hr, Y + Math.sin(a)*hr); } g.closePath(); g.stroke(); } } /* honeycomb screen */ for (let i = 0; i < 260; i++) R(`rgba(30,14,10,${r()*.22})`, r()*W, r()*256, 4 + r()*16, 3 + r()*22); });
  at(3, () => { const q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, '#2c2d2c'); q.addColorStop(1, '#6c6a62'); R(q, 0, 0, W, 256); R('#8d8a80', 60, 50, 24, 206); R('#a8a59a', 172, 40, 26, 216); R('#4b3322', 104, 120, 48, 136); for (let i = 0; i <= 14; i++) { const p = i*W/14; R('#cfcfc8', p-1.6, 0, 3.2, 256); R('#cfcfc8', 0, p-1.6, W, 3.2); } });
  at(4, () => { sky(); R('rgba(210,205,190,.25)', 20, 80, 90, 176); for (let i = 0; i <= 20; i++) R('#a7a294', i*W/20-1.5, 0, 3, 256); for (let i = 0; i <= 5; i++) R('#a7a294', 0, i*51-2, W, 4); });
  at(5, () => { R('#5a3020', 0, 0, W, 256); for (let i = 0; i < 3; i++) { R('#74432c', i*85+5, 5, 76, 246); for (const [y, h] of [[14, 64], [92, 68], [172, 72]]) { R('#56666c', i*85+14, y, 58, h); R('rgba(190,205,205,.3)', i*85+18, y+6, 22, h*.5); } } });
  at(6, () => { R('#74271f', 0, 0, W, 256); for (let y = 0; y < 256; y += 6) R('rgba(40,12,8,.25)', 0, y, W, 1.2); for (const x of [18, 62, 172, 216]) for (let y = 8; y < 250; y += 20) { R('#1d0d0b', x, y, 9, 13); R('#1d0d0b', x+13, y, 9, 13); } });
  at(7, () => { R('#eef0ec', 0, 0, W, 256); const q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, '#2f3b42'); q.addColorStop(1, '#5c6a6e'); g.fillStyle = q; g.beginPath(); g.moveTo(40, 256); g.lineTo(40, 110); g.quadraticCurveTo(44, 50, 128, 22); g.quadraticCurveTo(212, 50, 216, 110); g.lineTo(216, 256); g.fill(); g.strokeStyle = '#9fc4d6'; g.lineWidth = 7; g.stroke(); });
  at(8, () => { R('#e4e2da', 0, 0, W, 256); for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) { const x = i*W/12, y = 14 + j*47; R('#5d5a52', x+4, y, 13, 34); R('#b9b6ac', x+4, y, 13, 5); } });
  at(9, () => { R('#e3cf97', 0, 0, W, 256); const f = (x, w) => { g.fillStyle = '#2f373a'; g.beginPath(); g.moveTo(x, 246); g.lineTo(x, 80); g.quadraticCurveTo(x, 18, x+w/2, 14); g.quadraticCurveTo(x+w, 18, x+w, 80); g.lineTo(x+w, 246); g.fill(); g.strokeStyle = '#f0e4bd'; g.lineWidth = 7; g.stroke(); for (let k = 1; k < 5; k++) R('rgba(200,195,180,.5)', x+k*w/5, 40, 3, 206); R('rgba(200,195,180,.5)', x, 130, w, 4); }; f(18, 98); f(140, 98); });
  at(10, () => { R('#cdc3b7', 0, 0, W, 256); for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) { R('#b1a699', i*12.8+2, j*12.8+2, 9, 9); R('#968a7e', i*12.8+2, j*12.8+2, 9, 3); } });
  at(11, () => { R('#3d4358', 0, 0, W, 256); for (let i = 0; i < 4; i++) { R('#4b5270', i*64+4, 6, 56, 244); for (let y = 14; y < 244; y += 15) { R('#2c3147', i*64+9, y, 46, 7); R('#5d6484', i*64+9, y+7, 46, 2); } } });
  at(12, () => { sky(); R('rgba(120,160,150,.35)', 14, 14, 108, 228); const f = '#7d9a92'; R(f, 0, 0, W, 12); R(f, 0, 244, W, 12); for (const x of [0, 80, 164, 244]) R(f, x, 0, 12, 256); R(f, 0, 82, W, 8); for (let x = 20; x < 244; x += 18) R('rgba(30,34,34,.7)', x, 90, 3, 154); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/** Drawing helpers along one wall: s runs along it, o > 0 points outward. */
export function edge(g, w, p, q, poly, holes = []) {
  const L = Math.hypot(q[0]-p[0], q[1]-p[1]), dx = (q[0]-p[0])/L, dz = (q[1]-p[1])/L; let nx = dz, nz = -dx; const mx = (p[0]+q[0])/2, mz = (p[1]+q[1])/2;
  if (inPoly(mx + nx*.05, mz + nz*.05, poly) && !holes.some(h => inPoly(mx + nx*.05, mz + nz*.05, h))) { nx = -nx; nz = -nz; }
  const flip = nx*dz - nz*dx < 0, A = (s, y, o = 0) => [p[0] + dx*s + nx*o, y, p[1] + dz*s + nz*o];
  const quad = (G, s0, y0, s1, y1, o, col, t, e) => flip ? G.quad(A(s0, y0, o), A(s1, y0, o), A(s1, y1, o), A(s0, y1, o), col, t, e) : G.quad(A(s1, y0, o), A(s0, y0, o), A(s0, y1, o), A(s1, y1, o), col, t, e);
  const bx = (s0, s1, y0, y1, o0, o1, col, bot = true) => { const c = A((s0+s1)/2, (y0+y1)/2, (o0+o1)/2); g.box(c[0], c[1], c[2], Math.abs(s1-s0)/2, (y1-y0)/2, Math.abs(o1-o0)/2, col, dx, dz, bot); };
  return { L, dx, dz, nx, nz, A, quad, bx, tex: (s0, y0, s1, y1, o, cell, lit = 0) => quad(w, s0, y0, s1, y1, o, [1,1,1], cell, lit) };
}
const C = { white: rgb(0xd9d8cf), brick: rgb(0x7d3126), conc: rgb(0xa9a599), dark: rgb(0x4a463e), blue: rgb(0xaebbcc), yellow: rgb(0xe3bd52), cream: rgb(0xe6cf94), band: rgb(0xd9c58e), maroon: rgb(0x4f1f1c), senate: rgb(0xe9d79c), slab: rgb(0x7f7a70), orange: rgb(0xb56a35), black: rgb(0x26282c), sky: rgb(0x7fb4d6), paint: rgb(0xe9ebe6) };
export function sign(scene, e, s, y, o, wd, h, text, bg, fg) {
  const c = document.createElement('canvas'), W = 1024, H = Math.max(64, Math.round(W*h/wd)); c.width = W; c.height = H; const q = c.getContext('2d'); q.fillStyle = bg; q.fillRect(0, 0, W, H); q.fillStyle = fg; q.textAlign = 'center'; q.textBaseline = 'middle'; let z = H*.72; do { q.font = `700 ${z}px "Hind Siliguri"`; z -= 2; } while (q.measureText(text).width > W*.94); q.fillText(text, W/2, H*.54);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(wd, h), campus(new THREE.MeshStandardMaterial({ map: t, roughness: .7 }), { n: 1 })), a = e.A(s, y, o); m.position.set(...a); m.rotation.y = Math.atan2(e.nx, e.nz); scene.add(m);
}
function roof(e, H, col, cop, ov = .1, up = .9) { e.bx(-ov, e.L+ov, H, H+.18, -.2, ov, cop); e.quad(e.g, 0, H+.18, e.L, H+up, 0, col); e.bx(0, e.L, H+up-.02, H+up+.08, -.22, .05, cop); const a = e.A(0, H, -.2), b = e.A(e.L, H, -.2), c = e.A(e.L, H+up, -.2), d = e.A(0, H+up, -.2); e.g.quad(a, b, c, d, col); e.g.quad(b, a, d, c, col); }
const lit = r => .001 + r()*.999;

const KINDS = {
  /** Shahidullah and Momtazuddin blocks: open ground floor behind white mesh, red jali grid above, white concrete frame. */
  jali(e, b, r) {
    const F = 3.35, n = b.nLevels, H = .5 + n*F; e.quad(e.g, 0, -.1, e.L, .5, .04, C.conc);
    const long = e.L > 22, bays = Math.max(1, Math.round(e.L/3.4)), bw = e.L/bays, solid = long ? Math.min(2, bays >> 2) : 0;
    for (let k = 0; k < bays; k++) { const a = k*bw, c = a + bw, end = long && (k < solid || k >= bays - solid);
      if (long) { e.tex(a+.1, .5, c-.1, .5+F-.35, -.06, CELL.mesh); e.quad(e.g, a, F+.15, c, F+.5, 0, C.white); e.bx(c-.16, c+.16, F-.15, F+.35, 0, .38, C.conc); } else { e.quad(e.g, a, .5, c, H, 0, C.white); if (e.L > 5 && k%2) for (let f = 0; f < n; f++) e.tex(a+.7, 1.4+f*F, c-.7, 2.9+f*F, .03, CELL.win, lit(r)); }
      if (end) { e.quad(e.g, a, .5+F, c, H, -.45, C.dark); for (let x = a+.25; x < c; x += .52) e.bx(x-.11, x+.11, .5+F, H, -.45, .04, C.white); }
      else if (long) for (let f = 1; f < n; f++) e.tex(a+.05, .5+f*F+.12, c-.05, .5+(f+1)*F-.1, -.14, CELL.jali); }
    if (long) { for (let f = 1; f <= n; f++) e.bx(0, e.L, .5+f*F-.14, .5+f*F+.14, -.2, .08, C.white); for (let k = 0; k <= bays; k++) { const s = Math.min(e.L-.08, Math.max(.08, k*bw)); e.bx(s-.07, s+.07, .5+F, H, -.2, .05, C.white); e.bx(s-.14, s+.14, 0, .5+F, -.3, .02, C.conc); } }
    roof(e, H, C.white, C.conc, .3, .5); return H;
  },
  /** Central Library: white frame, dark-red brick infill with perforated strips. */
  library(e, b, r, scene) {
    const F = 3.7, n = b.nLevels, H = .3 + n*F, bays = Math.max(1, Math.round(e.L/6.4)), bw = e.L/bays, mid = bays >> 1; e.quad(e.g, 0, -.1, e.L, .3, .04, C.conc);
    for (let k = 0; k < bays; k++) { const a = k*bw, c = a+bw, m = (a+c)/2; for (let f = 0; f < n; f++) { const y = .3+f*F, door = e.front && f === 0 && k === mid;
        if (f === 0) { e.quad(e.g, a, y, c, y+F, -.25, door ? C.black : C.brick); if (door) { for (let x = a+.5; x < c-.4; x += .16) if (Math.abs(x-m) > 1.3) e.bx(x-.025, x+.025, y, y+2.9, -.22, -.14, C.conc); } else for (const o of [-1.5, 1.5]) e.tex(m+o-1, y+1, m+o+1, y+2.3, -.2, CELL.brown, lit(r)); }
        else if (f === n-1) { e.quad(e.g, a, y, c, y+1, -.25, C.white); e.tex(a+.3, y+1, m-.05, y+2.7, -.25, CELL.grill, lit(r)); e.tex(m+.05, y+1, c-.3, y+2.7, -.25, CELL.grill, lit(r)); e.quad(e.g, a, y+2.7, c, y+F, -.25, C.white); }
        else { e.tex(a, y, m, y+F, -.25, CELL.lib); e.tex(m, y, c, y+F, -.25, CELL.lib); } }
      if (e.front && k === mid) sign(scene, e, m, .3+F-.35, .16, bw-.6, .85, 'কেন্দ্রীয় গ্রন্থাগার', '#eceee9', '#1d6b45'); }
    for (let f = 1; f <= n; f++) e.bx(0, e.L, .3+f*F-(f === 1 ? .8 : .22), .3+f*F+.16, -.3, .1, C.white); for (let k = 0; k <= bays; k++) { const s = Math.min(e.L-.2, Math.max(.2, k*bw)); e.bx(s-.24, s+.24, 0, H, -.3, .28, C.white); }
    roof(e, H, C.white, C.white, .25, .6); return H;
  },
  /** Administration building: blue-grey walls, yellow window bays between slim piers. */
  admin(e, b, r, scene) {
    const F = 3.35, H = .5 + 3*F, south = e.nz > .7, wing = south && e.L < 24 && e.L > 16 && e.A(0,0)[2] < -44.5, block = south && !wing && e.L > 10; e.quad(e.g, 0, -.1, e.L, .5, .04, C.conc);
    const col = C.blue, strip = (a, c, k) => { e.quad(e.g, a, .5, c, H-.1, .02, C.yellow); const w = (c-a)/k; for (let i = 0; i <= k; i++) e.bx(a+i*w-.09, a+i*w+.09, .5, H-.05, 0, .36, C.yellow); for (let i = 0; i < k; i++) for (let f = 0; f < 3; f++) e.tex(a+i*w+.16, 1.75+f*F, a+(i+1)*w-.16, 3.1+f*F, .05, CELL.brown, lit(r)); };
    e.quad(e.g, 0, .5, e.L, H, 0, col);
    if (wing) strip(.2, e.L-.2, Math.round(e.L/2.05)); else if (block && e.L > 20) { // centre
      strip(1.6, 6, 3); strip(e.L-6, e.L-1.6, 3); const m = e.L/2; for (const o of [-3, 0, 3]) for (let f = 1; f < 3; f++) e.tex(m+o-.6, 1.8+f*F, m+o+.6, 3.2+f*F, .04, CELL.brown, lit(r)); for (const o of [-1.75, -1.3, 1.3, 1.75]) e.bx(m+o-.07, m+o+.07, 4.4, 10.6, 0, .16, C.black);
      e.bx(m-3.9, m+3.9, 3.55, 4.35, 0, 3.4, C.orange); for (const o of [-3.4, 3.4]) e.bx(m+o-.4, m+o+.4, 0, 3.55, 2.6, 3.3, C.orange); e.quad(e.g, m-3, .4, m+3, 3.5, .03, C.dark); e.tex(m-1.3, .4, m+1.3, 3, .06, CELL.door); e.bx(m-3.6, m+3.6, 0, .4, 0, 3.6, C.conc); sign(scene, e, m, 3.95, 3.43, 6.4, .66, 'প্রশাসন ভবন-১', '#1f3355', '#f3efe0');
    } else if (block) strip(e.L/2-2.4, e.L/2+2.4, 3); else if (e.L > 6) { const k = Math.floor(e.L/3.1), w = e.L/k; for (let i = 0; i < k; i++) for (let f = 0; f < 3; f++) e.tex(i*w+.85, 1.6+f*F, (i+1)*w-.85, 3+f*F, .03, CELL.brown, lit(r)); }
    e.bx(0, e.L, H-.05, H+.12, -.2, .12, col); e.quad(e.g, 0, H+.1, e.L, H+1.25, 0, col); e.bx(0, e.L, H+1.2, H+1.3, -.25, .04, C.conc); const a = e.A(0, H, -.25), q = e.A(e.L, H, -.25); e.g.quad(a, q, [q[0], H+1.25, q[2]], [a[0], H+1.25, a[2]], col); e.g.quad(q, a, [a[0], H+1.25, a[2]], [q[0], H+1.25, q[2]], col);
    if (block) { const up = e.L > 20 ? 2.3 : 1.5, m = e.L/2; e.bx(0, e.L, H+.1, H+up, -6.5, .03, col); if (e.L > 20) { e.bx(m-5.4, m+5.4, H+up, H+up+1.1, -6, .05, col); e.bx(m-2.1, m+2.1, H+up+1.1, H+up+4.8, -4.6, -.4, col); e.bx(m-1.5, m+1.5, H+up+4.8, H+up+8.2, -4, -1, col); e.bx(m-1.7, m+1.7, H+up+8.2, H+up+8.45, -4.2, -.8, C.conc); e.tex(m-.6, H+.7, m+.6, H+1.9, .06, CELL.brown); e.quad(e.g, m-.5, H+up+2, m+.5, H+up+3.2, -.38, C.dark); } }
    return H;
  },
  /** Zuberi Bhaban: cream concrete bands, long horizontal grilled openings, vertical dark-red jali strips. */
  zuberi(e, b, r) {
    const F = 3.15, H = .4 + 3*F; e.quad(e.g, 0, -.1, e.L, .4, .04, C.conc); if (e.L < 9) { e.quad(e.g, 0, .4, e.L, H, 0, C.band); } else {
      const u = Math.max(1, Math.round(e.L/8.6)), uw = e.L/u; for (let k = 0; k < u; k++) { const a = k*uw, j = uw-1.7; e.quad(e.g, a+j, .4, a+uw, H, -.05, C.brick); for (let f = 0; f < 3; f++) { const y = .4+f*F; e.tex(a+j+.05, y+.1, a+uw-.05, y+F-.1, -.02, CELL.jali); for (let i = 0; i < 2; i++) { const s0 = a+i*j/2, s1 = s0+j/2; e.quad(e.g, s0, y, s1, y+1.05, 0, C.cream); e.bx(s0, s1, y+.3, y+.42, 0, .14, C.band); e.bx(s0, s1, y+.95, y+1.07, 0, .2, C.band); e.tex(s0+.1, y+1.05, s1-.1, y+2.35, -.18, CELL.grill, lit(r)); e.quad(e.g, s0, y+2.35, s1, y+F, 0, C.cream); e.bx(s0, s1, y+2.35, y+2.47, 0, .3, C.band); e.bx(s0-.09, s0+.09, y, y+F, -.18, .16, C.cream); } } for (const s of [a+j, a+uw]) e.bx(s-.1, s+.1, .4, H, -.1, .2, C.white); } for (let f = 1; f < 4; f++) e.bx(0, e.L, .4+f*F-.09, .4+f*F+.07, -.1, .24, C.white); }
    roof(e, H, C.band, C.conc, .4, .45); return H;
  },
  /** Senate Bhaban: one tall storey, cream walls, slim piers, thick flat slab, dark maroon entrance canopy. */
  senate(e, b, r, scene) {
    const H = 5; e.quad(e.g, 0, -.1, e.L, .4, .05, C.maroon); e.quad(e.g, 0, .4, e.L, H, 0, C.senate); const k = Math.max(1, Math.round(e.L/4.2)), w = e.L/k; for (let i = 0; i < k; i++) { if (e.L > 8) e.tex(i*w+.9, 1.1, (i+1)*w-.9, 3.2, .03, CELL.brown, lit(r)); if (i) e.bx(i*w-.14, i*w+.14, 0, H, 0, .75, C.senate); }
    e.bx(-.9, e.L+.9, H, H+.6, -.4, 1.05, C.senate); if (e.front) { const s = 8.5; e.bx(s-5.5, s+5.5, 3.25, 4.35, 0, 6, C.maroon); for (const o of [-4.6, 0, 4.6]) e.bx(s+o-.35, s+o+.35, 0, 3.25, 4.9, 5.5, C.maroon); e.quad(e.g, s-4, .1, s+4, 3.2, .06, C.black); sign(scene, e, s, 3.8, 6.04, 5, .8, 'সিনেট ভবন', '#ecebe2', '#23252a'); e.bx(s-5, s+5, 0, .16, 0, 6.2, C.conc); }
    return H + .2;
  },
};
export const PHOTO = { 553976143: 'jali', 553976144: 'jali', 553976145: 'library', 553976136: 'admin', 553499543: 'zuberi', 553499545: 'zuberi', 204839300: 'senate', 204833652: 'mosque', ...REAL };
Object.assign(KINDS, real(CELL, sign));
export const PHOTO_LEVELS = { 553976136: 3, 553499543: 3, 553499545: 3, 204839300: 1, 204833652: 1, 553976144: 4, ...REAL_LEVELS };
export function facade(kind, g, w, b, scene) {
  const poly = b.poly, holes = b.holes || [], r = rng(Number(b.id) % 99991), lens = poly.map((p, i) => { const q = poly[(i+1)%poly.length]; return Math.hypot(q[0]-p[0], q[1]-p[1]); }), M = Math.max(...lens); let H = 5, best = 1e9, front = 0;
  poly.forEach((p, i) => { const q = poly[(i+1)%poly.length], z = Math.abs((p[1]+q[1])/2); if (lens[i] > M*.5 && z < best) { best = z; front = i; } });
  for (const ring of [poly, ...holes]) ring.forEach((p, i) => { const q = ring[(i+1)%ring.length]; if (Math.hypot(q[0]-p[0], q[1]-p[1]) < .3) return; const e = edge(g, w, p, q, poly, holes); e.g = g; e.front = ring === poly && i === front; H = KINDS[kind](e, b, r, scene); });
  flat(g, poly, H+.02, 4, holes, C.slab); b.top = H + 1.2;
  if (kind === 'mosque') { // dome on a stepped blue drum over the west hall, tall minaret standing free beside it
    const x = 444, z = 62.8, R = 6.7, W = C.paint, S = C.sky, T = (pr, n, u = x, v = z) => g.tube(pr.map(q => V(u, q[1], v)), pr.map(q => q[0]), n, i => pr[i][2] || S); g.box(x, H+.8, z, 8.2, .8, 8.2, S); g.box(x, H+1.75, z, 7.5, .3, 7.5, S); H += .65;
    T([[R+.25, H+1.4, W], [R+.25, H+2.5, W], [R+.4, H+2.55, W], [R+.4, H+2.8, W], [R, H+2.85, W]], 36); for (let i = 0; i < 48; i++) { const a = i/48*6.2832; g.box(x+Math.cos(a)*(R+.28), H+2, z+Math.sin(a)*(R+.28), .12, .35, .05, rgb(0x6f8fa8), -Math.sin(a), Math.cos(a)); } g.tube(Array.from({ length: 15 }, (_, i) => V(x, H+2.8+Math.sin(i/14*1.57)*3.9, z)), Array.from({ length: 15 }, (_, i) => Math.cos(i/14*1.57)*R+.02), 36, S); T([[.12, H+6.6, W], [.28, H+7, W], [.05, H+7.3, W], [.02, H+8, W]], 8);
    const mx = 424.5, mz = 47; T([[2.1, 0, W], [2.1, .5, W], [1.6, .52], [1.5, 3], [1.5, 3.02, W], [1.5, 3.3, W], [1.05, 3.4], [.85, 20], [1.5, 20.6, W], [1.5, 20.9, W], [.7, 20.95, W], [.7, 23], [1.1, 23.1, W], [1.1, 23.3, W], [.8, 23.4], [.5, 24.2], [.05, 25.4]], 14, mx, mz); for (let i = 0; i < 10; i++) { const a = i/10*6.2832; g.box(mx+Math.cos(a)*1.4, 21.3, mz+Math.sin(a)*1.4, .05, .4, .05, W); } }
}
