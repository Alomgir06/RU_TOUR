// Simplified landmark massing at mapped positions. Shapes are estimates, not surveys.
import * as THREE from 'three';
import { Geo, rgb, rng, Line } from '../util.js';
import { flat } from './ground.js';
import { campus } from './light.js';
import * as T from './textures.js';
import { board } from './props.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export function gatePos(P) { const g = P.gates.find(q => q.id === '5130422009'); if (!g || !P.gateRoad) return null; const s = P.gateRoad.project(...g.pos).s, p = P.gateRoad.at(s); return p; }
export function binodpur(P) { const q = P.roads.find(q => q.id === '326480304'); if (!q) return null; const l = new Line(q.pts); return l.at(l.project(1023, -36).s); }
export function landmarks(scene, P) {
  const g = new Geo(), segs = P.segs;
  // Shabash Bangladesh, after a Commons photograph: beige slab with a round opening, two red-ochre figures on a red plinth, relief panels either side. Heavily simplified.
  if (P.monument) { const m = P.monument.poly, c = m.reduce((a, p) => [a[0] + p[0]/m.length, a[1] + p[1]/m.length], [0, 0]), pink = rgb(0xb98374), be = rgb(0xc9bda3), och = rgb(0x8e4334); for (const [s, y, col] of [[1, .2, be], [.9, .4, pink]]) { const r = m.map(p => [c[0] + (p[0]-c[0])*s, c[1] + (p[1]-c[1])*s]); flat(g, r, y, 4, [], col); r.forEach((a, i) => { const b = r[(i+1)%r.length]; for (const o of [[a, b], [b, a]]) g.quad([o[0][0], y-.25, o[0][1]], [o[1][0], y-.25, o[1][1]], [o[1][0], y, o[1][1]], [o[0][0], y, o[0][1]], be); }); }
    const x = c[0], z = c[1] - 1, R = 1, cy = 8.1, hw = 1.75, H0 = .4, H1 = 11, N = 24, d = .55, k = R*1.35; for (const f of [1, -1]) for (let i = 0; i < N; i++) { const a0 = i/N*6.2832, a1 = (i+1)/N*6.2832, e = a => { const t = k/Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); return [x + Math.cos(a)*t, cy + Math.sin(a)*t, z + d*f]; }, q = [[x + Math.cos(a0)*R, cy + Math.sin(a0)*R, z + d*f], e(a0), e(a1), [x + Math.cos(a1)*R, cy + Math.sin(a1)*R, z + d*f]]; g.quad(...(f > 0 ? q : q.reverse()), be); if (f > 0) { const I = (a, o) => [x + Math.cos(a)*R, cy + Math.sin(a)*R, z + o]; g.quad(I(a1, d), I(a0, d), I(a0, -d), I(a1, -d), be); g.quad(I(a0, d), I(a1, d), I(a1, -d), I(a0, -d), be); } }
    g.box(x, (H0+cy-k)/2, z, hw, (cy-k-H0)/2, d, be); g.box(x, (cy+k+H1)/2, z, hw, (H1-cy-k)/2, d, be); for (const s of [-1, 1]) { g.box(x + s*(hw+k)/2, cy, z, (hw-k)/2, k, d, be); g.box(x + s*4, 1.75, z+1.7, 1.9, 1.4, .3, be, .97, s*.24); g.box(x + s*3.95, 1.8, z+2, 1.5, .95, .06, rgb(0xb7a98c), .97, s*.24); } g.box(x, 1.55, z+1.9, 1.9, 1.2, 1.1, och); g.box(x+.5, 3, z+1.4, .7, .5, .5, och);
    for (const [ox, oz, sc, arm] of [[-.62, 1.7, 1, 1], [.35, 2.2, 1.02, 0]]) { const X = x+ox, Z = z+oz, Y = 2.75, T = (p, rr) => g.tube(p.map(q => V(X+q[0]*sc, Y+q[1]*sc, Z+q[2]*sc)), rr, 8, och, true); T([[-.2,0,.1],[-.22,.8,.12],[-.14,1.6,0]], [.2,.22,.28]); T([[.55,0,-.25],[.35,.85,.1],[.1,1.6,0]], [.2,.24,.28]); T([[0,1.5,0],[0,2.1,.03],[0,2.7,0],[0,2.95,0]], [.34,.36,.46,.16]); g.ball(X, Y+3.25*sc, Z+.03, .24, .3, .26, och, 10, 8); if (arm) T([[.4,2.7,0],[.72,3.2,.05],[.62,3.95,.1]], [.15,.12,.1]); else T([[.42,2.7,0],[.62,2.2,.2],[.2,1.95,.5]], [.15,.12,.1]); T([[-.42,2.7,0],[-.62,2.15,.2],[-.2,1.9,.5]], [.15,.12,.1]); T([[-1,1.6,.45],[0,1.95,.52],[.75,2.35,.5]], [.06,.075,.045]); } }
  const r = rng(88);
  const me = new THREE.Mesh(g.build(), campus(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92 }), { grime: .35 })); me.castShadow = me.receiveShadow = true; scene.add(me);
  // Distant tree line so that the edge of the mapped area does not end in an empty plain
  const c = document.createElement('canvas'); c.width = 2048; c.height = 128; const q = c.getContext('2d'); for (let l = 0; l < 3; l++) for (let i = 0; i < 260; i++) { const x = r()*2048, h = 26 + r()*r()*62 - l*9, w = 14 + r()*30; q.fillStyle = `hsl(${88 + r()*24},${20 + r()*12}%,${20 + (2-l)*5 + r()*7}%)`; for (const o of [-2048, 0, 2048]) { q.beginPath(); q.ellipse(x+o, 128 - h*.55, w, h*.55, 0, 0, 7); q.fill(); q.fillRect(x+o-w, 128-h*.5, w*2, h*.5); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.x = 24; const rm = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 26, 128, 1, true), new THREE.MeshLambertMaterial({ map: t, alphaTest: .4, side: THREE.BackSide })); rm.scale.set(1950, 1, 1500); rm.position.set(640, 12, -380); rm.frustumCulled = false; rm.geometry.attributes.normal.array.forEach((_, i, a) => { a[i] = i%3 === 1 ? 1 : 0; }); scene.add(rm); P.rim = rm;
}
