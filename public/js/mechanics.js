// Every mini-game mechanic. Each one gets (stage, cfg, ctx) and calls ctx.done() when the player wins.
// All timers and listeners go through ctx, so they are cleaned up when the level ends for any reason.
import { fakeQr } from './faces.js';

export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const shuffle = (a) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
};
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') el.className = v; else if (k === 'text') el.textContent = v; else el.setAttribute(k, v);
  }
  el.append(...kids.filter(Boolean));
  return el;
}
export const button = (text, cls = '') => h('button', { type: 'button', class: `btn ${cls}`, text });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** After a rotation or resize, pull anything that fell outside back into view. */
export function refit(stage) {
  for (const el of stage.querySelectorAll('.free')) {
    if (el.pos) place(el, clamp(el.pos[0], 0, Math.max(0, stage.clientWidth - el.offsetWidth - 4)), clamp(el.pos[1], 0, Math.max(0, stage.clientHeight - el.offsetHeight - 4)));
  }
}
const place = (el, x, y) => { el.pos = [x, y]; el.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; };
const meter = (label) => {
  const fill = h('i'), el = h('div', { class: 'meter', role: 'progressbar', 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': 100 }, fill);
  return { el, set(p) { const v = clamp(p, 0, 1); fill.style.transform = `scaleX(${v})`; el.setAttribute('aria-valuenow', Math.round(v * 100)); } };
};
const tally = (need) => {
  const el = h('p', { class: 'tally' });
  return { el, set(n) { el.textContent = `${n} / ${need}`; } };
};

// 1. A button that runs away until it is tired
function runaway(stage, { label, dodges = 7, lines, tired }, ctx) {
  const b = button(label, 'primary free');
  stage.append(b);
  let left = dodges, x = 0, y = 0, quiet = 0;
  const room = () => [Math.max(0, stage.clientWidth - b.offsetWidth - 8), Math.max(0, stage.clientHeight - b.offsetHeight - 8)];
  const go = (nx, ny) => { x = nx; y = ny; place(b, x, y); };
  { const [w, hh] = room(); go(w / 2, hh / 2); }
  const dodge = () => {
    const now = performance.now();
    if (left <= 0 || now < quiet) return;
    quiet = now + 260; left--;
    const [w, hh] = room();
    let best = [0, 0], far = -1;
    for (let i = 0; i < 8; i++) { const p = [rand(4, w), rand(4, hh)], d = Math.hypot(p[0] - x, p[1] - y); if (d > far) { far = d; best = p; } }
    go(...best); ctx.sfx.dodge();
    if (left === 0) { b.textContent = tired; b.classList.add('tired'); ctx.say(tired, 'calm'); requestAnimationFrame(() => { const [w2, h2] = room(); go(Math.min(x, w2), Math.min(y, h2)); }); }
    else ctx.say(lines[(dodges - left - 1) % lines.length], 'smug');
  };
  ctx.on(b, 'pointerenter', (e) => { if (e.pointerType === 'mouse') dodge(); });
  ctx.on(b, 'pointerdown', dodge);
  ctx.on(b, 'click', () => { if (left <= 0 && performance.now() > quiet) ctx.done(); else dodge(); });
}

// 2. Keep trying reasons until one is accepted
function reasons(stage, { options, yes }, ctx) {
  const box = h('div', { class: 'cards' });
  stage.append(box);
  for (const o of shuffle(options)) {
    const b = button(o.t, 'paper');
    ctx.on(b, 'click', () => {
      if (o.ok) { ctx.say(yes, 'grin'); ctx.done(); return; }
      b.disabled = true; b.classList.add('rejected'); ctx.miss(); ctx.say(o.r, 'shout');
    });
    box.append(b);
  }
}

// 3. A pile of work to clear
function flood(stage, { n = 22, more = 6, items, line }, ctx) {
  let open = 0, toCome = n, cleared = 0, bonus = false;
  const count = h('p', { class: 'tally over' });
  stage.append(count);
  const show = () => { count.textContent = `${open + toCome} baaki`; };
  const add = () => {
    const b = button(pick(items), 'paper free ticket');
    stage.append(b); open++; toCome--;
    place(b, rand(4, Math.max(4, stage.clientWidth - b.offsetWidth - 8)), rand(34, Math.max(34, stage.clientHeight - b.offsetHeight - 8)));
    ctx.on(b, 'click', () => {
      if (!b.isConnected) return;
      b.remove(); open--; cleared++; ctx.sfx.tap();
      if (!bonus && cleared >= n * .6) { bonus = true; ctx.say(line, 'smug'); toCome += more; drip(); }
      show(); if (open === 0 && toCome === 0) ctx.done();
    });
    show();
  };
  let dripping = false;
  const drip = () => { if (dripping) return; dripping = true; (function next() { if (toCome > 0) { add(); ctx.after(45, next); } else dripping = false; })(); };
  drip();
}

// 4. Pop-ups that must be declined before they accept themselves
function calls(stage, { n = 7, title, who, yes, no, lines, time = 2600 }, ctx) {
  let got = 0; const t = tally(n); t.set(0); stage.append(t.el);
  const next = () => {
    const bar = meter('Time left');
    const y = button(yes, 'ok'), x = button(no, 'bad');
    const card = h('div', { class: 'popup free' }, h('b', { text: pick(who) }), h('span', { text: title }), bar.el, h('div', { class: 'row' }, ...shuffle([y, x])));
    stage.append(card);
    place(card, rand(4, Math.max(4, stage.clientWidth - card.offsetWidth - 8)), rand(36, Math.max(36, stage.clientHeight - card.offsetHeight - 8)));
    let left = time, over = false;
    const close = (win) => {
      if (over) return; over = true; stop(); card.remove();
      if (win) { got++; ctx.sfx.good(); } else { got = Math.max(0, got - 1); ctx.miss(); ctx.say(pick(lines), 'grin'); }
      t.set(got);
      if (got >= n) ctx.done(); else ctx.after(220, next);
    };
    const stop = ctx.frame((dt) => { left -= dt * 1000; bar.set(left / time); if (left <= 0) close(false); });
    ctx.on(x, 'click', () => close(true)); ctx.on(y, 'click', () => close(false));
  };
  next();
}

// 5. Run between two people faster than they can forget you
function mash(stage, { a, b, lines, gain = .085, drain = .07 }, ctx) {
  const m = meter('Progress'), mk = (o) => h('button', { type: 'button', class: 'btn desk' }, h('span', { class: 'big', text: o.e }), h('span', { text: o.t }));
  const A = mk(a), B = mk(b); stage.append(h('div', { class: 'stack' }, m.el, h('div', { class: 'pair' }, A, B)));
  let turn = 0, p = 0, hits = 0;
  const mark = () => { A.classList.toggle('next', turn === 0); B.classList.toggle('next', turn === 1); };
  mark(); m.set(0);
  [A, B].forEach((el, i) => ctx.on(el, 'click', () => {
    if (i !== turn) { ctx.miss(); return; }
    turn = 1 - turn; p += gain; hits++; mark(); ctx.sfx.tap();
    if (hits % 4 === 0) ctx.say(lines[(hits / 4 - 1) % lines.length], 'smug');
    if (p >= 1) ctx.done();
  }));
  ctx.frame((dt) => { p = Math.max(0, p - drain * dt); m.set(p); });
}

// 6. A slider that slides back the moment you let go
function slider(stage, { min, max, start, target, unit = '', rounds = 2, flip, label }, ctx) {
  const out = h('output', { class: 'readout' }), ring = meter('Hold');
  const r = h('input', { type: 'range', min, max, step: 1, 'aria-label': label });
  r.value = start;
  stage.append(h('div', { class: 'stack' }, out, r, ring.el, h('p', { class: 'hint', text: `${target}${unit} par 1 second roko` })));
  let held = false, key = 0, exact = start, stay = 0, round = 1;
  ctx.on(r, 'pointerdown', () => { held = true; });
  for (const e of ['pointerup', 'pointercancel']) ctx.on(window, e, () => { held = false; });
  ctx.on(r, 'keydown', () => { key = performance.now() + 1300; });
  ctx.on(r, 'input', () => { exact = Number(r.value); });
  ctx.frame((dt) => {
    if (!held && performance.now() > key) { exact += (start - exact) * Math.min(1, dt * 2.2); r.value = Math.round(exact); }
    const v = Number(r.value); out.textContent = `${v}${unit}`;
    stay = v === target && (held || performance.now() < key) ? stay + dt : 0;
    ring.set(stay);
    if (stay >= 1) {
      stay = 0; if (round++ >= rounds) { ctx.done(); return; }
      ctx.sfx.good(); ctx.say(flip, 'grin'); r.dir = r.dir === 'rtl' ? 'ltr' : 'rtl'; r.value = exact = start; held = false; r.blur();
    }
  });
}

// 7. Confirmation boxes written to confuse
function trick(stage, { qs }, ctx) {
  let i = 0;
  const show = () => {
    const q = qs[i], opts = shuffle([[q.yes, true], [q.no, false]]).map(([t, right]) => {
      const b = button(t, 'plain');
      ctx.on(b, 'click', () => {
        box.remove();
        if (right) { i++; ctx.sfx.good(); } else { i = 0; ctx.miss(); ctx.say(q.oops, 'grin'); }
        if (i >= qs.length) ctx.done(); else show();
      });
      return b;
    });
    const box = h('div', { class: 'popup center' }, h('small', { text: `Sawaal ${i + 1} / ${qs.length}` }), h('b', { text: q.q }), h('div', { class: 'row' }, ...opts));
    stage.append(box);
  };
  show();
}

// 8. Press at the exact opening second
function clock(stage, { label, early, late }, ctx) {
  const face = h('p', { class: 'board', 'aria-live': 'off' }), b = button(label, 'primary wide');
  stage.append(h('div', { class: 'stack' }, face, h('p', { class: 'hint', text: 'Theek 10:00:00 par dabao' }), b));
  let s = -4.5;
  const again = (line, mood) => { ctx.miss(); ctx.say(line, mood); s = -rand(3.4, 5); };
  ctx.frame((dt) => {
    s += dt;
    if (s > 1.4) { again(late, 'smug'); return; }
    if (s >= 0) face.textContent = `10:00:0${Math.floor(s)}`;
    else if (s > -1) face.textContent = '09:59:5?';              // the page "hangs" for the last second
    else face.textContent = `09:59:${60 + Math.floor(s)}`;
    stage.dataset.open = s >= 0 ? '1' : '0';
  });
  ctx.on(b, 'click', () => { if (s >= -.12) ctx.done(); else again(early, 'shout'); });
}

// 9. A picture test with only honest answers
function captcha(stage, { ask, yes, no, rounds = 2, line }, ctx) {
  let round = 1;
  const show = () => {
    const good = Math.floor(rand(3, 6));
    const cells = shuffle([...Array(good)].map(() => [pick(yes), true]).concat([...Array(9 - good)].map(() => [pick(no), false]))).map(([e, ok], i) => {
      const c = h('button', { type: 'button', class: 'cell', 'aria-pressed': 'false', 'aria-label': `${i + 1}: ${e}`, text: e });
      c.ok = ok; if (ok) c.dataset.ok = '1';
      ctx.on(c, 'click', () => { c.setAttribute('aria-pressed', String(c.getAttribute('aria-pressed') !== 'true')); ctx.sfx.tap(); });
      return c;
    });
    const v = button('Verify karo', 'primary wide');
    const box = h('div', { class: 'stack' }, h('b', { class: 'ask', text: ask }), h('div', { class: 'grid' }, ...cells), v);
    stage.append(box);
    ctx.on(v, 'click', () => {
      const right = cells.every((c) => c.ok === (c.getAttribute('aria-pressed') === 'true'));
      box.remove();
      if (!right) { ctx.miss(); ctx.say('Galat! Aap robot ho kya?', 'shout'); }
      else if (round++ >= rounds) { ctx.done(); return; } else { ctx.sfx.good(); ctx.say(line, 'smug'); }
      show();
    });
  };
  show();
}

// 10. Hold while the signal is good, let go when it drops
function hold(stage, { label, good, bad, line, need = 4.2 }, ctx) {
  const lamp = h('p', { class: 'lamp' }), m = meter('Loading'), b = button(label, 'primary wide hold');
  stage.append(h('div', { class: 'stack' }, lamp, m.el, b));
  let down = false, p = 0, state = 'good', left = 2, grace = 0;
  const set = (s) => {
    state = s; left = s === 'good' ? rand(1.3, 2.4) : s === 'warn' ? .55 : rand(.9, 1.5); grace = .22;
    lamp.dataset.state = s; lamp.textContent = s === 'good' ? good : s === 'warn' ? 'Signal hil raha hai…' : bad;
  };
  set('good');
  const press = (v) => { down = v; b.classList.toggle('down', v); };
  ctx.on(b, 'pointerdown', (e) => { e.preventDefault(); press(true); });
  for (const e of ['pointerup', 'pointercancel', 'blur']) ctx.on(window, e, () => press(false));
  ctx.on(b, 'contextmenu', (e) => e.preventDefault());
  ctx.on(b, 'keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); press(true); } });
  ctx.on(b, 'keyup', () => press(false));
  ctx.frame((dt) => {
    left -= dt; grace -= dt;
    if (left <= 0) set(state === 'good' ? 'warn' : state === 'warn' ? 'bad' : 'good');
    if (down && state !== 'bad') p += dt / need;
    else if (down && grace <= 0) { p = Math.max(0, p - .3); press(false); ctx.miss(); ctx.say(line, 'grin'); }
    m.set(p); if (p >= 1) ctx.done();
  });
}

// 11. Catch the right things, ignore the wrong ones
function whack(stage, { good, bad, need = 8, drive = false, lines = [], oops, every = 620, stay = 1250 }, ctx) {
  let got = 0; const t = tally(need); t.set(0); stage.append(t.el);
  const spawn = () => {
    const ok = Math.random() < .62, e = pick(ok ? good : bad);
    const b = h('button', { type: 'button', class: 'target free', 'aria-label': e, text: e });
    if (ok) b.dataset.ok = '1';
    stage.append(b);
    const size = b.offsetWidth, w = stage.clientWidth - size - 6, hh = stage.clientHeight - size - 6;
    const y = 34 + Math.floor(Math.random() * 4) * Math.max(0, (hh - 34) / 3);
    let x = drive ? w + size : rand(4, w), age = 0;
    const v = rand(120, 190) * (drive ? Math.max(1, w / 330) : 0);
    place(b, x, y);
    const stop = ctx.frame((dt) => {
      age += dt * 1000;
      if (drive) { x -= v * dt; place(b, x, y); }
      if (drive ? x < -size : age > stay) { stop(); b.remove(); }
    });
    ctx.on(b, 'pointerdown', hit); ctx.on(b, 'click', hit);
    function hit() {
      if (!b.isConnected) return;
      stop(); b.remove();
      if (ok) { got++; ctx.sfx.good(); if (lines.length) ctx.say(lines[(got - 1) % lines.length], got >= need ? 'grin' : 'smug'); }
      else { got = Math.max(0, got - 1); ctx.miss(); ctx.say(oops, 'shout'); }
      t.set(got); if (got >= need) ctx.done();
    }
  };
  (function loop() { spawn(); ctx.after(every, loop); })();
}

// 12. A code that disappears and a keypad that never sits still
function otp(stage, { name, show = 2200, note, line }, ctx) {
  const code = h('p', { class: 'board' }), typed = h('p', { class: 'typed' }), pad = h('div', { class: 'pad' }), again = button(`Naya ${name} bhejo`, 'plain');
  stage.append(h('div', { class: 'stack' }, h('p', { class: 'hint', text: note }), code, typed, pad, again));
  let want = '', got = '', ticket = 0;
  const draw = () => { typed.textContent = got.padEnd(4, '•'); };
  const keys = () => {
    pad.replaceChildren(...shuffle([...'0123456789']).map((d) => {
      const b = button(d, 'key');
      ctx.on(b, 'click', () => {
        got += d; ctx.sfx.tap(); draw();
        if (got.length === 4) { if (got === want) { ctx.done(); return; } ctx.miss(); ctx.say(line, 'grin'); send(); } else keys();
      });
      return b;
    }));
  };
  const send = () => {
    const me = ++ticket; got = ''; want = String(Math.floor(rand(1000, 10000))); code.textContent = want; draw(); keys();
    ctx.after(show, () => { if (me === ticket) code.textContent = 'Expired!'; });
  };
  ctx.on(again, 'click', () => { ctx.sfx.tap(); send(); });
  send();
}

// 13. Stop the needle in the green
function needle(stage, { label, hits = 3, lines, oops }, ctx) {
  const zone = h('i', { class: 'zone' }), pin = h('i', { class: 'pin' }), bar = h('div', { class: 'needle' }, zone, pin), b = button(label, 'primary wide'), t = tally(hits);
  stage.append(h('div', { class: 'stack' }, t.el, bar, b));
  let got = 0, p = 0, time = 0, z = .4, w = .26;
  const set = () => { w = .27 - got * .05; z = rand(.02, .98 - w); zone.style.left = `${z * 100}%`; zone.style.width = `${w * 100}%`; t.set(got); };
  set();
  ctx.frame((dt) => { time += dt * (1.7 + got * .45); p = .5 - .5 * Math.cos(time); pin.style.left = `${p * 100}%`; stage.dataset.in = p > z && p < z + w ? '1' : '0'; });
  ctx.on(b, 'click', () => {
    if (p > z - .012 && p < z + w + .012) { got++; ctx.sfx.good(); if (got >= hits) { ctx.done(); return; } ctx.say(lines[got - 1], 'smug'); }
    else { got = Math.max(0, got - 1); ctx.miss(); ctx.say(oops, 'shout'); }
    set();
  });
}

// 14. Exact change only
function change(stage, { targets, notes, flip }, ctx) {
  let round = 0;
  const show = () => {
    const ask = h('b', { class: 'ask', text: `₹${targets[round]} do, bilkul chhutta` });
    const coins = notes.map((n) => {
      const b = h('button', { type: 'button', class: n >= 10 ? 'note' : 'coin', 'aria-pressed': 'false', text: `₹${n}` });
      ctx.on(b, 'click', () => { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); ctx.sfx.tap(); });
      return [b, n];
    });
    const give = button('Ye lo', 'primary wide');
    const box = h('div', { class: 'stack' }, ask, h('div', { class: 'money' }, ...coins.map((c) => c[0])), give);
    stage.append(box);
    ctx.on(give, 'click', () => {
      const sum = coins.reduce((s, [b, n]) => s + (b.getAttribute('aria-pressed') === 'true' ? n : 0), 0), want = targets[round];
      if (sum !== want) { ctx.miss(); ctx.say(sum > want ? `₹${sum}? Zyada hai, chhutta nahi hai mere paas.` : `Sirf ₹${sum}? Itne mein toh horn bhi nahi bajega.`, 'shout'); return; }
      box.remove(); if (++round >= targets.length) { ctx.done(); return; }
      ctx.sfx.good(); ctx.say(flip, 'smug'); show();
    });
  };
  show();
}

// 15. Give directions to someone who hears them backwards
function direction(stage, { n = 8, flipFrom = 3, line, oops, time = 2.6 }, ctx) {
  const sign = h('p', { class: 'arrow' }), tag = h('p', { class: 'hint' }), bar = meter('Time left'), t = tally(n);
  const L = button('⬅ Left', 'primary'), R = button('Right ➡', 'primary');
  stage.append(h('div', { class: 'stack' }, t.el, sign, tag, bar.el, h('div', { class: 'pair' }, L, R)));
  let got = 0, want = 'L', left = time;
  const next = () => {
    const go = pick(['L', 'R']), ulta = got >= flipFrom && Math.random() < .5;
    sign.textContent = go === 'L' ? '⬅️' : '➡️'; sign.setAttribute('aria-label', go === 'L' ? 'Left jaana hai' : 'Right jaana hai');
    tag.textContent = ulta ? 'Bhaiya ulta sunte hain! Ulta bolo' : 'Seedha bolo'; tag.classList.toggle('warn', ulta);
    want = ulta ? (go === 'L' ? 'R' : 'L') : go; stage.dataset.want = want; left = time; t.set(got);
  };
  const say = (k) => {
    if (k === want) { got++; ctx.sfx.good(); if (got === flipFrom) ctx.say(line, 'grin'); if (got >= n) { ctx.done(); return; } }
    else { got = Math.max(0, got - 1); ctx.miss(); ctx.say(oops, 'shout'); }
    next();
  };
  ctx.on(L, 'click', () => say('L')); ctx.on(R, 'click', () => say('R'));
  ctx.on(window, 'keydown', (e) => { if (e.key === 'ArrowLeft') say('L'); if (e.key === 'ArrowRight') say('R'); });
  ctx.frame((dt) => { left -= dt; bar.set(left / time); if (left <= 0) say('X'); });
  next();
}

// 16. Dodge the questions, collect the food
function dodge(stage, { need = 13, bad, good, oops, line }, ctx) {
  const me = h('div', { class: 'me free', text: '🏃' }), m = meter('Progress');
  stage.append(m.el, me); stage.classList.add('drag');
  let x = stage.clientWidth / 2, p = 0, next = .4, hurt = 0, dir = 0; const drops = [];
  const size = 46;
  const move = (e) => { x = e.clientX - stage.getBoundingClientRect().left; };
  ctx.on(stage, 'pointermove', move); ctx.on(stage, 'pointerdown', move);
  ctx.on(window, 'keydown', (e) => { if (e.key === 'ArrowLeft') dir = -1; if (e.key === 'ArrowRight') dir = 1; });
  ctx.on(window, 'keyup', (e) => { if (e.key.startsWith('Arrow')) dir = 0; });
  ctx.frame((dt) => {
    const w = stage.clientWidth, floor = stage.clientHeight - size - 6;
    x = clamp(x + dir * 340 * dt, size / 2, w - size / 2); place(me, x - size / 2, floor);
    p += dt; next -= dt; hurt -= dt; me.classList.toggle('hurt', hurt > 0);
    if (next <= 0) {
      next = rand(.42, .7); const ok = Math.random() < .22;
      const el = h('div', { class: `drop free ${ok ? 'food' : 'ask'}`, text: pick(ok ? good : bad) }); if (!ok) el.dataset.bad = '1';
      stage.append(el); drops.push({ el, ok, w: el.offsetWidth, h: el.offsetHeight, x: rand(2, Math.max(2, w - el.offsetWidth - 4)), y: 16, v: rand(130, 200) });
    }
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i]; d.y += d.v * dt; place(d.el, d.x, d.y);
      const touch = d.y + d.h > floor + 8 && d.y < floor + size && d.x < x + 15 && d.x + d.w > x - 15;
      if (touch && (d.ok || hurt <= 0)) {
        if (d.ok) { p += 1.2; ctx.sfx.good(); ctx.say(line, 'grin'); } else { p = Math.max(0, p - 3); hurt = 1; ctx.miss(); ctx.say(oops, 'smug'); }
        d.y = 1e5;
      }
      if (d.y > stage.clientHeight) { d.el.remove(); drops.splice(i, 1); }
    }
    m.set(p / need); if (p >= need) ctx.done();
  });
}

