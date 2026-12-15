// Draws the share image in the browser. Nothing is uploaded.
import { GAMES } from './games.js';
import { face } from './faces.js';
import { SITE } from './site.js';
const COLORS = { boss: ['#fffdf5', '#c8321f'], tatkal: ['#ffc914', '#1d1b31'], auto: ['#ffc914', '#17594a'], shaadi: ['#8e1230', '#ffc914'], upi: ['#dff1fb', '#175c9c'] };
const load = (svg) => new Promise((ok, no) => {
  const url = URL.createObjectURL(new Blob([svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480" ')], { type: 'image/svg+xml' }));
  const img = new Image(); img.onload = () => { ok(img); URL.revokeObjectURL(url); }; img.onerror = no; img.src = url;
});
function wrap(c, text, x, y, width, line) {
  let row = '';
  for (const word of text.split(' ')) { const t = row ? `${row} ${word}` : word; if (row && c.measureText(t).width > width) { c.fillText(row, x, y); y += line; row = word; } else row = t; }
  c.fillText(row, x, y); return y + line;
}
export async function drawCard(id, time) {
  await Promise.all([document.fonts.load('90px Modak'), document.fonts.load('800 40px Baloo')]);
  const g = GAMES[id], [bg, pop] = COLORS[id], dark = id === 'shaadi', ink = dark ? '#fffdf5' : '#1d1b31';
  const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 675;
  const c = cv.getContext('2d');
  c.fillStyle = bg; c.fillRect(0, 0, 1200, 675);
  c.strokeStyle = pop; c.lineWidth = 22; c.strokeRect(11, 11, 1178, 653);
  c.drawImage(await load(face(id, 'grin')), 735, 190, 440, 440);
  c.fillStyle = ink; c.textBaseline = 'alphabetic';
  c.font = '64px Modak'; let y = wrap(c, g.title, 64, 118, 1070, 66);
  c.font = '150px Modak'; c.fillStyle = dark ? '#ffc914' : id === 'tatkal' ? '#c8321f' : pop; c.fillText(time, 60, y + 112);
  c.fillStyle = ink; c.font = '800 50px Baloo'; wrap(c, g.twist, 64, y + 205, 660, 56);
  c.font = '600 34px Baloo'; c.fillText(`Tumse ho payega?  ${SITE.host}`, 64, 618);
  return new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error('no image'))), 'image/png'));
}
