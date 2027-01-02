// The group selfie. All people are invented.
import * as THREE from 'three';
import { Geo, rgb, rng, Line, lerp, clamp } from './util.js';
import { campus, U } from './world/light.js';
import { person } from './bus.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), M4 = () => new THREE.Matrix4(), turn = a => Math.atan2(Math.sin(a), Math.cos(a));
const SK = [0x8d5a3c, 0xa36c48, 0x77482e, 0xb27c56], SH = [0xe9e6dc, 0x3f6b8f, 0x7a2f35, 0x57734a, 0xc9a24a, 0x2e3440, 0xa8bfd0, 0xd87f55], KA = [0xc2456b, 0x2f8277, 0xe0a030, 0x6a4c93, 0xd9694a, 0x3c74a6, 0x8fae5a], PA = [0x2b2f38, 0x4a4033, 0x39465a, 0x6b6250];
const SIT = { sit: 1, lean: .05, hip: [1.5, 1.5], knee: [-1.45, -1.4], arm: [.55, .5], elb: [.7, .8] }, STAND = { lean: -.02, hip: [.03, -.03], knee: [-.03, -.03], arm: [.1, .1], elb: [.2, .2] };

// ---------- selfie ----------
const PO = (arm, elb, out, more) => ({ lean: -.03, hip: [.04, -.04], knee: [-.04, -.04], arm, elb, out, ...more });
export const POSES = [
  [['হাই!', 'Hi!'], t => [PO([.15, 1.5], [.3, .1], .22), PO([.05, .35], [.2, 2.35 + Math.sin(t*6)*.12], .2, { in: -.4 }), PO([.35, .05], [2.35 + Math.sin(t*6 + 1)*.12, .25], .2, { in: -.4 }), PO([.1, .4], [.25, 2.4 + Math.sin(t*6 + 2)*.12], .2, { in: -.4 })]],
  [['হাত তুলে', 'Hands up'], t => [PO([.2, 1.5], [.3, .1], .22), PO([2.75 + Math.sin(t*5)*.1, 2.8], [.25, .25], .35), PO([2.8, 2.7 + Math.sin(t*5 + 1)*.1], [.2, .3], .35), PO([2.7, 2.85 + Math.sin(t*5 + 2)*.1], [.3, .2], .35)]],
  [['লাফ', 'Jump'], t => { const u = Math.abs(Math.sin(t*2.6)), k = { y: u*.34, hip: [.25 + u*.5, -.1 - u*.2], knee: [-.3 - u*1.1, -.3 - u*1.1] }; return [PO([.3, 1.5], [.3, .1], .22), PO([2.5, 2.6], [.3, .3], .45, k), PO([2.6, 2.4], [.2, .4], .45, k), PO([2.4, 2.6], [.3, .2], .45, k)]; }],
  [['গম্ভীর ভাব', 'Serious'], t => [PO([.1, 1.5], [.2, .1], .2), PO([.75, .8], [1.9, 1.75], -.12), PO([.05, .05], [.15, .15], .12), PO([.8, .7], [1.8, 1.9], -.12)]],
];
const MATES = (() => { const r = rng(2019); return [{ ...person(r, false), top: 0x3c74a6, wear: 'checkH', bag: 0x3d3d3d, beard: true }, { ...person(r, true), top: 0xe0a030, hijab: 0x2f8277 }, { ...person(r, true), top: 0x6a4c93, hijab: 0 }].map((q, i) => ({ ...q, h: [1.03, .95, .94][i] })); })();
/** Everybody in the picture, standing before the camera at (x, z) that looks along yaw. */
export function group(x, y, z, yaw, t, pose, friends, fig, tall) { const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw), J = POSES[pose][1](t), d = tall ? 1.55 : 1.25, put = (look, f, s, j, a = 0) => ({ look, x: x + fx*f + rx*s, y: y + (j.y || 0), z: z + fz*f + rz*s, yaw: Math.atan2(fz*f + rz*s, -fx*f - rx*s) + a*.3, j: { look: 0, ...j } }), o = [put(fig, d, tall ? .16 : .3, J[0], .05)]; if (friends) o.push(put(MATES[0], d+.62, tall ? -.3 : -.42, J[1], -.1), put(MATES[1], d+.75, tall ? .42 : .92, J[2], .18), put(MATES[2], d+.95, tall ? -.72 : -1.15, J[3], -.25)); return o; }
/** The finished picture: the view with a white frame, place, date and credit. */
export function develop(src, place, date, who, lang) {
  const k = Math.min(1, 2000/Math.max(src.width, src.height)), w = Math.round(src.width*k), h = Math.round(src.height*k), m = Math.round(Math.min(w, h)*.028), b = Math.round(Math.max(h*.13, 92*Math.min(w, h)/800 + 40)), c = document.createElement('canvas'); c.width = w + m*2; c.height = h + m + b; const g = c.getContext('2d'); g.fillStyle = '#fbf8ef'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(src, m, m, w, h);
  const fit = (t, size, max, wt) => { let s = size; do { g.font = `${wt} ${s}px "Hind Siliguri"`; s *= .95; } while (g.measureText(t).width > max); }; g.textBaseline = 'middle'; g.fillStyle = '#14402f'; const y = m + h; fit(place, b*.36, w*.62, 700); g.textAlign = 'left'; g.fillText(place, m + m*.5, y + b*.36); g.fillStyle = '#5a655f'; fit(date, b*.2, w*.32, 600); g.textAlign = 'right'; g.fillText(date, c.width - m*1.5, y + b*.36); const a = [who, lang === 'bn' ? 'রাবি 3D ক্যাম্পাস ট্যুর (অনানুষ্ঠানিক)' : 'RU 3D campus tour (unofficial)', 'ruvtour.vercel.app', '© Alomgir Hossain'].filter(Boolean).join('  ·  '); fit(a, b*.19, w - m, 600); g.textAlign = 'left'; g.fillText(a, m + m*.5, y + b*.75); return c;
}
