// Sitting down at a stall: what can be ordered, the glass or plate in the hand, and a few lines for old times' sake.
import * as THREE from 'three';
export const MENU = {
  tea: { ask: ['মামা, কী চা দেব?', 'What will it be, mama?'], items: [['দুধ চা', 'Milk tea', 0xb9804f], ['লাল চা', 'Black tea', 0x9a3410], ['লেবু চা', 'Lemon tea', 0xc4661a]] },
  silsila: { ask: ['সিলসিলায় স্বাগতম। কী খাবেন?', 'Welcome to Silsila. What would you like?'], items: [['গরম মিষ্টি', 'Hot sweets', 0x8a3f16, 'ball'], ['পেঁয়াজু', 'Onion fritters', 0xa8651f, 'lump'], ['দুধ চা', 'Milk tea', 0xb9804f]] },
  pitha: { ask: ['গরম গরম পিঠা! কোনটা দেব?', 'Hot pitha! Which one?'], items: [['ভাপা পিঠা', 'Bhapa pitha', 0xf1e7d2, 'cake'], ['চিতই পিঠা', 'Chitoi pitha', 0xe9dcc0, 'cake'], ['পাটিসাপটা', 'Patishapta', 0xd9a55c, 'roll'], ['দুধ চা', 'Milk tea', 0xb9804f]] },
};
export const LINES = [
  ['ক্লাস শেষে এই বেঞ্চেই কত গল্প শুরু হয়েছিল।', 'So many stories began on a bench like this after class.'], ['এক কাপ চা, চারজনের আড্ডা।', 'One cup of tea, and four friends around it.'], ['“কাল পরীক্ষা, আজ আর এক কাপ।”', '“Exam tomorrow. One more cup today.”'],
  ['কে কোথায় ছড়িয়ে গেছে, চায়ের গন্ধটা একই আছে।', 'Everyone has scattered, but the smell of the tea is the same.'], ['বাকির খাতায় নামটা কি এখনো আছে?', 'Is your name still in the stall’s credit book?'], ['মতিহারের সবুজে বিকেলটা একটু ধীরে নামে।', 'Evenings fall a little slower on the green of Motihar.'],
];
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .6, ...o });
export function serve(item) {
  const g = new THREE.Group(), food = item[3]; g.userData.bits = []; const add = (geo, mat, x = 0, y = 0, z = 0, to = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); to.add(m); return m; };
  if (!food) { add(new THREE.CylinderGeometry(.034, .027, .085, 18, 1, true), std(0xffffff, { transparent: true, opacity: .32, roughness: .08, side: THREE.DoubleSide, depthWrite: false })); add(new THREE.CylinderGeometry(.027, .027, .008, 18), std(0xdfe8ea, { transparent: true, opacity: .6 }), 0, -.04); const l = add(new THREE.CylinderGeometry(.031, .0255, .066, 18), std(item[2], { roughness: .35 }), 0, -.004); l.geometry.translate(0, .033, 0); l.position.y = -.036; g.userData.liquid = l; }
  else { add(new THREE.CylinderGeometry(.098, .07, .014, 26), std(0xf3f1ea, { roughness: .3 })); for (let i = 0; i < 4; i++) { const a = i*1.57 + .5, m = std(item[2]), x = Math.cos(a)*.045, z = Math.sin(a)*.045, b = food === 'roll' ? add(new THREE.CapsuleGeometry(.016, .062, 4, 10), m, 0, .024 + (i > 2 ? .025 : 0), (i%3 - 1)*.036) : food === 'cake' ? add(new THREE.SphereGeometry(.036, 14, 8), m, x, .022, z) : add(new THREE.IcosahedronGeometry(.027, food === 'ball' ? 2 : 0), m, x, .03, z); if (food === 'roll') b.rotation.z = Math.PI/2; if (food === 'cake') b.scale.y = .5; if (item[0][0] === 'ভ') { const t = add(new THREE.SphereGeometry(.014, 8, 6), std(0x8a4a1c), 0, .026, 0, b); t.scale.y = .5; } g.userData.bits.push(b); } }
  const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), gr = q.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = gr; q.fillRect(0, 0, 64, 64); const tx = new THREE.CanvasTexture(c); g.userData.steam = Array.from({ length: 5 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, opacity: 0 })); g.add(s); return s; });
  g.traverse(o => { o.frustumCulled = false; }); return g;
}
/** left: share still in the glass or on the plate. */
export function animate(g, t, left) { const u = g.userData; if (u.liquid) { u.liquid.scale.y = Math.max(.04, left); u.liquid.visible = left > .02; } u.bits.forEach((b, i) => { b.visible = i < Math.ceil(left*u.bits.length - .01); }); u.steam.forEach((s, i) => { const f = (t*.33 + i/5)%1; s.position.set(Math.sin(t*1.3 + i*2)*.012, .05 + f*.16, Math.cos(t + i)*.01); const k = .03 + f*.05; s.scale.set(k, k, k); s.material.opacity = Math.sin(f*Math.PI)*.3*Math.min(1, left*2); }); }
