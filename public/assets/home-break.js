// "What does 100x feel like?" An example move, clearly labelled, starting from the live BTC price.
// The weekly count underneath is real Hyperliquid data. Nothing is sent to Ink Liquid.
let sfx = null; if (typeof window !== 'undefined') import('/assets/sound.js?v=4d149e6249').then(m => sfx = m).catch(() => { });
const COL = 1000, MOVE = 1, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const cash = v => '$' + Math.abs(v).toLocaleString('en-US', { maximumFractionDigits: 0 });
export const lossAt = (lev, move) => Math.min(COL, COL * lev * move / 100);
// Hours in which the price swung by at least `size` percent from low to high.
export const bigHours = (rows, size) => rows.filter(k => +k.l > 0 && (+k.h / +k.l - 1) * 100 >= size).length;
function shards(w, h, cx, cy, spokes, rings, reach) {
  const out = [], rnd = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v) };
  const pt = (s, r) => { const n = (s + spokes) % spokes, a = (n + (r ? rnd(n, r) * .7 - .35 : 0)) / spokes * Math.PI * 2, d = r ? reach * (r / rings) ** 1.5 * (.82 + rnd(r, n) * .36) : 0; return [cx + Math.cos(a) * d, cy + Math.sin(a) * d] };
  for (let r = 0; r < rings; r++) for (let s = 0; s < spokes; s++) {
    const p = r ? [pt(s, r), pt(s + 1, r), pt(s + 1, r + 1), pt(s, r + 1)] : [pt(0, 0), pt(s + 1, 1), pt(s, 1)];
    if (p.every(q => q[0] < 0) || p.every(q => q[0] > w) || p.every(q => q[1] < 0) || p.every(q => q[1] > h)) continue;
    const mx = p.reduce((t, q) => t + q[0], 0) / p.length, my = p.reduce((t, q) => t + q[1], 0) / p.length, a = Math.atan2(my - cy, mx - cx), v = rnd(s + 3, r + 9);
    out.push({ p, mx, my, r, vx: Math.cos(a) * (70 + v * 260), vy: Math.sin(a) * (70 + v * 150) - 150 * v, spin: (rnd(r + 5, s + 2) - .5) * 5, wait: r * .05 + v * .08 });
  }
  return out;
}
const trace = (g, p) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath() };

