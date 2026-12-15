import { GAMES, ORDER } from './games.js';
import { MECHANICS, h, button, rand, refit } from './mechanics.js';
import { face, fakeQr } from './faces.js';
import { sfx, unlock, toggleMute, isMuted } from './sound.js';
import { drawCard } from './card.js';
import { SITE } from './site.js';

const root = document.getElementById('app');
const JUGAAD = 20;                       // seconds added for skipping a level
const JUGAAD_AFTER = 20;                 // seconds before the skip appears
const fmt = (s) => (s >= 60 ? `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s` : `${s}s`);
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(`hpk-${k}`)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(`hpk-${k}`, JSON.stringify(v)); } catch { /* private mode: best times are just not kept */ } }
};
/** The game never depends on the server: if this fails, play simply goes on without stats. */
async function api(path, body) {
  try {
    const r = await fetch(`/api/${path}`, body
      ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(6000) }
      : { signal: AbortSignal.timeout(6000) });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}
const who = (id, mood) => { const d = h('div', { class: 'face' }); d.innerHTML = face(id, mood); return d; };
let current = null;                      // AbortController of the running game
function screen(name, game, ...kids) {
  current?.abort(); current = null;
  document.body.dataset.screen = name;
  if (game) document.body.dataset.game = game; else delete document.body.dataset.game;
  root.replaceChildren(...kids); window.scrollTo(0, 0);
}
const go = (url) => { if (location.pathname !== url) history.pushState(null, '', url); };

// ── home: a wall of hand-painted signs ─────────────────────────
function home() {
  const best = store.get('best') || {}, done = ORDER.filter((id) => best[id]).length;
  const sign = (id, ...inside) => {
    const g = GAMES[id], b = h('button', { type: 'button', class: `sign sign-${id}`, 'aria-label': `${g.title} ${g.goal}. Khelo` }, ...inside,
      best[id] ? h('span', { class: 'done', text: `Best ${fmt(best[id])}` }) : null);
    b.addEventListener('click', () => { go(`/g/${id}`); play(id); });
    return b;
  };
  const name = (id) => h('strong', { text: GAMES[id].title }), goal = (id) => h('span', { class: 'goal', text: GAMES[id].goal });
  const qr = h('span', { class: 'qrpic' }); qr.innerHTML = fakeQr();
  screen('home', null,
    h('header', { class: 'paint' }, h('h1', { text: 'Ho Payega Kya?' }),
      h('p', { text: done === 5 ? 'Paanchon kaam ho gaye. Aap officially jugaadu ho.' : done ? `${done} kaam ho gaya, ${5 - done} baaki hain.` : 'Paanch chhote kaam. Ek bhi seedha nahi hoga.' })),
    h('nav', { class: 'wall', 'aria-label': 'Games' },
      sign('boss', h('span', { class: 'to', text: 'To, The Boss' }), name('boss'), goal('boss'), h('span', { class: 'stamp', text: 'Rejected' }), who('boss', 'shout')),
      sign('tatkal', name('tatkal'), goal('tatkal'), h('span', { class: 'alt', text: 'Waiting list 847' }), who('tatkal', 'smug')),
      sign('auto', who('auto', 'smug'), name('auto'), goal('auto'), h('span', { class: 'plate', text: 'MT 00 NA 4321' })),
      sign('shaadi', who('shaadi', 'grin'), name('shaadi'), goal('shaadi')),
      sign('upi', name('upi'), qr, goal('upi'), who('upi', 'calm'))),
    h('footer', {}, h('p', { text: 'Ye sirf ek game hai. Asli OTP, PIN ya paisa yahan kabhi mat daalna.' }),
      h('p', {}, 'Banaya hai ', h('a', { href: 'https://prahladsingh.in', rel: 'noopener', text: 'Prahlad Singh' }), ' ne')));
}

// ── someone opened a shared link ───────────────────────────────
function invite(id, rival) {
  const g = GAMES[id], b = button(rival ? 'Challenge lo' : g.start, 'primary wide'), other = button('Saare games dekho', 'plain');
  b.addEventListener('click', () => play(id, rival)); other.addEventListener('click', () => { go('/'); home(); });
  screen('invite', id, h('section', { class: 'panel' }, who(id, 'smug'), h('h1', { text: g.title }),
    h('p', { class: 'lead', text: rival ? `Dost ne ${fmt(rival)} mein kar liya. Tum isse jaldi karke dikhao.` : g.goal }), b, other));
}

