// Landmarks outside Paris Road, placed at their mapped positions.
import * as THREE from 'three';
import { Geo, rgb, rng, inPoly, Line } from '../util.js';
import { Kit, V, railway, station, stall, goals, near, col } from './campus.js';
import { marks } from './marks.js';
import { openHall, west } from './west.js';
import { frontage } from './front.js';
import { art } from './art.js';
import { roadside } from './roadside.js';
import { flat } from './ground.js';
import { porches } from './porches.js';
import { avenue, fields } from './fields.js';
import { campus } from './light.js';
export async function extras(scene, P, tick) {
  { // Golden Jubilee Tower: the reports only say "beside the main gate", so it takes the first free lawn to its east
    const g = P.gates.find(q => q.id === '2150852359'); P.tower = [330, 150]; if (g) out: for (let d = 24; d < 90; d += 3) for (const dz of [-14, -20, -26, -8, -34]) { const x = g.pos[0] + d, z = g.pos[1] + dz; if (P.free(x, z, 8.5) && !P.trees.some(t => Math.hypot(t.x-x, t.z-z) < 8)) { P.tower = [x, z]; break out; } } console.info('tower', P.tower.map(Math.round).join()); }
  porches(scene, P); await tick();
  const rail = railway(scene, P); if (rail) station(scene, P, rail);
  for (const [i, [e, n, name]] of [[513, 94, 'রুস্তম টি স্টল'], [287, 360, 'আয়নাল টি স্টোর'], [287, 329, 'রাজু টি স্টল'], [-171, -347, 'ইদু স্টল'], [282, 346, ''], [180, 324, 'কালাম ফুড কর্নার']].entries()) { let x = e, z = -n, q = near(P, x, z); for (let k = 0; k < 160 && (!P.free(x, z, 3.2) || P.trees.some(t => Math.hypot(t.x-x, t.z-z) < 2.8)); k++) { const a = k*2.4, R = 1.1*Math.sqrt(k+1); x = e + Math.cos(a)*R; z = -n + Math.sin(a)*R; } stall(scene, P, x, z, name, i+1); P.stalls = [...(P.stalls || []), [x, z]]; }
  const long = (id, len) => { const f = P.green.find(q => q.id === id); if (!f) return null; let b = [0, 1, 0], c = f.poly.reduce((a, p) => [a[0]+p[0]/f.poly.length, a[1]+p[1]/f.poly.length], [0, 0]); f.poly.forEach((p, i) => { const q = f.poly[(i+1)%f.poly.length], l = Math.hypot(q[0]-p[0], q[1]-p[1]); if (l > b[2]) b = [(q[0]-p[0])/l, (q[1]-p[1])/l, l]; }); return [...c, b[0], b[1], Math.min(len, b[2]*.8)]; };
  goals(scene, [['1189558851', 80], ['204883372', 95], ['1195990215', 95]].map(q => long(...q)).filter(Boolean));
  await tick(); const up = marks(scene, P); await tick(); west(scene, P); await tick(); const fr = frontage(scene, P); await tick(); const ar = art(scene, P, rail); await tick(); await roadside(scene, P); avenue(P); await tick(); const fi = fields(scene, P); openHall(P); await tick(); return { rail, update(t, dt, p) { rail?.update(t); up?.(t, dt, p); fr?.(); ar(t, dt); fi(t, p); P.railpos ||= () => rail?.pos; } };
}
