// Home page demo: a live chart and one practice trade, before signing up.
// Prices are real and come straight from Hyperliquid. The trade exists only on this page:
// nothing is sent to Ink Liquid and nothing is saved. Same maths as the terminal.
const COINS = ['BTC', 'ETH', 'SOL', 'HYPE'], LEVS = [10, 20, 50, 100], COL = 1000, FEE = .0001, MAXWIN = 25, MIN = 60000;
const UP = '127,216,176', DOWN = '240,138,138';
export const liqOf = (entry, lev, side) => entry * (1 - side / lev);
export const pnlOf = (p, px) => Math.max(-p.col, Math.min(p.col * p.lev * (px / p.entry - 1) * p.side, p.col * MAXWIN));
export const isLiq = (p, px) => p.side > 0 ? px <= p.liq : px >= p.liq;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const price = v => v > 0 ? v.toLocaleString('en-US', { minimumFractionDigits: v >= 1000 ? 1 : v >= 100 ? 2 : 3, maximumFractionDigits: v >= 1000 ? 1 : v >= 100 ? 2 : 3 }) : '—';
const money = (v, sign) => (sign ? v < 0 ? '−' : '+' : '') + '$' + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const lasted = ms => { const s = Math.max(1, Math.round(ms / 1000)); return s < 60 ? s + (s === 1 ? ' second' : ' seconds') : Math.floor(s / 60) + ' min ' + s % 60 + ' sec' };

