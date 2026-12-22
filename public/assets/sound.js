// Ink Liquid sounds, made in the browser with Web Audio. Nothing is downloaded or recorded.
// Off until the visitor turns them on. The choice is shared by the home page and the terminal.
const KEY = 'sl_sound';
let ctx = null, out = null, drone = null, tense = 0, live = false;
try { live = localStorage.getItem(KEY) === '1' } catch { }
export const on = () => live;

function start() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = ctx.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 6; out.connect(ctx.destination);
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => { });
  return ctx;
}
const gain = (v, to = out) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g };
let noiseBuf = null;
function noise() {
  if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1 }
  const n = ctx.createBufferSource(); n.buffer = noiseBuf; return n;
}
// A short burst of filtered noise.
function burst(t, type, freq, q, vol, len) {
  const n = noise(), f = ctx.createBiquadFilter(), g = gain(0); f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  n.connect(f).connect(g); n.start(t, Math.random() * .4, len + .05);
}
function ring(t, freq, vol, len, end = freq, type = 'sine') {
  const o = ctx.createOscillator(), g = gain(0); o.type = type; o.frequency.setValueAtTime(freq, t); if (end !== freq) o.frequency.exponentialRampToValueAtTime(end, t + len);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .003); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(g); o.start(t); o.stop(t + len + .05);
}
const SOUNDS = {
  // The hit, then pieces falling and ringing.
  crack(t, size) {
    burst(t, 'highpass', 1800, .7, .55 * size, .09); burst(t + .012, 'bandpass', 4200, 1.4, .4 * size, .16); ring(t, 120, .4 * size, .22, 46);
    const n = Math.round(5 + 17 * size);
    for (let i = 0; i < n; i++) { const at = t + .05 + (i / n) ** 1.5 * 1.15 * size + Math.random() * .04, v = (1 - i / n * .75) * .075 * size; ring(at, 2100 + Math.random() * 5200, v, .06 + Math.random() * .2); if (i % 3 === 0) burst(at, 'highpass', 5200, .7, v * 1.3, .035) }
  },
  // A press into wax: two small clicks, a soft thud and a faint metal ring.
  seal(t) {
    burst(t, 'bandpass', 2600, 2.2, .5, .018); ring(t + .004, 168, .34, .11, 74); burst(t + .062, 'bandpass', 3700, 2.6, .34, .014);
    ring(t + .064, 1870, .045, .34); ring(t + .064, 2930, .026, .26);
  }
};
export function play(name, size = 1) {
  if (!live || document.hidden || !SOUNDS[name]) return;
  try { start(); SOUNDS[name](ctx.currentTime + .01, size) } catch { }
}

// The hum: a low drone that breathes slowly. It rises a little as a trade nears liquidation.
function hum(yes) {
  if (yes && !drone) {
    start();
    const g = gain(0), f = ctx.createBiquadFilter(), lfo = ctx.createOscillator(), depth = ctx.createGain(); f.type = 'lowpass'; f.frequency.value = 210; f.Q.value = 1.1; f.connect(g);
    const oscs = [[55, 'sine', .5], [55.35, 'triangle', .3], [110.2, 'sine', .26], [164.6, 'sine', .1]].map(([hz, type, v]) => { const o = ctx.createOscillator(), a = gain(v, f); o.type = type; o.frequency.value = hz; o.connect(a); o.start(); o.hz = hz; return o });
    lfo.frequency.value = .085; depth.gain.value = 60; lfo.connect(depth).connect(f.frequency); lfo.start();
    drone = { g, f, oscs, lfo }; g.gain.setTargetAtTime(.1, ctx.currentTime, .9); bend();
  } else if (!yes && drone) {
    const d = drone; drone = null; d.g.gain.cancelScheduledValues(ctx.currentTime); d.g.gain.setTargetAtTime(0, ctx.currentTime, .12);
    setTimeout(() => { [...d.oscs, d.lfo].forEach(o => o.stop()); d.g.disconnect() }, 900);
  }
}
function bend() { if (!drone) return; const t = ctx.currentTime; for (const o of drone.oscs) o.frequency.setTargetAtTime(o.hz * (1 + tense * .19), t, .8); drone.f.frequency.setTargetAtTime(210 + tense * 260, t, .8); drone.g.gain.setTargetAtTime(.1 + tense * .06, t, .8) }
export function tension(v) { v = Math.min(1, Math.max(0, v || 0)); if (Math.abs(v - tense) < .03 && v) return; if (v === tense) return; tense = v; try { bend() } catch { } }

const settle = () => { try { hum(live && !document.hidden) } catch { } };
export function set(yes) {
  live = !!yes; try { localStorage.setItem(KEY, live ? '1' : '0') } catch { }
  settle(); if (live) play('seal'); paint();
}
const buttons = new Set();
function paint() { for (const b of buttons) { b.setAttribute('aria-pressed', String(live)); b.title = live ? 'Sound is on' : 'Sound is off' } dispatchEvent(new CustomEvent('sl-sound', { detail: live })) }
export function button(b) { if (!b) return; buttons.add(b); b.addEventListener('click', () => set(!live)); b.hidden = false; paint() }
export const state = () => ({ on: live, humming: !!drone, context: ctx?.state || 'none', tension: tense });

// Browsers allow sound only after a tap or key press, so a remembered "on" waits for the first one.
const wake = () => { if (live && !drone) settle(); else if (live && ctx?.state === 'suspended') ctx.resume().catch(() => { }) };
addEventListener('pointerup', wake); addEventListener('keydown', wake);
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (drone) settle() } else if (live && ctx) settle() });
addEventListener('storage', e => { if (e.key === KEY) { live = e.newValue === '1'; if (!live || ctx) settle(); paint() } });
