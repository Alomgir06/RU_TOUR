import * as THREE from 'three';
import './style.css';
import data from './data/scene.json';
import tintURL from './data/ground.png?inline';
import { plan, Collider, D } from './layout.js';
import { U, CANOPY_Y } from './world/light.js';
import { dapple, grain } from './world/textures.js';
import { Forest } from './world/trees.js';
import { ground, falling } from './world/ground.js';
import { buildings, levelsOf } from './world/buildings.js';
import { props, board } from './world/props.js';
import { landmarks } from './world/landmarks.js';
import { extras } from './world/extras.js';
import { Crowd, AVATAR } from './world/people.js';
import { Play } from './world/play.js';
import { Sky } from './world/sky.js';
import { clamp, lerp, rng, lineDist, split } from './util.js';
import { places } from './places.js';
import { GROUPS } from './list.js';
import { ROUTES, openViews } from './tours.js';
import { S, ABOUT, digits } from './i18n.js';
import { KINDS as ROOMS, room, doors } from './world/rooms.js';
import { Nav, pointers, MAJOR, dist } from './nav.js';
import { Sound } from './sound.js';
import { MENU, LINES, serve, animate } from './tea.js';
import { live } from './live.js';
import { clear } from './world/marks.js';
import { Litter } from './world/roadside.js';
import { Patrol } from './world/evening.js';
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)], body = document.body;
const P = plan(data), L = P.line, scene = new THREE.Scene(); { const c = P.roads.find(q => q.id === '281987736'); if (c) { const q = c.pts.slice(0, -1), x = q.reduce((a, p) => a + p[0]/q.length, 0), z = q.reduce((a, p) => a + p[1]/q.length, 0); P.ring = { x, z, r: Math.hypot(q[0][0]-x, q[0][1]-z) - 3.9 }; } }
P.buildings.forEach(b => { b.top = levelsOf(b).n*3.3 + 1.4; }); let hit = new Collider(P.segs, P.circles); let PL = []; const osm = data.meta.source === 'openstreetmap';
let lang = 'bn'; try { lang = localStorage.getItem('lang') === 'en' ? 'en' : 'bn'; } catch {}
const touch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0 && innerWidth < 900; body.classList.toggle('touch', touch);

// ---------- language ----------
const sound = new Sound(); let nav = null, patrol = null, auto = null, sitting = null, face = null, arrows = {}, lookT = -9, clock = 0;
const st = { mode: 'first', time: 'morning', started: false, ready: false, paused: false };
function text() {
  const s = S[lang]; document.documentElement.lang = lang; document.title = s.title1 + ' ' + s.title2; $$('[data-t]').forEach(e => { e.textContent = s[e.dataset.t]; }); $$('.lang').forEach(e => { e.textContent = s.other; e.lang = lang === 'bn' ? 'en' : 'bn'; });
  $$('[data-mode]').forEach(e => { e.textContent = s[e.dataset.mode]; e.setAttribute('aria-pressed', e.dataset.mode === st.mode); }); $$('[data-time]').forEach(e => { e.textContent = s[e.dataset.time]; e.setAttribute('aria-pressed', e.dataset.time === st.time); });
  goText(); figure(); play && showCats(); $('#pic').textContent = s['pic_' + pic]; $('#pause').textContent = st.paused ? s.resume : s.pause; $('#aboutBody').innerHTML = ABOUT[lang](osm, live.on); $('#report').href = s.wa; $('#report').title = s.reportLong; $$('.snd').forEach(e => { const k = e.dataset.snd; e.textContent = `${s[k]}: ${sound[k] ? s.on : s.offS}`; e.setAttribute('aria-pressed', sound[k]); }); chips(); teaCard(); showLive();
  placeList();
  labels.forEach(l => { l.e.textContent = nm(l.p); }); lastSay = -1;
}
const nm = p => p.key ? S[lang][p.key] : (lang === 'bn' ? p.bn || p.en : p.en || p.bn);
let labels = [], lastSay = -1, inside = null, DOORS = [], atDoor = null;
function placeList() { // grouped, each group folds; typing filters in either language
  $('#find').placeholder = S[lang].find; const q = $('#find').value.trim().toLowerCase(), open = placeList.open ??= new Set([0]);
  $('#places .list').replaceChildren(roomList(q, open), ...GROUPS.map((G, i) => { const it = PL.filter(p => p.g === i && (!q || [p.bn, p.en, p.key && S.bn[p.key], p.key && S.en[p.key]].some(t => t?.toLowerCase().includes(q)))); if (!it.length) return ''; const d = document.createElement('details'), h = document.createElement('summary'); d.open = !!q || open.has(i); d.ontoggle = () => { if (!$('#find').value) open[d.open ? 'add' : 'delete'](i); }; h.textContent = G[lang]; const c = document.createElement('span'); c.textContent = digits(it.length, lang); h.append(c); d.append(h, ...it.map(p => { const b = document.createElement('button'); b.textContent = nm(p); const n = p.note?.[lang]; if (n) { const e = document.createElement('small'); e.textContent = n; b.append(e); } b.onclick = () => goTo(p); const w = document.createElement('button'), o = document.createElement('div'); o.className = 'pl'; w.className = 'walk'; w.textContent = S[lang].walkThere; w.onclick = () => { closePanels(); walkTo(p); }; o.append(b, w); return o; })); return d; }));
}
/** First group of the list: the rooms that can be entered. */
function roomList(q, open) { const it = Object.entries(ROOMS).filter(([, v]) => !q || (v.bn + ' ' + v.en).toLowerCase().includes(q)); if (!it.length) return ''; const d = document.createElement('details'), h = document.createElement('summary'), c = document.createElement('span'); d.open = !!q || open.has('in'); d.ontoggle = () => { if (!$('#find').value) open[d.open ? 'add' : 'delete']('in'); }; h.textContent = S[lang].inside; c.textContent = digits(it.length, lang); h.append(c); d.append(h, ...it.map(([k, v]) => { const b = document.createElement('button'); b.textContent = v[lang]; if (k === 'classroom' || k === 'dorm') { const e = document.createElement('small'); e.textContent = S[lang].typical; b.append(e); } b.onclick = () => { closePanels(); const e = DOORS.find(o => o.k === k && (!v.b || o.p?.id === v.b)); if (e) enter(e); }; return b; })); return d; }
let play = null, asked = !!window.__go, step0 = 0, fig = 'm', picked = false; try { const f = localStorage.getItem('figure'); if (AVATAR[f]) fig = f; } catch {}
/** The start button works from the first moment: pressed early, the walk begins as soon as the campus stands. */
function goText() { const s = S[lang]; $('#go').textContent = st.ready || !asked ? s.start : `${s.loading} ${digits(Math.min(99, Math.round(step0/BUILD*100)), lang)}%`; $('#go').classList.toggle('wait', !st.ready && asked); }
function figure() { $$('[data-fig]').forEach(b => { b.setAttribute('aria-checked', b.dataset.fig === fig); b.tabIndex = b.dataset.fig === fig ? 0 : -1; }); }
$$('[data-fig]').forEach((b, i, all) => { b.onclick = () => { fig = b.dataset.fig; picked = true; try { localStorage.setItem('figure', fig); } catch {} figure(); }; b.onkeydown = e => { const d = /Right|Down/.test(e.key) ? 1 : /Left|Up/.test(e.key) ? -1 : 0; if (d) { e.preventDefault(); const n = all[(i + d + all.length)%all.length]; n.click(); n.focus(); } }; });
text();

