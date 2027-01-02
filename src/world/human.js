// Skinned people. Bodies, skin, hair and ready-made clothes come from MakeHuman (assets CC0); the kameez, panjabi, hijab and orna are made for this tour. Nobody here is a real person.
import * as THREE from 'three';
import { campus } from './light.js';
import binUrl from '../people/people.bin?url';
const TEX = import.meta.glob('../people/*.webp', { eager: true, query: '?url', import: 'default' });
const NB = 17, COLS = NB*3 + 5, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const PAR = [-1, 0, 1, 2, 3, 2, 2, 5, 6, 7, 8, 0, 0, 11, 12, 13, 14]; // pelvis spine chest neck head · arms R L · fore · hands · thighs · calves · feet
let shared = null;
/** a little light of its own, so that a face against the sun is not black; follows the daylight */
export const FILL = { value: .1 };
/** Loads the figures once; every crowd then shares geometry and pictures. */
export function people(renderer) {
  return shared ||= (async () => {
    const raw = binUrl.startsWith('data:') ? new Blob([Uint8Array.from(atob(binUrl.slice(binUrl.indexOf(',') + 1)), c => c.charCodeAt(0))]).stream() : (await fetch(binUrl)).body, gz = raw.pipeThrough(new DecompressionStream('gzip')), b = await new Response(gz).arrayBuffer(), n = new DataView(b).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = n + 4, kinds = {};
    const pics = await Promise.all(head.map(async h => { const u = TEX[`../people/${h.n}.webp`], im = new Image(); im.src = u; await im.decode(); const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t; }));
    for (const [i, h] of head.entries()) {
      const at = (T, k, c, s, norm) => new THREE.BufferAttribute(new T(b, o + h[k], h.v*s), s, norm), g = { position: at(Uint16Array, 'p', 0, 4, true), normal: at(Int8Array, 'nn', 0, 4, true), uv: at(Uint16Array, 'u', 0, 2, true), bi: at(Uint8Array, 'b', 0, 4, false), bw: at(Uint8Array, 'w', 0, 4, true) };
      const J = h.j.map(q => V3(...q)), D = V3(0, -1, 0), q = (a, c) => new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(J[c].clone().sub(J[a]).normalize(), D))).transpose().elements; // rows
      const I = [1,0,0,0,1,0,0,0,1], A = Array(NB).fill(I); for (const s of [0, 1]) { A[5+s] = q(5+s, 7+s); A[7+s] = A[9+s] = q(7+s, 9+s); A[11+s] = q(11+s, 13+s); A[13+s] = q(13+s, 15+s); }
      const hip = J[11].clone().add(J[12]).multiplyScalar(.5), len = (a, c) => J[a].distanceTo(J[c]);
      kinds[h.n] = { g, lod: h.i.map(([a, c]) => new THREE.BufferAttribute(new Uint16Array(b, o + a, c), 1)), lo: V3(...h.lo), size: V3(...h.hi).sub(V3(...h.lo)), J: J.map(p => [p.x, p.y, p.z]), A, hip: [hip.x, hip.y, hip.z], L: { ua: [len(5,7), len(6,8)], fa: [len(7,9), len(8,10)], th: [len(11,13), len(12,14)], ca: [len(13,15), len(14,16)] }, top: h.top, tuck: h.n[0] === 'f' || h.n === 'm4' ? .04 : 0, tex: pics[i] };
      if (renderer) { renderer.initTexture(pics[i]); await new Promise(r => setTimeout(r, 30)); }
    }
    return kinds;
  })();
}
// 3×4 matrices as flat arrays, row by row
const mul = (a, b) => { const r = new Array(12); for (let i = 0; i < 12; i += 4) { const x = a[i], y = a[i+1], z = a[i+2]; r[i] = x*b[0] + y*b[4] + z*b[8]; r[i+1] = x*b[1] + y*b[5] + z*b[9]; r[i+2] = x*b[2] + y*b[6] + z*b[10]; r[i+3] = x*b[3] + y*b[7] + z*b[11] + a[i+3]; } return r; };
/** translate (x,y,z), then turn: about x (outermost), y, then z (bending forward and back) */
const jt = (p, x, y, z, rz = 0, rx = 0, ry = 0) => { const c = Math.cos(rz), s = Math.sin(rz), C = Math.cos(rx), S = Math.sin(rx), k = Math.cos(ry), l = Math.sin(ry); return mul(p, [k*c, -k*s, l, x, C*s + S*l*c, C*c - S*l*s, -S*k, y, S*s - C*l*c, S*c + C*l*s, C*k, z]); };
const col = new THREE.Color();
const VERT = `uniform highp sampler2D uB; uniform vec3 uLo, uSz; uniform float uTuck; attribute float row; attribute vec4 bi, bw; varying vec3 vTint;
mat4 hBone(float b){ int r=int(row+.5), c=int(b+.5)*3; return transpose(mat4(texelFetch(uB,ivec2(c,r),0),texelFetch(uB,ivec2(c+1,r),0),texelFetch(uB,ivec2(c+2,r),0),vec4(0.,0.,0.,1.))); }
mat4 hSkin(){ mat4 m=hBone(bi.x)*bw.x; if(bw.y>.003) m+=hBone(bi.y)*bw.y; if(bw.z>.003) m+=hBone(bi.z)*bw.z; if(bw.w>.003) m+=hBone(bi.w)*bw.w; return m; }
vec3 hTint(float p){ int k=p<.5?0:p<1.5?1:p<2.5?2:p<4.5?3:p<5.5?4:-1; return k<0?vec3(1.):texelFetch(uB,ivec2(${NB*3}+k,int(row+.5)),0).rgb; }`;
function skinned(mat, K, tex) {
  const ob = mat.onBeforeCompile, key = mat.customProgramCacheKey?.bind(mat); mat.onBeforeCompile = (sh, r) => { ob?.call(mat, sh, r); sh.uniforms.uB = tex; sh.uniforms.uFill = FILL; sh.uniforms.uTuck = { value: K.tuck }; sh.uniforms.uLo = { value: K.lo }; sh.uniforms.uSz = { value: K.size }; sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${VERT}`).replace('#include <beginnormal_vertex>', 'mat4 hM=hSkin(); vec3 objectNormal=normalize(mat3(hM)*normal);').replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef H_DEPTH\n mat4 hM=hSkin();\n#endif\n vec3 hP=uLo+position*uSz; if(uTuck>0.&&part0>1.5&&part0<2.5) hP-=normal*uTuck*smoothstep(.36,.5,hP.y)*(1.-smoothstep(.86,.93,hP.y)); /* trousers stay under the kameez when sitting */ transformed=(hM*vec4(hP,1.)).xyz; vTint=hTint(part0);`).replace('void main() {', 'attribute float part;\nvoid main() { float part0=part;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTint;').replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb*=vTint;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*uFill;').replace('varying vec3 vTint;', 'varying vec3 vTint; uniform float uFill;'); };
  mat.customProgramCacheKey = () => 'human' + (key?.() || '') + mat.type; return mat;
}
export class Humans {
  constructor(scene, kinds, room, cap = room ? 100 : 300) {
    this.kinds = kinds; this.cap = cap; this.data = new Float32Array(COLS*cap*4); this.tex = new THREE.DataTexture(this.data, COLS, cap, THREE.RGBAFormat, THREE.FloatType); this.tex.needsUpdate = true; this.u = { value: this.tex }; this.n = 0; this.sets = {};
    for (const [n, K] of Object.entries(kinds)) { const o = { map: K.tex, side: THREE.DoubleSide, alphaTest: .32, alphaToCoverage: true }, mat = skinned(room ? new THREE.MeshLambertMaterial(o) : campus(new THREE.MeshStandardMaterial({ ...o, roughness: .74, envMapIntensity: .8 }), { n: 1 }), K, this.u), dep = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); dep.defines = { H_DEPTH: 1 }; skinned(dep, K, this.u);
      this.sets[n] = K.lod.map(ix => { const g = new THREE.InstancedBufferGeometry(); for (const k in K.g) g.setAttribute(k, K.g[k]); g.setAttribute('part', K.part ||= partOf(K.g.position)); g.setIndex(ix); const row = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1).setUsage(THREE.DynamicDrawUsage); g.setAttribute('row', row); g.instanceCount = 0; const me = new THREE.Mesh(g, mat); me.customDepthMaterial = dep; me.frustumCulled = false; me.castShadow = !room; me.receiveShadow = !room; me.visible = false; scene.add(me); return { me, g, row, n: 0 }; }); }
  }
  /** which body wears what this person wears */
  static kind(a) { if (a.hm) return a.hm; const n = (a.top*7 + (a.bot||0)*3 + Math.round((a.h||1)*1e4)*13 + (a.skin||0))%997; return a.hm = a.f ? (a.hijab ? ['f1', 'f3', 'f5'][n%3] : ['f2', 'f4'][n%2]) : a.long ? 'm4' : a.racket || a.bat ? ['m1', 'm3'][n%2] : ['m1', 'm2', 'm3', 'm5', 'm1', 'm2', 'm3', 'm5', 'm4'][n%9]; }
  begin() { this.n = 0; for (const k in this.sets) for (const s of this.sets[k]) s.n = 0; }
  end() { for (const k in this.sets) for (const s of this.sets[k]) { s.g.instanceCount = s.n; s.me.visible = s.n > 0; if (s.n) { s.row.clearUpdateRanges(); s.row.addUpdateRange(0, s.n); s.row.needsUpdate = true; } } if (this.n) this.tex.needsUpdate = true; }
  /** root: matrix at the hips (scale included); j: joint angles of the tour's figures. Returns the frames that things are hung on. */
  add(root, a, j, d) {
    j = { ...j, hip: [j.hip[1], j.hip[0]], knee: [j.knee[1], j.knee[0]], arm: [j.arm[1], j.arm[0]], elb: [j.elb[1], j.elb[0]] }; // the tour counts left, right; the bones right, left
    if (this.n >= this.cap) return null; const kn = Humans.kind(a), K = this.kinds[kn], e = root.elements, R = [e[0], e[4], e[8], e[12], e[1], e[5], e[9], e[13], e[2], e[6], e[10], e[14]], J = K.J, h = K.hip, lean = j.lean || 0, sit = j.sit ? 1 : 0, tw = sit ? 0 : (j.hip[1]-j.hip[0])*.13, F = this.F ||= Array(NB), off = (c, p) => [J[c][0]-J[p][0], J[c][1]-J[p][1], J[c][2]-J[p][2]];
    F[0] = jt(R, 0, 0, 0, lean*.4 + sit*.06, 0, -tw*.5); let o = [J[1][0]-h[0], J[1][1]-h[1], J[1][2]-h[2]]; F[1] = jt(F[0], ...o, lean*.25 - sit*.05, 0, tw*.5); F[2] = jt(F[1], ...off(2, 1), lean*.35 - sit*.02, 0, tw); F[3] = jt(F[2], ...off(3, 2), -lean*.3, 0, -tw*.4); F[4] = jt(F[3], ...off(4, 3), -lean*.5 + (j.nod || 0), 0, (j.look || 0) - tw*.3);
    for (const s of [0, 1]) { const q = s ? -1 : 1, up = j.arm[s]; F[5+s] = jt(F[2], ...off(5+s, 2), up, -q*((j.out ?? .1) + .07)); F[7+s] = jt(F[5+s], 0, -K.L.ua[s], 0, j.elb[s], 0, q*Math.min(1, Math.max(0, j.elb[s]))*(j.in ?? (sit ? .6 : .22))); F[9+s] = jt(F[7+s], 0, -K.L.fa[s], 0, .08); const t = [J[11+s][0]-h[0], J[11+s][1]-h[1], J[11+s][2]-h[2]], spread = a.f ? .015 : .02 + sit*.09; F[11+s] = jt(R, ...t, j.hip[s], -q*spread); F[13+s] = jt(F[11+s], 0, -K.L.th[s], 0, j.knee[s], q*spread*.8); const tot = j.hip[s] + j.knee[s]; F[15+s] = jt(F[13+s], 0, -K.L.ca[s], 0, Math.max(-.5, Math.min(.42, -tot*.8))); }
    const r = this.n++, D = this.data; let p = r*COLS*4; const w = (m, A, c) => { for (let i = 0; i < 3; i++) { const x = m[i*4], y = m[i*4+1], z = m[i*4+2], X = x*A[0] + y*A[3] + z*A[6], Y = x*A[1] + y*A[4] + z*A[7], Z = x*A[2] + y*A[5] + z*A[8]; D[p++] = X; D[p++] = Y; D[p++] = Z; D[p++] = m[i*4+3] - X*c[0] - Y*c[1] - Z*c[2]; } };
    for (let b = 0; b < NB; b++) w(F[b], K.A[b], b ? J[b] : h);
    const C = a.hc ||= this.tint(a, kn); for (let i = 0; i < 15; i += 3) { D[p++] = C[i]; D[p++] = C[i+1]; D[p++] = C[i+2]; D[p++] = 1; }
    const set = this.sets[kn][d < 6.5 ? 0 : d < 22 ? 1 : 2]; set.row.array[set.n++] = r; return { F, K };
  }
  tint(a, kn) { const out = [], rgb = (h, k = 1) => { col.set(h); out.push(col.r*k, col.g*k, col.b*k); }, n = (a.top + Math.round(a.h*1e4))%5; { const k = { 0x8d5a3c: 1.15, 0xa36c48: 1.3, 0x77482e: 1, 0xb27c56: 1.45 }[a.skin] || 1; out.push(k, k, k); } rgb(a.top, 1.25); if (kn[0] === 'm' && kn !== 'm4') { const k = [1, .55, .8, .35, .68][n]; out.push(k*(n === 2 ? 1.1 : 1), k, k*(n === 2 ? .82 : 1)); } else rgb(kn === 'm4' ? 0xefebe0 : a.bot, 1.2); if (a.hijab) rgb(a.hijab, 1.2); else { const k = a.hair && a.hair !== 0x17120f ? 4.5 : .85 + n*.1; out.push(k, k, k); } rgb(a.shoe || 0x3a2a20, 1); return out; }
}
const partOf = p => { const n = p.count, o = new Float32Array(n), s = p.array; for (let i = 0; i < n; i++) o[i] = s[i*4+3]; return new THREE.BufferAttribute(o, 1); };
