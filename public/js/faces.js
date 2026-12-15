// Original hand-drawn characters, built from simple shapes. mood: calm | grin | shout | smug
const INK = '#1d1b31';
const MOUTH = {
  calm: `<path d="M48 84q12 5 24 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
  grin: `<path d="M43 80q17 20 34 0z" fill="#fff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`,
  shout: `<ellipse cx="60" cy="86" rx="13" ry="10" fill="#7a1d1d" stroke="${INK}" stroke-width="4"/><path d="M50 82h20" stroke="#fff" stroke-width="4"/>`,
  smug: `<path d="M48 86q16 2 25-8" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`
};
const BROW = {
  calm: 'M38 49h14M68 49h14', grin: 'M38 47q7-5 14 0M68 47q7-5 14 0',
  shout: 'M37 45l15 7M83 45l-15 7', smug: 'M38 50h14M68 45q7-5 14-1'
};
const WHO = {
  boss: {
    skin: '#d99a6c', body: `<path d="M16 120q4-22 32-25h24q28 3 32 25z" fill="#fffdf5" stroke="${INK}" stroke-width="4"/><path d="M60 98l-7 8 7 14 7-14z" fill="#c8321f" stroke="${INK}" stroke-width="3"/>`,
    hair: `<path d="M27 60q-6-18 6-27 -1 12 2 18zM93 60q6-18-6-27 1 12-2 18z" fill="#6b6b78" stroke="${INK}" stroke-width="3"/><path d="M52 24q8-6 17 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
    extra: `<rect x="35" y="52" width="21" height="16" rx="5" fill="#ffffff66" stroke="${INK}" stroke-width="3.5"/><rect x="64" y="52" width="21" height="16" rx="5" fill="#ffffff66" stroke="${INK}" stroke-width="3.5"/><path d="M56 59h8" stroke="${INK}" stroke-width="3.5"/>`
  },
  tatkal: {
    skin: '#c68453', body: `<path d="M16 120q4-22 32-25h24q28 3 32 25z" fill="#2a2f57" stroke="${INK}" stroke-width="4"/><path d="M50 96l10 12 10-12" fill="#fffdf5" stroke="${INK}" stroke-width="3"/>`,
    hair: `<path d="M27 44q33-13 66 0l-3-17q-30-14-60 0z" fill="#2a2f57" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M27 44q33-13 66 0l4 5q-37-12-74 0z" fill="${INK}"/><circle cx="60" cy="28" r="6" fill="#ffc914" stroke="${INK}" stroke-width="3"/>`,
    extra: `<path d="M43 78q8-9 17-2 9-7 17 2-9 3-17 1-8 2-17-1z" fill="${INK}"/>`
  },
  auto: {
    skin: '#b87446', body: `<path d="M16 120q4-22 32-25h24q28 3 32 25z" fill="#c9a867" stroke="${INK}" stroke-width="4"/><path d="M46 96l14 10 14-10" fill="none" stroke="${INK}" stroke-width="4"/><path d="M44 97q16 18 34 1l5 8q-22 17-44 0z" fill="#c8321f" stroke="${INK}" stroke-width="3"/>`,
    hair: `<path d="M27 52q-3-28 33-30 36 2 33 30-6-13-20-14-26 4-46 14z" fill="${INK}"/>`,
    extra: `<path d="M38 80q10-12 22-4 12-8 22 4-6-1-10 0-6 1-12-2-6 3-12 2-4-1-10 0z" fill="${INK}"/>`
  },
  shaadi: {
    skin: '#dba070', body: `<path d="M14 120q4-24 34-25h24q30 1 34 25z" fill="#d81e63" stroke="${INK}" stroke-width="4"/><path d="M44 96q24 12 58 24h-44z" fill="#ffc914" stroke="${INK}" stroke-width="3"/><path d="M44 96q16 14 32 0" fill="none" stroke="#ffc914" stroke-width="5"/>`,
    hair: `<circle cx="60" cy="17" r="13" fill="${INK}"/><circle cx="72" cy="12" r="6" fill="#ff8f1f" stroke="${INK}" stroke-width="2"/><path d="M26 62q-5-40 34-40 39 0 34 40-3-24-34-30-31 6-34 30z" fill="${INK}"/>`,
    extra: `<circle cx="60" cy="46" r="4.5" fill="#c8321f"/><circle cx="27" cy="80" r="5" fill="#ffc914" stroke="${INK}" stroke-width="2.5"/><circle cx="93" cy="80" r="5" fill="#ffc914" stroke="${INK}" stroke-width="2.5"/>`
  },
  upi: {
    skin: '#c98a58', body: `<path d="M16 120q4-22 32-25h24q28 3 32 25z" fill="#6fb7e0" stroke="${INK}" stroke-width="4"/><path d="M28 120q-4-18 10-24l10 0q-8 10-4 24z" fill="#fffdf5" stroke="${INK}" stroke-width="3"/><path d="M30 112h14M30 106h14" stroke="#c8321f" stroke-width="3"/>`,
    hair: `<path d="M26 54q-2-30 34-31 36 1 34 31l-8-12-10 5-8-7-9 7-9-7-9 7-8-5z" fill="${INK}"/>`,
    extra: `<path d="M47 78q13-7 26 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`
  }
};
/** SVG text for a character. Only ever called with the fixed names above. */
export function face(who, mood = 'calm') {
  const f = WHO[who];
  return `<svg viewBox="0 0 120 120" aria-hidden="true">${f.body}` +
    `<rect x="50" y="84" width="20" height="18" rx="8" fill="${f.skin}" stroke="${INK}" stroke-width="4"/>` +
    `<circle cx="26" cy="64" r="8" fill="${f.skin}" stroke="${INK}" stroke-width="4"/><circle cx="94" cy="64" r="8" fill="${f.skin}" stroke="${INK}" stroke-width="4"/>` +
    `<path d="M27 56q0-32 33-32t33 32q0 42-33 42T27 56z" fill="${f.skin}" stroke="${INK}" stroke-width="4"/>${f.hair}` +
    `<circle cx="46" cy="60" r="4.5" fill="${INK}"/><circle cx="74" cy="60" r="4.5" fill="${INK}"/>` +
    `<path d="${BROW[mood]}" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>` +
    `${MOUTH[mood]}${f.extra}</svg>`;
}
/** A drawing that looks like a QR code but does not scan to anything. */
export function fakeQr() {
  let s = '';
  for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) {
    const corner = (x < 4 && y < 4) || (x > 8 && y < 4) || (x < 4 && y > 8), mid = Math.hypot(x - 6, y - 6) < 2.6;
    if (!corner && !mid && (x * 7 + y * 11 + x * y) % 3 === 0) s += `<rect x="${x * 8 + 8}" y="${y * 8 + 8}" width="8" height="8"/>`;
  }
  const eye = (x, y) => `<path d="M${x} ${y}h28v28h-28zM${x + 6} ${y + 6}v16h16v-16z" fill-rule="evenodd"/><path d="M${x + 10} ${y + 10}h8v8h-8z"/>`;
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><rect width="120" height="120" rx="8" fill="#fff"/><g fill="${INK}">${s}${eye(8, 8)}${eye(84, 8)}${eye(8, 84)}</g><circle cx="60" cy="60" r="17" fill="#ffc914" stroke="${INK}" stroke-width="3"/><circle cx="54" cy="57" r="2.5" fill="${INK}"/><circle cx="66" cy="57" r="2.5" fill="${INK}"/><path d="M52 65q8 7 16 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></svg>`;
}
