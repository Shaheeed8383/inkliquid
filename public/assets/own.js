// Your mask: a free try-out for everyone, and the owner's desk once the masks are revealed.
import { VOICES } from './mask-voice.js?v=49d533b500';
const $ = s => document.querySelector(s), still = matchMedia('(prefers-reduced-motion: reduce)').matches, film = $('#film');
if (still) film.controls = true; else new IntersectionObserver(e => { e[0].isIntersecting ? film.play().catch(() => { film.controls = true }) : film.pause() }).observe(film);
let typing = 0; $('#teach').onsubmit = e => {
  e.preventDefault(); const t = $('#own').value.trim() || 'Say something, then.', box = $('#says'); clearInterval(typing); if (still) { box.textContent = t; return }
  let i = 0; box.textContent = ''; const f = $('.owTalk img'); f.classList.remove('talk'); void f.offsetWidth; f.classList.add('talk'); typing = setInterval(() => { box.textContent = t.slice(0, ++i); if (i >= t.length) clearInterval(typing) }, 22);
};
/* ---------- the owner's desk ---------- */
const token = () => { try { return sessionStorage.getItem('sl_shadow_token') || localStorage.getItem('sl_shadow_device') } catch { return null } }, say = t => { $('#mineSay').textContent = t };
async function api(path, body) { const r = await fetch('/api/' + path, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token() }, body: body ? JSON.stringify(body) : undefined }), j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(Error(j.error || 'That didn’t work. Please try again.'), { status: r.status }); return j }
function card(m, worn) {
  const a = $('#one').content.firstElementChild.cloneNode(true), q = s => a.querySelector(s), st = q('.st');
  if (m.sealed) { a.replaceChildren(Object.assign(document.createElement('p'), { textContent: `Mask ${m.n} is still sealed.` })); return a }
  q('img').src = m.img; q('h3').textContent = m.name; q('.ab').textContent = `Mask ${m.n} of 777. ${VOICES[m.mood]?.name || ''}. ${m.about}`;
  const wear = q('[data-wear]'); wear.textContent = worn === m.n ? 'Take it off' : 'Wear it'; q('[data-page]').href = '/story#' + m.n; q('[data-story]').hidden = worn !== m.n;
  const act = (b, fn, ok) => async e => { e?.preventDefault?.(); b.disabled = true; st.textContent = 'One moment…'; try { await fn(); st.textContent = ok } catch (x) { st.textContent = x.message } finally { b.disabled = false } };
  wear.onclick = act(wear, async () => { await api('own/wear', { n: worn === m.n ? null : m.n }); await load() }, '');
  q('[data-story]').onclick = act(q('[data-story]'), () => { if (!confirm('Paper trades you open from now on will appear on this mask’s public page once they close. You can remove them later in the terminal under “Pick your mask”.')) throw Error('Nothing changed.'); return api('mask', { id: 'n' + m.n, story: true }) }, 'It remembers from now on.');
  const f = q('form'); for (const k of ['win', 'loss', 'liq', 'name']) f.elements[k].value = m.say?.[k] || ''; if (m.say && !m.say.ok) st.textContent = 'You hear your lines now. Others see them after we’ve read them.';
  f.onsubmit = act(f.querySelector('button'), () => api('own/teach', { n: m.n, win: f.elements.win.value, loss: f.elements.loss.value, liq: f.elements.liq.value, name: f.elements.name.value }), 'Saved. You hear your lines now. Others see them after we’ve read them.');
  for (const [k, t] of [['picture', 'Big picture'], ['film', 'Turning film'], ['model', '3D model']]) if (m.files?.[k]) { const l = document.createElement('a'); l.className = 'owLink'; l.href = m.files[k]; l.download = ''; l.textContent = t; q('.fl').append(l) }
  return a;
}
async function load() {
  if (!token()) { say('Open the terminal and log in first. Then come back here.'); return }
  try {
    const j = await api('own'); $('#link').hidden = !!j.wallet; $('#unlink').hidden = !j.wallet; $('#mineNote').hidden = !!j.wallet;
    say(!j.wallet ? 'Connect the wallet that holds your mask.' : j.masks.length ? `Wallet ${j.wallet.slice(0, 6)}…${j.wallet.slice(-4)}.` : `Wallet ${j.wallet.slice(0, 6)}…${j.wallet.slice(-4)} holds no Ink Liquid masks.`); $('#masks').replaceChildren(...j.masks.map(m => card(m, j.wear)));
  } catch (e) { say(e.status === 401 ? 'Open the terminal and log in first. Then come back here.' : e.message) }
}
$('#link').onclick = async e => {
  const b = e.currentTarget, w = window.ethereum; if (!token()) return load(); if (!w) return say('No wallet found here. On a phone, open this page inside your wallet’s own browser.');
  b.disabled = true; try {
    const [wallet] = await w.request({ method: 'eth_requestAccounts' }), { message } = await api('own/start', { wallet });
    const signature = await w.request({ method: 'personal_sign', params: ['0x' + [...new TextEncoder().encode(message)].map(x => x.toString(16).padStart(2, '0')).join(''), wallet] }); await api('own/prove', { signature }); await load();
  } catch (x) { say(x.code === 4001 ? 'Cancelled. Nothing was linked.' : x.message || 'That didn’t work. Please try again.') } finally { b.disabled = false }
};
$('#unlink').onclick = async () => { try { await api('own/unlink', {}); await load() } catch (e) { say(e.message) } };
fetch('/api/masks/open').then(r => r.json()).then(j => { if (j.open) { $('#mine').hidden = false; load() } }).catch(() => { });