// ── playing ────────────────────────────────────────────────────
function makeCtx(signal, say, done) {
  const ctx = {
    say, done, sfx,
    miss() { sfx.miss(); try { navigator.vibrate?.(40); } catch { /* not allowed */ } },
    on(el, type, fn) { el.addEventListener(type, fn, { signal, passive: false }); },
    after(ms, fn) { const t = setTimeout(() => { if (!signal.aborted) fn(); }, ms); signal.addEventListener('abort', () => clearTimeout(t), { once: true }); },
    frame(fn) {
      let raf = 0, last = performance.now(), live = true;
      const stop = () => { live = false; cancelAnimationFrame(raf); };
      const tick = (now) => { if (!live) return; const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now; fn(dt); if (live) raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick); signal.addEventListener('abort', stop, { once: true });
      return stop;
    }
  };
  return ctx;
}
async function play(id, rival = 0) {
  unlock();
  const g = GAMES[id], begun = performance.now(), run = api('start', { game: id });
  let jugaad = 0;
  const clock = h('span', { class: 'clock', text: '0s' }), face0 = h('div', { class: 'face' }), bubble = h('p', { class: 'bubble', 'aria-live': 'polite' });
  const steps = h('div', { class: 'progress', role: 'img' }), task = h('h2'), stage = h('div', { class: 'stage' });
  const skip = button(`Jugaad lagao (+${JUGAAD}s)`, 'plain skip'), quit = button('Chhodo', 'plain small'), mute = button('', 'plain small');
  const muteText = () => { mute.textContent = isMuted() ? '🔇' : '🔊'; mute.setAttribute('aria-label', isMuted() ? 'Sound on karo' : 'Sound band karo'); };
  muteText(); mute.addEventListener('click', () => { toggleMute(); muteText(); });
  screen('play', id, h('section', { class: 'game' }, h('div', { class: 'bar' }, quit, clock, mute), steps,
    h('div', { class: 'talk' }, face0, bubble), task, stage, skip));
  const game = current = new AbortController();
  quit.addEventListener('click', () => { go('/'); home(); });
  const seconds = () => Math.max(1, Math.round((performance.now() - begun) / 1000) + jugaad * JUGAAD);
  const tick = setInterval(() => { clock.textContent = fmt(seconds()); clock.classList.toggle('late', rival > 0 && seconds() > rival); }, 250);
  game.signal.addEventListener('abort', () => clearInterval(tick), { once: true });
  window.addEventListener('resize', () => refit(stage), { signal: game.signal });
  const say = (text, mood = 'calm') => { bubble.textContent = text; face0.innerHTML = face(id, mood); };

  for (let i = 0; i < g.levels.length; i++) {
    const [mech, what, line, cfg] = g.levels[i];
    steps.replaceChildren(...g.levels.map((_, k) => h('i', { class: k < i ? 'past' : k === i ? 'now' : '' })));
    steps.setAttribute('aria-label', `Level ${i + 1} of ${g.levels.length}`);
    task.textContent = what; say(line, 'smug');
    stage.replaceChildren(); stage.className = `stage m-${mech}`; for (const k of Object.keys(stage.dataset)) delete stage.dataset[k]; stage.dataset.mech = mech; stage.dataset.level = i + 1;
    skip.hidden = true;
    const level = new AbortController(), end = () => level.abort();
    game.signal.addEventListener('abort', end, { once: true });
    await new Promise((resolve) => {
      let over = false; const finish = () => { if (!over) { over = true; resolve(); } };
      level.signal.addEventListener('abort', finish, { once: true });
      const ctx = makeCtx(level.signal, say, finish);
      ctx.after(JUGAAD_AFTER * 1000, () => { skip.hidden = false; });
      ctx.on(skip, 'click', () => { jugaad++; finish(); });
      MECHANICS[mech](stage, cfg, ctx);
    });
    level.abort(); game.signal.removeEventListener('abort', end);
    if (game.signal.aborted) return;
    if (i < g.levels.length - 1) {
      sfx.level(); stage.replaceChildren(h('p', { class: 'next-up', text: ['Ho gaya?!', 'Arre wah!', 'Itna aasaan nahi hai…', 'Aur bhi hai.', 'Bas thoda aur.'][Math.floor(rand(0, 5))] }));
      skip.hidden = true;
      await new Promise((r) => setTimeout(r, 650));
      if (game.signal.aborted) return;
    }
  }
  const time = seconds();
  clearInterval(tick);
  const done = run.then((r) => (r?.token ? api('finish', { token: r.token, jugaad }) : null));
  result(id, time, rival, done);
}