// ---------- renderer & quality ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('#view'), antialias: true, powerPreference: 'high-performance' }); renderer.debug.checkShaderErrors = location.search.includes('debug'); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
const cam = new THREE.PerspectiveCamera(66, 1, .15, 3600);
const Q = [ { pr: 1.4, sh: 0, lod: [12, 44], max: 110, far: 620, reach: 26, dens: .5, bld: 34 }, { pr: 1.5, sh: 0, lod: [16, 52], max: 150, far: 800, reach: 34, dens: .55, bld: 45 }, { pr: 1.6, sh: 4, lod: [20, 60], max: 190, far: 1000, reach: 46, dens: .7, bld: 60 }, { pr: 2, sh: 1, lod: [40, 110], max: 330, far: 2600, reach: 72, dens: 1, bld: 110 } ];
const param = new URLSearchParams(location.search); const best = touch ? 2 : 3, tune = { cap: best, w: 0, n: 0, bad: 0, good: 0, skip: 3 }; let pic = 'auto'; try { const v = localStorage.getItem('look'); if (v === 'clear' || v === 'light') pic = v; localStorage.removeItem('picture'); } catch {}
let autoQ = !param.has('q') && pic === 'auto', ql = param.has('q') ? clamp(+param.get('q'), 0, 3) : pic === 'light' ? 0 : best;
function quality(n) { ql = n; const q = Q[n]; renderer.setPixelRatio(param.has('pr') ? +param.get('pr') : Math.min(devicePixelRatio, q.pr)); sky.sun.castShadow = q.sh > 0; if (forest) { forest.dist = q.lod; forest.max = q.max; forest.far = q.far; forest.key = ''; } size(); }
/** Keeps the walk smooth without blurring it: on a slow machine shadows and far-off detail go first, the sharpness of the picture stays. */
function adapt(raw) {
  const T = tune; if (document.hidden || raw > 6) { T.w = T.n = 0; T.skip = 1; return; } T.w += raw; T.n++; if (T.w < 1.5 || T.n < 5 && T.w < 2.5) return; const f = T.n/T.w; T.w = T.n = 0; if (T.skip > 0) { T.skip--; return; }
  if (f < 27) { T.good = 0; if (++T.bad >= 2 && ql > 0) { T.bad = 0; T.cap = ql - 1; quality(ql-1); T.skip = 1; } } else { T.bad = 0; if (f > 55 && ++T.good >= 6 && ql < T.cap) { T.good = 0; quality(ql+1); T.skip = 1; } }
}
/** Prepares every material, with and without sun shadows, before it is needed: otherwise the picture stops while the graphics driver works. */
async function warm(other) { const on = sky.sun.castShadow, par = renderer.getContext().getExtension('KHR_parallel_shader_compile'); if (other && !par) return; if (other) sky.sun.castShadow = !on; const p = par ? renderer.compileAsync(scene, cam) : renderer.compile(scene, cam); sky.sun.castShadow = on; await Promise.race([p, new Promise(r => setTimeout(r, 6000))]); }
function size() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); cam.aspect = w/h; cam.fov = w < h ? 74 : 62; cam.updateProjectionMatrix(); if (forest) forest.key = ''; }

// ---------- baked canopy / lamp map ----------
function siteMap() {
  const b = P.site, W = Math.min(renderer.capabilities.maxTextureSize, touch ? 2048 : 3072), H = Math.round(W*(b.z1-b.z0)/(b.x1-b.x0)), k = W/(b.x1-b.x0), r = rng(3), spr = {};
  const sprite = hard => spr[hard] ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, '#fff'); gr.addColorStop(hard, 'rgba(255,255,255,.86)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c; })();
  const layer = fn => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter'; fn((x, z, R, a, hard = .35) => { const px = (x-b.x0)*k, pz = (z-b.z0)*k, q = R*k; g.globalAlpha = a; g.drawImage(sprite(hard), px-q, pz-q, q*2, q*2); }); return g.getImageData(0, 0, W, H).data; };
  const a = layer(d => P.trees.forEach(t => { if (t.kind === 'shirish') { d(t.x, t.z, 9.6*t.s*(t.w||1), .42, .45); for (let i = 0; i < 5; i++) { const q = r()*6.3; d(t.x + Math.cos(q)*5.4*t.s, t.z + Math.sin(q)*5.4*t.s, 4.2*t.s, .2); } } else if (t.kind === 'rain') { d(t.x, t.z, 11*t.s, .5, .55); for (let i = 0; i < 4; i++) { const q = r()*6.3; d(t.x + Math.cos(q)*6*t.s, t.z + Math.sin(q)*6*t.s, 4*t.s, .2); } } })), l = layer(d => { P.lamps.forEach(p => d(p.hx, p.hz, p.minor ? 11 : 13.5, .95, .16)); (P.glow || []).forEach(q => d(q[0], q[1], 7.5, .9, .2)); }), c = layer(d => P.trees.forEach(t => { if (t.kind === 'mango' || t.kind === 'tall') d(t.x, t.z, 4.9*t.s, .95, .6); }));
  const o = new Uint8Array(W*H*4); for (let i = 0; i < o.length; i += 4) { o[i] = a[i]; o[i+1] = l[i]; o[i+2] = c[i]; o[i+3] = 255; }
  const t = new THREE.DataTexture(o, W, H); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; U.uSite.value = t; U.uRect.value.set(b.x0, b.z0, 1/(b.x1-b.x0), 1/(b.z1-b.z0));
}

// ---------- build ----------
const details = [], sky = new Sky(scene, renderer); let litter2, forest, bld, ext, G, leavesFx, prop, crowd; const BUILD = 22, tick = () => { step0++; if (asked) goText(); return new Promise(r => setTimeout(r)); };
async function build() {
  await Promise.all(['400 20px', '600 20px', '700 20px'].flatMap(f => [document.fonts.load(`${f} "Hind Siliguri"`, 'প্যারিস'), document.fonts.load(`${f} "Hind Siliguri"`, 'Paris')])); await tick();
  U.uDapple.value = dapple(); U.uGrain.value = grain(); { const t = await new THREE.TextureLoader().loadAsync(tintURL); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; U.uTint.value = t; } G = ground(scene, P); await tick(); bld = buildings(scene, P); await tick(); landmarks(scene, P); ext = await extras(scene, P, tick); PL = places(P); await tick(); const wide = P.trees.filter(t => t.kind === 'rain'), near = ([x, z]) => P.trees.filter(t => t.kind !== 'shirish' && Math.abs(t.x - x) < 3.4 && Math.abs(t.z - z) < 3.4); // nobody arrives with a crown in the face
  for (const q of PL) { const dx = q.look[0]-q.stand[0], dz = q.look[1]-q.stand[1], l = Math.hypot(dx, dz) || 1; for (const t of near(q.stand)) clear(P, t.x, t.z, .2); for (const t of wide) { const X = t.x-q.stand[0], Z = t.z-q.stand[1], f = (X*dx + Z*dz)/l; if (f > -.5 && f < 15 && Math.abs(X*dz - Z*dx)/l < 1 + f*.16) clear(P, t.x, t.z, .2); } } openViews(P, PL, clear); { const f = PL.find(p => p.id === 'fine'); P.bare = [...(P.bare || []), [219, -42, 25, 24], [422, -131, 30, 19], [-150, -561, 34, 22]]; if (f) P.paved = [f.stand, f.look]; } window.__tour.PL = PL; bld.name(Object.fromEntries(PL.filter(p => p.g > 0 && p.g < 4 || p.g === 7).map(p => [p.id, p.bn.replace(/ \(.*\)$/, '')]))); labels = PL.filter(p => !p.key).map(p => { const e = document.createElement('div'); $('#labels').append(e); return { p, e, a: 0 }; }); await tick(); prop = props(scene, P); siteMap(); await tick(); forest = new Forest(scene, P.trees); await tick(); crowd = new Crowd(scene, P); litter2 = new Litter(scene, P, G.parts); DOORS = doors(P, PL); leavesFx = falling(scene);
  for (const [s, side, face] of [[9, 1, 1], [L.length - 9, -1, -1]]) for (let k = 0; k < 24; k += 1.5) { const p = L.at(s + face*k, side*(side > 0 ? 9.6 : 9.9)); if (P.free(p.x, p.z, 1.6) && !P.trees.some(t => Math.hypot(t.x-p.x, t.z-p.z) < 1.9) && !P.benches.some(t => Math.hypot(t.x-p.x, t.z-p.z) < 2.6)) { board(scene, p.x, p.z, side > 0 ? 0.0 + Math.PI : 0, 'প্যারিস রোড', 'Paris Road'); P.segs.push([p.x-1.2, p.z, p.x+1.2, p.z, 'l']); break; } }
  await tick(); hit = new Collider(P.segs, P.circles); await tick(); nav = new Nav(P, hit); await tick(); play = new Play(scene, P, PL, hit); await tick(); patrol = new Patrol(scene, P);
  { const big = []; scene.traverse(m => { if (!m.isMesh || m.isInstancedMesh || !m.geometry.index || m.geometry.index.count < 45000) return; m.geometry.computeBoundingSphere(); if (m.geometry.boundingSphere.radius > 500) big.push(m); }); big.forEach(m => split(m)); scene.children.forEach(m => { if (!m.isMesh || !m.castShadow || m.userData.moves || (!m.isInstancedMesh && !m.geometry.index)) return; if (m.isInstancedMesh ? !m.boundingSphere : (m.geometry.computeBoundingSphere(), false)) return; const b = m.isInstancedMesh ? m.boundingSphere : m.geometry.boundingSphere; if (m.frustumCulled && b.radius < 180) details.push([m, b.center.x, b.center.z, b.radius]); }); } // so that the camera skips what it cannot see
  sky.set('morning', true); quality(ql); resetView(); await tick(); performance.mark('built'); await warm(); st.ready = true; text(); render(0, .016, 0); body.dataset.ready = 1; $('#poster').classList.add('off'); setTimeout(() => $('#poster').remove(), 1300); if (autoQ) setTimeout(() => warm(true), 2500); if (asked) begin();
}

