import * as THREE from 'three';
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** Closest point on segment ab to p, 2D. */
export function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
  const t = l ? clamp(((px - ax) * dx + (py - ay) * dy) / l) : 0;
  const x = ax + dx * t, y = ay + dy * t;
  return { d: Math.hypot(px - x, py - y), x, y, t };
}
export function inPoly(x, y, p) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; }
/** The same distance squared, without making an object: it is asked millions of times while the campus is laid out. */
export function segD2(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, l = dx*dx + dy*dy; let t = l ? ((px - ax)*dx + (py - ay)*dy)/l : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; const x = px - ax - dx*t, y = py - ay - dy*t; return x*x + y*y; }
export function polyDist(x, y, p) { if (inPoly(x, y, p)) return 0; let m = 1e18; for (let i = 0, a = p[p.length-1]; i < p.length; i++) { const b = p[i], d = segD2(x, y, a[0], a[1], b[0], b[1]); if (d < m) m = d; a = b; } return Math.sqrt(m); }
export function lineDist(x, y, l) { let m = 1e18; for (let i = 1; i < l.length; i++) { const a = l[i-1], b = l[i], d = segD2(x, y, a[0], a[1], b[0], b[1]); if (d < m) m = d; } return Math.sqrt(m); }

/** Arc-length parameterised polyline in [x, z] world coordinates. */
export class Line {
  constructor(pts) { this.p = pts; this.s = [0]; for (let i = 1; i < pts.length; i++) this.s.push(this.s[i-1] + Math.hypot(pts[i][0] - pts[i-1][0], pts[i][1] - pts[i-1][1])); this.length = this.s.at(-1); }
  at(s, off = 0) { // off > 0 = right-hand side of travel (south when heading east)
    let i = 1; while (i < this.s.length - 1 && this.s[i] < s) i++;
    const a = this.p[i-1], b = this.p[i], L = this.s[i] - this.s[i-1] || 1, t = (s - this.s[i-1]) / L, dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L;
    return { x: a[0] + dx * L * t - dz * off, z: a[1] + dz * L * t + dx * off, dx, dz };
  }
  project(x, z) { const p = this.p; let m = 1e18, k = 1; for (let i = 1; i < p.length; i++) { const d = segD2(x, z, p[i-1][0], p[i-1][1], p[i][0], p[i][1]); if (d < m) { m = d; k = i; } } if (p.length < 2) return { d: 1e9 }; const r = segDist(x, z, p[k-1][0], p[k-1][1], p[k][0], p[k][1]); return { d: r.d, s: this.s[k-1] + r.t*(this.s[k] - this.s[k-1]) }; }
}

