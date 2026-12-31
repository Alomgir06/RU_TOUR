import * as THREE from 'three';
import { Geo, rng, Line, rgb } from '../util.js';
import { D } from '../layout.js';
import { campus } from './light.js';
import * as T from './textures.js';
const off = (m, n) => { m.polygonOffset = true; m.polygonOffsetFactor = -n; m.polygonOffsetUnits = -n*4; return m; };
export function ribbon(g, line, half, y, vScale, uMetres) { // mitred strip, cut into short pieces: long triangles lose depth precision under the visitor's feet
  const pts = []; line.forEach((p, i) => { if (i) { const a = line[i-1], k = Math.ceil(Math.hypot(p[0]-a[0], p[1]-a[1])/8); for (let j = 1; j < k; j++) pts.push([a[0]+(p[0]-a[0])*j/k, a[1]+(p[1]-a[1])*j/k]); } pts.push(p); });
  const n = pts.length, b = g.n; let v = 0;
  for (let i = 0; i < n; i++) { const p = pts[i], a = pts[Math.max(0, i-1)], c = pts[Math.min(n-1, i+1)]; let d1 = [p[0]-a[0], p[1]-a[1]], d2 = [c[0]-p[0], c[1]-p[1]]; const l1 = Math.hypot(...d1) || 0, l2 = Math.hypot(...d2) || 0; if (!l1) d1 = d2; if (!l2) d2 = d1; const u1 = Math.hypot(...d1) || 1, u2 = Math.hypot(...d2) || 1; let nx = -(d1[1]/u1 + d2[1]/u2), nz = d1[0]/u1 + d2[0]/u2; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; const mit = Math.min(1.6, 1/Math.max(.5, Math.abs(nx*(-d2[1]/u2) + nz*(d2[0]/u2)))); v += l1; const U = uMetres ? half*2/uMetres : 1; g.v(p[0]-nx*half*mit, y, p[1]-nz*half*mit, 0, 1, 0, 0, v*vScale); g.v(p[0]+nx*half*mit, y, p[1]+nz*half*mit, 0, 1, 0, U, v*vScale); }
  for (let i = 0; i < n-1; i++) { const a = b+i*2; g.idx.push(a, a+1, a+2, a+1, a+3, a+2); }
}
function disc(g, x, z, r, y) { const b = g.n; g.v(x, y, z, 0, 1, 0, x/4, z/4); for (let i = 0; i <= 14; i++) { const a = i/14*6.2832; g.v(x+Math.cos(a)*r, y, z+Math.sin(a)*r, 0, 1, 0, (x+Math.cos(a)*r)/4, (z+Math.sin(a)*r)/4); if (i) g.idx.push(b, b+i+1, b+i); } }
export function flat(g, poly, y, uv = 4, holes = [], col) { const c = poly.map(p => new THREE.Vector2(p[0], p[1])), h = holes.map(q => q.map(p => new THREE.Vector2(p[0], p[1]))), f = THREE.ShapeUtils.triangulateShape(c, h), all = [...c, ...h.flat()], b = g.n; all.forEach(p => g.v(p.x, y, p.y, 0, 1, 0, p.x/uv, p.y/uv, col)); for (const [i, j, k] of f) { const A = all[i], B = all[j], C = all[k], up = (B.x-A.x)*(C.y-A.y) - (B.y-A.y)*(C.x-A.x) < 0; g.idx.push(b+i, b+(up ? j : k), b+(up ? k : j)); } }

