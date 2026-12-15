import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { GAMES, formatTime } from './games.js';

const PUBLIC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const isGame = (id) => typeof id === 'string' && Object.hasOwn(GAMES, id);

export function createApp({ store, tokens, publicUrl, production = false, limits = {} }) {
  const app = express();
  const base = publicUrl.replace(/\/+$/, '');
  const template = fs.readFileSync(path.join(PUBLIC, 'index.html'), 'utf8');

  app.disable('x-powered-by');
  app.set('trust proxy', 'loopback');         // only Nginx on this machine may tell us the visitor's IP

  app.use(helmet({
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'none'"], scriptSrc: ["'self'"], styleSrc: ["'self'"], fontSrc: ["'self'"],
        imgSrc: ["'self'", 'blob:'], connectSrc: ["'self'"], manifestSrc: ["'self'"],
        baseUri: ["'none'"], formAction: ["'none'"], frameAncestors: ["'none'"], objectSrc: ["'none'"],
        ...(production ? { upgradeInsecureRequests: [] } : {})
      }
    },
    strictTransportSecurity: production ? { maxAge: 15552000, includeSubDomains: false } : false,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    frameguard: { action: 'deny' }
  }));

  // ── API ───────────────────────────────────────────────────────
  // Limits are per IP but roomy: Indian mobile networks put many people behind one address.
  const limiter = (perMinute) => rateLimit({
    windowMs: 60_000, limit: perMinute, standardHeaders: 'draft-7', legacyHeaders: false,
    message: { error: 'slow_down' }
  });
  const api = express.Router();
  api.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  api.use(limiter(limits.api ?? 300));
  api.use((req, res, next) => {
    // JSON only. Other websites cannot send this without a CORS check, which we never allow.
    if (req.method === 'POST' && !req.is('application/json')) return res.status(415).json({ error: 'json_only' });
    next();
  });
  api.use(express.json({ limit: '1kb', strict: true }));

  api.get('/health', (req, res) => res.json({ ok: true }));
  api.get('/stats', (req, res) => { res.set('Cache-Control', 'public, max-age=15'); res.json(store.summary()); });
  api.post('/start', limiter(limits.start ?? 120), (req, res) => {
    const game = req.body?.game;
    if (!isGame(game)) return res.status(400).json({ error: 'unknown_game' });
    store.start(game);
    res.json({ token: tokens.issue(game) });
  });
  api.post('/finish', (req, res) => {
    const run = tokens.redeem(req.body?.token);
    if (!run || !isGame(run.game)) return res.status(400).json({ error: 'bad_token' });
    const g = GAMES[run.game], jugaad = req.body.jugaad ?? 0;
    if (!Number.isInteger(jugaad) || jugaad < 0 || jugaad > g.levels) return res.status(400).json({ error: 'bad_jugaad' });
    // The server measures the time itself, so a fake time from the browser is useless.
    const seconds = run.ms / 1000 + jugaad * 20;
    if (seconds < g.minSeconds) return res.status(400).json({ error: 'too_fast' });
    const beat = store.win(run.game, seconds);
    const { plays, wins } = store.games[run.game];
    res.json({ beat, winRate: plays >= 50 ? Math.min(100, Math.round((wins / plays) * 100)) : null });
  });
  api.use((req, res) => res.status(404).json({ error: 'not_found' }));
  app.use('/api', api);

  // ── Pages: one template, with a link preview for each game and result ──
  const page = (res, { title, description, image, url, status = 200 }) => {
    const v = { TITLE: title, DESCRIPTION: description, IMAGE: `${base}/img/${image}`, URL: `${base}${url}` };
    res.status(status).set('Cache-Control', 'public, max-age=60').type('html')
      .send(template.replace(/\{\{(\w+)\}\}/g, (_, k) => esc(v[k] ?? '')));
  };
  app.get('/', (req, res) => page(res, {
    title: 'Ho Payega Kya? 5 chhote kaam, jo honge nahi', url: '/', image: 'og-home.png',
    description: 'Chutti, tatkal ticket, auto, shaadi aur ₹10 ka UPI. Ek kaam toh karke dikhao.'
  }));
  app.get('/g/:game', (req, res, next) => {
    if (!isGame(req.params.game)) return next();
    const g = GAMES[req.params.game];
    page(res, { title: g.title, description: g.intro, url: `/g/${req.params.game}`, image: `og-${req.params.game}.png` });
  });
  app.get('/r/:game/:seconds', (req, res, next) => {
    const { game, seconds } = req.params;
    if (!isGame(game) || !/^[1-9]\d{0,3}$/.test(seconds)) return next();
    res.set('X-Robots-Tag', 'noindex');         // result links are for sharing, not for search results
    page(res, {
      title: GAMES[game].result(formatTime(Number(seconds))), url: `/r/${game}/${seconds}`, image: `og-${game}.png`,
      description: `${GAMES[game].title} Tumse ho payega?`
    });
  });

  app.get('/index.html', (req, res) => res.redirect(301, '/'));   // the raw template is never served
  app.use(express.static(PUBLIC, {
    index: false, dotfiles: 'ignore', redirect: false,
    setHeaders: (res, file) => {
      res.set('Cache-Control', /\.(woff2|png|ico|svg)$/.test(file) ? 'public, max-age=604800' : 'public, max-age=300');
    }
  }));
  app.use((req, res) => page(res, { status: 404, title: 'Ho Payega Kya?', description: 'Ye page nahi mila.', url: '/', image: 'og-home.png' }));

  // ── Errors: log here, tell the visitor nothing about the inside ──
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const status = err.status >= 400 && err.status < 500 ? err.status : 500;
    if (status === 500) console.error(err);
    res.status(status).json({ error: status === 500 ? 'server_error' : 'bad_request' });
  });
  return app;
}
