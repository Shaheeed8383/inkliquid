// The home page's sentence box, today's board, the mask ranks and the film.
import { parseCommand } from './home-reader.js?v=6b7a549d52';
import { maskSvg } from './mask.js?v=69a8667a9e';
const $ = (s, r = document) => r.querySelector(s);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e };
const page = typeof document !== 'undefined', still = page && matchMedia('(prefers-reduced-motion: reduce)').matches;
const seen = (node, run, margin = '0px') => { if (!node) return; const io = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { io.disconnect(); run() } }, { rootMargin: margin }); io.observe(node) };

/* ---------- say it: the terminal's own reader, shown before you go there ---------- */
const NAMES = ['BTC', 'ETH', 'SOL', 'HYPE', 'XRP', 'DOGE', 'LINK', 'AVAX', 'ZEC', 'BNB', 'ADA', 'SUI', 'LTC', 'PEPE', 'TRUMP', 'DOT', 'NEAR', 'GOLD', 'SILVER', 'CL', 'SP500', 'NVDA', 'TSLA', 'AAPL', 'AMZN', 'GOOGL', 'MSFT', 'META', 'COIN', 'MSTR'];
const usd = n => '$' + n.toLocaleString('en-US', { maximumFractionDigits: 2 });
export function readTrade(text) {
  const c = parseCommand(text, NAMES);
  if (c.kind !== 'order') return { ok: false, why: c.kind === 'unclear' ? c.why : c.kind === 'none' ? '' : 'Start with long or short, then a market, such as: long eth 20x with $100.' };
  const lev = c.lev, rows = [['Market', c.market ? c.market + '-USD' : 'You pick it in the terminal'], ['Side', c.side > 0 ? 'Long, you win if it goes up' : 'Short, you win if it goes down'], ['Leverage', lev ? lev + '×' : 'Your last setting'], ['You put in', c.col !== null ? usd(c.col) + ' pretend' : c.colPct !== null ? c.colPct + '% of your balance' : 'Your last amount']];
  if (lev > 1000 || (lev !== null && lev < 1)) return { ok: false, why: 'Leverage goes from 1× to 1000×.' };
  if (lev && c.col !== null) rows.push(['Position size', usd(c.col * lev)]);
  const exit = x => x.pct !== undefined ? x.pct + '% away' : usd(x.px);
  if (c.limit !== null) rows.push(['Opens at', usd(c.limit)]);
  if (c.tp) rows.push(['Take profit', exit(c.tp)]);
  if (c.sl) rows.push(['Stop loss', exit(c.sl)]);
  return { ok: true, side: c.side, rows, risk: lev ? `A ${+(100 / lev).toFixed(2)}% move against you ends it.` + (lev > 100 ? ' Needs the Degen challenge.' : '') : '' };
}
const box = !page ? null : $('.sayBox');
if (box) {
  const input = $('#sayText'), out = $('.sayOut'); let timer = 0, touched = false;
  const paint = () => {
    const r = readTrade(input.value); out.replaceChildren(); box.dataset.side = r.ok ? (r.side > 0 ? 'long' : 'short') : '';
    if (!r.ok) { out.append(el('p', 'sayWhy', r.why || 'Your order shows up here as you type.')); return }
    const dl = el('dl'); for (const [k, v] of r.rows) { const d = el('div'); d.append(el('dt', '', k), el('dd', '', v)); dl.append(d) } out.append(dl); if (r.risk) out.append(el('p', 'sayRisk', r.risk));
  };
  const type = text => { clearInterval(timer); if (still) { input.value = text; paint(); return } let i = 0; out.setAttribute('aria-live', 'off'); timer = setInterval(() => { input.value = text.slice(0, ++i); if (i >= text.length) { clearInterval(timer); out.setAttribute('aria-live', 'polite') } paint() }, 34) };
  input.oninput = () => { touched = true; clearInterval(timer); paint() };
  input.onfocus = () => { touched = true };
  $('.sayTips').onclick = e => { const b = e.target.closest('button'); if (b) { touched = true; type(b.textContent) } };
  box.onsubmit = e => { e.preventDefault(); const t = input.value.trim(); location.assign('/terminal' + (t ? '?open=markets&say=' + encodeURIComponent(t) : '')) };
  paint(); seen(box, () => { if (!touched) type('long eth 20x with $100') }, '-120px');
}