// 17. Pick the only safe answer before time runs out
function quiz(stage, { qs, time = 6.5 }, ctx) {
  let queue = shuffle(qs), left = time, box = null;
  const total = qs.length;
  const bar = meter('Time left'), t = tally(total); stage.append(h('div', { class: 'stack top' }, t.el, bar.el));
  const show = () => {
    const q = queue[0]; left = time; t.set(total - queue.length); ctx.say(q.q, 'grin');
    box = h('div', { class: 'cards one' }, ...shuffle(q.a.map((x, i) => [x, i === 0])).map(([text, ok]) => {
      const b = button(text, 'paper'); if (ok) b.dataset.ok = '1'; ctx.on(b, 'click', () => answer(ok)); return b;
    }));
    stage.append(box);
  };
  const answer = (ok) => {
    const q = queue.shift(); box.remove();
    if (ok) ctx.sfx.good(); else { ctx.miss(); queue.push(q); }
    if (!queue.length) { ctx.done(); return; } show();
  };
  ctx.frame((dt) => { left -= dt; bar.set(left / time); if (left <= 0) answer(false); });
  show();
}

// 18. Remember the steps
function simon(stage, { pads, lens = [3, 4, 5], watch, go, oops }, ctx) {
  const tip = h('p', { class: 'hint' }), t = tally(lens.length);
  const bs = pads.map((p) => h('button', { type: 'button', class: 'btn step' }, h('span', { class: 'big', text: p.e }), h('span', { text: p.t })));
  stage.append(h('div', { class: 'stack' }, t.el, tip, h('div', { class: 'steps' }, ...bs)));
  let round = 0, seq = [], at = 0, open = false;
  const lit = (i, ms) => { bs[i].classList.add('lit'); ctx.after(ms, () => bs[i].classList.remove('lit')); };
  const play = () => {
    open = false; at = 0; t.set(round); tip.textContent = watch; stage.dataset.seq = '';
    seq = []; while (seq.length < lens[round]) { const n = Math.floor(rand(0, pads.length)); if (n !== seq.at(-1)) seq.push(n); }
    seq.forEach((i, k) => ctx.after(600 + k * 520, () => { lit(i, 340); ctx.sfx.tap(); }));
    ctx.after(600 + seq.length * 520, () => { open = true; tip.textContent = go; stage.dataset.seq = seq.join(','); });
  };
  bs.forEach((b, i) => ctx.on(b, 'click', () => {
    if (!open) return;
    lit(i, 160);
    if (i !== seq[at]) { ctx.miss(); ctx.say(oops, 'shout'); play(); return; }
    ctx.sfx.good();
    if (++at === seq.length) { if (++round >= lens.length) { ctx.done(); return; } play(); }
  }));
  play();
}

