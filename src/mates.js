// Friends on other computers: everybody who opens the same room code sees the others walk, sit and wave.
// Works only when the site was built with a room address (VITE_ADDA, see server/README.md). Only the name typed in the
// dialog, the chosen figure and the position on the campus are passed on; the server stores nothing.
import { AVATAR } from './world/people.js';
const API = import.meta.env.VITE_ADDA ?? '', ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', turn = a => Math.atan2(Math.sin(a), Math.cos(a));
export const SAY = [['দোস্ত, কই তুই?', 'Where are you, dost?'], ['আমি আসতেছি, দাঁড়া!', 'I am coming, wait!'], ['চল, ইবলিশ চত্বরে বসি', 'Let us sit at Iblish Chattar'], ['চা খাবি? আজ তুই খাওয়াবি', 'Tea? You are paying today'], ['চল ডাইনিংয়ে যাই', 'Let us go to the dining room'], ['ক্লাস আছে, পালাই!', 'I have a class, got to run!'], ['হা হা হা!', 'Ha ha ha!'], ['প্রক্টর আসতেছে, দৌড়া!', 'The proctor is coming, run!'], ['আবার দেখা হবে, দোস্ত', 'See you again, dost']];
const TOP = [0x3c74a6, 0xe0a030, 0x6a4c93, 0x2f8277, 0xc2456b, 0x8fae5a, 0xd9694a, 0xe9e6dc];
export class Mates {
  constructor(on) { this.on = on; this.all = new Map(); this.code = ''; this.state = 'off'; this.T = 0; this.last = ''; this.lastT = -9; }
  static get ready() { return API !== ''; }
  static code() { return Array.from(crypto.getRandomValues(new Uint8Array(5)), b => ABC[b & 31]).join(''); }
  static valid(c) { c = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return /^[A-HJ-NP-Z2-9]{5}$/.test(c) ? c : ''; }
  join(code, name, fig, place = '') { this.leave(); Object.assign(this, { place, code, name, fig, tries: 0, want: true }); this.open(); }
  open() {
    this.state = 'wait'; const u = new URL(API.replace(/\/$/, '') + '/adda/' + this.code, location.href); u.protocol = u.protocol.replace('http', 'ws'); const w = this.ws = new WebSocket(u); this.on('state');
    w.onopen = () => w.send(JSON.stringify({ t: 'hi', n: this.name, f: this.fig === 'f' ? 'f' : 'm' })); w.onmessage = e => { if (w !== this.ws || e.data === 'pong') return; let d; try { d = JSON.parse(e.data); } catch { return; } this.take(d); };
    w.onclose = () => { if (w !== this.ws) return; this.all.clear(); if (!this.want) return; if (++this.tries > 6) { this.want = false; this.state = 'off'; this.on('lost'); return; } this.state = 'wait'; this.on('state'); this.again = setTimeout(() => this.want && this.open(), 800*this.tries); };
  }
  add(q) { const a = AVATAR[q.f] || AVATAR.m, o = { i: q.i, name: String(q.n || '?').slice(0, 20), look: { ...a, top: TOP[(q.i*3 + 1)%8] }, x: 0, z: 0, y: 0, yaw: 0, ph: 0, amp: 0, sit: 0, room: '', seen: false, said: -1, until: 0, met: false, g: q.g || 0, v: 0, still: 9 }; this.all.set(q.i, o); return o; }
  take(d) {
    if (d.t === 'full') { this.want = false; this.state = 'off'; return this.on('full'); }
    if (d.t === 'you') { this.me = d.i; this.state = 'on'; this.tries = 0; this.last = ''; this.all.clear(); for (const q of d.all || []) this.add(q); if (d.w) { this.place = d.w; this.on('at', null); } else if (this.place) this.send({ t: 'at', w: this.place }); return this.on('state'); }
    if (d.t === 'in') { const o = this.add(d); this.last = ''; return this.on('in', o); } const o = this.all.get(d.i); if (!o) return;
    if (d.t === 'out') { this.all.delete(d.i); return this.on('out', o); } if (d.t === 'say') { o.said = d.k; o.until = this.T + 6; return this.on('say', o); } if (d.t === 'at') { this.place = d.w; return this.on('at', o); } if (d.t === 'g') { if (d.v === 2) for (const q of this.all.values()) if (q.g === 2) q.g = 1; o.g = d.v; return this.on('g', o); } if (d.t === 'boom') return this.on('boom', o, d.b);
    if (d.t === 'p' && Array.isArray(d.p)) { const [x, z, y, yaw, sit, room] = d.p, first = !o.seen || room !== o.room || Math.hypot(x-o.x, z-o.z) > 14; Object.assign(o, { tx: x, tz: z, ty: y, tyaw: yaw, sit, room, seen: true }); if (first) Object.assign(o, { x, z, y, yaw }); }
  }
  send(m) { if (this.state === 'on' && this.ws.readyState === 1) this.ws.send(JSON.stringify(m)); }
  /** Fixes where everybody meets. */
  meetAt(w) { this.place = w; this.send({ t: 'at', w }); }
  say(k) { this.send({ t: 'say', k }); this.mine = { k, until: this.T + 5 }; }
  leave() { this.want = false; clearTimeout(this.again); const w = this.ws; this.ws = null; if (w) try { w.close(1000); } catch {} this.all.clear(); if (this.state !== 'off') { this.state = 'off'; this.on('state'); } }
  /** me: [x, z, y, yaw, sit, room] of the visitor; sent at most six times a second and only when it changed. */
  update(dt, me) {
    this.T += dt; if (this.state !== 'on') return; const s = JSON.stringify(me.map(v => typeof v === 'number' ? Math.round(v*50)/50 : v)); const c = performance.now()/1000; if (s !== this.last && c - this.lastT > .16) { this.last = s; this.lastT = c; this.send({ t: 'p', p: JSON.parse(s) }); } if (this.T - (this.pt || 0) > 25) { this.pt = this.T; if (this.ws.readyState === 1) this.ws.send('ping'); }
    for (const o of this.all.values()) { if (!o.seen) continue; const k = 1 - Math.exp(-dt*7), x = o.x, z = o.z; o.x += (o.tx-x)*k; o.z += (o.tz-z)*k; o.y += (o.ty-o.y)*k; o.yaw += turn(o.tyaw-o.yaw)*k; const v = Math.hypot(o.x-x, o.z-z)/Math.max(dt, .001); o.v = v; o.still = v > .25 ? 0 : o.still + dt; o.ph += Math.min(v, 5.6)*dt*2.45; o.amp += (Math.min(1.25, v > .12 ? v/2.6 : 0) - o.amp)*(1 - Math.exp(-dt*9)); }
  }
  /** Those who walk together with the visitor; the one who goes ahead has g = 2. */
  get pals() { return [...this.all.values()].filter(q => q.g && q.seen); }
  /** Figures of the friends who are in the same place as the visitor ('' outdoors, otherwise room@building). */
  people(room, me, sitting) { const o = []; for (const q of this.all.values()) { if (!q.seen || q.room !== room || q.sit === 3) continue; let { x, z } = q; const yaw = q.yaw + Math.PI/2; if (q.sit) { if (sitting && Math.hypot(x-me.x, z-me.z) < .4) { x += Math.cos(q.yaw)*.62; z -= Math.sin(q.yaw)*.62; } const g = q.sit === 2; o.push({ look: q.look, x, y: q.y + (g ? -.43 : 0) + .56 - q.look.h*.865, z, yaw, j: g ? { sit: 1, lean: .05, hip: [2.05, 1.95], knee: [-1.25, -1.05], arm: [.75, .6], elb: [.8, .75] } : { sit: 1, lean: .05, hip: [1.5, 1.5], knee: [-1.45, -1.4], arm: [.55, .5], elb: [.7, .8] } }); } else if (q.wave > this.T && q.amp < .3) o.push({ look: q.look, x, y: q.y + .02, z, yaw, j: { lean: -.03, hip: [.03, -.03], knee: [-.03, -.03], arm: [.15, 2.6], elb: [.2, .5 + Math.sin(this.T*9)*.35], out: .15 } }); else o.push({ look: q.look, x, y: q.y + .02, z, yaw, ph: q.ph, amp: q.amp }); } return o; }
}