// ---------- player ----------
let slip = 0; const pl = { x: 0, z: 0, y: 1.66, yaw: 0, pitch: 0, face: 0, ph: 0, amp: 0, vx: 0, vz: 0, dist: 4.2 }, dr = { x: 0, y: 34, z: 0 }, keys = new Set(), joy = { x: 0, y: 0 }, lift = { v: 0 }; let shot = null;
const yawTo = (x, z) => Math.atan2(-(x), -(z)); // yaw 0 looks north (-z)
function resetView() { const a = L.at(6, .6), b = L.at(60, 0); pl.x = a.x; pl.z = a.z; pl.yaw = yawTo(b.x-a.x, b.z-a.z); pl.pitch = .1; pl.face = pl.yaw; }
function fill(x, y, z) { for (let i = 0; i < 40 && bld.update({ x, y, z }, Q[ql].bld); i++); forest.key = ''; }
// ---------- going inside ----------
function fade(f) { const e = $('#fade'); if (fade.on) return; fade.on = true; e.classList.add('on'); setTimeout(() => { try { f(); } finally { fade.on = false; requestAnimationFrame(() => e.classList.remove('on')); } }, 230); }
/** Builds a room before it is needed, so that walking or cutting into it does not stop the picture. */
function prep(k) { const R = room(k); if (R.prepared) return; R.prepared = true; R.light(st.time); if (renderer.getContext().getExtension('KHR_parallel_shader_compile')) renderer.compileAsync(R.scene, cam); }
function enter(d) { halt(); stand(); fade(() => { if (inside) leave(); if (st.mode === 'drone' || st.mode === 'tour') setMode('first'); const R = room(d.k); inside = { R, d }; pl.x = R.start[0]; pl.z = R.start[1]; pl.y = R.lifts.reduce((a, f) => Math.max(a, f(pl.x, pl.z, 9)), 0); pl.yaw = pl.face = R.yaw || 0; pl.pitch = 0; pl.vx = pl.vz = 0; R.light(st.time); body.classList.add('inside'); text(); showDoor(true); hint(); }); }
function leave() { if (!inside) return; const { d } = inside; inside = null; body.classList.remove('inside'); let b = null; for (let i = 0; i < 400 && !b; i++) { const a = i*2.4, r = Math.sqrt(i)*.45, x = d.x + d.nx*1.2 + Math.cos(a)*r, z = d.z + d.nz*1.2 + Math.sin(a)*r, [mx, mz] = hit.move(x, z, .001, 0); if (Math.hypot(mx-x, mz-z) < .02 && (P.free(x, z, .4) || P.onRoad(x, z, 0) || P.onPath(x, z, 0))) b = [x, z]; } [pl.x, pl.z] = b || [d.x, d.z]; pl.y = 0; pl.vx = pl.vz = 0; pl.yaw = pl.face = yawTo(d.nx, d.nz); pl.pitch = .05; fill(pl.x, 2, pl.z); text(); showDoor(true); }
function useDoor() { if (fade.on || !st.started) return; if (sitting) return stand(); if (!inside && atTea) return sit(atTea); showDoor(); if (inside) fade(leave); else if (atDoor) enter(atDoor); }
function showDoor(force) { const e = $('#door'); let d = null; if (!inside && st.started && (st.mode === 'first' || st.mode === 'third')) for (const q of DOORS) { const r = Math.hypot(q.x-pl.x, q.z-pl.z); if (r < q.r && (!d || r < d.r)) d = { q, r }; } let tq = null; if (!inside && !sitting && walking() && !d) for (const q of P.tea || []) { const r = Math.hypot(q.x-pl.x, q.z-pl.z); if (r < 5 && (!tq || r < tq.r)) tq = { q, r }; } tq = tq?.q || null; const n = d?.q || null; if (!force && n === atDoor && tq === atTea) return; atDoor = n; atTea = tq; e.hidden = !!sitting || !inside && !n && !tq; if (tq) e.textContent = `${S[lang].sit}: ${lang === 'bn' ? tq.bn : tq.en}`; else if (inside) e.textContent = S[lang].leave; else if (n) e.textContent = `${S[lang].enter}: ${n.p ? nm(n.p).replace(/ \(.*\)$/, '') : ROOMS.bus[lang]}`; if (!touch && !e.hidden) { const k = document.createElement('kbd'); k.textContent = 'F'; e.append(k); } }

