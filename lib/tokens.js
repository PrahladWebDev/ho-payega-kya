// A run token proves when a game started. It is signed, works once and expires.
import crypto from 'node:crypto';

const MAX_AGE = 60 * 60 * 1000;
const MAX_USED = 300_000;

export class Tokens {
  constructor(secret, now = Date.now) { this.secret = secret; this.now = now; this.used = new Map(); }
  sign(body) { return crypto.createHmac('sha256', this.secret).update(body).digest('base64url'); }
  issue(game) {
    const body = `${game}.${this.now()}.${crypto.randomBytes(9).toString('base64url')}`;
    return `${body}.${this.sign(body)}`;
  }
  /** Returns { game, ms } or null. A token is accepted only once. */
  redeem(token) {
    if (typeof token !== 'string' || token.length > 160) return null;
    const p = token.split('.');
    if (p.length !== 4) return null;
    const body = p.slice(0, 3).join('.');
    const given = Buffer.from(p[3]), want = Buffer.from(this.sign(body));
    if (given.length !== want.length || !crypto.timingSafeEqual(given, want)) return null;
    const now = this.now(), ms = now - Number(p[1]);
    if (!(ms >= 0 && ms <= MAX_AGE)) return null;
    this.sweep(now);
    if (this.used.has(p[2]) || this.used.size >= MAX_USED) return null;
    this.used.set(p[2], now + MAX_AGE - ms);   // remember it until it would have expired anyway
    return { game: p[0], ms };
  }
  sweep(now) {
    if (now < (this.nextSweep || 0)) return;
    this.nextSweep = now + 30_000;
    for (const [k, exp] of this.used) if (exp <= now) this.used.delete(k);
  }
}
