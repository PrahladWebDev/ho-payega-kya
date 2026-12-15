import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './lib/app.js';
import { GAMES } from './lib/games.js';
import { Store } from './lib/store.js';
import { Tokens } from './lib/tokens.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const envFile = path.join(ROOT, '.env');
if (fs.existsSync(envFile)) {
  for (const row of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = row.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^(["'])(.*)\1$/, '$2');
  }
}

const production = process.env.NODE_ENV === 'production';
const port = Number(process.env.PORT || 4210);
const host = process.env.HOST || (production ? '127.0.0.1' : '0.0.0.0');
const publicUrl = process.env.PUBLIC_URL || 'https://hopayega.prahladsingh.in';
const secret = process.env.RUN_SECRET || 'dev-only-secret';

if (production) {
  const problems = [];
  if (!process.env.RUN_SECRET || secret.length < 32 || /change|dev-only/i.test(secret)) problems.push('RUN_SECRET must be a random string of 32+ characters');
  if (!/^https:\/\//.test(publicUrl)) problems.push('PUBLIC_URL must be your https:// address');
  if (problems.length) { console.error('Not starting:\n- ' + problems.join('\n- ')); process.exit(1); }
}

const store = new Store(path.join(ROOT, 'data', 'stats.json'), Object.keys(GAMES));
const app = createApp({ store, tokens: new Tokens(secret), publicUrl, production });
const server = app.listen(port, host, () => {
  console.log(`Ho Payega Kya? is running. Open http://localhost:${port} on this computer.`);
  console.log(`Shared links use ${publicUrl}`);
});

// slow or silent connections are dropped instead of piling up
server.requestTimeout = 15_000;
server.headersTimeout = 10_000;

let closing = false;
function stop() {
  if (closing) return;
  closing = true;
  server.close(() => { store.close(); process.exit(0); });
  server.closeIdleConnections();
  setTimeout(() => { store.close(); process.exit(0); }, 4000).unref();
}
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