/* ---------- today's board: real traders only, by their daily codename ---------- */
const today = !page ? null : $('.today');
if (today) {
  const list = $('.todayRows'), left = $('.todayLeft'); let resetAt = 0;
  const tick = () => { const s = Math.max(0, Math.floor((resetAt - Date.now()) / 1000)); if (resetAt) left.textContent = s ? `${Math.floor(s / 3600)}h ${String(Math.floor(s / 60) % 60).padStart(2, '0')}m left today.` : 'A new day is starting.' };
  const load = async () => {
    const r = await fetch('/api/leaderboard'); if (!r.ok) throw Error(); const j = await r.json(); resetAt = +j.resetAt || 0; tick();
    const rows = (j.rows || []).slice(0, 5); list.replaceChildren();
    for (const x of rows) {
      const li = el('li'), face = el('span', 'todayFace'), n = +x.pnl || 0; face.innerHTML = maskSvg(String(x.name), 40); face.setAttribute('aria-hidden', 'true');
      li.append(el('b', 'todayRank', x.rank), face, el('span', 'todayName', x.name), el('span', 'todayPnl ' + (n >= 0 ? 'up' : 'down'), (n >= 0 ? '+$' : '\u2212$') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))); list.append(li);
    }
    if (rows.length < 5) { const li = el('li', 'todayNote'), a = el('a', '', 'Take it'), t = el('span'); a.href = '/terminal'; t.append(rows.length ? `Place ${rows.length + 1} is open. ` : 'Nobody has traded yet today, so first place is open. ', a); li.append(t); list.append(li) }
  };
  const go = () => load().catch(() => { if (!resetAt) list.replaceChildren(el('li', 'todayNote', 'The board can’t load right now. Try again in a minute.')) });
  seen(today, () => { go(); setInterval(() => { if (!document.hidden) go() }, 60000); setInterval(tick, 15000) }, '400px');
  const row = $('.growRow');
  seen(row, () => ['Shade', 'Silver', 'Gold', 'Horned', 'Flame', 'Crowned'].forEach((name, i) => { const li = el('li'), f = el('span'); f.innerHTML = maskSvg('Lunar Echo', 92, i); f.setAttribute('aria-hidden', 'true'); li.append(f, el('small', '', name)); row.append(li) }), '300px');
}

/* ---------- the film: nothing is downloaded until someone asks for it ---------- */
const film = !page ? null : $('.film');
if (film) {
  const stage = $('.filmStage'), note = $('.filmStage p'); let video = null, stop = null, url = '';
  const open = async () => {
    film.showModal(); document.documentElement.classList.add('filmOn'); if (video) { video.play().catch(() => { }); return }
    if (stop) return; const ctl = stop = new AbortController(); note.textContent = 'Loading…';
    try {
      // Read the whole file first. Phones refuse to play a video the server can't send in pieces.
      const r = await fetch('/assets/film.mp4', { signal: ctl.signal }); if (!r.ok) throw Error(); const size = +r.headers.get('content-length') || 0, parts = []; let got = 0;
      for (const rd = r.body.getReader(); ;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; if (size) note.textContent = `Loading ${Math.min(99, Math.round(got / size * 100))}%` }
      url = URL.createObjectURL(new Blob(parts, { type: 'video/mp4' })); video = el('video'); Object.assign(video, { src: url, controls: true, playsInline: true, poster: '/assets/film.webp' }); video.setAttribute('playsinline', ''); note.textContent = ''; stage.append(video);
      if (film.open) video.play().catch(() => { })
    } catch { if (!ctl.signal.aborted) note.textContent = 'The film couldn’t load. Close this and try again.' } finally { stop = null }
  };
  document.querySelectorAll('[data-film]').forEach(b => { b.onclick = open });
  const close = () => film.close(); $('.filmClose').onclick = close; film.onclick = e => { if (e.target === film) close() };
  film.addEventListener('close', () => { document.documentElement.classList.remove('filmOn'); stop?.abort(); video?.pause() });
}
