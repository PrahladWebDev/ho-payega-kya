// Short synthesised sounds, so there are no audio files to download.
let ac = null, muted = false;
try { muted = localStorage.getItem('hpk-mute') === '1'; } catch { /* private mode */ }
export const isMuted = () => muted;
export function toggleMute() {
  muted = !muted;
  try { localStorage.setItem('hpk-mute', muted ? '1' : '0'); } catch { /* private mode */ }
  return muted;
}
/** Browsers allow sound only after a tap, so this is called from one. */
export function unlock() {
  try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume().catch(() => {}); } catch { ac = null; }
}
function tone(freq, to, dur, type = 'square', vol = .05, delay = 0) {
  if (muted || !ac || ac.state !== 'running') return;
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
}
export const sfx = {
  tap: () => tone(520, 640, .06),
  miss: () => tone(240, 110, .2, 'sawtooth', .05),
  good: () => tone(620, 930, .1, 'triangle', .1),
  dodge: () => tone(900, 380, .12, 'sine', .08),
  level: () => [523, 659, 784].forEach((f, i) => tone(f, f, .12, 'triangle', .1, i * .08)),
  end: () => [392, 392, 370, 330].forEach((f, i) => tone(f, i === 3 ? 160 : f, i === 3 ? .6 : .2, 'sawtooth', .06, i * .24))
};
