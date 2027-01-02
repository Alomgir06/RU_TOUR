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
  const r = rng(88);
  const me = new THREE.Mesh(g.build(), campus(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92 }), { grime: .35 })); me.castShadow = me.receiveShadow = true; scene.add(me);
  // Distant tree line so that the edge of the mapped area does not end in an empty plain
  const c = document.createElement('canvas'); c.width = 2048; c.height = 128; const q = c.getContext('2d'); for (let l = 0; l < 3; l++) for (let i = 0; i < 260; i++) { const x = r()*2048, h = 26 + r()*r()*62 - l*9, w = 14 + r()*30; q.fillStyle = `hsl(${88 + r()*24},${20 + r()*12}%,${20 + (2-l)*5 + r()*7}%)`; for (const o of [-2048, 0, 2048]) { q.beginPath(); q.ellipse(x+o, 128 - h*.55, w, h*.55, 0, 0, 7); q.fill(); q.fillRect(x+o-w, 128-h*.5, w*2, h*.5); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.x = 24; const rm = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 26, 128, 1, true), new THREE.MeshLambertMaterial({ map: t, alphaTest: .4, side: THREE.BackSide })); rm.scale.set(1950, 1, 1500); rm.position.set(640, 12, -380); rm.frustumCulled = false; rm.geometry.attributes.normal.array.forEach((_, i, a) => { a[i] = i%3 === 1 ? 1 : 0; }); scene.add(rm); P.rim = rm;
}
