// Counts visits; can also serve the tour itself (ASSETS). SITES lists the other addresses whose pages may connect. One Durable Object holds the counter and the optional guest book; its open sockets are the people here now.
import { DurableObject } from 'cloudflare:workers';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/, clean = (s, n) => typeof s === 'string' ? s.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, n) : '';
export class Counter extends DurableObject {
  constructor(ctx, env) { super(ctx, env); ctx.blockConcurrencyWhile(async () => { ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS visitor (id TEXT PRIMARY KEY, name TEXT NOT NULL DEFAULT "", session TEXT NOT NULL DEFAULT "", first INTEGER NOT NULL, last INTEGER NOT NULL)'.replaceAll('""', "''")); }); }
  async fetch() { const [a, b] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(b); return new Response(null, { status: 101, webSocket: a }); }
  state(gone) { return JSON.stringify({ now: new Set(this.ctx.getWebSockets().filter(w => w !== gone).map(w => w.deserializeAttachment()?.id).filter(Boolean)).size, total: this.ctx.storage.sql.exec('SELECT COUNT(*) AS n FROM visitor').one().n }); }
  tell(gone) { const m = this.state(gone); for (const w of this.ctx.getWebSockets()) if (w !== gone && w.deserializeAttachment()) try { w.send(m); } catch {} }
  webSocketMessage(ws, m) {
    let d; try { d = typeof m === 'string' && m.length < 1000 ? JSON.parse(m) : null; } catch {} if (d?.t !== 'hello' || !UUID.test(d.id)) return ws.close(1008, 'bad message');
    const was = ws.deserializeAttachment(), n = (was?.n || 0) + 1; if (n > 20 || was && was.id !== d.id) return ws.close(1008, 'too many'); const t = Date.now();
    this.ctx.storage.sql.exec('INSERT INTO visitor (id, name, session, first, last) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET name = excluded.name, session = excluded.session, last = excluded.last', d.id, clean(d.name, 40), clean(d.session, 20), t, t); ws.serializeAttachment({ id: d.id, n }); this.tell();
  }
  webSocketClose(ws) { this.tell(ws); }
  webSocketError(ws) { this.tell(ws); }
  names() { return this.ctx.storage.sql.exec("SELECT name, session, first, last FROM visitor WHERE name <> '' OR session <> '' ORDER BY last DESC LIMIT 5000").toArray(); }
}
const same = async (a, b) => { const h = s => crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); const [x, y] = await Promise.all([h(a), h(b)]); return crypto.subtle.timingSafeEqual(x, y); };
export default {
  async fetch(q, env) {
    const u = new URL(q.url), c = env.COUNTER.getByName('ru-campus');
    if (u.pathname === '/live/ws') { if (q.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 }); if (![u.origin, ...(env.SITES || '').split(' ')].includes(q.headers.get('Origin'))) return new Response('forbidden', { status: 403 }); return c.fetch(q); }
    // Guest book for the owner only: Authorization: Bearer <OWNER_KEY>
    if (u.pathname === '/live/names') { const k = (q.headers.get('Authorization') || '').replace(/^Bearer /, ''); if (!env.OWNER_KEY || !k || !await same(k, env.OWNER_KEY)) return new Response('forbidden', { status: 403 }); return Response.json(await c.names(), { headers: { 'Cache-Control': 'no-store' } }); }
    return env.ASSETS ? env.ASSETS.fetch(q) : new Response('RU tour visitor counter', { status: u.pathname === '/' ? 200 : 404 });
  },
};