function goTo(p) { halt(); stand(); leave(); if (st.mode === 'tour') setMode('first'); const [x, z] = hit.move(p.stand[0], p.stand[1], 0, 0); pl.x = x; pl.z = z; pl.yaw = yawTo(p.look[0]-x, p.look[1]-z); pl.pitch = .07; pl.face = pl.yaw; if (st.mode === 'drone') { const d = Math.hypot(p.look[0]-x, p.look[1]-z) || 1, ux = (p.look[0]-x)/d, uz = (p.look[1]-z)/d; dr.x = p.look[0] - ux*82; dr.z = p.look[1] - uz*82; dr.y = 58; pl.pitch = -.55; } fill(pl.x, 2, pl.z); $('#places').hidden = true; $('#placesBtn').setAttribute('aria-expanded', false); body.classList.remove('open'); $('#menu').setAttribute('aria-expanded', false); }
function setMode(m) {
  const was = st.mode; if (m === was && m !== 'tour') return; if (m === 'drone' || m === 'tour') { halt(); stand(); } if (m === 'drone' || m === 'tour' || was === 'tour') leave(); st.mode = m; body.classList.toggle('drone', m === 'drone'); body.classList.toggle('tour', m === 'tour'); $('#tour').hidden = m !== 'tour'; body.classList.remove('bare'); st.paused = false;
  if (m === 'drone') { dr.x = pl.x + Math.sin(pl.yaw)*70; dr.z = pl.z + Math.cos(pl.yaw)*70; dr.y = 74; pl.pitch = -.5; /* well above the crowns, so that roads and roofs are seen */ }
  else if (was === 'tour') { [pl.x, pl.z] = hit.move(pl.x, pl.z, 0, 0); pl.pitch = .06; if (!P.free(pl.x, pl.z, .5) && !P.onRoad(pl.x, pl.z, 0)) resetView(); }
  else if (was === 'drone') { if (!P.free(dr.x, dr.z, .6)) { let b = null; for (let k = 1; k < 900; k++) { const a = k*2.4, r = Math.sqrt(k)*2.2, x = dr.x + Math.cos(a)*r, z = dr.z + Math.sin(a)*r; if (P.free(x, z, .8) || P.onRoad(x, z, -.5)) { b = [x, z]; break; } } if (b) [dr.x, dr.z] = b; } fill(dr.x, 2, dr.z); [pl.x, pl.z] = hit.move(dr.x, dr.z, 0, 0); pl.pitch = .08; }
  if (m === 'tour') { tour.r = ROUTES(P, PL); tour.i = 0; tour.t = 0; lastSay = -1; } text(); hint();
}
function hint() { const h = $('#hint'), s = S[lang]; if (st.mode === 'tour' || sitting) { h.classList.add('off'); return; } h.textContent = touch ? s.hintTouch : st.mode === 'drone' ? s.hintDrone : s.hintDesk; h.classList.remove('off'); clearTimeout(hint.t); hint.t = setTimeout(() => h.classList.add('off'), 9000); }
const tour = { i: 0, t: 0, r: null };
function step(dt) {
  if (st.mode === 'tour') { const T = tour, R = T.r;
    if (!st.paused) T.t += dt; const g = R.stops[T.i], f = clamp(T.t/g.d); $('#tour i b').style.width = (T.i + f)/R.stops.length*100 + '%';
    if (T.i !== lastSay) { lastSay = T.i; $('#say').textContent = g[lang]; const nx = R.stops[T.i + 1]; if (nx?.room) setTimeout(prep, 1200, nx.room); if (g.room) { inside = { R: room(g.room), d: DOORS.find(o => o.k === g.room) }; inside.R.light(st.time); } else inside = null; body.classList.toggle('inside', !!inside); if (g.go) fill(g.a[0], g.a[1], g.a[2]); }
    if (f >= 1) { T.t = 0; if (++T.i >= R.stops.length) { T.i = 0; return setMode('first'); } return; }
    const e = f*f*(3 - 2*f)*.5 + f*.5, p = [0, 1, 2].map(k => lerp(g.a[k], g.b[k], e)), l = [0, 1, 2].map(k => lerp(g.la[k], g.lb[k], e)); pl.x = p[0]; pl.z = p[2]; pl.yaw = pl.face = yawTo(l[0]-p[0], l[2]-p[2]); pl.pitch = Math.atan2(l[1]-p[1], Math.hypot(l[0]-p[0], l[2]-p[2])); cam.position.set(...p); cam.rotation.set(pl.pitch, pl.yaw, 0, 'YXZ'); return;
  }
  if (sitting) { const q = sitting.q; pl.vx = pl.vz = 0; pl.amp = 0; sitting.sip = Math.max(0, sitting.sip - dt/1.5); const y = pl.y; pl.y = -.42; if (st.mode === 'third') camBack(hit, null, dt); else { cam.position.set(q.x + q.fx*.06, 1.24, q.z + q.fz*.06); cam.rotation.set(pl.pitch, pl.yaw, 0, 'YXZ'); } pl.y = y; return; }
  let fx = joy.x, fz = -joy.y; if (keys.has('KeyW') || keys.has('ArrowUp')) fz += 1; if (keys.has('KeyS') || keys.has('ArrowDown')) fz -= 1; if (keys.has('KeyA')) fx -= 1; if (keys.has('KeyD')) fx += 1; if (keys.has('ArrowLeft')) pl.yaw += dt*1.7; if (keys.has('ArrowRight')) pl.yaw -= dt*1.7;
  if (auto && Math.hypot(fx, fz) > .1) halt(); if (face !== null) { const d = Math.atan2(Math.sin(face - pl.yaw), Math.cos(face - pl.yaw)); pl.yaw += d*(1 - Math.exp(-dt*3.5)); if (Math.abs(d) < .03 || clock - lookT < .3 || Math.hypot(fx, fz) > .1) face = null; }
  const n = Math.hypot(fx, fz); if (n > 1) { fx /= n; fz /= n; } const run = keys.has('ShiftLeft') || keys.has('ShiftRight') || Math.hypot(joy.x, joy.y) > .97, s = Math.sin(pl.yaw), c = Math.cos(pl.yaw), sp = st.mode === 'drone' ? (run ? 34 : 17) : run ? 6.2 : 3.1;
  const D = drive(dt), wx = D ? D[0] : (fx*c - fz*s)*sp, wz = D ? D[1] : (-fx*s - fz*c)*sp, k = 1 - Math.exp(-dt*(st.mode === 'drone' ? 3.2 : 11)); pl.vx = lerp(pl.vx, wx, k); pl.vz = lerp(pl.vz, wz, k);
  if (st.mode === 'drone') {
    const v = (keys.has('KeyE') || keys.has('Space') ? 1 : 0) - (keys.has('KeyQ') || keys.has('KeyC') ? 1 : 0) + lift.v, b = P.bounds; dr.y = clamp(dr.y + v*dt*13, 3, 260); let nx = clamp(dr.x + pl.vx*dt, b.x0+20, b.x1-20), nz = clamp(dr.z + pl.vz*dt, b.z0+10, b.z1-10); if (dr.y < 16) [nx, nz] = hit.move(dr.x, dr.z, nx-dr.x, nz-dr.z, .8); dr.x = nx; dr.z = nz; cam.position.set(dr.x, dr.y, dr.z); cam.rotation.set(pl.pitch, pl.yaw, 0, 'YXZ'); return;
  }
  const R = inside?.R, H = R ? R.hit : hit, b = (R || P).bounds, ox = pl.x, oz = pl.z; H.y = pl.y || 0; if (auto?.ghost > 0) { pl.x += pl.vx*dt; pl.z += pl.vz*dt; } else { const mx = pl.vx*dt*(R ? .75 : 1), mz = pl.vz*dt*(R ? .75 : 1), l = Math.hypot(mx, mz), go = (x, z) => H.move(pl.x, pl.z, x, z, R?.slim); let b = go(mx, mz); if (l > .004 && Math.hypot(b[0]-pl.x, b[1]-pl.z) < l*.35) { slip = slip || (Math.random() < .5 ? 1 : -1); let best = 0; for (const a of [.7, -.7, 1.25, -1.25]) { const w = a*slip, c = Math.cos(w), s = Math.sin(w), q = go(mx*c - mz*s, mx*s + mz*c), g = Math.hypot(q[0]-pl.x, q[1]-pl.z) - Math.abs(a)*l*.1; if (g > best + l*.05 && g > l*.4) { best = g; b = q; } } } else slip = 0; [pl.x, pl.z] = b; } // walks round a tree or a post instead of stopping at it pl.x = clamp(pl.x, b.x0+15, b.x1-15); pl.z = clamp(pl.z, b.z0+8, b.z1-8);
  const v = Math.hypot(pl.x-ox, pl.z-oz)/Math.max(dt, .001); pl.ph += Math.min(v, 5.6)*dt*2.45; pl.amp = lerp(pl.amp, clamp(v/2.6, 0, 1.25), 1 - Math.exp(-dt*9)); if (v > .3) { let d = Math.atan2(-(pl.vx), -(pl.vz)) - pl.face; d = Math.atan2(Math.sin(d), Math.cos(d)); pl.face += d*(1 - Math.exp(-dt*10)); }
  pl.y = lerp(pl.y || 0, (R || P).lifts.reduce((a, f) => Math.max(a, f(pl.x, pl.z, pl.y || 0)), 0), 1 - Math.exp(-dt*14));
  if (st.mode === 'first') { cam.position.set(pl.x, pl.y + 1.66 + Math.abs(Math.cos(pl.ph))*.022*pl.amp, pl.z); cam.rotation.set(pl.pitch, pl.yaw, 0, 'YXZ'); return; }
  camBack(H, R, dt);
}
function camBack(H, R, dt) {
  const cp = Math.cos(pl.pitch - .12), dx = Math.sin(pl.yaw)*cp, dz = Math.cos(pl.yaw)*cp, dy = -Math.sin(pl.pitch - .12); let far = pl.dist; // pull the camera in rather than letting it pass through walls
  for (let q = .5; q <= pl.dist; q += .25) { const x = pl.x + dx*q, z = pl.z + dz*q, [mx, mz] = H.move(x, z, .0001, 0, .22); if (Math.hypot(mx-x, mz-z) > .02 || (R && (Math.abs(x) > R.w/2-.25 || Math.abs(z) > R.d/2-.25))) { far = Math.max(.7, q-.3); break; } } pl.far = lerp(pl.far ?? far, far, 1 - Math.exp(-dt*(far < (pl.far ?? far) ? 18 : 4)));
  cam.position.set(pl.x + dx*pl.far + Math.cos(pl.yaw)*.35, pl.y + Math.max(.45, 1.62 + dy*pl.far), pl.z + dz*pl.far - Math.sin(pl.yaw)*.35); cam.rotation.set(pl.pitch, pl.yaw, 0, 'YXZ');
}

// ---------- input ----------
const cv = $('#view'), look = (dx, dy, k) => { lookT = clock; pl.yaw -= dx*k; pl.pitch = clamp(pl.pitch - dy*k, -1.45, 1.45); }; let drag = null, moved = 0, downT = 0;
addEventListener('keydown', e => { if (!st.started || document.querySelector('dialog[open]') || e.target.id === 'find' || e.metaKey || e.ctrlKey || e.altKey) return; if (/^(Arrow|Space)/.test(e.code) && !(e.target instanceof HTMLButtonElement && e.code === 'Space')) e.preventDefault(); keys.add(e.code); if (e.code === 'KeyF' && !e.repeat) useDoor(); if (e.code === 'Space' && !e.repeat && walking() && !(e.target instanceof HTMLButtonElement)) auto ? halt() : stroll(); if (e.code === 'KeyV') setMode(st.mode === 'first' ? 'third' : 'first'); }); addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
cv.addEventListener('pointerdown', e => { if (!st.started || drag) return; if (body.classList.contains('bare')) return bare(false); drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; moved = 0; downT = performance.now(); try { cv.setPointerCapture(e.pointerId); } catch {} closePanels(); });
cv.addEventListener('pointermove', e => { if (!drag || drag.id !== e.pointerId || st.mode === 'tour') return; const dx = e.clientX-drag.x, dy = e.clientY-drag.y; moved += Math.abs(dx)+Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY; look(-dx, -dy, e.pointerType === 'mouse' ? .003 : .0056); });
const end = e => { if (drag?.id === e.pointerId) { if (e.type === 'pointerup' && moved < (e.pointerType === 'mouse' ? 6 : 14) && performance.now() - downT < 1500) tap(e.clientX, e.clientY); drag = null; } }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
cv.addEventListener('wheel', e => { if (st.mode === 'third') pl.dist = clamp(pl.dist + e.deltaY*.004, 2, 8); else if (st.mode === 'drone') dr.y = clamp(dr.y + e.deltaY*.03, 3, 260); }, { passive: true });
{ const s = $('#stick'), k = s.firstElementChild; let id = null; const mv = e => { const r = s.getBoundingClientRect(), R = r.width/2; let x = (e.clientX-r.left-R)/(R*.72), y = (e.clientY-r.top-R)/(R*.72); const n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; } joy.x = Math.abs(x) < .1 ? 0 : x; joy.y = Math.abs(y) < .1 ? 0 : y; k.style.transform = `translate(${x*R*.72}px,${y*R*.72}px)`; };
  s.addEventListener('pointerdown', e => { id = e.pointerId; try { s.setPointerCapture(id); } catch {} mv(e); closePanels(); }); s.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) s.addEventListener(t, e => { if (e.pointerId === id) { id = null; joy.x = joy.y = 0; k.style.transform = ''; } }); }