export function mountDemo(box, market, still) {
  if (!box) return;
  const phone = matchMedia('(max-width: 620px)'), $ = s => box.querySelector(s);
  const px = {}, ticks = {}, bars = {};
  let coin = 'BTC', lev = 20, pos = null, ready = false, loading = null, failed = false, seen = false, raf = 0;
  let ws = null, tries = 0, heard = 0, zoom = 0, eased = 0, lo = 0, hi = 0, view = '', guard = 0, last = 0;

  /* ---- prices ---- */
  async function history(c) {
    const end = Date.now(), r = await fetch('https://api.hyperliquid.xyz/info', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ type: 'candleSnapshot', req: { coin: c, interval: '1m', startTime: end - 100 * MIN, endTime: end } })
    });
    if (!r.ok) throw Error('Prices unavailable');
    const rows = (await r.json()).slice(-96).map(k => ({ t: +k.t, o: +k.o, h: +k.h, l: +k.l, c: +k.c })).filter(k => k.l > 0);
    if (rows.length < 20) throw Error('Not enough prices');
    bars[c] = rows; if (!px[c]) px[c] = rows.at(-1).c;
  }
  function load() {
    return loading ||= history(coin).then(() => { failed = false; ready = true; build(); connect(); wake() })
      .catch(() => {
        loading = null; failed = true;
        const p = document.createElement('p'), a = document.createElement('a');
        p.className = 'demoWait'; p.textContent = 'Live prices can’t load right now. '; a.href = '/terminal?open=markets'; a.textContent = 'Open the terminal instead'; p.append(a);
        box.replaceChildren(p);
      });
  }
  const wanted = () => ready && !document.hidden && (seen || pos);
  function connect() {
    if (!wanted() || (ws && ws.readyState < 2)) return;
    const s = ws = new WebSocket('wss://api.hyperliquid.xyz/ws');
    s.onopen = () => { for (const c of COINS) s.send(JSON.stringify({ method: 'subscribe', subscription: { type: 'bbo', coin: c } })) };
    s.onmessage = e => {
      let d; try { d = JSON.parse(e.data) } catch { return }
      const b = d.channel === 'bbo' && d.data?.bbo, c = d.data?.coin;
      if (!b?.[0] || !b?.[1] || !COINS.includes(c)) return;
      const mid = (+b[0].px + +b[1].px) / 2; if (!(mid > 0)) return;
      tries = 0; heard = Date.now(); tick(c, mid)
    };
    s.onclose = () => { if (ws !== s) return; ws = null; if (wanted()) setTimeout(connect, Math.min(15000, 1500 * 2 ** tries++)); paint() };
  }
  const live = () => ws?.readyState === 1 && Date.now() - heard < 12000;
  function tick(c, mid) {
    px[c] = mid;
    const now = Date.now(), T = ticks[c] ||= [], B = bars[c];
    // Up to ten points a second is plenty for the line.
    if (T.length && now - T.at(-1)[0] < 100) T.at(-1)[1] = mid; else T.push([now, mid]);
    while (T.length > 2 && now - T[0][0] > 180000) T.shift();
    if (B) {
      const t = Math.floor(now / MIN) * MIN, k = B.at(-1);
      if (t > k.t) { B.push({ t, o: k.c, h: mid, l: mid, c: mid }); if (B.length > 96) B.shift() } else { k.c = mid; k.h = Math.max(k.h, mid); k.l = Math.min(k.l, mid) }
    }
    if (pos && c === pos.coin && isLiq(pos, mid)) finish(true);
    if (!paintSoon) paintSoon = setTimeout(() => { paintSoon = 0; paint() }, 90)
  }
  let paintSoon = 0;

  /* ---- the screen ---- */
  function build() {
    box.classList.add('isLive');
    box.innerHTML = `<div class="demoBar"><span class="demoLive"><i></i><b>Live prices</b></span><span class="demoTag">Paper trading · no account needed</span></div>
<div class="demoBody"><div class="demoCoins" role="group" aria-label="Choose a market">${COINS.map(c => `<button type="button" data-coin="${c}"><b>${c}</b><span data-px></span><em data-chg></em></button>`).join('')}</div>
<div class="demoChart"><div class="demoHead"><div><small data-k="name"></small><strong data-k="px"></strong></div><div class="demoPnl" hidden><small>Your profit</small><strong data-k="pnl"></strong></div></div><canvas role="img"></canvas></div>
<div class="demoOrder"></div></div>
<div class="demoFoot"><span>Demo only. This trade stays on this page and is not saved.</span><a href="/terminal?open=markets">Explore all markets <span aria-hidden="true">↗</span></a></div><p class="demoSay" role="status"></p>`;
    $('.demoCoins').onclick = e => { const b = e.target.closest('[data-coin]'); if (b && !pos) pick(b.dataset.coin) };
    $('.demoOrder').onclick = e => {
      const b = e.target.closest('button'); if (!b || Date.now() < guard) return;
      if (b.dataset.lev) { lev = +b.dataset.lev; order(); $(`[data-lev="${lev}"]`).focus() }
      else if (b.dataset.side) open(+b.dataset.side); else if (b.dataset.close !== undefined) finish(false); else if (b.dataset.again !== undefined) { view = ''; order(); dispatchEvent(new Event('sl-demo-again')); $('[data-side="1"]').focus({ preventScroll: true }) }
    };
    order(); paint(); dispatchEvent(new Event('sl-demo-ready'));
    new ResizeObserver(wake).observe($('canvas'));
  }
  async function pick(c) {
    if (c === coin) return;
    const from = coin; coin = c; lo = hi = eased = 0; if (view === 'done') view = ''; order(); paint();
    if (!bars[c]) try { await history(c) } catch { if (coin === c && !bars[c]) { coin = from; order(); paint(); say('That chart could not load. Try again.') } }
    paint(); wake()
  }
  const say = t => { $('.demoSay').textContent = t };
  function order() {
    if (view) return;
    $('.demoOrder').innerHTML = `<div class="demoRow"><span>You put in</span><b>${money(COL).replace('.00', '')} <i>practice</i></b></div>
<div class="demoLevs" role="group" aria-label="Leverage"><span>Leverage</span><div>${LEVS.map(l => `<button type="button" data-lev="${l}" aria-pressed="${l === lev}">${l}×</button>`).join('')}</div></div>
<div class="demoRow"><span>Position size</span><b>${money(COL * lev).replace('.00', '')}</b></div>
<p class="demoRisk">You lose it all if ${coin} moves ${+(100 / lev).toFixed(1)}% against you.</p>
<div class="demoGo"><button type="button" class="long" data-side="1">Long<small>${coin} goes up</small></button><button type="button" class="short" data-side="-1">Short<small>${coin} goes down</small></button></div>`;
    lock()
  }
  function lock() { const off = !live(); for (const b of box.querySelectorAll('[data-side],[data-close]')) b.disabled = off }
  function open(side) {
    if (pos || !live() || !px[coin]) return;
    const entry = px[coin];
    pos = { coin, side, lev, col: COL, entry, liq: liqOf(entry, lev, side), fee: COL * lev * FEE, t: Date.now() };
    view = 'open'; guard = Date.now() + 450;
    $('.demoOrder').innerHTML = `<div class="demoSide ${side > 0 ? 'long' : 'short'}">${side > 0 ? 'Long' : 'Short'} ${coin} <i>${lev}×</i></div>
<div class="demoRow"><span>Entry price</span><b>${price(entry)}</b></div><div class="demoRow"><span>Price now</span><b data-k="now"></b></div><div class="demoRow"><span>Liquidation price</span><b>${price(pos.liq)}</b></div><div class="demoRow"><span>Opening fee</span><b>${money(pos.fee)}</b></div>
<button type="button" class="demoClose" data-close>Close trade</button><p class="demoRisk">You win when ${coin} goes ${side > 0 ? 'up' : 'down'}. Close whenever you like.</p>`;
    say(`Practice ${side > 0 ? 'long' : 'short'} opened at ${price(entry)}.`);
    lo = hi = 0; $('[data-close]').focus({ preventScroll: true }); paint(); wake()
  }
  function finish(liq) {
    if (!pos || (!liq && !live())) return;
    const p = pos, pnl = liq ? -p.col : pnlOf(p, px[p.coin]), net = pnl - p.fee, won = net >= 0; pos = null; view = 'done'; guard = Date.now() + 450;
    $('.demoOrder').innerHTML = `<div class="demoDone ${won ? 'up' : 'down'}"><small>${liq ? 'Liquidated' : 'Trade closed'}</small><strong>${money(net, true)}</strong><p>${liq ? `${p.coin} moved ${+(100 / p.lev).toFixed(1)}% against you. On a real exchange, that money would be gone. Here it cost nothing.` : `${won ? 'Profit' : 'Loss'} after the ${money(p.fee)} fee, in ${lasted(Date.now() - p.t)}.`}</p></div>
<a class="button buttonPrimary" href="/terminal?open=login">Start with $10,000 <span aria-hidden="true">→</span></a><button type="button" class="demoCard" data-card>Get my shadow card</button><button type="button" class="demoAgain" data-again>Try another trade</button>`;
    dispatchEvent(new CustomEvent('sl-demo', { detail: { coin: p.coin, side: p.side, lev: p.lev, net, liq, from: price(p.entry), to: price(liq ? p.liq : px[p.coin]) } }));
    say(`${liq ? 'Liquidated' : 'Trade closed'}. ${won ? 'Profit' : 'Loss'} ${money(Math.abs(net))}.`);
    lo = hi = 0; $('.demoOrder a').focus({ preventScroll: true }); paint(); wake(); if (!seen) ws?.close()
  }
  function paint() {
    if (!ready) return;
    const on = live(); box.classList.toggle('isDown', !on); $('.demoLive b').textContent = on ? 'Live prices' : 'Connecting…';
    for (const b of box.querySelectorAll('[data-coin]')) {
      const c = b.dataset.coin, r = market.rows.find(x => x.coin === c), e = b.querySelector('[data-chg]');
      b.setAttribute('aria-pressed', c === coin); b.disabled = !!pos && c !== coin; b.querySelector('[data-px]').textContent = price(px[c]);
      e.textContent = r ? (r.chg >= 0 ? '+' : '−') + Math.abs(r.chg).toFixed(2) + '%' : ''; e.className = r && r.chg < 0 ? 'down' : 'up'
    }
    $('[data-k=name]').textContent = coin + '-USD'; $('[data-k=px]').textContent = price(px[coin]);
    $('.demoPnl').hidden = !pos;
    if (pos) { const v = pnlOf(pos, px[coin]), n = $('[data-k=pnl]'); n.textContent = money(v, true); n.className = v >= 0 ? 'up' : 'down'; $('[data-k=now]').textContent = price(px[coin]) }
    $('canvas').setAttribute('aria-label', `Live ${coin} price chart`);
    lock(); if (still) draw(performance.now())
  }

  /* ---- the chart ---- */
  function wake() { if (ready && !raf && seen && !document.hidden) raf = requestAnimationFrame(loop) }
  function loop(ms) { raf = 0; draw(ms); if (!still) wake() }
  function draw(ms) {
    const cv = $('canvas'), B = bars[coin], now = Date.now(), dt = Math.min(.1, (ms - last) / 1000 || .016); last = ms;
    const W = cv.clientWidth, H = cv.clientHeight, r = Math.min(devicePixelRatio || 1, 2); if (!W || !H) return;
    if (cv.width !== Math.round(W * r) || cv.height !== Math.round(H * r)) { cv.width = Math.round(W * r); cv.height = Math.round(H * r) }
    const g = cv.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, W, H); if (!B) return;
    const ease = k => still ? 1 : 1 - Math.exp(-dt * k), P = px[coin];
    eased = eased ? eased + (P - eased) * ease(14) : P; zoom += ((pos ? 1 : 0) - zoom) * ease(5);
    const axis = phone.matches ? 68 : 72, R = W - axis, top = 12, foot = H - 22, line = !!pos;
    // Candles before a trade; a close, second by second view while one is open.
    const n = phone.matches ? 44 : 84, marks = phone.matches ? 3 : 4, C = B.slice(-n), T = ticks[coin] || [], from = line ? Math.max(pos.t - 20000, now - 150000, T[0]?.[0] || 0) : 0, span = line ? Math.max(12000, now - from) : 0;
    const shown = line ? T.filter(t => t[0] >= from) : [];
    let a = Math.min(P, ...(line ? shown.map(t => t[1]).concat(pos.entry) : C.map(k => k.l))), b = Math.max(P, ...(line ? shown.map(t => t[1]).concat(pos.entry) : C.map(k => k.h)));
    const least = P * (line ? .0004 : .001), mid = (a + b) / 2, half = Math.max(b - a, least) * .62; a = mid - half; b = mid + half;
    if (!lo) { lo = a; hi = b } else { lo += (a - lo) * ease(6); hi += (b - hi) * ease(6) }
    const y = v => top + (hi - v) / (hi - lo) * (foot - top), up = pos ? pnlOf(pos, P) >= 0 : C.at(-1).c >= C.at(-1).o, rgb = up ? UP : DOWN;
    g.font = '11px "JetBrains Mono",monospace'; g.textBaseline = 'middle'; g.lineWidth = 1;
    for (let i = 0; i < 5; i++) { const v = lo + (hi - lo) * (i + .5) / 5, Y = Math.round(y(v)) + .5; g.strokeStyle = 'rgba(236,232,242,.06)'; g.beginPath(); g.moveTo(0, Y); g.lineTo(R, Y); g.stroke(); g.fillStyle = '#8e879c'; if (Math.abs(Y - y(eased)) > 15) g.fillText(price(v), R + 9, Y) }
    let hx = R - 14; const hy = y(eased);
    if (!line) {
      const w = (R - 14) / n; hx = (C.length - .5) * w; g.textAlign = 'center';
      C.forEach((k, i) => {
        const x = (i + .5) * w, ok = k.c >= k.o, c = i === C.length - 1 ? eased : k.c, col = ok ? UP : DOWN;
        g.strokeStyle = g.fillStyle = `rgba(${col},.9)`; g.beginPath(); g.moveTo(x, y(k.h)); g.lineTo(x, y(k.l)); g.stroke();
        const y1 = y(Math.max(k.o, c)), y2 = y(Math.min(k.o, c)); g.fillRect(x - w * .33, y1, Math.max(1.5, w * .66), Math.max(1, y2 - y1));
        if (i % Math.ceil(n / marks) === Math.ceil(n / marks / 2)) { g.fillStyle = '#8e879c'; g.fillText(new Date(k.t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), x, H - 7) }
      });
      g.textAlign = 'left'
    } else {
      const x = t => (R - 14) * (1 - (now - t) / span), pts = shown.map(t => [x(t[0]), y(t[1])]); if (pts.length) pts[pts.length - 1][1] = hy; pts.push([hx, hy]);
      const ey = y(pos.entry), x0 = Math.max(0, x(pos.t)), won = pts.filter(p => p[0] >= x0); won.unshift([x0, ey]);
      // Colour fills the gap between the entry price and the price now.
      g.save(); g.globalAlpha = clamp(zoom * 1.4, 0, 1);
      for (const [good, col] of [[true, UP], [false, DOWN]]) {
        const above = good === pos.side > 0; g.save(); g.beginPath(); g.rect(0, above ? 0 : ey, R, above ? ey : H - ey); g.clip();
        g.beginPath(); g.moveTo(x0, ey); for (const p of won) g.lineTo(...p); g.lineTo(hx, ey); g.closePath();
        const f = g.createLinearGradient(0, above ? top : foot, 0, ey); f.addColorStop(0, `rgba(${col},.42)`); f.addColorStop(1, `rgba(${col},.05)`); g.fillStyle = f; g.fill(); g.restore()
      }
      g.setLineDash([5, 5]); g.strokeStyle = 'rgba(205,189,242,.75)'; g.beginPath(); g.moveTo(0, ey); g.lineTo(R, ey); g.stroke(); g.setLineDash([]);
      g.lineJoin = 'round'; for (const [w, al] of [[9, .1], [4.5, .18], [2, 1]]) { g.lineWidth = w; g.strokeStyle = `rgba(${rgb},${al})`; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke() }
      g.fillStyle = '#cdbdf2'; g.textAlign = 'right'; g.fillText('Your entry', hx - 4, ey + (hy > ey ? -10 : 12)); g.textAlign = 'left';
      g.fillStyle = '#8e879c'; g.fillText(`Liquidation ${price(pos.liq)} ${pos.side > 0 ? '↓' : '↑'}`, 6, pos.side > 0 ? H - 9 : 8); g.restore()
    }
    g.setLineDash([2, 4]); g.lineWidth = 1; g.strokeStyle = `rgba(${rgb},.6)`; g.beginPath(); g.moveTo(hx, hy); g.lineTo(R, hy); g.stroke(); g.setLineDash([]);
    const beat = still ? .5 : .5 + .5 * Math.sin(ms / 260), glow = g.createRadialGradient(hx, hy, 0, hx, hy, 15 + beat * 9);
    glow.addColorStop(0, 'rgba(255,255,255,.95)'); glow.addColorStop(.16, `rgba(${rgb},.75)`); glow.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = glow; g.fillRect(hx - 26, hy - 26, 52, 52);
    g.fillStyle = `rgb(${rgb})`; g.beginPath(); g.roundRect(R + 2, hy - 10, axis - 2, 20, 4); g.fill(); g.fillStyle = '#0b0a0f'; g.fillText(price(P), R + 8, hy + .5)
  }

  /* ---- when to run ---- */
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !failed) load() }, { rootMargin: '700px' }).observe(box);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { connect(); wake() } else if (!pos) ws?.close() }).observe(box);
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden) return ws?.close();
    if (!ready) return; tries = 0; connect(); wake();
    // Away from the page with a trade open: check whether the price passed the liquidation level meanwhile.
    const p = pos; try { await history(p?.coin || coin) } catch { return }
    if (p && p === pos && bars[p.coin].some(k => k.t >= p.t && isLiq(p, p.side > 0 ? k.l : k.h))) finish(true)
  });
  setInterval(() => { if (ready && seen && !document.hidden) { if (ws?.readyState === 1 && heard && Date.now() - heard > 20000) ws.close(); paint() } }, 1000);
  // "Try a demo trade" brings people here. If the demo is unavailable, the link opens the terminal as before.
  document.addEventListener('click', async e => {
    const a = e.target.closest('[data-demo]'); if (!a || failed || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); box.scrollIntoView({ block: phone.matches ? 'start' : 'center' }); await load(); if (failed) location.assign(a.href)
  }, true)
}