// 19. Keep the scanner on a moving QR
function track(stage, { need = 3, lines }, ctx) {
  const qr = h('div', { class: 'qr free' }), box = h('div', { class: 'finder free' }), m = meter('Scan');
  qr.innerHTML = fakeQr(); stage.append(m.el, qr, box); stage.classList.add('drag');
  let t0 = rand(0, 9), p = 0, fx = stage.clientWidth / 2, fy = stage.clientHeight / 2, said = 0, dx = 0, dy = 0;
  const move = (e) => { const r = stage.getBoundingClientRect(); fx = e.clientX - r.left; fy = e.clientY - r.top; };
  ctx.on(stage, 'pointermove', move); ctx.on(stage, 'pointerdown', move);
  const keys = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  ctx.on(window, 'keydown', (e) => { if (keys[e.key]) { e.preventDefault(); [dx, dy] = keys[e.key]; } });
  ctx.on(window, 'keyup', (e) => { if (keys[e.key]) dx = dy = 0; });
  ctx.frame((dt) => {
    t0 += dt; fx += dx * 260 * dt; fy += dy * 260 * dt;
    const s = qr.offsetWidth, w = stage.clientWidth, hh = stage.clientHeight, fs = box.offsetWidth;
    const cx = w / 2 + Math.sin(t0 * 1.5) * (w - s) / 2 * .9, cy = (hh + 24) / 2 + Math.sin(t0 * 2.3 + 1) * (hh - s - 30) / 2 * .9;
    fx = clamp(fx, 0, w); fy = clamp(fy, 0, hh);
    place(qr, cx - s / 2, cy - s / 2); place(box, fx - fs / 2, fy - fs / 2);
    const on = Math.hypot(fx - cx, fy - cy) < s * .48; box.classList.toggle('on', on);
    p = clamp(p + (on ? dt : -dt * .35), 0, need); m.set(p / need);
    if (p / need > (said + 1) / (lines.length + 1) && said < lines.length) ctx.say(lines[said++], 'smug');
    if (p >= need) ctx.done();
  });
}

export const MECHANICS = { runaway, reasons, flood, calls, mash, slider, trick, clock, captcha, hold, whack, otp, needle, change, direction, dodge, quiz, simon, track };