/** Growable geometry buffer with vertex colours; everything static is merged through this. */
export class Geo {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.col = []; this.idx = []; this.ex = []; }
  get n() { return this.pos.length / 3; }
  v(x, y, z, nx, ny, nz, u = 0, w = 0, c = [1, 1, 1], e = 0) { this.pos.push(x, y, z); this.nor.push(nx, ny, nz); this.uv.push(u, w); this.col.push(c[0], c[1], c[2]); this.ex.push(e); return this.n - 1; }
  quad(a, b, c, d, col, uvs = [0, 0, 1, 0, 1, 1, 0, 1], e = 0) {
    const ux = b[0]-a[0], uy = b[1]-a[1], uz = b[2]-a[2], vx = d[0]-a[0], vy = d[1]-a[1], vz = d[2]-a[2];
    let nx = uy*vz - uz*vy, ny = uz*vx - ux*vz, nz = ux*vy - uy*vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const i = this.n; [a, b, c, d].forEach((p, k) => this.v(p[0], p[1], p[2], nx, ny, nz, uvs[k*2], uvs[k*2+1], col, e)); this.idx.push(i, i+1, i+2, i, i+2, i+3);
  }
  /** Oriented box: centre, half sizes, direction (dx,dz) of local x axis. */
  box(cx, cy, cz, hx, hy, hz, col, dx = 1, dz = 0, bottom = false) {
    const P = (a, b, c) => [cx + a*hx*dx - c*hz*dz, cy + b*hy, cz + a*hx*dz + c*hz*dx];
    this.quad(P(-1,-1,1), P(1,-1,1), P(1,1,1), P(-1,1,1), col);
    this.quad(P(1,-1,-1), P(-1,-1,-1), P(-1,1,-1), P(1,1,-1), col);
    this.quad(P(1,-1,1), P(1,-1,-1), P(1,1,-1), P(1,1,1), col);
    this.quad(P(-1,-1,-1), P(-1,-1,1), P(-1,1,1), P(-1,1,-1), col);
    this.quad(P(-1,1,1), P(1,1,1), P(1,1,-1), P(-1,1,-1), col);
    if (bottom) this.quad(P(-1,-1,-1), P(1,-1,-1), P(1,-1,1), P(-1,-1,1), col);
  }
  /** Tube along points with radii. */
  tube(pts, rad, seg, col, cap = false) {
    let start = this.n; const N = new THREE.Vector3(), T = new THREE.Vector3(), B = new THREE.Vector3(), ref = new THREE.Vector3();
    let v = 0;
    for (let i = 0; i < pts.length; i++) {
      T.subVectors(pts[Math.min(i+1, pts.length-1)], pts[Math.max(i-1, 0)]).normalize();
      ref.set(0, 0, 1); if (Math.abs(T.z) > .9) ref.set(1, 0, 0);
      N.crossVectors(ref, T).normalize(); B.crossVectors(T, N);
      if (i) v += pts[i].distanceTo(pts[i-1]);
      for (let j = 0; j <= seg; j++) {
        const a = j / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), r = typeof rad[i] === 'function' ? rad[i](a) : rad[i];
        const nx = N.x*c + B.x*s, ny = N.y*c + B.y*s, nz = N.z*c + B.z*s;
        this.v(pts[i].x + nx*r, pts[i].y + ny*r, pts[i].z + nz*r, nx, ny, nz, j / seg, v, typeof col === 'function' ? col(i, a) : col);
      }
    }
    for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < seg; j++) { const a = start + i*(seg+1) + j, b = a + seg + 1; this.idx.push(a, a+1, b, a+1, b+1, b); }
    if (cap) { const e = this.n - seg - 1, p = pts.at(-1); const c = this.v(p.x, p.y, p.z, T.x, T.y, T.z, 0, 0, typeof col === 'function' ? col(pts.length-1, 0) : col); for (let j = 0; j < seg; j++) this.idx.push(e+j, e+j+1, c); }
  }
  /** Ellipsoid blob. */
  ball(cx, cy, cz, rx, ry, rz, col, w = 8, h = 6) { if (col?.leafy && rx > .24) { Geo.shrubs.push([cx, cy, cz, rx, ry, rz]); return this; } /* hedges and shrubs are drawn as real leaves in props.js */
    const s = this.n;
    for (let i = 0; i <= h; i++) for (let j = 0; j <= w; j++) { const a = i/h*Math.PI, b = j/w*Math.PI*2, x = Math.sin(a)*Math.cos(b), y = Math.cos(a), z = Math.sin(a)*Math.sin(b); this.v(cx+x*rx, cy+y*ry, cz+z*rz, x, y, z, j/w, i/h, col); }
    for (let i = 0; i < h; i++) for (let j = 0; j < w; j++) { const a = s+i*(w+1)+j, b = a+w+1; this.idx.push(a, a+1, b, b, a+1, b+1); }
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    if (this.ex.some(e => e)) g.setAttribute('extra', new THREE.Float32BufferAttribute(this.ex, 1));
    g.setIndex(this.n > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    g.computeBoundingSphere(); return g;
  }
}
/** sRGB hex -> linear rgb triplet for vertex colours. */
Geo.shrubs = [];
export const rgb = (hex, k = 1) => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; };

/** Cuts a large static mesh into square cells, so that only the cells in view are drawn. */
export function split(mesh, size = 240) {
  const g = mesh.geometry, ix = g.index.array, ps = g.attributes.position.array, cells = new Map(); for (let i = 0; i < ix.length; i += 3) { const a = ix[i]*3, k = Math.floor(ps[a]/size) + ',' + Math.floor(ps[a+2]/size); (cells.get(k) || cells.set(k, []).get(k)).push(ix[i], ix[i+1], ix[i+2]); }
  for (const list of cells.values()) { const map = new Map(), old = [], idx = list.map(v => { if (!map.has(v)) { map.set(v, old.length); old.push(v); } return map.get(v); }), q = new THREE.BufferGeometry(); for (const n in g.attributes) { const s = g.attributes[n], A = new s.array.constructor(old.length*s.itemSize); old.forEach((v, i) => { for (let c = 0; c < s.itemSize; c++) A[i*s.itemSize+c] = s.array[v*s.itemSize+c]; }); q.setAttribute(n, new THREE.BufferAttribute(A, s.itemSize, s.normalized)); } q.setIndex(idx); const m = new THREE.Mesh(q, mesh.material); m.castShadow = mesh.castShadow; m.receiveShadow = mesh.receiveShadow; mesh.parent.add(m); }
  mesh.parent.remove(mesh); g.dispose();
}