for (const [q, v] of [['#up', 1], ['#down', -1]]) { const e = $(q); e.addEventListener('pointerdown', () => { lift.v = v; }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) e.addEventListener(t, () => { lift.v = 0; }); }
function closePanels() { body.classList.remove('open'); $('#menu').setAttribute('aria-expanded', false); $('#places').hidden = true; $('#placesBtn').setAttribute('aria-expanded', false); }
$('#wName').value = live.name; $('#wSession').value = live.session;
$('#go').onclick = () => { sound.start(); live.remember($('#wName').value, $('#wSession').value); asked = true; if (st.ready) begin(); else goText(); };
function begin() { if (st.started) return; live.remember($('#wName').value, $('#wSession').value); st.started = true; body.classList.remove('intro'); $('#start').classList.add('off'); $('#start').inert = true; setTimeout(() => { $('#start').hidden = true; }, 650); resetView(); if (picked) setMode('third'); cv.focus({ preventScroll: true }); hint(); if (live.name) $('#hint').prepend(`${S[lang].hello}, ${live.name}! `); perf.t = 0; perf.n = 0; }
live.start(showLive);
$$('.lang').forEach(b => { b.onclick = () => { lang = lang === 'bn' ? 'en' : 'bn'; try { localStorage.setItem('lang', lang); } catch {} text(); hint(); }; });
$$('[data-mode]').forEach(b => { b.onclick = () => { setMode(b.dataset.mode); closePanels(); b.blur(); }; }); $$('[data-time]').forEach(b => { b.onclick = () => { st.time = b.dataset.time; sky.set(st.time); inside?.R.light(st.time); text(); b.blur(); }; });
$('#fog').onclick = e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', on); sky.setFog(on); e.currentTarget.blur(); }; $('#names').onclick = e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', on); $('#labels').hidden = !on; body.classList.toggle('nonames', !on); e.currentTarget.blur(); };
$('#placesBtn').onclick = () => { const h = $('#places').hidden; closePanels(); $('#places').hidden = !h; $('#placesBtn').setAttribute('aria-expanded', h); }; $('#find').oninput = placeList; $('#find').onkeydown = e => { if (e.key === 'Escape') closePanels(); }; $('#menu').onclick = () => { const o = body.classList.contains('open'); closePanels(); if (!o) { body.classList.add('open'); $('#menu').setAttribute('aria-expanded', true); } };
$('#aboutBtn').onclick = () => { keys.clear(); closePanels(); $('#about').showModal(); }; $('#closeAbout').onclick = () => $('#about').close(); $('#pause').onclick = () => { st.paused = !st.paused; text(); }; $('#stop').onclick = () => setMode('first'); const bare = on => { body.classList.toggle('bare', on); closePanels(); $(on ? '#tourShow' : '#tourHide').focus({ preventScroll: true }); }; $('#tourHide').onclick = () => bare(true); $('#tourShow').onclick = () => bare(false);
addEventListener('resize', size); document.addEventListener('visibilitychange', () => { tune.w = tune.n = 0; tune.skip = 2; });

