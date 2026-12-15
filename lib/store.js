// Tiny counter store: kept in memory, written to disk every few seconds.
// It holds totals only. No names, no IP addresses, nothing about a person.
import fs from 'node:fs';
import path from 'node:path';

const BUCKETS = 601;             // finish times in seconds, 0..599, last bucket = 600 or more
const blank = () => ({ plays: 0, wins: 0, hist: new Array(BUCKETS).fill(0) });
const count = (n) => (Number.isSafeInteger(n) && n >= 0 ? n : 0);

export class Store {
  constructor(file, gameIds, flushMs = 10_000) {
    this.file = file; this.dirty = false; this.games = {};
    let saved = {};
    if (fs.existsSync(file)) {
      try { saved = JSON.parse(fs.readFileSync(file, 'utf8')); }
      catch {
        // never overwrite a file we could not read: keep it aside and start clean
        fs.renameSync(file, `${file}.broken-${Date.now()}`);
        console.error('stats file was unreadable, moved aside');
      }
    }
    for (const id of gameIds) {
      const g = blank(), s = saved?.[id];
      if (s) {
        g.plays = count(s.plays); g.wins = count(s.wins);
        if (Array.isArray(s.hist)) for (let i = 0; i < BUCKETS; i++) g.hist[i] = count(s.hist[i]);
      }
      this.games[id] = g;
    }
    fs.mkdirSync(path.dirname(file), { recursive: true });
    this.timer = setInterval(() => this.flush(), flushMs);
    this.timer.unref();
  }
  start(id) { this.games[id].plays++; this.dirty = true; }
  /** Records a win and returns how many percent of earlier winners this run beat (null until there are enough). */
  win(id, seconds) {
    const g = this.games[id], b = Math.min(BUCKETS - 1, Math.max(0, Math.floor(seconds)));
    let slower = 0;
    for (let i = b + 1; i < BUCKETS; i++) slower += g.hist[i];
    const beat = g.wins >= 20 ? Math.round((slower / g.wins) * 100) : null;
    g.wins++; g.hist[b]++; this.dirty = true;
    return beat;
  }
  summary() {
    return Object.fromEntries(Object.entries(this.games).map(([id, g]) => [id, { plays: g.plays, wins: g.wins }]));
  }
  flush() {
    if (!this.dirty) return;
    try {
      const tmp = `${this.file}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(this.games));
      fs.renameSync(tmp, this.file);          // atomic: a crash never leaves half a file
      this.dirty = false;
    } catch (e) { console.error('could not save stats:', e.message); }
  }
  close() { clearInterval(this.timer); this.flush(); }
}