export function ground(scene, P) {
  const add = (g, m) => { if (!g.n) return null; const me = new THREE.Mesh(g.build(), m); me.receiveShadow = true; scene.add(me); return me; }, L = P.line;
  const gt = T.grass(); gt.repeat.set(1, 1); const plane = new Geo(); { const x0 = -2600, x1 = 3900, z0 = -2800, z1 = 2100, k = 2.6; const N = 50, X = i => x0+(x1-x0)*i/N, Z = j => z1+(z0-z1)*j/N; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const u = (X(i)-x0)/k, U = (X(i+1)-x0)/k, v = (z1-Z(j))/k, w = (z1-Z(j+1))/k; plane.quad([X(i),0,Z(j)],[X(i+1),0,Z(j)],[X(i+1),0,Z(j+1)],[X(i),0,Z(j+1)],[1,1,1],[u,v,U,v,U,w,u,w]); } }
  add(plane, campus(new THREE.MeshLambertMaterial({ map: gt }), { ground: .85, det: 2 }));
  const roadM = off(campus(new THREE.MeshStandardMaterial({ map: T.plain(), roughness: .95 }), { n: 1, det: 1 }), 2), pathM = off(campus(new THREE.MeshStandardMaterial({ map: T.pavers(), roughness: .95 }), { n: 1, det: 3 }), 1);
  const pg = new Geo(); for (const q of P.paths) { ribbon(pg, q.pts, q.width/2, .025, .5, 2); } add(pg, pathM);
  const rg = new Geo(), wr = new Geo(), sh = new Geo(); for (const q of P.roads) if (q.kind !== 'trunk') { ribbon(wr, q.pts, q.width/2 + .12, .05, 1); ribbon(sh, q.pts, q.width/2 + 1.35, .03, 1); } for (const q of P.roads) { ribbon(rg, q.pts, q.width/2, .035, .25, 4); for (const e of [q.pts[0], q.pts.at(-1)]) disc(rg, e[0], e[1], q.width/2, .035); } add(rg, roadM);
  // Paris Road
  const at = T.asphalt(); at.repeat.set(1, 1/12); const ag = new Geo(), pts = []; for (let s = 0; s <= L.length; s += 6) { const p = L.at(s); pts.push([p.x, p.z]); } { const p = L.at(L.length); pts.push([p.x, p.z]); }
  ribbon(ag, pts, D.half + .1, .05, 1); const am = off(campus(new THREE.MeshStandardMaterial({ map: at, roughness: .93, transparent: true, depthWrite: false }), { n: 1, det: 1 }), 3); add(ag, am).renderOrder = 2; add(wr, am).renderOrder = 2;
  const dt = T.dust(); dt.repeat.set(1, 1/14); const dg = new Geo(), dp = []; for (let s = 0; s <= L.length + .1; s += 6) { const p = L.at(Math.min(s, L.length), .35); dp.push([p.x, p.z]); } ribbon(dg, dp, 5.6, .04, 1); const dm = off(campus(new THREE.MeshStandardMaterial({ map: dt, transparent: true, roughness: 1, depthWrite: false }), { n: 1, det: 1 }), 2); const dme = add(dg, dm); dme.renderOrder = 1; { const s = add(sh, dm); s.renderOrder = 0; }
  const mg = new Geo(); for (const q of P.drains) { const o = []; for (let s = q.a; s <= q.b; s += 3) { const p = L.at(s, -D.drain + Math.sin(s*.21)*.12); o.push([p.x, p.z]); } if (o.length > 1) { ribbon(mg, o, .42, .022, .3); } } add(mg, off(campus(new THREE.MeshStandardMaterial({ color: 0x4a3d2a, roughness: .96 }), { n: 1, det: 1 }), 2));
  // North kerb, and the two footpaths
  const kg = new Geo(), k1 = rgb(0xb3aea2), k2 = rgb(0xa39d90), W = [1,1,1], wn = new Geo(), wsg = new Geo();
  for (const q of P.kerbs) for (let s = q.a; s < q.b - .05; s += 1.2) { const p = L.at(Math.min(s+.6, q.b), -D.kerb); kg.box(p.x, .07, p.z, .585, .1, .1, ((s/1.2)|0)%2 ? k1 : k2, p.dx, p.dz); }
  for (const q of P.walks) { const N = q.side < 0, [w0, w1] = N ? D.walkN : D.walkS, y = N ? .15 : .07, g = N ? wn : wsg, st = [], f = (s, o, y) => { const p = L.at(s, q.side*o); return [p.x, y, p.z]; }; for (let s = q.a; s < q.b; s += 4) st.push(s); st.push(q.b); const [i0, o0] = q.side > 0 ? [w0, w1] : [w1, w0];
    for (let i = 1; i < st.length; i++) { const a = st[i-1], b = st[i]; g.quad(f(a, o0, y), f(b, o0, y), f(b, i0, y), f(a, i0, y), W, [0, a/2.4, 0, b/2.4, 1, b/2.4, 1, a/2.4]); for (const e of N ? [w1] : [w0, w1]) { const p = L.at((a+b)/2, q.side*e); kg.box(p.x, y-.045, p.z, (b-a)/2, .06, .05, k2, p.dx, p.dz); } }
    for (const e of [q.a, q.b]) { const p = L.at(e, q.side*(w0+w1)/2); kg.box(p.x, y-.05, p.z, .05, .055, (w1-w0)/2, k2, p.dx, p.dz); } }
  add(wn, campus(new THREE.MeshStandardMaterial({ map: T.footpath(false), roughness: .95 }), { n: 1, det: 3 })); add(wsg, off(campus(new THREE.MeshStandardMaterial({ map: T.footpath(true), roughness: .95 }), { n: 1, det: 3 }), 1));
  add(kg, campus(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }), { n: 1, det: 1 }));
  // Water
  let waterM = null; const wa = new Geo(); for (const q of P.water) flat(wa, q.poly, .04, 6, q.holes || []); 
  if (wa.n) { waterM = off(new THREE.MeshStandardMaterial({ color: 0x3d5344, roughness: .12, metalness: .25 }), 2); waterM.onBeforeCompile = sh => { sh.uniforms.uTime = waterM.userData.t = { value: 0 }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float uTime; float wh(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); } float wv(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y); }').replace('#include <normal_fragment_maps>', 'float wf=1./(1.+length(vW-cameraPosition)*.05); vec2 wq=vW.xz; vec3 wn=normalize(vec3(.09*wf*(wv(wq*1.3+uTime*.35)+wv(wq*3.1-uTime*.5)-1.),1.,.09*wf*(wv(wq*1.5+9.-uTime*.3)+wv(wq*2.7+31.+uTime*.45)-1.))); normal=normalize((viewMatrix*vec4(wn,0.)).xyz);'); }; add(wa, waterM);
    const bk = new Geo(), c = rgb(0x7b6a4a); for (const q of P.water) q.poly.forEach((a, i) => { const b = q.poly[(i+1)%q.poly.length], l = Math.hypot(b[0]-a[0], b[1]-a[1]); if (l > .3) bk.box((a[0]+b[0])/2, .06, (a[1]+b[1])/2, l/2+.3, .1, .55, c, (b[0]-a[0])/l, (b[1]-a[1])/l); }); add(bk, campus(new THREE.MeshLambertMaterial({ vertexColors: true }), { grime: .8 })); }
  // Pitches
  const gr = new Geo(); for (const q of P.green) if (/pitch|playground|stadium|sports/.test(q.kind)) flat(gr, q.poly, .012, 2.6, q.holes || []); add(gr, off(campus(new THREE.MeshLambertMaterial({ map: gt, color: 0xdde8c6 }), { ground: .35, det: 2 }), 1));
  const lt = litter(scene, P); return { litter: lt, parts: lt.parts, waterM };
}
/** Fallen leaves and grass tufts, instanced in 45 m cells so that only nearby ones are drawn. */
function litter(scene, P) {
  const r = rng(77), L = P.line, cells = [], tm = campus(new THREE.MeshLambertMaterial({ map: T.tuft(), color: 0xd6c9a4, alphaTest: .4, side: THREE.DoubleSide }), { tuft: 1, ground: .6 });
  const lm = campus(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), { thin: 1 });
  const lg = new Geo(); { const b = lg.n; [[-.5,0],[-.15,-.22],[.35,-.16],[.55,0],[.35,.16],[-.15,.22]].forEach(p => lg.v(p[0]*.115, Math.abs(p[1])*.05, p[1]*.115, 0, 1, 0)); lg.idx.push(b, b+5, b+1, b+1, b+5, b+4, b+1, b+4, b+2, b+2, b+4, b+3); } const leaf = lg.build();
  const tg = new Geo(); for (const a of [0, 1.05, 2.1]) { const c = Math.cos(a)*.38, s = Math.sin(a)*.38, b = tg.n; tg.v(-c,-.02,-s,0,1,0,0,0); tg.v(c,-.02,s,0,1,0,1,0); tg.v(c,.34,s,0,1,0,1,1); tg.v(-c,.34,-s,0,1,0,0,1); tg.idx.push(b,b+1,b+2,b,b+2,b+3); } const tuftG = tg.build();
  const cols = [0xa98a42, 0x8a6a36, 0xc2a75c, 0x77703a, 0x9b7440, 0xb9b06a].map(c => new THREE.Color(c)), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), UP = new THREE.Vector3(1,1,1);
  for (let c = 0; c*45 < L.length; c++) {
    const N = 1700, M = 1100, a = new THREE.InstancedMesh(leaf, lm, N), b = new THREE.InstancedMesh(tuftG, tm, M); let n = 0;
    for (let i = 0; i < N; i++) { const s = (c + r())*45; if (s > L.length) continue; const side = r() > .5 ? 1 : -1, band = r(), o = band < .4 ? D.half - Math.pow(r(), 1.9)*D.half : D.half + r()*10.5, p = L.at(s, side*o), onWalk = side < 0 ? o > D.kerb - .1 && o < D.walkN[1] : false; e.set((r()-.5)*.35, r()*6.28, (r()-.5)*.35); q.setFromEuler(e); const k = .7 + r()*.7; m.compose(new THREE.Vector3(p.x, (onWalk ? .158 : o > D.walkS[0] && side > 0 && o < D.walkS[1] ? .078 : o < 6 ? .056 : .014) + r()*.008, p.z), q, UP.clone().multiplyScalar(k)); a.setMatrixAt(n, m); a.setColorAt(n++, cols[r()*6|0]); }
    a.count = n; n = 0;
    for (let i = 0; i < M; i++) { const s = (c + r())*45; if (s > L.length) continue; const side = r() > .5 ? 1 : -1, o = side > 0 ? 5.6 + r()*9 : 6 + r()*8.5, p = L.at(s, side*o); if (side > 0 && o > D.walkS[0] - .2 && o < D.walkS[1] + .2 || side < 0 && Math.abs(o - D.drain) < .4 || !P.free(p.x, p.z, .5)) continue; e.set(0, r()*6.28, 0); q.setFromEuler(e); const k = .45 + r()*.75; m.compose(new THREE.Vector3(p.x, 0, p.z), q, new THREE.Vector3(k*1.15, k*(o < 7 ? .5 : .85), k*1.15)); b.setMatrixAt(n, m); b.setColorAt(n++, new THREE.Color().setHSL(.17 + r()*.08, .3, .72 + r()*.3)); }
    b.count = n; for (const me of [a, b]) { me.computeBoundingSphere(); me.receiveShadow = true; scene.add(me); } const mid = L.at(Math.min(L.length, c*45 + 22)); cells.push({ x: mid.x, z: mid.z, a, b, N: a.count, M: n });
  }
  return { parts: { leaf, lm, tuft: tuftG, tm, cols }, update(p, reach, dens) { for (const c of cells) { const d = Math.hypot(c.x-p.x, c.z-p.z, p.y); c.a.visible = d < reach + 20; c.b.visible = d < reach; c.a.count = c.N*dens|0; c.b.count = c.M*dens|0; } } };
}
/** Leaves drifting down around the viewer. */
export function falling(scene) {
  const N = 46, r = rng(9), g = new Geo(); g.quad([-.05,0,.025],[.05,0,.025],[.05,0,-.025],[-.05,0,-.025],[1,1,1]); const me = new THREE.InstancedMesh(g.build(), campus(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, color: 0xb79a4e }), { thin: 1 }), N); me.frustumCulled = false; scene.add(me);
  const a = Array.from({ length: N }, () => ({ x: (r()-.5)*46, z: (r()-.5)*18, p: r()*30, v: .7 + r()*.6, s: r()*6 })), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1,1,1), v = new THREE.Vector3();
  return { me, update(t, p, L) { const s = L.project(p.x, p.z).s, base = Math.floor(s/46)*46; a.forEach((l, i) => { let sx = base + 23 + l.x; if (sx < s - 23) sx += 46; if (sx > s + 23) sx -= 46; const c = L.at(Math.max(0, Math.min(L.length, sx)), l.z*.5), h = 20 - ((t*l.v + l.p)%21); v.set(c.x + Math.sin(t*1.1 + l.s)*.7, Math.max(.07, h), c.z + Math.cos(t*.9 + l.s)*.7); const k = h > .07 ? 1 : 0; e.set(Math.sin(t*2 + l.s)*1.1*k, l.s + t*1.3*k, Math.cos(t*1.7 + l.s)*k); m.compose(v, q.setFromEuler(e), one); me.setMatrixAt(i, m); }); me.instanceMatrix.needsUpdate = true; } };
}