// ---------- walking by itself, big arrows ----------
const walking = () => st.started && !shot && !inside && !sitting && (st.mode === 'first' || st.mode === 'third');
const SIDES = ['foot', 'left', 'right', 'mid']; let side = 'foot'; try { const v = localStorage.getItem('side'); if (SIDES.includes(v)) side = v; } catch {}
function halt() { auto = null; guideTick.r = 0; }
function route(pts, o) { if (!pts?.length) return; const f = auto?.fast; auto = { raw: pts, pts: o?.routed ? nav.lane(pts, side, pl.x, pl.z) : pts, i: 0, t: 0, x: pl.x, z: pl.z, ghost: 0, fast: f, ...o }; face = null; lookT = -9; mark(pts.at(-1)); $('#hint').classList.add('off'); }
function walkTo(p) { stand(); leave(); if (st.mode === 'drone' || st.mode === 'tour') setMode('first'); const r = nav.to(nav.from(pl.x, pl.z), p); if (!r) return goTo(p); route(r.pts, { p, routed: true }); }
function stroll(yaw = pl.yaw) { const pts = nav.ahead(pl.x, pl.z, yaw); route(pts || [[pl.x - Math.sin(yaw)*30, pl.z - Math.cos(yaw)*30]], { stroll: true, routed: !!pts }); }
/** Velocity towards the next point of the route; also turns the view that way unless the visitor is looking around. */
function drive(dt) {
  const a = auto; if (!a) return null; let q = a.pts[a.i], d = Math.hypot(q[0]-pl.x, q[1]-pl.z); while (a.i < a.pts.length - 1 && d < (a.fast ? 4 : 2)) { q = a.pts[++a.i]; d = Math.hypot(q[0]-pl.x, q[1]-pl.z); }
  const last = a.i === a.pts.length - 1; if (last && d < .7) { if (a.stroll && a.routed) { const pts = nav.ahead(pl.x, pl.z, pl.yaw); if (pts) { Object.assign(a, { raw: pts, pts: nav.lane(pts, side, pl.x, pl.z), i: 0 }); return [0, 0]; } } if (a.p) face = yawTo(a.p.look[0]-pl.x, a.p.look[1]-pl.z); halt(); return [0, 0]; }
  const sp = Math.min(a.fast ? 9 : 3.1, last ? .8 + d*2 : 99), ux = (q[0]-pl.x)/d, uz = (q[1]-pl.z)/d; if (clock - lookT > 2.2) { const e = yawTo(ux, uz) - pl.yaw; pl.yaw += Math.atan2(Math.sin(e), Math.cos(e))*(1 - Math.exp(-dt*2.4)); pl.pitch = lerp(pl.pitch, .05, 1 - Math.exp(-dt)); }
  if (a.ghost > 0) { a.ghost -= dt; if (a.ghost <= 0) { const m = hit.move(pl.x, pl.z, .0001, 0); if (Math.hypot(m[0]-pl.x, m[1]-pl.z) > .02) a.ghost = .25; } } // steps through what blocks a mapped way (a closed leaf, a parked cart)
  else if ((a.t += dt) > .5) { const g = Math.hypot(pl.x-a.x, pl.z-a.z); if (g < .5 && !(last && d < 2)) { if (a.routed) a.ghost = .7; else { const e = a.pts.at(-1), r = !a.again && nav.to(nav.from(pl.x, pl.z), { stand: e, look: e }); if (r && r.d < 500) route(r.pts, { routed: true, again: true }); else halt(); return [0, 0]; } } else if (g < .5) { if (a.p) face = yawTo(a.p.look[0]-pl.x, a.p.look[1]-pl.z); halt(); return [0, 0]; } a.t = 0; a.x = pl.x; a.z = pl.z; }
  return [ux*sp, uz*sp];
}
const ringM = new THREE.Mesh(new THREE.RingGeometry(.34, .5, 36).rotateX(-Math.PI/2), new THREE.MeshBasicMaterial({ color: 0xffcf5a, transparent: true, depthWrite: false })); ringM.visible = false; scene.add(ringM); let ringT = 0;
function mark(p) { ringM.position.set(p[0], .09 + P.lifts.reduce((a, f) => Math.max(a, f(p[0], p[1], 9)), 0), p[1]); ringT = 1.6; }
const ray = new THREE.Raycaster();
/** A tap on a name walks to that place, a tap on the ground walks there, a tap further off walks on in that direction. */
function tap(x, y) {
  if (!st.started || st.mode === 'tour' || st.mode === 'drone' || sitting || shot) return; if (!inside) for (const l of labels) if (l.e.style.display !== 'none' && !$('#labels').hidden) { const r = l.e.getBoundingClientRect(); if (r.width && x > r.left-6 && x < r.right+6 && y > r.top-6 && y < r.bottom+18) return walkTo(l.p); }
  ray.setFromCamera(new THREE.Vector2(x/innerWidth*2 - 1, 1 - y/innerHeight*2), cam); const o = ray.ray.origin, d = ray.ray.direction, t = d.y < -.015 ? ((pl.y || 0) - o.y)/d.y : 1e9, q = [o.x + d.x*t, o.z + d.z*t];
  if (inside) { if (t < 60) { auto = null; route([q], {}); ringT = 0; } return; } if (t > 85) return stroll(yawTo(d.x, d.z)); if (nav.clear([pl.x, pl.z], q) || !(P.free(q[0], q[1], .3) || P.onRoad(...q, 0) || P.onPath(...q, 0))) return route([q], {});
  const r = nav.to(nav.from(pl.x, pl.z), { stand: q, look: q }); route(r && r.d < 500 ? r.pts : [q], { routed: !!r && r.d < 500 });
}
const ARROW = { ahead: 'M24 5 43 27H32v16H16V27H5z', back: 'M24 43 5 21h11V5h16v16h11z', left: 'M5 24 27 5v11h16v16H27v11z', right: 'M43 24 21 43V32H5V16h16V5z' };
$$('.arr').forEach(b => { b.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="${ARROW[b.dataset.s]}"/></svg><span><b></b><small></small></span>`; b.onclick = () => { const a = arrows[b.dataset.s]; if (a) { auto = auto && { fast: auto.fast }; walkTo(a.p); } b.blur(); }; });
function chips() { if (!chips.b) { chips.b = $$('.arr'); if (!chips.b[0].firstElementChild) { chips.b = null; return; } } const on = walking(); body.classList.toggle('guide', on); chips.b.forEach(b => { const a = arrows[b.dataset.s]; b.hidden = !on || !a; if (!a) return; const k = MAJOR[a.p.id || a.p.key]; b.querySelector('b').textContent = k[1] ? k[lang === 'bn' ? 1 : 2] : nm(a.p).replace(/ \(.*\)$/, ''); b.querySelector('small').textContent = `${digits(dist(a.d), lang)} ${S[lang].m}`; });
  const w = $('#side'); w.hidden = !on; const wt = S[lang].side + ' ' + S[lang]['side_' + side]; if (w.textContent !== wt) w.textContent = wt; const e = $('#stroll'); e.hidden = !on || !!auto; e.textContent = S[lang].stroll; $('#route').hidden = !on || !auto; if (auto) { $('#routeTo').textContent = auto.p ? '→ ' + (MAJOR[auto.p.id || auto.p.key]?.[lang === 'bn' ? 1 : 2] || nm(auto.p).replace(/ \(.*\)$/, '')) : S[lang].stroll + '…'; $('#fast').setAttribute('aria-pressed', !!auto.fast); } }
$('#pic').onclick = e => { const o = ['auto', 'clear', 'light']; pic = o[(o.indexOf(pic) + 1)%3]; try { localStorage.setItem('look', pic); } catch {} autoQ = pic === 'auto'; Object.assign(tune, { cap: best, w: 0, n: 0, bad: 0, good: 0, skip: 2 }); quality(pic === 'light' ? 0 : best); text(); e.currentTarget.blur(); };
$('#side').onclick = e => { side = SIDES[(SIDES.indexOf(side) + 1)%SIDES.length]; try { localStorage.setItem('side', side); } catch {} if (auto?.routed) { const rest = auto.raw.slice(auto.i); Object.assign(auto, { raw: rest, pts: nav.lane(rest, side, pl.x, pl.z), i: 0, t: 0, x: pl.x, z: pl.z }); } chips(); e.currentTarget.blur(); };
$('#stroll').onclick = e => { stroll(); chips(); e.currentTarget.blur(); }; $('#halt').onclick = e => { halt(); chips(); e.currentTarget.blur(); }; $('#fast').onclick = e => { if (auto) auto.fast = !auto.fast; chips(); e.currentTarget.blur(); };
function guideTick(t, dt) {
  if (ringT > 0) { ringT -= dt; ringM.visible = !inside; ringM.material.opacity = Math.min(1, ringT); const k = 1 + .25*Math.sin(t*6); ringM.scale.set(k, 1, k); } else ringM.visible = false;
  if (walking() && nav) { const G = guideTick, far = !G.F || Math.hypot(pl.x - G.F.x, pl.z - G.F.z) > 5; if (!G.job && far) G.job = nav.begin(pl.x, pl.z); if (G.job && nav.run(G.job, 1.5)) { G.F = G.job.F; G.job = null; G.r = 0; } // the search is spread over frames, so that no single one is late
    if (G.F && (t - (G.r || 0) > 1.3 || t < (G.r || 0)) && (!G.r || Math.abs(Math.sin((pl.yaw - G.yaw)/2)) > .08 || G.p !== auto?.p || !Object.keys(arrows).length)) { G.r = t; G.yaw = pl.yaw; G.p = auto?.p; const pre = {}; for (const s in arrows) pre[s] = arrows[s].p; pre.id = auto?.p; arrows = pointers(nav, PL, pl.x, pl.z, pl.yaw, pre, G.F); } } if (fr % 9 === 0) chips();
  const say = patrol?.update(t, dt, cam.position, pl, !inside && (st.time === 'night' || st.time === 'sunset') && st.mode !== 'tour'), B = $('#bubble'); let q = null, w = ''; if (!inside && say) { q = [say.x, 1.6, say.z]; w = S[lang].sorry[say.say%4]; } else if (guard && (!passed.has(guard.name) || guard.thanks > clock)) { q = [guard.x, 2.05, guard.z]; w = S[lang][passed.has(guard.name) ? 'guardOk' : 'guardAsk']; } else if (!inside && patrol?.near && patrol.near.D < 60) { const c = patrol.near.c; q = [c.x, 3, c.z]; w = S[lang].patrol; } if (say && say.fresh !== guideTick.f) { guideTick.f = say.fresh; sound.whistle(); }
  if (q) { v3.set(...q).project(cam); if (v3.z > 1 || Math.abs(v3.x) > .96 || Math.abs(v3.y) > .9) q = null; else { if (B.textContent !== w) B.textContent = w; B.style.transform = `translate(${((v3.x+1)/2*innerWidth).toFixed(1)}px,${((1-v3.y)/2*innerHeight).toFixed(1)}px) translate(-50%,-115%)`; } } B.hidden = !q;
  if (sitting) { const g = sitting.g; if (g) { const k = Math.sin(Math.min(1, sitting.sip)*Math.PI), food = !!sitting.item[3], c = Math.cos(pl.yaw), s = Math.sin(pl.yaw), Q = sitting.q; if (st.mode === 'third') { const rx = -Q.fz, rz = Q.fx, f = .42 - k*.2, r = .17 - k*.12; g.position.set(Q.x + Q.fx*f + rx*r, .93 + k*.27, Q.z + Q.fz*f + rz*r); } else { const w = Math.min(.17, cam.aspect*.17); v3.set(w*(1-k), (food ? -.075 : -.035) - k*.02, -.42 + k*.14).applyQuaternion(cam.quaternion); g.position.copy(cam.position).add(v3); } g.rotation.set(0, pl.yaw, 0); if (!food) g.rotateX(k*.7); void c; void s; sitting.show += (sitting.left - sitting.show)*Math.min(1, dt*2); animate(g, t, sitting.show); } }
  if (sound.ctx && fr % 4 === 0) { let tea = 99; for (const k of P.tea || []) tea = Math.min(tea, Math.hypot(k.x-pl.x, k.z-pl.z)); const h = P.railpos?.(), R = h ? Math.hypot(Math.max(0, h.lo - pl.x, pl.x - h.hi), pl.z + 866) : 999; sound.update({ t, dt: dt*4, night: st.time === 'night', tea: sitting ? 3 : tea, rail: R, inside: !!inside, high: st.mode === 'drone' || st.mode === 'tour', ph: pl.ph, amp: pl.amp }); }
}
// ---------- sitting down for tea ----------
let atTea = null;
function sit(q) { halt(); $('#hint').classList.add('off'); arrows = {}; sitting = { q, item: null, g: null, left: 0, show: 0, sip: 0, n: Math.random()*LINES.length | 0 }; pl.x = q.x; pl.z = q.z; pl.vx = pl.vz = 0; pl.yaw = pl.face = yawTo(q.fx, q.fz); pl.pitch = -.06; body.classList.add('sitting'); teaCard(); showDoor(true); chips(); }
function stand() { if (!sitting) return; if (sitting.g) scene.remove(sitting.g); const { q } = sitting; sitting = null; body.classList.remove('sitting'); for (let i = 0; i < 200; i++) { const a = i*2.4, r = .5 + Math.sqrt(i)*.18, x = q.x - q.fx*.4 + Math.cos(a)*r, z = q.z - q.fz*.4 + Math.sin(a)*r, m = hit.move(x, z, .0001, 0); if (Math.hypot(m[0]-x, m[1]-z) < .01) { pl.x = x; pl.z = z; break; } } teaCard(); showDoor(true); }
function order(it) { if (sitting.g) scene.remove(sitting.g); sitting.item = it; sitting.g = serve(it); sitting.left = sitting.show = 1; sitting.n++; scene.add(sitting.g); sound.clink(); teaCard(); }
function sip() { const s = sitting; if (!s?.g || s.left <= 0 || s.sip > .15) return; s.sip = 1; s.left = Math.max(0, s.left - (s.item[3] ? .25 : .17)); if (s.left < .05) s.left = 0; s.item[3] ? sound.bite() : sound.sip(); s.n++; setTimeout(() => { if (sitting === s) teaCard(); }, 700); }
function teaCard() { const e = $('#tea'); if (!e || !st.started) return; e.hidden = !sitting; if (!sitting) return; const s = S[lang], l = lang === 'bn' ? 0 : 1, M = MENU[sitting.q.kind], has = sitting.g && sitting.left > 0; $('#teaSay').textContent = has ? LINES[sitting.n%LINES.length][l] : sitting.g ? s.done : M.ask[l]; const b = (t, f, c) => { const o = document.createElement('button'); o.textContent = t; if (c) o.className = c; o.onclick = f; return o; };
  $('#teaBtns').replaceChildren(...(has ? [b(sitting.item[3] ? s.bite : s.sip, sip, 'primary')] : M.items.map(i => b(i[l], () => order(i), 'pick'))), b(s.up2, stand, 'out')); }
function showLive() { for (const e of $$('.live')) { e.hidden = !live.on || !live.total || !live.now; if (!e.hidden) e.textContent = `${S[lang].live}: ${digits(live.now, lang)} · ${S[lang].total}: ${digits(live.total, lang)}`; } }
$$('.snd').forEach(b => { b.onclick = () => { const k = b.dataset.snd; sound.set(k, !sound[k]); text(); b.blur(); }; });

// ---------- cats, footballs and the guard at the gate ----------
let guard = null, passed = new Set(), toastT = 0;
function toast(t, s = 4) { const e = $('#toast'); e.textContent = t; e.hidden = false; toastT = s; }
function showCats() { const e = $('#cats'), n = play.cats.length; e.hidden = !n; e.textContent = `${S[lang].cats}: ${digits(play.found, lang)}/${digits(n, lang)}`; }
const plain = t => { const e = document.createElement('i'); e.textContent = t; return e.innerHTML; };
function showCard() { keys.clear(); halt(); const s = S[lang], n = plain(live.name || s.guest), q = plain(live.session || s.anySession); $('#cardBody').innerHTML = `<p class="play">${s.cardPlay}</p><div class="cardRow"><svg viewBox="0 0 60 74" aria-hidden="true"><use href="#fig-${fig}"/></svg><div><h2>${s.cardTitle}</h2><b>${n}</b><p>${s.cardSession}: ${q}</p><p>${s.cardDept}</p><p>${s.cardValid}</p></div></div>`; $('#card').showModal(); }
$('#act').onclick = e => { e.currentTarget.blur(); if (guard) showCard(); };
$('#showIt').onclick = () => { $('#card').close(); if (guard) { passed.add(guard.name); guard.thanks = clock + 7; sound.clink(); } $('#act').hidden = true; }; $('#keepIt').onclick = () => $('#card').close();
function playTick(t, dt) {
  if (toastT > 0 && (toastT -= dt) <= 0) $('#toast').hidden = true; const on = walking(), o = play.update(t, dt, on ? pl : cam.position, on); guard = on ? o.guard : null; if (o.kick) sound.thud(o.kick);
  if (o.cat) { sound.meow(); showCats(); toast((play.found === play.cats.length ? S[lang].catAll : S[lang].catFound).replace('%', o.cat[lang]).replace('#', `${digits(play.found, lang)}/${digits(play.cats.length, lang)}`), 5); }
  const a = $('#act'), show = !!guard && !passed.has(guard.name) && $('#door').hidden; if (a.hidden === show) a.hidden = !show;
}
// ---------- minimap ----------
const mc = $('#mini'), mg = mc.getContext('2d');
const RN = { 'Fine Arts Road': 'চারুকলা রোড', 'Hall Road': 'হল রোড', 'Ladis Hall Road': 'মেয়েদের হল রোড', 'Residential Road': 'আবাসিক এলাকার রাস্তা', 'Geology & MIning Road': 'ভূতত্ত্ব ও খনিবিদ্যা রোড', 'Botanical Garden Road': 'বোটানিক্যাল গার্ডেন রোড', 'Dhaka - Rajshahi Highway': 'ঢাকা-রাজশাহী মহাসড়ক' }, EN = { 'Ladis Hall Road': 'Ladies’ Hall Road', 'Geology & MIning Road': 'Geology and Mining Road' };
function roadName(x, z) { for (const q of P.roads) if (RN[q.name || q.en] && lineDist(x, z, q.pts) < q.width/2 + 5) return lang === 'bn' ? RN[q.name || q.en] : EN[q.name || q.en] || q.name || q.en; return ''; }
function drawMap() {
  const w = mc.clientWidth, h = mc.clientHeight, dpr = Math.min(devicePixelRatio, 2); if (!w) return; const px = inside ? inside.d.x : st.mode === 'drone' ? dr.x : pl.x, pz = inside ? inside.d.z : st.mode === 'drone' ? dr.z : pl.z;
  if (!drawMap.base || drawMap.w !== w || drawMap.dpr !== dpr) { drawMap.w = w; drawMap.dpr = dpr; mc.width = w*dpr; mc.height = h*dpr; const c = drawMap.base = document.createElement('canvas'), k = drawMap.k = .62*dpr, b = P.site; c.width = (b.x1-b.x0)*k; c.height = (b.z1-b.z0)*k; const g = c.getContext('2d'); g.scale(k, k); g.translate(-b.x0, -b.z0); g.fillStyle = '#2c5a41'; g.fillRect(b.x0, b.z0, b.x1-b.x0, b.z1-b.z0);
    const poly = p => { g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1])); g.closePath(); g.fill(); }; g.fillStyle = '#396b4b'; P.green.forEach(q => poly(q.poly)); g.fillStyle = '#6fa7b8'; P.water.forEach(q => poly(q.poly)); g.lineCap = g.lineJoin = 'round'; const ln = (a, l, s) => { g.lineWidth = l; g.strokeStyle = s; g.beginPath(); a.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1])); g.stroke(); };
    P.paths.forEach(q => ln(q.pts, 2.2, '#a8b99a')); P.roads.forEach(q => ln(q.pts, Math.max(5, q.width), '#d9d6c4')); g.fillStyle = '#d3a184'; P.buildings.forEach(q => poly(q.poly)); g.fillStyle = 'rgba(150,186,92,.75)'; P.trees.forEach(t => { if (t.kind === 'shirish' || t.s > .8) { g.beginPath(); g.arc(t.x, t.z, t.kind === 'shirish' ? 5*t.s : 3.4, 0, 7); g.fill(); } }); g.lineWidth = 1.6; P.rails.forEach(q => ln(q, 2.4, '#1d2a24')); ln(L.p, 7, '#f2b233'); }
  const k = drawMap.k, b = P.site; mg.fillStyle = '#234a36'; mg.fillRect(0, 0, mc.width, mc.height); mg.drawImage(drawMap.base, mc.width/2 - (px-b.x0)*k, mc.height/2 - (pz-b.z0)*k);
  mg.save(); mg.translate(mc.width/2, mc.height/2); mg.rotate(-pl.yaw); mg.scale(dpr, dpr); mg.fillStyle = 'rgba(255,255,255,.22)'; mg.beginPath(); mg.moveTo(0, 0); mg.arc(0, 0, 46, -2.07, -1.07); mg.fill(); mg.fillStyle = '#d7263d'; mg.strokeStyle = '#fff'; mg.lineWidth = 2; mg.beginPath(); mg.moveTo(0, -10); mg.lineTo(7, 8); mg.lineTo(0, 4); mg.lineTo(-7, 8); mg.closePath(); mg.fill(); mg.stroke(); mg.restore();
  mg.save(); mg.scale(dpr, dpr); mg.fillStyle = '#f3ecdb'; mg.font = '600 15px "Hind Siliguri"'; mg.textAlign = 'right'; mg.fillText(lang === 'bn' ? 'উ ↑' : 'N ↑', w-9, 19); mg.restore();
  const s = L.project(px, pz), T = S[lang]; let near = null; for (const p of PL) if (!p.key) { const d = Math.hypot(p.x-px, p.z-pz) - (p.r || 0); if (d < 26 && (!near || d < near.d)) near = { p, d }; }
  if (inside) { $('#where').textContent = inside.d.p ? nm(inside.d.p) : ROOMS.bus[lang]; $('#metres').textContent = ''; return; } $('#where').textContent = s.d < 9 ? T.road : near ? nm(near.p) : roadName(px, pz) || T.off; $('#metres').textContent = s.d < 9 ? `${digits(Math.round(s.s), lang)} / ${digits(Math.round(L.length), lang)} ${T.m}` : '';
}
const jump = (x, z) => { leave(); if (st.mode === 'tour') return; if (st.mode === 'drone') { dr.x = x; dr.z = z; return; } let b = null; for (let k = 0; k < 500; k++) { const a = k*2.4, r = Math.sqrt(k)*1.8, X = x + Math.cos(a)*r, Z = z + Math.sin(a)*r; if (P.onRoad(X, Z, -.6) || P.onPath(X, Z, -.2) || L.project(X, Z).d < 2 || (r > 14 && P.free(X, Z, 1))) { b = [X, Z]; break; } } if (b) { [pl.x, pl.z] = hit.move(...b, 0, 0); fill(pl.x, 2, pl.z); } };
mc.addEventListener('click', () => { closePanels(); $('#bigmap').showModal(); drawBig(); });
const bm = $('#big'); function drawBig() { // whole campus with names; a tap goes there
  if (!drawMap.base) return; const w = bm.clientWidth, h = bm.clientHeight, dpr = Math.min(devicePixelRatio, 2), b = P.site, C = [-960, -1230, 1720, 500], k = Math.min(w/(C[2]-C[0]), h/(C[3]-C[1])); bm.width = w*dpr; bm.height = h*dpr; const g = bm.getContext('2d'); g.scale(dpr, dpr); g.fillStyle = '#234a36'; g.fillRect(0, 0, w, h); const ox = (w - (C[2]-C[0])*k)/2, oy = (h - (C[3]-C[1])*k)/2, X = x => ox + (x-C[0])*k, Y = z => oy + (z-C[1])*k; drawBig.inv = (px, py) => [(px-ox)/k + C[0], (py-oy)/k + C[1]]; g.imageSmoothingQuality = 'high'; g.drawImage(drawMap.base, X(b.x0), Y(b.z0), (b.x1-b.x0)*k, (b.z1-b.z0)*k);
  g.textAlign = 'center'; g.textBaseline = 'middle'; const small = w < 700, fs = small ? 11 : 14; g.font = `600 ${fs}px "Hind Siliguri"`; const used = []; for (const p of [...PL].sort((a, c) => (c.r||0) - (a.r||0))) { if (p.key) continue; let t = nm(p).replace(/ \(.*\)$/, '').replace(/ একাডেমিক ভবন$| Academic Building$/, ''); const tw = g.measureText(t).width + 6, x = X(p.x), y = Y(p.z); g.fillStyle = '#ffd45e'; g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); const r = [x-tw/2, y-fs-6, x+tw/2, y-1]; if (used.some(u => r[0] < u[2] && r[2] > u[0] && r[1] < u[3] && r[3] > u[1])) continue; used.push(r); g.strokeStyle = 'rgba(10,30,20,.9)'; g.lineWidth = 3.5; g.lineJoin = 'round'; g.strokeText(t, x, y-fs*.75); g.fillStyle = '#fff8e6'; g.fillText(t, x, y-fs*.75); }
  const c = inside ? inside.d : st.mode === 'drone' ? dr : pl; g.save(); g.translate(X(c.x), Y(c.z)); g.rotate(-pl.yaw); g.fillStyle = '#e3263f'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 9); g.lineTo(0, 4); g.lineTo(-8, 9); g.closePath(); g.fill(); g.stroke(); g.restore(); }
bm.addEventListener('click', e => { const r = bm.getBoundingClientRect(), [x, z] = drawBig.inv(e.clientX-r.left, e.clientY-r.top); let n = null; for (const p of PL) if (!p.key) { const d = Math.hypot(p.x-x, p.z-z); if (d < Math.max(24, (p.r||0)) && (!n || d < n.d)) n = { d, p }; } $('#bigmap').close(); if (n && st.mode !== 'drone') goTo(n.p); else jump(x, z); }); $('#closeMap').onclick = () => $('#bigmap').close();

// ---------- labels ----------
const v3 = new THREE.Vector3();
function drawLabels() { const w = innerWidth, h = innerHeight, used = []; const it = labels.map(l => ({ l, d: Math.hypot(l.p.x-cam.position.x, l.p.z-cam.position.z) })).sort((a, b) => a.d - b.d); for (const { l, d } of it) { v3.set(l.p.x, l.p.y || 6, l.p.z).project(cam); let on = v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1 && d < (st.mode === 'drone' ? 330 : 135); const x = (v3.x+1)/2*w, y = (1-v3.y)/2*h; if (on && used.some(u => Math.abs(u[0]-x) < 170 && Math.abs(u[1]-y) < 44)) on = false; if (on && used.length > 6) on = false; if (on) { used.push([x, y]); l.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-140%)`; } l.e.style.display = on ? '' : 'none'; } }