// ── the twist, then the share card ─────────────────────────────
function result(id, time, rival, done) {
  const g = GAMES[id], best = store.get('best') || {}, record = !best[id] || time < best[id];
  if (record) store.set('best', { ...best, [id]: time });
  const shown = Math.min(time, 9999), url = `${SITE.origin}/r/${id}/${shown}`, text = g.share(fmt(time));
  const stat = h('p', { class: 'stat', 'aria-live': 'polite' }), note = h('p', { class: 'note', 'aria-live': 'polite' });
  const x = h('a', { class: 'btn primary wide', target: '_blank', rel: 'noopener', href: `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, text: 'X par post karo' });
  const wa = h('a', { class: 'btn plain', target: '_blank', rel: 'noopener', href: `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`, text: 'WhatsApp' });
  const card = button('Photo card', 'plain'), copy = button('Link copy karo', 'plain'), again = button('Phir se khelo', 'plain'), next = ORDER[(ORDER.indexOf(id) + 1) % 5];
  const more = button(`Agla: ${GAMES[next].title}`, 'plain wide');
  again.addEventListener('click', () => { go(`/g/${id}`); play(id, rival); });
  more.addEventListener('click', () => { go(`/g/${next}`); play(next); });
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(`${text}\n${url}`); note.textContent = 'Copy ho gaya. Ab dost ko bhejo.'; } catch { note.textContent = url; }
  });
  card.addEventListener('click', async () => {
    card.disabled = true; note.textContent = 'Card ban raha hai…';
    try {
      const blob = await drawCard(id, fmt(time)), file = new File([blob], `ho-payega-kya-${id}.png`, { type: 'image/png' });
      if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { note.textContent = ''; await navigator.share({ files: [file], text: `${text}\n${url}` }); }
      else {
        const a = h('a', { href: URL.createObjectURL(blob), download: file.name }); a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 10_000); note.textContent = 'Card download ho gaya. Post ke saath lagao.';
      }
    } catch (e) { note.textContent = e?.name === 'AbortError' ? '' : 'Card nahi bana. Screenshot le lo.'; }
    card.disabled = false;
  });
  const versus = rival ? h('p', { class: 'versus', text: time < rival ? `Dost haar gaya! Uska time ${fmt(rival)} tha.` : time === rival ? 'Dost ke barabar! Ek baar aur.' : `Dost jeet gaya, ${fmt(rival)} mein. Phir se try karo.` }) : null;
  screen('result', id, h('section', { class: 'panel' },
    h('p', { class: 'fakewin', text: g.end }), h('h1', { class: 'twist', text: g.twist }), h('div', { class: 'talk' }, who(id, 'grin'), h('p', { class: 'bubble', text: g.last })),
    h('p', { class: 'time' }, h('b', { text: fmt(time) }), record && best[id] ? h('span', { text: 'Naya best!' }) : null), versus, stat,
    x, h('div', { class: 'three' }, card, wa, copy), note, again, more));
  sfx.end();
  done.then((r) => {
    if (!r || !stat.isConnected) return;
    const bits = [];
    if (typeof r.beat === 'number') bits.push(`Aap ${r.beat}% logon se tez the.`);
    if (typeof r.winRate === 'number') bits.push(`Sirf ${r.winRate}% log yahan tak pahunche.`);
    stat.textContent = bits.join(' ');
  });
}

function route() {
  const [, kind, id, secs] = location.pathname.split('/');
  if (kind === 'g' && ORDER.includes(id)) invite(id);
  else if (kind === 'r' && ORDER.includes(id) && /^[1-9]\d{0,3}$/.test(secs || '')) invite(id, Number(secs));
  else home();
}
window.addEventListener('popstate', route);
route();
