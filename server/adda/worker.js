// Rooms in which up to eight friends see each other walk on the campus. One Durable Object per room code; it only passes
// messages on. Nothing is written to storage: when the last one leaves, the room is gone.
import { DurableObject } from 'cloudflare:workers';
const MAX = 8, CODE = /^[A-HJ-NP-Z2-9]{5}$/, clean = (s, n) => typeof s === 'string' ? s.replace(/[\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069<>]/g, '').trim().slice(0, n) : '';
const num = (v, a, b) => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b, near = v => Math.round(v*100)/100;
export class Room extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.load = new WeakMap(); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); }
  async fetch() {
    const [a, b] = Object.values(new WebSocketPair()); if (this.ctx.getWebSockets().length >= MAX) { b.accept(); b.send('{"t":"full"}'); b.close(1013, 'full'); return new Response(null, { status: 101, webSocket: a }); }
    this.ctx.acceptWebSocket(b); return new Response(null, { status: 101, webSocket: a });
  }
  all(not) { return this.ctx.getWebSockets().filter(w => w !== not).map(w => [w, w.deserializeAttachment()]).filter(q => q[1]); }
  tell(m, not) { const s = JSON.stringify(m); for (const [w] of this.all(not)) try { w.send(s); } catch {} }
  webSocketMessage(ws, m) {
    const t = Date.now(), q = this.load.get(ws) || { n: 40, t }; q.n = Math.min(40, q.n + (t - q.t)*.015); q.t = t; this.load.set(ws, q); if (--q.n < 0) return ws.close(1008, 'too many');
    let d; try { d = typeof m === 'string' && m.length < 400 ? JSON.parse(m) : null; } catch {} if (!d || typeof d !== 'object') return ws.close(1008, 'bad message'); const me = ws.deserializeAttachment();
    if (d.t === 'hi') { if (me) return; const used = new Set(this.all(ws).map(q => q[1].i)); let i = 0; while (used.has(i)) i++; const who = { i, n: clean(d.n, 20) || '?', f: d.f === 'f' ? 'f' : 'm' }; ws.serializeAttachment(who); ws.send(JSON.stringify({ t: 'you', i, all: this.all(ws).map(q => q[1]) })); this.tell({ t: 'in', ...who }, ws); return; }
    if (!me) return ws.close(1008, 'say hi first');
    if (d.t === 'p') { const p = d.p; if (!Array.isArray(p) || p.length !== 6 || !num(p[0], -3000, 3000) || !num(p[1], -3000, 3000) || !num(p[2], -5, 30) || !num(p[3], -1e4, 1e4) || !(p[4] === 0 || p[4] === 1 || p[4] === 2) || typeof p[5] !== 'string' || !/^([a-z]{1,12}@[\w]{0,16})?$/.test(p[5])) return; const v = [...p.slice(0, 4).map(near), p[4], p[5]]; return this.tell({ t: 'p', i: me.i, p: v }, ws); }
    if (d.t === 'say' && Number.isInteger(d.k) && d.k >= 0 && d.k < 40) return this.tell({ t: 'say', i: me.i, k: d.k }, ws);
    if (d.t === 'boom' && typeof d.b === 'string' && /^\w{1,16}$/.test(d.b)) return this.tell({ t: 'boom', i: me.i, b: d.b }, ws);
  }
  gone(ws) { const me = ws.deserializeAttachment(); if (me) { ws.serializeAttachment(null); this.tell({ t: 'out', i: me.i }, ws); } }
  webSocketClose(ws) { this.gone(ws); }
  webSocketError(ws) { this.gone(ws); }
}
export default {
  async fetch(q, env) {
    const u = new URL(q.url), m = u.pathname.match(/^\/adda\/([^/]+)$/);
    if (m) { if (!CODE.test(m[1])) return new Response('bad code', { status: 400 }); if (q.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 }); if (![u.origin, ...(env.SITES || '').split(' ')].includes(q.headers.get('Origin'))) return new Response('forbidden', { status: 403 }); return env.ROOM.getByName(m[1]).fetch(q); }
    return new Response('RU tour adda rooms', { status: u.pathname === '/' ? 200 : 404 });
  },
};