export function mountBreak(box, market, still) {
  if (!box) return;
  const $ = s => box.querySelector(s), cv = $('canvas'), g = cv.getContext('2d'), go = $('[data-go]'), say = $('.glassSay'), mask = new Image();
  let lev = 100, state = 'ready', t0 = 0, raf = 0, W = 0, H = 0, cracks = 0;
  mask.src = '/assets/shadow-mask.webp'; mask.decode().then(() => draw(0)).catch(() => { });
  const start = () => market.mids.at(-1)?.[1] || market.btc || 0;
  let from = 0;
  function fit() { const r = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; if (cv.width !== Math.round(W * r)) { cv.width = Math.round(W * r); cv.height = Math.round(H * r) } g.setTransform(r, 0, 0, r, 0, 0) }
  // k runs 0 to 1 as the example price falls by one percent.
  const path = u => u * u * (3 - 2 * u) + Math.sin(u * 19) * .035 * (1 - u) * Math.min(1, u * 8);
  function draw(k) {
    fit(); if (!W) return;
    const done = clamp(path(k), 0, 1), loss = lossAt(lev, done * MOVE), heat = loss / COL;
    g.clearRect(0, 0, W, H); g.fillStyle = '#0a090e'; g.fillRect(0, 0, W, H);
    const red = g.createRadialGradient(W / 2, H * .5, 0, W / 2, H * .5, W * .7); red.addColorStop(0, `rgba(${heat > .02 ? '240,70,92' : '125,87,200'},${.16 + heat * .34})`); red.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = red; g.fillRect(0, 0, W, H);
    if (mask.complete && mask.naturalWidth) { const s = H * 1.02 / 1024, w = 1536 * s; g.globalAlpha = .92; g.drawImage(mask, W / 2 - 773 * s, H * .06, w, 1024 * s); g.globalAlpha = 1 }
    if (state !== 'ready' || k) {
      const X = u => W * (.06 + .86 * u), Y = u => H * (.2 + .62 * clamp(path(u), 0, 1)), n = Math.max(2, Math.round(k * 90));
      for (const [w, a] of [[9, .12], [4, .25], [2, 1]]) { g.lineWidth = w; g.lineJoin = 'round'; g.strokeStyle = `rgba(255,120,132,${a})`; g.beginPath(); for (let i = 0; i <= n; i++) { const u = k * i / n; i ? g.lineTo(X(u), Y(u)) : g.moveTo(X(u), Y(u)) } g.stroke() }
      g.fillStyle = '#fff'; g.beginPath(); g.arc(X(k), Y(k), 4, 0, 7); g.fill();
    }
    if (cracks) { g.strokeStyle = `rgba(255,226,232,.62)`; g.lineWidth = 1; for (const s of shards(W, H, W * .92, H * .82, 11, 4, H * cracks)) { trace(g, s.p); g.stroke() } }
    $('[data-move]').textContent = (done ? '−' : '') + (done * MOVE).toFixed(2) + '%'; $('[data-loss]').textContent = (loss >= .5 ? '−' : '') + cash(loss);
    $('[data-loss]').classList.toggle('down', loss >= .5); $('[data-price]').textContent = from ? (from * (1 - done * MOVE / 100)).toLocaleString('en-US', { maximumFractionDigits: 0 }) : '';
  }
  function run() {
    if (state === 'run') return;
    if (state === 'over') { reset(); return }
    state = 'run'; from = start(); cracks = 0; go.disabled = true; say.textContent = ''; box.classList.remove('gone', 'held'); t0 = performance.now();
    if (still) { draw(1); return end() }
    const step = now => { const k = clamp((now - t0) / 2300, 0, 1); draw(k); if (k < 1) raf = requestAnimationFrame(step); else end() }; raf = requestAnimationFrame(step);
  }
  function end() {
    state = 'over'; go.disabled = false;
    const loss = lossAt(lev, MOVE), out = loss >= COL; sfx?.play('crack', out ? 1 : .12 + loss / COL);
    if (out) { if (!still) smash(); box.classList.add('gone') } else { cracks = still ? 0 : .12 + loss / COL * 1.1; draw(1); box.classList.add('held') }
    say.innerHTML = out ? '<b>Gone.</b> BTC moved just 1%, and at 100× that was all of your $1,000.' : `<b>Still in.</b> The same 1% move cost you ${cash(loss)}. You keep ${cash(COL - loss)}.`;
    go.textContent = 'Put it back';
  }
  function reset() { state = 'ready'; cracks = 0; go.textContent = 'Break the glass'; say.textContent = ''; box.classList.remove('gone', 'held'); draw(0) }
  function smash() {
    const r = cv.getBoundingClientRect(), vw = innerWidth, vh = innerHeight, q = Math.min(devicePixelRatio || 1, 1.5), shot = document.createElement('canvas'), top = document.createElement('canvas');
    shot.width = cv.width; shot.height = cv.height; shot.getContext('2d').drawImage(cv, 0, 0);
    top.className = 'glassFall'; top.setAttribute('aria-hidden', 'true'); top.width = Math.round(vw * q); top.height = Math.round(vh * q); document.body.append(top);
    const c = top.getContext('2d'), hx = r.width * .92, hy = r.height * .82, bits = shards(r.width, r.height, hx, hy, 15, 6, Math.hypot(r.width, r.height)), lines = shards(vw, vh, r.left + hx, r.top + hy, 13, 6, Math.hypot(vw, vh)), T = performance.now();
    if (box.animate) box.animate([{ transform: 'none' }, { transform: 'translate(-7px,4px)' }, { transform: 'translate(6px,-4px)' }, { transform: 'translate(-3px,2px)' }, { transform: 'none' }], { duration: 340 });
    dispatchEvent(new CustomEvent('sl-flash', { detail: 1 }));
    const frame = now => {
      const t = (now - T) / 1000; c.setTransform(q, 0, 0, q, 0, 0); c.clearRect(0, 0, vw, vh);
      // Cracks race across the whole page, then fade.
      const fade = 1 - clamp((t - .7) / .8, 0, 1); c.lineWidth = 1.1;
      if (fade > 0) for (const s of lines) { const a = clamp((t - s.r * .045) * 9, 0, 1); if (!a) continue; c.strokeStyle = `rgba(255,232,238,${(.62 - s.r * .07) * a * fade})`; trace(c, s.p); c.stroke() }
      for (const s of bits) {
        const u = Math.max(0, t - .22 - s.wait), dx = s.vx * u, dy = s.vy * u + 1050 * u * u; if (r.top + s.my + dy > vh + 260) continue;
        c.save(); c.translate(r.left + s.mx + dx, r.top + s.my + dy); c.rotate(s.spin * u); c.translate(-s.mx, -s.my); trace(c, s.p); c.save(); c.clip(); c.drawImage(shot, 0, 0, r.width, r.height); c.restore(); c.strokeStyle = 'rgba(255,214,222,.5)'; c.stroke(); c.restore();
      }
      const f = 1 - clamp(t / .32, 0, 1); if (f) { c.fillStyle = `rgba(255,236,240,${f * .5})`; c.fillRect(0, 0, vw, vh) }
      t < 2.3 ? requestAnimationFrame(frame) : top.remove();
    };
    requestAnimationFrame(frame); setTimeout(() => top.remove(), 4000);
  }
  go.onclick = run;
  $('.glassLevs').onclick = e => { const b = e.target.closest('[data-lev]'); if (!b || state === 'run') return; lev = +b.dataset.lev; for (const x of box.querySelectorAll('[data-lev]')) x.setAttribute('aria-pressed', x === b); reset() };
  new ResizeObserver(() => { if (state !== 'run') draw(state === 'over' ? 1 : 0) }).observe(cv);
  // The real part: how often BTC has done this lately.
  const io = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return; io.disconnect();
    try {
      const end = Date.now(), r = await fetch('https://api.hyperliquid.xyz/info', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: 'candleSnapshot', req: { coin: 'BTC', interval: '1h', startTime: end - 6048e5, endTime: end } }) });
      const rows = r.ok ? await r.json() : []; if (rows.length < 120) return;
      const n = bigHours(rows, MOVE); market.btc ||= +rows.at(-1).c;
      $('.glassReal').textContent = n ? `Real data: in the last 7 days there ${n === 1 ? 'was 1 hour' : `were ${n} hours`} when BTC swung 1% or more.` : 'Real data: no hour in the last 7 days had a 1% BTC swing. It can still happen at any time.';
      $('.glassReal').hidden = false
    } catch { }
  }, { rootMargin: '300px' }); io.observe(box);
  draw(0)
}
