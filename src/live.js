// Visitor count and optional guest book. Works only when the site was built with a live address (VITE_LIVE, see server/README.md);
// without one nothing is sent anywhere and no number is shown.
const API = import.meta.env.VITE_LIVE || '';
const get = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, put = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch {} };
export const live = {
  on: !!API, now: 0, total: 0, name: get('name'), session: get('session'),
  remember(name, session) { this.name = name.trim().slice(0, 40); this.session = session.trim().slice(0, 20); put('name', this.name); put('session', this.session); if (this.ws?.readyState === 1) this.hello(); },
  hello() { this.ws.send(JSON.stringify({ t: 'hello', id: this.id, name: this.name, session: this.session })); },
  start(show) {
    if (!API || this.id) return; this.id = get('visitor'); if (!/^[0-9a-f-]{36}$/.test(this.id)) { this.id = crypto.randomUUID?.() || '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c/4).toString(16)); put('visitor', this.id); }
    let wait = 2000; const open = () => { const u = new URL(API.replace(/\/$/, '') + '/ws', location.href); u.protocol = u.protocol.replace('http', 'ws'); const w = this.ws = new WebSocket(u); w.onopen = () => { wait = 2000; this.hello(); }; w.onmessage = e => { try { const d = JSON.parse(e.data); if (Number.isFinite(d.now) && Number.isFinite(d.total)) { this.now = d.now; this.total = d.total; show(); } } catch {} }; w.onclose = () => { this.now = 0; show(); setTimeout(open, wait); wait = Math.min(60000, wait*2); }; }; open();
  },
};
