// All textures are painted here at start-up: nothing is downloaded, nothing is copied from photos.
import * as THREE from 'three';
import { rng } from '../util.js';
const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
function tex(c, srgb = true, rep = true) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
function wrapDraw(w, h, x, y, r, fn) { for (const ox of [0, -w, w]) for (const oy of [0, -h, h]) if (x + ox > -r && x + ox < w + r && y + oy > -r && y + oy < h + r) fn(x + ox, y + oy); }

export function dapple() {
  const S = 512, [c, g] = canvas(S), r = rng(5); g.fillStyle = '#808080'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 2600; i++) { const x = r()*S, y = r()*S, a = 5 + r()*r()*34, light = r() > .5, al = .16 + r()*.3, rot = r()*6; wrapDraw(S, S, x, y, a, (px, py) => { g.save(); g.translate(px, py); g.rotate(rot); g.scale(1, .55 + .45*((i*7)%10)/10); g.fillStyle = `rgba(${light ? '255,255,255' : '0,0,0'},${al})`; g.beginPath(); g.arc(0, 0, a, 0, 7); g.fill(); g.restore(); }); }
  // equalise the histogram so that threshold = fraction in shade
  const im = g.getImageData(0, 0, S, S), d = im.data, h = new Float64Array(256); for (let i = 0; i < d.length; i += 4) h[d[i]]++;
  let s = 0; const map = h.map(v => (s += v) / (S*S) * 255); for (let i = 0; i < d.length; i += 4) d[i] = d[i+1] = d[i+2] = map[d[i]]; g.putImageData(im, 0, 0);
  return tex(c, false);
}
/** Grit and small stones, laid over the ground close to the visitor so that it stays sharp right down to the feet. */
export function grain() {
  const S = 256, [c, g] = canvas(S), r = rng(9); g.fillStyle = '#808080'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 9000; i++) { const v = 60 + r()*140|0; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.fillRect(r()*S, r()*S, 1 + r()*1.5, 1 + r()*1.5); }
  for (let i = 0; i < 520; i++) { const x = r()*S, y = r()*S, a = 1 + r()*r()*4.5, v = 110 + r()*125|0; wrapDraw(S, S, x, y, a*2, (px, py) => { g.fillStyle = 'rgba(30,30,30,.45)'; g.beginPath(); g.ellipse(px + a*.35, py + a*.4, a, a*.75, i, 0, 7); g.fill(); g.fillStyle = `rgba(${v},${v},${v},.8)`; g.beginPath(); g.ellipse(px, py, a, a*.72, i, 0, 7); g.fill(); }); }
  return tex(c, false);
}
export function grass() {
  const S = 1024, [c, g] = canvas(S), r = rng(11); g.fillStyle = '#5b6636'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 500; i++) { const x = r()*S, y = r()*S, a = 20 + r()*70, col = ['88,98,50','70,82,40','116,110,64','108,92,62'][i%4]; wrapDraw(S, S, x, y, a, (px, py) => { const q = g.createRadialGradient(px, py, 0, px, py, a); q.addColorStop(0, `rgba(${col},.35)`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(px-a, py-a, a*2, a*2); }); }
  for (let i = 0; i < 42000; i++) { const x = r()*S, y = r()*S, a = r()*6.3, l = 4 + r()*11, h = 66 + r()*34; g.strokeStyle = `hsla(${h-4},${24+r()*22}%,${19+r()*28}%,.55)`; g.lineWidth = .7 + r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a)*l, y + Math.sin(a)*l); g.stroke(); }
  return tex(c);
}
/** One texture spans the full carriageway width (u) and 12 m of length (v). */
export function asphalt() {
  const W = 512, H = 1024, [c, g] = canvas(W, H), r = rng(21); g.fillStyle = '#65635f'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) { const x = r()*W, y = r()*H, a = 30 + r()*110, k = r() > .5 ? '120,117,110' : '70,69,68'; wrapDraw(W, H, x, y, a, (px, py) => { const q = g.createRadialGradient(px, py, 0, px, py, a); q.addColorStop(0, `rgba(${k},.28)`); q.addColorStop(1, `rgba(${k},0)`); g.fillStyle = q; g.fillRect(px-a, py-a, 2*a, 2*a); }); }
  for (const u of [.27, .73]) { const q = g.createLinearGradient((u-.12)*W, 0, (u+.12)*W, 0); q.addColorStop(0, 'rgba(140,137,130,0)'); q.addColorStop(.5, 'rgba(140,137,130,.24)'); q.addColorStop(1, 'rgba(140,137,130,0)'); g.fillStyle = q; g.fillRect((u-.12)*W, 0, .24*W, H); }
  for (let i = 0; i < 60000; i++) { const v = 60 + r()*110; g.fillStyle = `rgba(${v},${v-2},${v-7},${.2+r()*.4})`; g.fillRect(r()*W, r()*H, 1 + r()*1.6, 1 + r()*1.6); }
  // two tar repairs and hairline cracks
  g.fillStyle = 'rgba(52,51,50,.26)'; g.beginPath(); g.moveTo(300, 240); g.lineTo(395, 232); g.lineTo(402, 330); g.lineTo(306, 338); g.fill(); 
  for (let k = 0; k < 9; k++) { let x = r()*W, y = r()*H, a = r() > .5 ? 1.57 : r()*6; g.strokeStyle = 'rgba(38,37,36,.6)'; g.lineWidth = 1 + r()*.8; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 22; i++) { a += (r()-.5)*.9; x += Math.cos(a)*9; y += Math.sin(a)*9; g.lineTo(x, y); } g.stroke(); }
  // dusty, ragged edges
  for (let i = 0; i < 2400; i++) { const e = Math.pow(r(), 2.6)*70, x = i%2 ? e : W-e, y = r()*H, a = 4 + r()*18; const col = ['120,108,88','104,93,76','132,119,98'][i%3]; wrapDraw(W, H, x, y, a, (px, py) => { const q = g.createRadialGradient(px, py, 0, px, py, a); q.addColorStop(0, `rgba(${col},.30)`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(px-a, py-a, 2*a, 2*a); }); }
  for (let i = 0; i < 900; i++) { const e = Math.pow(r(), 1.6)*W*.5, x = i%2 ? e : W-e, y = r()*H; g.save(); g.translate(x, y); g.rotate(r()*6); g.fillStyle = ['#a8893f','#7f5f30','#b89f5a','#6b6a34'][i%4]; g.globalAlpha = .75; g.fillRect(-2.4, -.8, 4.8, 1.7); g.restore(); }
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; for (const s of [0, 1]) { g.beginPath(); g.moveTo(s*W, 0); for (let y = 0; y <= H; y += 4) { const t = y/H*6.2832, e = W*(.028 + .012*Math.sin(t*3+s*2) + .009*Math.sin(t*11+s) + .006*Math.sin(t*29+s*3)); g.lineTo(s ? W-e : e, y); } g.lineTo(s*W, H); g.fill(); for (let i = 0; i < 420; i++) { const e = Math.pow(r(), 2)*W*.09; g.globalAlpha = .3 + r()*.6; g.beginPath(); g.arc(s ? W-e : e, r()*H, .8 + r()*4.5, 0, 7); g.fill(); } g.globalAlpha = 1; } g.globalCompositeOperation = 'source-over';
  return tex(c);
}
export function plain() { // smaller campus roads
  const S = 512, [c, g] = canvas(S), r = rng(31); g.fillStyle = '#77736b'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 40000; i++) { const v = 80 + r()*90; g.fillStyle = `rgba(${v},${v-4},${v-12},.4)`; g.fillRect(r()*S, r()*S, 1.6, 1.6); } return tex(c);
}
export function pavers() {
  const S = 512, [c, g] = canvas(S*2), r = rng(41); g.scale(2, 2); g.fillStyle = '#6f655a'; g.fillRect(0, 0, S, S);
  const w = 64, h = 32; for (let y = 0; y < S/h; y++) for (let x = -1; x < S/w; x++) { const k = r(), ox = (y%2)*32; const col = `hsl(${15+k*14},${22+r()*16}%,${41+r()*13}%)`; g.fillStyle = col; for (const o of [0, S]) g.fillRect(x*w+ox+1.5+o, y*h+1.5, w-3, h-3); }
  for (let i = 0; i < 22000; i++) { g.fillStyle = r() > .5 ? 'rgba(30,25,20,.16)' : 'rgba(220,205,180,.13)'; g.fillRect(r()*S, r()*S, 2, 2); } return tex(c);
}
export function bark() {
  const W = 512, H = 1024, [c, g] = canvas(W, H), r = rng(51); g.fillStyle = '#c2a87c'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) { const x = r()*W, y = r()*H, a = 16 + r()*66, k = ['222,208,172','168,150,116','206,192,160','150,142,112'][i%4]; wrapDraw(W, H, x, y, a, (px, py) => { const q = g.createRadialGradient(px, py, 0, px, py, a); q.addColorStop(0, `rgba(${k},.5)`); q.addColorStop(1, `rgba(${k},0)`); g.fillStyle = q; g.fillRect(px-a, py-a, 2*a, 2*a); }); }
  for (let i = 0; i < 620; i++) { const x = r()*W, y = r()*H, l = 10 + r()*70; g.strokeStyle = `rgba(92,82,64,${.12+r()*.28})`; g.lineWidth = .8 + r()*1.8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x+l/2, y+(r()-.5)*9, x+l, y+(r()-.5)*7); g.stroke(); }
  for (let i = 0; i < 420; i++) { const x = r()*W, y = r()*H, a = 2 + r()*r()*13; g.fillStyle = `rgba(${r() < .75 ? '232,228,212' : '96,90,68'},${.25+r()*.45})`; wrapDraw(W, H, x, y, a*2, (px, py) => { g.beginPath(); g.ellipse(px, py, a, a*(.5+((i*3)%7)/10), i, 0, 7); g.fill(); }); }
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(74,66,52,${r()*.35})`; g.fillRect(r()*W, r()*H, 1 + r()*3, 1); } return tex(c);
}
/** Feathery bipinnate sprays: 2x2 atlas. */
export function leaves(broad = false) {
  const S = 1024, [c, g] = canvas(S), r = rng(broad ? 71 : 61), Q = S/2; g.clearRect(0, 0, S, S);
  for (let q = 0; q < 4; q++) {
    g.save(); g.beginPath(); g.rect((q%2)*Q, (q>>1)*Q, Q, Q); g.clip(); g.translate((q%2+.5)*Q, ((q>>1)+.5)*Q);
    const sprays = broad ? 150 : 135;
    for (let i = 0; i < sprays; i++) {
      const a = r()*6.283, d = Math.sqrt(r())*Q*.40, x = Math.cos(a)*d, y = Math.sin(a)*d, L = broad ? 26 + r()*20 : 42 + r()*30, dir = a + (r()-.5)*2.2, li = (i/sprays);
      const hue = broad ? 86 + r()*18 : 77 + r()*20, sat = (broad ? 30 : 27) + r()*18, lum = (broad ? 13 : 17) + li*14 + r()*8;
      g.save(); g.translate(x, y); g.rotate(dir);
      if (broad) { g.fillStyle = `hsl(${hue},${sat}%,${lum}%)`; g.beginPath(); g.ellipse(L/2, 0, L/2, L*.15, 0, 0, 7); g.fill(); g.strokeStyle = `hsla(${hue},30%,${lum+14}%,.5)`; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(L, 0); g.stroke(); }
      else { g.strokeStyle = `hsl(${hue-20},30%,28%)`; g.lineWidth = 1.1; g.beginPath(); g.moveTo(0, 0); g.lineTo(L, 0); g.stroke();
        for (let k = 1; k < 9; k++) for (const s of [-1, 1]) { const px = L*k/9, pl = L*.38*Math.sin(Math.PI*(k+1.5)/11); g.save(); g.translate(px, 0); g.rotate(s*1.12); g.fillStyle = `hsl(${hue+r()*8},${sat}%,${lum+r()*7}%)`; g.beginPath(); g.ellipse(pl/2, 0, pl/2, 2.2, 0, 0, 7); g.fill(); g.restore(); } }
      g.restore();
    }
    g.restore();
  }
  // bleed colour into transparent texels so mip levels keep green edges
  const im = g.getImageData(0, 0, S, S), d = im.data; for (let i = 0; i < d.length; i += 4) if (d[i+3] < 8) { d[i] = broad ? 44 : 66; d[i+1] = broad ? 60 : 86; d[i+2] = broad ? 26 : 36; d[i+3] = 1; } g.putImageData(im, 0, 0);
  const t = tex(c, true, false); t.premultiplyAlpha = false; return t;
}
export function tuft() {
  const S = 256, [c, g] = canvas(S), r = rng(81);
  for (let i = 0; i < 70; i++) { const x = 30 + r()*196, h = 90 + r()*150, b = (r()-.5)*90; g.strokeStyle = `hsl(${68+r()*28},${34+r()*24}%,${24+r()*24}%)`; g.lineWidth = 3 + r()*4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, S); g.quadraticCurveTo(x+b*.2, S-h*.6, x+b, S-h); g.stroke(); }
  const im = g.getImageData(0, 0, S, S), d = im.data; for (let i = 0; i < d.length; i += 4) if (d[i+3] < 8) { d[i] = 88; d[i+1] = 102; d[i+2] = 44; d[i+3] = 1; } g.putImageData(im, 0, 0); return tex(c, true, false);
}
export function glow() { const [c, g] = canvas(128); const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(240,247,255,1)'); q.addColorStop(.12, 'rgba(190,215,255,.75)'); q.addColorStop(.4, 'rgba(120,160,255,.16)'); q.addColorStop(1, 'rgba(110,150,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return tex(c, true, false); }

export function fan() { const S = 512, [c, g] = canvas(S); g.translate(S/2, S*.92); for (let i = 0; i < 25; i++) { const a = (i/24-.5)*3.5; g.save(); g.rotate(a); g.fillStyle = `hsl(${84+(i%4)*5},34%,${23+(i%3)*6}%)`; g.beginPath(); g.moveTo(0, 0); g.lineTo(-13, -S*.38); g.lineTo(0, -S*(.56 + (i%2)*.03)); g.lineTo(13, -S*.38); g.fill(); g.restore(); } const im = g.getImageData(0, 0, S, S), d = im.data; for (let i = 0; i < d.length; i += 4) if (d[i+3] < 8) { d[i] = 56; d[i+1] = 72; d[i+2] = 34; d[i+3] = 1; } g.putImageData(im, 0, 0); return tex(c, true, false); }
/** Pale dust and sand along the carriageway: ragged on both sides, u across, v along (14 m). */
export function dust() {
  const W = 512, H = 1024, [c, g] = canvas(W, H), r = rng(91); 
  for (let y = 0; y < H; y += 3) { const f = (p, k) => Math.sin(y/H*6.283*k + p); for (const s of [0, 1]) { const e = W*(.075 + .035*f(1+s*2, 3) + .02*f(3+s, 7) + .012*f(5, 17)); g.fillStyle = 'rgb(134,120,98)'; if (s) g.fillRect(W/2, y, W/2-e, 4); else g.fillRect(e, y, W/2-e+1, 4); } }
  for (let i = 0; i < 9000; i++) { const x = r()*W, y = r()*H, a = 1 + r()*r()*9, e = Math.min(x, W-x)/W; g.globalCompositeOperation = e < .12 ? (r() < .55 ? 'destination-out' : 'source-over') : 'source-atop'; const v = r(); g.fillStyle = `rgba(${108+v*62},${97+v*56},${78+v*48},${.25+r()*.4})`; wrapDraw(W, H, x, y, a, (px, py) => { g.beginPath(); g.arc(px, py, a, 0, 7); g.fill(); }); }
  g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 1500; i++) { g.save(); g.translate(r()*W, r()*H); g.rotate(r()*6); g.fillStyle = ['#8f7440','#6f5a32','#a58f55'][i%3]; g.fillRect(-2, -.7, 4, 1.4); g.restore(); } return tex(c);
}
/** Footpath: red tiles, grey tactile band down the middle (as photographed), 1.45 m across u, 2.4 m along v. */
export function footpath(band) {
  const S = 512, [c, g] = canvas(S*2), r = rng(97), n = 8; g.scale(2, 2); g.fillStyle = '#8b7468'; g.fillRect(0, 0, S, S); for (let y = 0; y < n*1.6|0; y++) for (let x = 0; x < n; x++) { const q = S/n, h = S/(n*1.6|0), mid = band && (x === 3 || x === 4); g.fillStyle = mid ? `hsl(200,4%,${45+r()*7}%)` : `hsl(${9+r()*9},${22+r()*9}%,${46+r()*8}%)`; g.fillRect(x*q+1.5, y*h+1.5, q-3, h-3); g.strokeStyle = 'rgba(70,40,34,.28)'; g.lineWidth = 1.2; for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(x*q+4, y*h + h*k/5); g.lineTo(x*q+q-4, y*h + h*k/5); g.stroke(); } }
  for (let i = 0; i < 16000; i++) { g.fillStyle = r() > .5 ? 'rgba(60,46,36,.17)' : 'rgba(225,208,184,.15)'; g.fillRect(r()*S, r()*S, 2.4, 2.4); } return tex(c);
}
/** Pinnate palm frond: rachis along u, leaflets to both sides (left half of the canvas, lower half). */
export function frond() { const S = 512, [c, g] = canvas(S), r = rng(17); for (let i = 0; i < 74; i++) { const x = 6 + i*3.35, L = 100*Math.sin(Math.PI*Math.min(1, i/74*.85+.15)); for (const s of [-1, 1]) { g.strokeStyle = `hsl(${88+r()*12},36%,${20+r()*13}%)`; g.lineWidth = 3.1; g.beginPath(); g.moveTo(x, 384); g.lineTo(x + 26, 384 + s*(L + 8)); g.stroke(); } } g.strokeStyle = 'hsl(72,30%,42%)'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 384); g.lineTo(250, 384); g.stroke(); const im = g.getImageData(0, 0, S, S), d = im.data; for (let i = 0; i < d.length; i += 4) if (d[i+3] < 8) { d[i] = 50; d[i+1] = 68; d[i+2] = 32; d[i+3] = 1; } g.putImageData(im, 0, 0); return tex(c, true, false); }
