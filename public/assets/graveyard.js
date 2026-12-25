// The Graveyard page. Every stone is a real liquidated paper trade that its trader chose to bury.
import { maskSvg, maskImage } from './mask.js?v=69a8667a9e';
const $ = s => document.querySelector(s), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e };
const usd = n => '$' + (+n || 0).toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
export const life = ms => { const s = Math.max(1, Math.round(ms / 1000)); return s < 60 ? `${s} second${s === 1 ? '' : 's'}` : s < 3600 ? `${Math.floor(s / 60)}m ${s % 60}s` : s < 86400 ? `${Math.floor(s / 3600)}h ${Math.floor(s % 3600 / 60)}m` : `${Math.floor(s / 86400)}d ${Math.floor(s % 86400 / 3600)}h` };
const what = g => `${String(g.m).split(':').pop()} ${g.s > 0 ? 'long' : 'short'} ${+(+g.lev).toFixed(1)}×`;
const num = (id, n) => { let h = 2166136261; for (const c of id + n) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); return ((h ^ h >>> 16) >>> 0) / 4294967296 };
const CRACK = 'M52 6 47 22 56 33 44 47 53 60 46 73 51 95M56 33 72 41M44 47 27 52 19 64M53 60 68 71';
const EXAMPLES = [{ id: 'eg1', name: 'Pale Fox', m: 'BTC', s: 1, lev: 1000, lost: 250, life: 9000, line: 'Blinked.' }, { id: 'eg2', name: 'Lunar Echo', m: 'GOLD', s: -1, lev: 100, lost: 100, life: 1458000, line: 'Called the top. Called it early.' }, { id: 'eg3', name: 'Iron Raven', m: 'ETH', s: 1, lev: 50, lost: 1200, life: 15840000, line: 'Zoom out, they said.' }];
function stone(g, eg) {
  const s = el('div', 'stone'), f = el('div', 'face'); f.innerHTML = maskSvg(String(g.name), 150) + `<svg class="crack" viewBox="0 0 100 100"><path d="${CRACK}" fill="none" stroke="#0b0910" stroke-width="2.6"/><path d="${CRACK}" fill="none" stroke="#fff" stroke-opacity=".34" stroke-width=".7" transform="translate(.9 .5)"/></svg>`; f.setAttribute('aria-hidden', 'true');
  s.style.setProperty('--top', ['50% 50% 8px 8px / 34% 34% 8px 8px', '26px 26px 8px 8px', '46% 54% 8px 8px / 26% 30% 8px 8px', '120px 120px 8px 8px'][Math.floor(num(g.id, 1) * 4)]); s.style.setProperty('--tall', 336 + Math.round(num(g.id, 2) * 46) + 'px');
  if (eg) s.append(el('span', 'eg', 'Example'));
  s.append(f, el('small', '', 'Here lies'), el('strong', '', g.name), el('span', 'what', what(g)), el('span', 'last', '“' + g.line + '”'), el('span', 'life', `Lasted ${life(g.life)}. Lost ${usd(g.lost)} of paper money.`)); return s;
}
/* ---------- the stones ---------- */
let open = null; const box = typeof document === 'undefined' ? null : $('#stones'), dlg = box && $('#visit'), say = t => { dlg.querySelector('p').textContent = t };
function visit(g, eg) {
  open = g; const hold = $('.visitStone'), s = stone(g, eg); s.querySelector('strong').id = 'visitName'; hold.replaceChildren(s); say(eg ? 'This one is an example.' : ''); $('.visitGo').hidden = !!eg;
  const link = 'https://inkliquid.xyz/graveyard#' + g.id; $('[data-post]').href = 'https://x.com/intent/post?text=' + encodeURIComponent(`Here lies ${g.name}.\n${what(g)}. Lasted ${life(g.life)}.\n\n“${g.line}”\n\nPaper money only. Buried at @INKliquidxyz`) + '&url=' + encodeURIComponent(link);
  if (!dlg.open) dlg.showModal(); if (!eg) history.replaceState(null, '', '#' + g.id);
}
async function load() {
  const r = await fetch('/api/graveyard'); if (!r.ok) throw Error(); const j = await r.json(), list = j.stones || [], none = !list.length;
  $('#tally').textContent = none ? 'Nobody is buried here yet. These three are examples.' : `${j.count.toLocaleString('en-US')} ${j.count === 1 ? 'trade rests' : 'trades rest'} here.` + (j.quickest && j.count > 1 ? ` The shortest life was ${life(j.quickest.life)}.` : '');
  box.replaceChildren(...(none ? EXAMPLES : list).map((g, i) => { const b = el('button', 'plot rise'); b.type = 'button'; b.style.setProperty('--lean', ((num(g.id, 3) - .5) * 5).toFixed(2) + 'deg'); b.style.setProperty('--d', Math.min(i, 9) * 90 + 'ms'); b.setAttribute('aria-label', `${none ? 'Example. ' : ''}Here lies ${g.name}. ${what(g)}. Lasted ${life(g.life)}.`); b.append(stone(g, none)); b.onclick = () => visit(g, none); return b }));
  const want = location.hash.slice(1); if (/^[a-f0-9]{12}$/.test(want)) { const g = list.find(x => x.id === want); if (g) visit(g); else $('#tally').textContent += ' That stone isn’t among the newest ones, or it was dug up.' }
}
/* ---------- a picture to share ---------- */
async function picture(g) {
  await Promise.all([document.fonts.load('600 60px Manrope'), document.fonts.load('500 60px "JetBrains Mono"')]).catch(() => { });
  const c = document.createElement('canvas'); c.width = c.height = 1200; const x = c.getContext('2d'), img = await maskImage(String(g.name), 420);
  x.fillStyle = '#08070c'; x.fillRect(0, 0, 1200, 1200); let q = x.createRadialGradient(880, 210, 20, 880, 210, 640); q.addColorStop(0, '#8e62ff'); q.addColorStop(.17, '#7a4df2'); q.addColorStop(.19, '#7132f566'); q.addColorStop(1, '#7132f500'); x.fillStyle = q; x.fillRect(0, 0, 1200, 1200);
  const path = () => { x.beginPath(); x.moveTo(260, 1080); x.lineTo(260, 420); x.bezierCurveTo(260, 40, 940, 40, 940, 420); x.lineTo(940, 1080); x.closePath() }; path(); q = x.createLinearGradient(900, 100, 300, 1080); q.addColorStop(0, '#6f6884'); q.addColorStop(.4, '#393446'); q.addColorStop(1, '#16131d'); x.shadowColor = '#000'; x.shadowBlur = 80; x.fillStyle = q; x.fill(); x.shadowBlur = 0; x.lineWidth = 3; x.strokeStyle = '#ffffff33'; x.stroke();
  if (img) x.drawImage(img, 465, 175, 270, 270); x.save(); x.translate(465, 175); x.scale(2.7, 2.7); const k = new Path2D(CRACK); x.strokeStyle = '#0b0910'; x.lineWidth = 2.4; x.stroke(k); x.restore();
  x.textAlign = 'center'; const t = (s, y, font, col, w = 600) => { let n = +font.match(/(\d+)px/)[1]; do { x.font = font.replace(/\d+px/, n + 'px'); n -= 2 } while (x.measureText(s).width > w && n > 18); x.fillStyle = col; x.fillText(s, 600, y) };
  t('Here lies', 512, '500 32px Manrope', '#b9b0ca'); t(g.name, 584, '600 66px Manrope', '#fff'); t(what(g), 646, '500 36px "JetBrains Mono"', '#d9d0e8');
  x.font = '500 38px Manrope'; const words = ('“' + g.line + '”').split(' '), rows = ['']; for (const w of words) { const n = (rows.at(-1) + ' ' + w).trim(); if (x.measureText(n).width > 560) rows.push(w); else rows[rows.length - 1] = n } rows.forEach((r, i) => t(r, 736 + i * 50, '500 38px Manrope', '#efe8fb'));
  t('Lasted ' + life(g.life), 900, '600 34px Manrope', '#c9b4ff'); t(`Lost ${usd(g.lost)} of paper money`, 946, '400 28px Manrope', '#b9b0ca');
  q = x.createLinearGradient(0, 960, 0, 1100); q.addColorStop(0, '#08070c00'); q.addColorStop(1, '#08070c'); x.fillStyle = q; x.fillRect(0, 960, 1200, 240); t('inkliquid.xyz/graveyard', 1150, '600 32px Manrope', '#f2ecff', 900); return c;
}
/* ---------- moon, stars, hills and fog ---------- */
function sky() {
  const cv = $('#sky'), c = cv.getContext('2d'); let W, H, base, fog, run = 0;
  const puff = document.createElement('canvas'); puff.width = puff.height = 128; { const p = puff.getContext('2d'), g = p.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 10; i++) { const u = 1 - i / 10; g.addColorStop(i / 10, `rgba(158,128,240,${(.11 * u * u * (3 - 2 * u)).toFixed(4)})`) }; p.fillStyle = g; p.fillRect(0, 0, 128, 128) }
  const build = () => {
    W = innerWidth; H = innerHeight; cv.width = W; cv.height = H; base = document.createElement('canvas'); base.width = W; base.height = H; const b = base.getContext('2d'); let g = b.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b0814'); g.addColorStop(.62, '#1b1033'); g.addColorStop(1, '#08070c'); b.fillStyle = g; b.fillRect(0, 0, W, H);
    for (let i = 0; i < W * H / 9000; i++) { b.fillStyle = `rgba(226,214,255,${.12 + num('s', i) * .55})`; const r = .5 + num('r', i); b.fillRect(num('x', i) * W, num('y', i) * H * .6, r, r) }
    const mx = W * (W < 700 ? .78 : .76), my = H * (W < 700 ? .475 : .25), R = Math.min(W * (W < 700 ? .15 : .17), H * .17, 150); g = b.createRadialGradient(mx, my, R * .8, mx, my, R * 4.6); g.addColorStop(0, '#8f63ff70'); g.addColorStop(1, '#8f63ff00'); b.fillStyle = g; b.fillRect(0, 0, W, H); g = b.createRadialGradient(mx - R * .3, my - R * .35, R * .1, mx, my, R); g.addColorStop(0, '#efe6ff'); g.addColorStop(.7, '#b796ff'); g.addColorStop(1, '#8a5cf5'); b.fillStyle = g; b.beginPath(); b.arc(mx, my, R, 0, 7); b.fill(); b.fillStyle = '#6a3fd02e'; for (const [x, y, r] of [[-.3, -.2, .22], [.28, .1, .16], [-.05, .42, .2], [.38, -.38, .1]]) { b.beginPath(); b.arc(mx + x * R, my + y * R, r * R, 0, 7); b.fill() }
    // A bare tree and two rows of hills with small stones on them.
    const hill = (y, a, col, n) => { const at = x => y + Math.sin(x / W * 5 + n) * a + Math.sin(x / W * 13 + n * 3) * a * .3; b.fillStyle = col; b.beginPath(); b.moveTo(0, H); for (let x = 0; x <= W; x += 8) b.lineTo(x, at(x)); b.lineTo(W, H); b.fill(); for (let i = 0; i < W / 74; i++) { const x = num('h' + n, i) * W, w = 8 + num('w' + n, i) * 9, h = w * 1.5, Y = at(x) + 3; b.beginPath(); if (num('k', i + n) > .72) { b.rect(x - 1.5, Y - h * 1.3, 3, h * 1.3); b.rect(x - w * .4, Y - h, w * .8, 3) } else { b.moveTo(x - w / 2, Y); b.lineTo(x - w / 2, Y - h * .6); b.arc(x, Y - h * .6, w / 2, Math.PI, 0); b.lineTo(x + w / 2, Y) } b.fill() } return at };
    hill(H * .6, 20, '#150e25', 1); const at = hill(H * .7, 24, '#0e0a18', 4); b.strokeStyle = '#0e0a18'; b.lineCap = 'round'; const limb = (x, y, a, l, w) => { if (l < 7) return; const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; b.lineWidth = w; b.beginPath(); b.moveTo(x, y); b.lineTo(X, Y); b.stroke(); const n = num('t', l * 9 + a * 5); limb(X, Y, a - .3 - n * .35, l * .75, w * .68); limb(X, Y, a + .28 + n * .3, l * .72, w * .66) }; const tx = W * (W < 700 ? .1 : .93); limb(tx, at(tx) + 6, -1.6, Math.min(74, H * .085), 9);
    g = b.createLinearGradient(0, H * .66, 0, H); g.addColorStop(0, '#08070c00'); g.addColorStop(.6, '#08070cf2'); b.fillStyle = g; b.fillRect(0, H * .66, W, H); fog = [...Array(W < 700 ? 9 : 16)].map((_, i) => ({ x: num('f', i) * W, y: H * (.56 + num('g', i) * .4), r: H * (.24 + num('i', i) * .3), v: 5 + num('v', i) * 13 }));
  };
  const draw = t => { c.drawImage(base, 0, 0); for (const f of fog) { const x = ((f.x + t * f.v) % (W + f.r * 2)) - f.r; c.drawImage(puff, x - f.r, f.y - f.r * .5, f.r * 2, f.r) } };
  let last = 0; const loop = now => { if (document.hidden) { run = 0; return } if (now - last > 40) { last = now; draw(now / 1000) } run = requestAnimationFrame(loop) }, start = () => { if (still) draw(4); else if (!run) run = requestAnimationFrame(loop) };
  build(); start(); let wait; addEventListener('resize', () => { if (innerWidth === W && Math.abs(innerHeight - H) < 130) return; clearTimeout(wait); wait = setTimeout(() => { build(); if (still) draw(4) }, 150) }); document.addEventListener('visibilitychange', start);
}
if (box) {
  sky(); load().catch(() => { box.replaceChildren(el('p', 'wait', 'The gate is stuck. Please try again in a minute.')) });
  const close = () => dlg.close(); $('.grClose').onclick = close; dlg.onclick = e => { if (e.target === dlg) close() }; dlg.addEventListener('close', () => { open = null; history.replaceState(null, '', location.pathname) });
  $('[data-copy]').onclick = async () => { try { await navigator.clipboard.writeText('https://inkliquid.xyz/graveyard#' + open.id); say('Link copied.') } catch { say('Copying isn’t allowed here. Use the address bar instead.') } };
  $('[data-save]').onclick = async e => { const b = e.currentTarget, g = open; b.disabled = true; try { const c = await picture(g), blob = await new Promise(r => c.toBlob(r, 'image/png')), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `Here lies ${g.name}.png`.replace(/[^\w .-]/g, ''); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); say('Picture saved.') } catch { say('The picture couldn’t be made. Please try again.') } b.disabled = false };
}
