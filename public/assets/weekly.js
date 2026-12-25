// Weekly prizes: the entry form, the time left and the winners.
const $ = s => document.querySelector(s), form = $('#entry'), say = (t, c = '') => { $('#say').textContent = t; $('#say').className = c };
const KIND = { meme: 'Best meme or video', line: 'Best line', art: 'Best mask art', help: 'Best helper' };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e };
function shape() {
  const k = form.kind.value, text = form.querySelector('[data-for=text]'), link = form.querySelector('[data-for=link]');
  text.hidden = k !== 'line' && k !== 'help'; link.hidden = k === 'line';
  text.querySelector('label').textContent = k === 'help' ? 'How did you help?' : 'Your line'; form.text.maxLength = k === 'help' ? 300 : 90; form.text.placeholder = k === 'help' ? 'I made a guide for beginners…' : 'You did that on purpose?';
  link.querySelector('label').textContent = k === 'help' ? 'Link, if there is one' : 'Link to it'; say('');
}
form.addEventListener('change', e => { if (e.target.name === 'kind') shape() }); shape();
form.onsubmit = async e => {
  e.preventDefault(); const b = form.querySelector('button'), k = form.kind.value; b.disabled = true; say('Sending…');
  try {
    const r = await fetch('/api/weekly', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: k, text: k === 'line' || k === 'help' ? form.text.value : '', link: k === 'line' ? '' : form.link.value, name: form.querySelector('#who').value, wallet: form.wallet.value, agree: form.agree.checked }) }), j = await r.json();
    if (!r.ok) throw Error(j.error); form.text.value = form.link.value = ''; say(`Got it. You’re in round ${j.round}. Winners are shown on this page.`, 'good');
  } catch (x) { say(x instanceof TypeError || !x.message ? 'That didn’t go through. Please try again.' : x.message, 'bad') } finally { b.disabled = false }
};
(async () => {
  try {
    const r = await fetch('/api/weekly'); if (!r.ok) throw Error(); const j = await r.json(), left = j.ends - Date.now(), d = Math.floor(left / 864e5), h = Math.floor(left / 36e5) % 24;
    $('#ends').textContent = `Round ${j.round} ends ${new Date(j.ends).toLocaleString(undefined, { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })}. ${d ? `${d} ${d === 1 ? 'day' : 'days'}` : `${Math.max(1, h)} ${h > 1 ? 'hours' : 'hour'}`} left.`;
    if (!j.winners.length) { $('#winners').replaceChildren(el('p', 'wkWait', j.round === 1 ? 'No winners yet. This is the first round.' : 'No winners have been posted yet.')); return }
    const list = el('ol'); for (const w of j.winners) { const li = el('li'), p = el('p'), a = /^https:\/\//.test(w.link) ? el('a', '', w.name) : el('b', '', w.name); if (a.tagName === 'A') { a.href = w.link; a.target = '_blank'; a.rel = 'noopener nofollow ugc' } p.append(a, el('span', '', KIND[w.kind])); if (w.line) p.append(el('i', '', `“${w.line}”`)); li.append(p, el('time', '', `Round ${w.round}`)); list.append(li) } $('#winners').replaceChildren(list);
  } catch { $('#winners').replaceChildren(el('p', 'wkWait', 'The winners didn’t load. Refresh to try again.')) }
})();