// ---------- loop ----------
const perf = { t: 0, n: 0, fps: 0, bad: 0 }; let last = 0, fr = 0; 
function frame(now) {
  requestAnimationFrame(frame); if (!st.ready) return; const raw = (now-last)/1000; last = now; const dt = Math.min(.05, Math.max(.001, raw)); render(now/1000, dt, now);
  if (autoQ) adapt(raw); if (raw < 1) { perf.t += raw; perf.n++; } if (perf.t > 2.5) { perf.fps = perf.n/perf.t; body.dataset.fps = perf.fps.toFixed(1); perf.t = perf.n = 0; }
}
function render(t, dt) {
  U.uTime.value = t; if (G.waterM?.userData.t) G.waterM.userData.t.value = t; const q = Q[ql];
  if (shot) { cam.position.set(...shot.p); cam.lookAt(...shot.l); } else if (st.started) step(dt); else { const s = 60 + Math.sin(t*.03)*34, p = L.at(s, .4), e = L.at(s+40, -1); cam.position.set(p.x, 2.1, p.z); cam.lookAt(e.x, 7.6 + (innerWidth < innerHeight ? -5 : 0), e.z); }
  const av = st.started && st.mode === 'third' && !shot ? { look: AVATAR[fig], x: pl.x, y: sitting ? 0 : pl.y, z: pl.z, yaw: pl.face + Math.PI/2, ph: pl.ph, amp: pl.amp, sit: !!sitting, sip: sitting ? Math.sin(Math.min(1, sitting.sip)*Math.PI) : 0 } : null;
  clock = t; if (fr % 6 === 0) showDoor(); if (play && !inside) playTick(t, dt); if (st.started) guideTick(t, dt); if (fr % 8 === 0 || shot) { const p = cam.position, R = [130, 190, 330, 1e9][ql]*(p.y > 14 ? 2.2 : 1); for (const [m, x, z, r] of details) m.visible = Math.hypot(x-p.x, z-p.z) - r < R; } // small things far away are left out on slower machines
  if (inside) { cam.near = .06; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); inside.R.update(t, dt, cam.position, av); renderer.toneMappingExposure = 1; renderer.render(inside.R.scene, cam); if (fr++ % 3 === 0) drawMap(); return; }
  cam.near = cam.position.y > 14 ? .6 : .12; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); sky.update(dt, cam.position); prop.setLamp(U.uLamp.value); P.rim.visible = cam.position.y < 26; ext.update(t, dt, cam.position); forest.update(cam); if (bld.update(cam.position, st.mode === 'drone' || st.mode === 'tour' ? Math.max(150, q.bld) : q.bld)) forest.key = ''; G.litter.update(cam.position, q.reach, q.dens); litter2.update(cam.position, q.reach, q.dens); leavesFx.me.visible = cam.position.y < 14 && ql > 0; if (leavesFx.me.visible) leavesFx.update(t, cam.position, L);
  crowd.update(t, dt, cam.position, av);
  if (q.sh && fr % q.sh === 0) renderer.shadowMap.needsUpdate = true; renderer.render(scene, cam); if (fr++ % 3 === 0 && st.started) drawMap(); if (st.started) drawLabels();
}
build().catch(e => { console.error(e); $('#go').textContent = 'WebGL?'; }); requestAnimationFrame(frame);
// Test hooks used by scripts/screenshots.mjs
$('#door').onclick = e => { useDoor(); e.currentTarget.blur(); };
window.__tour = { get play() { return play; }, get fig() { return fig; }, get auto() { return auto; }, get side() { return side; }, get sitting() { return sitting; }, get arrows() { return arrows; }, get nav() { return nav; }, get patrol() { return patrol; }, sound, stepOnce: step, walkTo, halt, sit, tap, stroll, stand, get DOORS() { return DOORS; }, get inside() { return inside; }, enter, leave, room, P, scene, PL, bld, st, pl, dr, cam, L, get hit() { return hit; }, renderer, setMode, goTo, get q() { return ql; }, set q(v) { quality(v); }, shot(p, l) { if (inside && inside.keep !== true && arguments.length < 3 && Math.hypot(p?.[0] ?? 0, p?.[2] ?? 0) > 40) leave(); shot = p ? { p, l } : null; if (p) fill(p[0], p[1], p[2]); }, time(n) { st.time = n; sky.set(n, true); text(); }, fog(v) { sky.setFog(v, true); }, info: () => renderer.info.render };
