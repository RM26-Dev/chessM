// Parties entre amis en direct (WebRTC via PeerJS, connexion directe entre appareils)
const rid = () => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);

const PING_MS = 3000, LOST_MS = 30000, SIGNAL_MS = 12000;

export class Online {
  constructor(on) { this.on = on; this.peer = null; this.conn = null; this.isHost = false; this.closed = false; }

  _peer() {
    return new Promise((res, rej) => {
      if (!window.Peer) return rej(new Error('Module en ligne indisponible'));
      const p = new window.Peer('echecs-' + rid(), { debug: 0 });
      let opened = false;
      const to = setTimeout(() => { p.destroy(); rej(new Error('timeout')); }, SIGNAL_MS);
      p.on('open', () => { clearTimeout(to); opened = true; res(p); });
      p.on('disconnected', () => { if (!p.destroyed && !this.closed) try { p.reconnect(); } catch {} });
      p.on('error', err => {
        if (!opened) { clearTimeout(to); return rej(err); }
        if (err.type === 'peer-unavailable' && !this.isHost) return; // géré par les tentatives de join
        this.on.error?.(err);
      });
    });
  }

  async host() {
    this.isHost = true;
    this.peer = await this._peer();
    this.peer.on('connection', c => {
      if (this.conn && this.conn.open) { c.on('open', () => { c.send({ t: 'busy' }); setTimeout(() => c.close(), 500); }); return; }
      this._setup(c);
    });
    return this.peer.id;
  }

  // Le guest réessaie pendant 60 s (l'hôte peut être en arrière-plan sur mobile)
  async join(id) {
    this.isHost = false;
    this.peer = await this._peer();
    const t0 = Date.now();
    while (!this.closed && Date.now() - t0 < 60000) {
      const c = this.peer.connect(id, { reliable: true });
      const ok = await new Promise(res => {
        const to = setTimeout(() => res(false), 6000);
        c.on('open', () => { clearTimeout(to); res(true); });
        c.on('error', () => { clearTimeout(to); res(false); });
      });
      if (ok) { this._setup(c, true); return; }
      try { c.close(); } catch {}
    }
    if (!this.closed) throw new Error('timeout');
  }

  _setup(c, alreadyOpen = false) {
    this.conn = c;
    const opened = () => { this._watch(c); this.on.open?.(); };
    if (alreadyOpen) opened(); else c.on('open', opened);
    c.on('data', d => { this.seen = Date.now(); if (d?.t === 'ping') { this.pings = true; return; } if (d && typeof d === 'object' && typeof d.t === 'string') this.on.data?.(d); });
    c.on('close', () => { if (this.conn === c) { this.conn = null; if (!this.closed) this.on.close?.(); } });
  }

  // Coupure brutale (batterie, réseau) : WebRTC ne la signale pas toujours, on surveille le silence
  _watch(c) {
    clearInterval(this.timer);
    this.pings = false; this.seen = Date.now();
    let tick = Date.now();
    this.send({ t: 'ping' });
    this.timer = setInterval(() => {
      const now = Date.now();
      if (this.conn !== c) { clearInterval(this.timer); return; }
      if (now - tick > PING_MS * 3) this.seen = now; // page mise en veille : on laisse le temps de reprendre
      tick = now;
      this.send({ t: 'ping' });
      if (this.pings && now - this.seen > LOST_MS) c.close();
    }, PING_MS);
  }

  send(o) { try { if (this.conn && this.conn.open) this.conn.send(o); } catch {} }

  close() {
    this.closed = true;
    clearInterval(this.timer);
    try { this.conn?.close(); } catch {}
    try { this.peer?.destroy(); } catch {}
    this.conn = this.peer = null;
  }
}
