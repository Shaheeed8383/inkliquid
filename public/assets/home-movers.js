// "Moving today": the biggest risers and fallers among coins that people really trade, from live prices.
const box = document.querySelector('.movers'), grid = box?.querySelector('.moversGrid');
const digits = p => p >= 1000 ? 1 : p >= 1 ? 2 : p >= .01 ? 4 : 6;
async function load() {
  const r = await fetch('https://api.hyperliquid.xyz/info', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"type":"metaAndAssetCtxs"}' });
  const [meta, ctx] = await r.json(), all = [];
  meta.universe.forEach((m, i) => { const c = ctx[i], px = +c?.midPx || +c?.markPx, was = +c?.prevDayPx, vol = +c?.dayNtlVlm; if (!m.isDelisted && px > 0 && was > 0 && vol > 1e6) all.push({ n: m.name, px, vol, move: (px / was - 1) * 100 }) });
  if (all.length < 8) return;
  all.sort((a, b) => b.move - a.move);
  const column = rows => { const ul = document.createElement('ul'); for (const x of rows) { const li = document.createElement('li'), a = document.createElement('a'); a.href = '/terminal?open=markets&symbol=' + encodeURIComponent(x.n) + '-USD'; for (const [cls, text] of [['name', x.n], ['vol', '$' + (x.vol >= 1e9 ? (x.vol / 1e9).toFixed(1) + 'B' : Math.round(x.vol / 1e6) + 'M') + ' traded'], ['px', x.px.toLocaleString('en-US', { minimumFractionDigits: Math.min(2, digits(x.px)), maximumFractionDigits: digits(x.px) })], ['chg ' + (x.move >= 0 ? 'up' : 'down'), (x.move >= 0 ? '+' : '\u2212') + Math.abs(x.move).toFixed(1) + '%']]) { const s = document.createElement('span'); s.className = cls; s.textContent = text; a.append(s) } li.append(a); ul.append(li) } return ul };
  grid.replaceChildren(column(all.slice(0, 4)), column(all.slice(-4).reverse())); box.hidden = false;
}
if (box) { load().catch(() => { }); setInterval(() => { if (!document.hidden) load().catch(() => { }) }, 60000) }
