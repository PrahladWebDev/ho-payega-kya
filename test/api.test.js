import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../lib/app.js';
import { GAMES } from '../lib/games.js';
import { Store } from '../lib/store.js';
import { Tokens } from '../lib/tokens.js';

let server, url, clock = Date.now(), store;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hpk-'));
const listen = (limits) => new Promise((ok) => {
  const app = createApp({ store, tokens: new Tokens('t'.repeat(40), () => clock), publicUrl: 'https://example.test/', limits });
  const s = app.listen(0, '127.0.0.1', () => ok([s, `http://127.0.0.1:${s.address().port}`]));
});
const post = (p, body, headers = {}, u = url) => fetch(u + p, {
  method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body)
});
const begin = async (game = 'boss') => (await (await post('/api/start', { game })).json()).token;

before(async () => { store = new Store(path.join(dir, 's.json'), Object.keys(GAMES)); [server, url] = await listen({ api: 100000, start: 100000 }); });
after(() => { server.close(); store.close(); fs.rmSync(dir, { recursive: true, force: true }); });

test('a normal run counts once', async () => {
  const token = await begin(); clock += 60_000;
  const r = await post('/api/finish', { token, jugaad: 1 });
  assert.equal(r.status, 200);
  assert.equal(store.games.boss.hist[80], 1);              // 60 s + one 20 s jugaad
  assert.equal((await post('/api/finish', { token })).status, 400);
  assert.equal(store.games.boss.wins, 1);
});
test('impossible, forged, expired and edited runs are refused', async () => {
  const fast = await begin(); clock += 1000;
  assert.equal((await (await post('/api/finish', { token: fast })).json()).error, 'too_fast');
  const t = await begin(); clock += 60_000;
  const p = t.split('.');
  for (const bad of [[p[0], '1000', p[2], p[3]].join('.'), ['upi', ...p.slice(1)].join('.'), t + 'x', 'a.b.c.d', '', 5, null, { a: 1 }, ['x'], 'x'.repeat(900)])
    assert.equal((await post('/api/finish', { token: bad })).status, 400);
  for (const jugaad of [-1, 8, 1.5, '1', {}, [1]]) assert.equal((await post('/api/finish', { token: await begin(), jugaad })).status, 400);
  const old = await begin(); clock += 3_700_000;
  assert.equal((await post('/api/finish', { token: old })).status, 400);
});
test('odd input never causes a server error', async () => {
  for (const game of ['__proto__', 'constructor', 'toString', '', null, 1, {}, ['boss'], 'boss '])
    assert.equal((await post('/api/start', { game })).status, 400);
  for (const body of ['{', 'null', '[]', '"x"', '{"__proto__":{"game":"boss"}}']) assert.equal((await post('/api/start', body)).status, 400);
  assert.equal((await post('/api/start', { game: 'boss', pad: 'x'.repeat(5000) })).status, 413);
  assert.equal((await post('/api/start', 'game=boss', { 'content-type': 'application/x-www-form-urlencoded' })).status, 415);
  assert.equal((await post('/api/start', '{"game":"boss"}', { 'content-type': 'text/plain' })).status, 415);
});
test('link previews are correct and cannot carry injected HTML', async () => {
  const html = await (await fetch(url + '/r/boss/192')).text();
  assert.match(html, /3m 12s lage chutti/);
  assert.match(html, /https:\/\/example\.test\/img\/og-boss\.png/);
  assert.doesNotMatch(html, /\{\{/);
  for (const p of ['/r/boss/%3Cscript%3E', '/r/boss/0', '/r/boss/99999', '/r/boss/1e3', '/r/nope/10', '/g/__proto__', '/g/%22%3E%3Cimg%3E']) {
    const r = await fetch(url + p); assert.equal(r.status, 404, p);
    assert.doesNotMatch(await r.text(), /%3C|<script>|"><img>/i);
  }
});
test('robots.txt lets X read result links', async () => {
  assert.doesNotMatch(await (await fetch(url + '/robots.txt')).text(), /Disallow: \/(r|g|img)?\s*$/m);
});
test('private files cannot be read', async () => {
  for (const p of ['/.env', '/server.js', '/lib/app.js', '/..%2f.env', '/%2e%2e/.env', '/img/..%2f..%2fpackage.json', '/data/stats.json', '/%00'])
    assert.ok([400, 403, 404].includes((await fetch(url + p)).status), p);
});
test('security headers are set', async () => {
  const r = await fetch(url + '/');
  const csp = r.headers.get('content-security-policy');
  assert.match(csp, /default-src 'none'/); assert.match(csp, /frame-ancestors 'none'/); assert.doesNotMatch(csp, /unsafe/);
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(r.headers.get('x-powered-by'), null);
  assert.equal((await fetch(url + '/api/stats', { headers: { origin: 'https://evil.test' } })).headers.get('access-control-allow-origin'), null);
});
test('flooding is limited', async () => {
  const [s, u] = await listen({ api: 1000, start: 5 });
  const codes = [];
  for (let i = 0; i < 8; i++) codes.push((await post('/api/start', { game: 'upi' }, {}, u)).status);
  assert.deepEqual(codes.slice(5), [429, 429, 429]);
  s.close();
});
test('stats survive a restart, and a broken file is kept aside', () => {
  const f = path.join(dir, 'x.json');
  const a = new Store(f, ['boss']); a.start('boss'); a.win('boss', 42); a.close();
  const b = new Store(f, ['boss']); assert.equal(b.games.boss.hist[42], 1); b.close();
  fs.writeFileSync(f, '{oops');
  const c = new Store(f, ['boss']); assert.equal(c.games.boss.plays, 0); c.close();
  assert.ok(fs.readdirSync(dir).some((n) => n.startsWith('x.json.broken-')));
});
