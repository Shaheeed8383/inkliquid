// The story page: hear a mask talk, and read what it remembers. Only paper trades whose traders chose to join are here.
import { VOICE_MASKS, VOICES, voiceMask, voiceLine } from './mask-voice.js?v=49d533b500';
const $ = s => document.querySelector(s), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e };
const life = ms => { const s = Math.max(1, Math.round(ms / 1000)); return s < 60 ? `${s} second${s === 1 ? '' : 's'}` : s < 3600 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${Math.floor(s / 3600)}h ${Math.floor(s % 3600 / 60)}m` };
const what = g => `${String(g.m).split(':').pop()} ${g.s > 0 ? 'long' : 'short'} ${+(+g.lev).toFixed(1)}×`, pct = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toLocaleString('en-US', { maximumFractionDigits: 1 }) + '%';
const ago = t => { const m = Math.max(0, Date.now() - t) / 6e4; return m < 1 ? 'just now' : m < 60 ? `${Math.floor(m)}m ago` : m < 1440 ? `${Math.floor(m / 60)}h ago` : new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) };
let mask, typing = 0, run = 0, turn = 0;
function say(moment) {
  const t = moment === 'loss' && mask.lines?.length ? mask.lines[Math.floor(Math.random() * mask.lines.length)] : voiceLine(mask.mood, moment), box = $('#line'); clearInterval(typing);
  box.setAttribute('aria-label', t); $('#post').href = 'https://x.com/intent/post?text=' + encodeURIComponent(`“${t}”\n\n${mask.name}, one of 777 masks at @INKliquidxyz`) + '&url=' + encodeURIComponent('https://inkliquid.xyz/story#' + (mask.page || mask.id));
  if (still) { box.textContent = t; return }
  let i = 0; box.textContent = ''; typing = setInterval(() => { i += 1; box.textContent = t.slice(0, i); if (i >= t.length) clearInterval(typing) }, 22);
  const f = $('.stFace'); f.classList.remove('talk'); void f.offsetWidth; f.classList.add('talk');
}
const fact = (k, big, small) => { const d = el('div', 'stFact'); d.append(el('span', '', k), el('strong', '', big)); if (small) d.append(el('p', '', small)); return d };
const event = g => { const li = el('li', g.e), p = el('p'); p.append(el('b', '', g.name), document.createTextNode(g.e === 'join' ? ` picked ${mask.name}.` : g.e === 'liq' ? ` was wiped out on ${what(g)} after ${life(g.life)}.` : ` closed ${what(g)} at ${pct(g.roe)}.`)); if (g.line) p.append(el('i', '', `“${g.line}”`)); li.append(p, el('time', '', ago(g.t))); return li };
async function remember() {
  const me = ++run, box = $('#mem'); box.replaceChildren(el('p', 'stWait', 'Asking it…'));
  try {
    const r = await fetch('/api/masks/story?m=' + mask.id); if (!r.ok) throw Error(); const j = await r.json(); if (me !== run) return;
    if (!j.traders) { const e = el('div', 'stEmpty'); e.append(el('strong', '', 'Nothing yet.'), el('p', '', `Nobody has joined ${mask.name}’s story yet. Pick this mask in the terminal to be the first.`)); box.replaceChildren(e); return }
    const facts = el('div', 'stFacts'), log = el('ol', 'stLog'), n = (v, a, b) => `${v.toLocaleString('en-US')} ${v === 1 ? a : b}`;
    facts.append(fact('Has seen', n(j.trades, 'trade', 'trades'), `${n(j.traders, 'trader', 'traders')}, ${n(j.wiped, 'wipe-out', 'wipe-outs')}`));
    facts.append(j.best ? fact('Best trade', pct(j.best.roe), `${j.best.name}, ${what(j.best)}`) : fact('Best trade', 'Still waiting'));
    facts.append(j.last ? fact('Last words', `“${j.last.line}”`, `${j.last.name}, ${what(j.last)}`) : fact('Last words', 'None so far'));
    log.append(...j.log.map(event)); box.replaceChildren(facts, log);
  } catch { if (me === run) { const p = el('p', 'stWait', 'It isn’t answering right now. '), b = el('button', 'stAgain', 'Try again'); b.type = 'button'; b.onclick = remember; p.append(b); box.replaceChildren(p) } }
}
async function show(id, move) {
  const at = ++turn; let own = null; if (/^[1-9]\d{0,2}$/.test(id)) { try { const r = await fetch('/api/masks/token?n=' + id); if (r.ok) own = await r.json() } catch { } if (at !== turn) return }
  $('#owner').hidden = !own; if (own) $('#owner').textContent = `Mask ${own.n} of 777. ${own.about}.` + (own.owner ? ` Owned by ${own.owner}.` : '');
  mask = own && VOICES[own.mood] ? { ...own, id: 'n' + own.n, page: String(own.n) } : voiceMask(id) || VOICE_MASKS[Math.floor(Math.random() * VOICE_MASKS.length)]; const v = VOICES[mask.mood];
  document.body.style.setProperty('--tone', v.tone); $('#face').src = mask.img; $('#face').alt = mask.name; $('#name').textContent = mask.name; $('#mood').textContent = `${v.name}. ${v.eyes}.`; $('#pick').href = own ? '/own' : '/terminal?mask=' + mask.id; $('#pick').textContent = own ? 'Is it yours? Open it' : 'Let it talk to you';
  document.title = `${mask.name} · Ink Liquid`; for (const a of $('#all').children) a.toggleAttribute('aria-current', a.dataset.id === mask.id);
  if (move) scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' }); say('hello'); remember();
}
$('#all').append(...VOICE_MASKS.map(m => { const a = el('a'); a.href = '#' + m.id; a.dataset.id = m.id; const i = el('img'); i.src = m.img; i.width = i.height = 620; i.loading = 'lazy'; i.alt = ''; const t = el('span'); t.append(el('b', '', m.name), document.createTextNode(VOICES[m.mood].name)); a.append(i, t); return a }));
$('.stTry').onclick = e => { const b = e.target.closest('button'); if (b) say(b.dataset.m) };
addEventListener('hashchange', () => show(location.hash.slice(1), true)); show(location.hash.slice(1));
