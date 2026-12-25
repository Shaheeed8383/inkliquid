import {shadowRoute} from './shadow.mjs';
import {feedbackRoute} from './feedback.mjs';
import {earlyRoute} from './masks.mjs';
import {weeklyRoute} from './weekly.mjs';
import {chainReader,ownRoute,tokenPage,checkWorn,forgetOwner} from './owners.mjs';
import {STORY_MASKS,pickMask,remember,storyPart,storyKeys,maskStory,forgetStories} from './story.mjs';
import {graveyard,forgetGraves,stone,GRAVES_KEPT,GRAVES_A_DAY} from './graves.mjs';
// Ink Liquid server API .
// Every trade for a logged-in player is priced here from Hyperliquid, never by the browser,
// so leaderboard results can't be faked from the client.
import { getStore } from '../cloudflare/store.mjs';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { inkConfig, INK_NETS } from './ink-config.mjs';
import { selector as INK_SELECTOR } from './lib/anchor-ink.mjs';

const START = 10000, MAXWIN = 25, FEE = 0.0001, MAXLEV = 1000, MAX_POS = 25, MAX_ORD = 25;
const HL = process.env.SL_HL_URL || 'https://api.hyperliquid.xyz/info';
const BOARD_TTL = +process.env.SL_BOARD_TTL || 30_000;

class HttpErr extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
});

/* ---------- storage ---------- */
function store(name) {
  // Local testing can point at a Blobs server; in production it is configured automatically.
  if (process.env.SL_BLOBS_URL) return getStore({ name, siteID: 'local', token: 'local', apiURL: process.env.SL_BLOBS_URL });
  return getStore({ name, consistency: 'strong' });
}

/* ---------- privacy: server secret, daily codenames, public keys ---------- */
// A random secret, created once and kept in storage (or SL_SECRET if set). It salts codenames
// so nobody can work out who is behind one, and signs proof cards.
let SECRET = null;
async function loadSecret() {
  if (SECRET) return SECRET;
  if (process.env.SL_SECRET) return (SECRET = process.env.SL_SECRET);
  const st = store('meta');
  let s = await st.get('secret', { type: 'json' });
  if (!s) {
    const v = { k: randomBytes(32).toString('hex') };
    const r = await st.setJSON('secret', v, { onlyIfNew: true });
    s = r && r.modified === false ? await st.get('secret', { type: 'json' }) : v;
  }
  return (SECRET = s.k);
}
const sha = x => createHash('sha256').update(x).digest('hex');
const hmac = x => createHmac('sha256', SECRET).update(x).digest('hex');
const ADJ = ['Silent', 'Hidden', 'Night', 'Void', 'Shadow', 'Phantom', 'Cipher', 'Veiled', 'Dark', 'Quiet', 'Masked', 'Obsidian', 'Nebula', 'Eclipse', 'Stealth', 'Midnight'];
const NOUN = ['Fox', 'Raven', 'Wolf', 'Lynx', 'Viper', 'Owl', 'Moth', 'Shark', 'Ghost', 'Ronin', 'Shinobi', 'Comet', 'Panther', 'Falcon', 'Specter', 'Orca'];
// New codename every day; can't be linked back to the account or to other days without the secret.
function aliasOf(id, day) { const h = hmac('alias|' + id + '|' + day); return `${ADJ[parseInt(h.slice(0, 2), 16) % 16]} ${NOUN[parseInt(h.slice(2, 4), 16) % 16]} ${h.slice(4, 6).toUpperCase()}`; }
const privOf = a => ({ shadow: a.priv?.shadow !== false, sealed: a.priv?.sealed !== false }); // private by default
const pubName = (id, a) => (privOf(a).shadow ? aliasOf(id, a.day || dayInfo().key) : a.name);
const pubKey = (id, a) => (privOf(a).shadow ? 'x' + hmac('key|' + id + '|' + (a.day || dayInfo().key)).slice(0, 7) : id.slice(-8));

/* ---------- auth: Shadow ID sessions ---------- */
async function auth(req) {
  const tok = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!tok) throw new HttpErr(401, 'Log in to trade on the leaderboard');
  if(tok.startsWith('sl_')){
    const session=await store('shadow-sessions').get(createHash('sha256').update(tok.slice(3)).digest('hex'),{type:'json'});
    if(!session||session.exp<Date.now())throw new HttpErr(401,'Session expired. Log in again.');
    const account=await store('shadow').get(session.id.slice(2),{type:'json'});
    if(!account||(account.version||0)!==(session.version||0))throw new HttpErr(401,'Session expired. Log in again.');
    return session.id;
  }
  throw new HttpErr(401,'Use Shadow ID to sign in.');
}

/* ---------- Hyperliquid prices ---------- */
async function hl(body) {
  const r = await fetch(HL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new HttpErr(502, 'Price feed is unavailable. Try again.');
  return r.json();
}
const dexOf = c => (c.includes(':') ? c.split(':')[0] : null);
function midsFor(cache, dex) {
  const k = dex || '';
  if (!cache.has(k)) cache.set(k, hl(dex ? { type: 'allMids', dex } : { type: 'allMids' }));
  return cache.get(k);
}
async function mid(cache, coin) {
  if (typeof coin !== 'string' || !/^[A-Za-z0-9:_.-]{1,40}$/.test(coin)) throw new HttpErr(400, 'Unknown market');
  const dex = dexOf(coin), m = await midsFor(cache, dex);
  const v = +(m[coin] ?? (dex ? m[coin.split(':')[1]] : undefined));
  if (!(v > 0)) throw new HttpErr(400, 'Unknown market');
  return v;
}
function intervalFor(spanMs) {
  if (spanMs <= 3 * 864e5) return ['1m', 6e4];
  if (spanMs <= 40 * 864e5) return ['15m', 9e5];
  return ['1h', 36e5];
}

/* ---------- daily competition: resets at 00:00 America/New_York ---------- */
const TZ = 'America/New_York';
const _fmt = new Intl.DateTimeFormat('en-US', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
function nyParts(ts) { const o = {}; for (const p of _fmt.formatToParts(new Date(ts))) o[p.type] = +p.value; return o; }
function nyOffset(ts) { const p = nyParts(ts); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ts / 1000) * 1000; }
function nyMidnight(y, m, d) { const t = Date.UTC(y, m - 1, d); return t - nyOffset(t + 4.5 * 36e5); } // NY midnight is always 04:00–05:00 UTC
function dayInfo(ts = Date.now()) {
  const p = nyParts(ts), start = nyMidnight(p.year, p.month, p.day);
  const n = new Date(Date.UTC(p.year, p.month - 1, p.day + 1)), end = nyMidnight(n.getUTCFullYear(), n.getUTCMonth() + 1, n.getUTCDate());
  const key = `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
  return { key, start, end };
}
const prevDayKey = () => dayInfo(dayInfo().start - 1).key;

/* ---------- trading maths (same rules as the site) ---------- */
const liqOf = (e, lev, s) => e * (1 - s / lev);
const capOf = (e, lev, s) => e * (1 + s * MAXWIN / lev);
const rawPnl = (p, px) => p.col * p.lev * (px / p.entry - 1) * p.s;
const num = (v, lo, hi) => { const n = +v; if (!Number.isFinite(n) || n < lo || n > hi) throw new HttpErr(400, 'Invalid number'); return n; };
const optPx = v => (v == null || v === '' ? null : num(v, 1e-12, 1e12));
const uid = () => Date.now() + Math.random();

function newAccount(name) {
  return { name, priv: { shadow: true, sealed: true }, bal: START, pos: [], ord: [], hist: [], eq: [{ t: Date.now(), v: START }], refills: 0, realized: 0, fees: 0, trades: 0, wins: 0, vol: 0, best: null, created: Date.now(), v: 1 };
}
function cleanName(n) {
  const s = String(n || '').replace(/[^\p{L}\p{N} _.\-]/gu, '').trim().slice(0, 20);
  return s.length >= 2 ? s : null;
}

function closeInto(a, p, exit, why, frac = 1, at = Date.now()) {
  const part = frac >= 1 ? 1 : Math.max(0.01, frac), col = p.col * part;
  const pnl = why === 'liq' ? -col : why === 'cap' ? col * MAXWIN : Math.max(-col, Math.min(rawPnl(p, exit) * part, col * MAXWIN));
  a.bal += col + pnl;
  if (part >= 1) a.pos = a.pos.filter(x => x.id !== p.id); else { p.col -= col; p.fee = (p.fee || 0) * (1 - part); }
  const h = { id: uid(), m: p.m, s: p.s, lev: p.lev, col, entry: p.entry, exit, pnl, why, moved5: !!p.moved5, part: part < 1 ? part : undefined, t0: p.t, t: at, seal: p.seal, salt: p.salt };
  a.hist.unshift(h); a.hist = a.hist.slice(0, 300);
  a.realized += pnl; a.trades += 1; if (pnl > 0) a.wins += 1;
  const roe = pnl / col * 100;
  if(a.launchScores&&(!a.launchScores.best||roe>a.launchScores.best.roe))a.launchScores.best={roe,m:p.m,lev:p.lev,s:p.s};
  if (!a.best || roe > a.best.roe) a.best = { roe, m: p.m, lev: p.lev, s: p.s };
  a.eq.push({ t: at, v: equityRealized(a) }); a.eq = a.eq.slice(-500);
  return h;
}
const equityRealized = a => a.bal + a.pos.reduce((s, p) => s + p.col, 0) + a.ord.reduce((s, o) => s + o.col + o.fee, 0);

function openInto(a, o, entry, at = Date.now()) {
  const p = { id: o.id || uid(), m: o.m, s: o.s, col: o.col, lev: o.lev, fee: o.fee, entry, liq: liqOf(entry, o.lev, o.s), tp: o.tp || null, sl: o.sl || null, t: at, lc: at };
  if (!a.isDuel && privOf(a).sealed) sealPos(p);
  a.pos.push(p);
  a.vol += o.col * o.lev;
}
// Sealed trade receipt: a public fingerprint of the trade, published while it is open.
// When it closes, the details and the salt are revealed, so anyone can recompute the
// fingerprint and check the trade was not changed after the fact.
const sealText = (p, salt) => `inkliquid|${p.m}|${p.s > 0 ? 'long' : 'short'}|${+p.lev.toFixed(4)}|${p.entry}|${p.t}|${salt}`;
function sealPos(p) { if (p.seal) return; p.salt = randomBytes(16).toString('hex'); p.seal = sha(sealText(p, p.salt)); }

/* Walk candles since each position/order was last checked, so liquidations, TP/SL,
   the 25x cap and limit fills that happened while nobody was watching still count. */
async function settle(a, until = null) {
  const coins = [...new Set([...a.pos.map(p => p.m), ...a.ord.map(o => o.m)])];
  if (!coins.length) return false;
  const now = until ?? Date.now(); let changed = false;
  for (const coin of coins) {
    const from = Math.min(...a.pos.filter(p => p.m === coin).map(p => p.lc ?? p.t), ...a.ord.filter(o => o.m === coin).map(o => o.lc ?? o.t));
    if (!(now - from > 0)) continue;
    const [iv, ms] = intervalFor(now - from);
    let candles;
    try { candles = await hl({ type: 'candleSnapshot', req: { coin, interval: iv, startTime: from - ms, endTime: now } }); } catch { continue; }
    if (!Array.isArray(candles)) continue;
    candles.sort((x, y) => x.t - y.t);
    for (const k of candles) {
      const t0 = +k.t, t1 = (+k.T || t0 + ms - 1) + 1, hi = +k.h, lo = +k.l, done = t1 <= now;
      // limit orders: only candles that start after the order was placed
      for (const o of a.ord.filter(x => x.m === coin)) {
        if (t0 < (o.lc ?? o.t)) continue;
        if ((o.s > 0 && lo <= o.px) || (o.s < 0 && hi >= o.px)) {
          a.ord = a.ord.filter(x => x.id !== o.id); openInto(a, o, o.px, done ? t1 : now); changed = true;
        } else if (done) o.lc = t1;
      }
      // positions: ignore the candle the position opened in; check worst case first
      for (const p of a.pos.filter(x => x.m === coin)) {
        if (t0 < (p.lc ?? p.t)) continue;
        const cap = capOf(p.entry, p.lev, p.s), L = p.s > 0;
        const hitLiq = L ? lo <= p.liq : hi >= p.liq, hitSl = p.sl && (L ? lo <= p.sl : hi >= p.sl);
        const hitTp = p.tp && (L ? hi >= p.tp : lo <= p.tp), hitCap = L ? hi >= cap : lo <= cap;
        const at = done ? t1 : now;
        if (hitLiq) closeInto(a, p, p.liq, 'liq', 1, at);
        else if (hitSl) closeInto(a, p, p.sl, 'sl', 1, at);
        else if (hitTp && (!hitCap || (L ? p.tp <= cap : p.tp >= cap))) closeInto(a, p, p.tp, 'tp', 1, at);
        else if (hitCap) closeInto(a, p, cap, 'cap', 1, at);
        else { if (done) p.lc = t1; continue; }
        changed = true;
      }
    }
  }
  return changed;
}
async function priceAt(coin, ts, cache) {
  try {
    const c = await hl({ type: 'candleSnapshot', req: { coin, interval: '1m', startTime: ts - 5 * 6e4, endTime: ts } });
    const before = (Array.isArray(c) ? c : []).filter(k => +k.t < ts).sort((x, y) => x.t - y.t);
    if (before.length) return +before[before.length - 1].c;
  } catch {}
  return mid(cache, coin);
}
function newDay(a, key) {
  Object.assign(a, { day: key, bal: START, pos: [], ord: [], refills: 0, realized: 0, fees: 0, trades: 0, wins: 0, vol: 0, best: null, eq: [{ t: Date.now(), v: START }] });
}
// Finish yesterday at exactly 00:00 ET, save its result, then start a fresh $10,000 day.
async function rollover(id, a, cache) {
  const today = dayInfo();
  if (!a.day) { a.day = today.key; return false; }
  if (a.day === today.key) return false;
  const oldEnd = dayInfo(Date.parse(a.day + 'T12:00:00Z')).end;
  await settle(a, oldEnd);
  for (const p of [...a.pos]) closeInto(a, p, await priceAt(p.m, oldEnd, cache), 'reset', 1, oldEnd);
  a.ord = [];
  if(a.launchScores?.day===a.day)await store('lb-launch1-' + a.day).setJSON(id, boardRow(id, a));
  a.days = [{ day: a.day, pnl: a.realized, trades: a.trades, wins: a.wins, best: a.best, refills: a.refills }, ...(a.days || [])].slice(0, 60);
  newDay(a, today.key);
  return true;
}

async function settleLive(a, cache) {
  let changed = false;
  for (const o of [...a.ord]) {
    let px; try { px = await mid(cache, o.m); } catch { continue; }
    if ((o.s > 0 && px <= o.px) || (o.s < 0 && px >= o.px)) { a.ord = a.ord.filter(x => x.id !== o.id); openInto(a, o, o.px); changed = true; }
  }
  for (const p of [...a.pos]) {
    let px; try { px = await mid(cache, p.m); } catch { continue; }
    const L = p.s > 0, cap = capOf(p.entry, p.lev, p.s);
    const liqHit=L?px<=p.liq:px>=p.liq;
    if(!liqHit&&p.entry>0&&Math.abs(px/p.entry-1)>=.05)p.moved5=true;
    if (liqHit) closeInto(a, p, p.liq, 'liq');
    else if (p.sl && (L ? px <= p.sl : px >= p.sl)) closeInto(a, p, p.sl, 'sl');
    else if (p.tp && (L ? px >= p.tp : px <= p.tp) && (L ? p.tp <= cap : p.tp >= cap)) closeInto(a, p, p.tp, 'tp');
    else if (L ? px >= cap : px <= cap) closeInto(a, p, cap, 'cap');
    else continue;
    changed = true;
  }
  return changed;
}

/* ---------- actions ---------- */
async function apply(a, act, body, cache) {
  const findPos = id => { const p = a.pos.find(x => x.id === +id); if (!p) throw new HttpErr(404, 'Position not found'); return p; };
  switch (act) {
    case 'me': return;
    case 'onboarding': { a.onboardingDone = true; a.onboardingDoneAt = Date.now(); return; }
    case 'journal': { const h=a.hist.find(x=>x.id===+body.id);if(!h)throw new HttpErr(404,'Closed trade not found');const note=String(body.note||'').trim();if(note.length>500)throw new HttpErr(400,'Journal notes are limited to 500 characters');if(note)h.note=note;else delete h.note;return; }
    // Burying a trade is always the trader's own choice, and it can be undone.
    case 'bury': {
      if (a.isDuel) throw new HttpErr(400, 'Challenge trades can’t be buried');
      const h = a.hist.find(x => x.id === +body.id); if (!h) throw new HttpErr(404, 'Closed trade not found');
      if (h.why !== 'liq') throw new HttpErr(400, 'Only liquidated trades can be buried');
      if (h.grave) throw new HttpErr(400, 'This trade is already buried');
      const kept = a.graves || [], today = dayInfo().key;
      if (kept.length >= GRAVES_KEPT) throw new HttpErr(400, `You can keep ${GRAVES_KEPT} stones. Dig one up first.`);
      if (kept.filter(g => g.day === today).length >= GRAVES_A_DAY) throw new HttpErr(400, `That’s ${GRAVES_A_DAY} burials today. Come back tomorrow.`);
      h.grave = randomBytes(6).toString('hex'); a.graves = [...kept, { id: h.grave, day: today }]; return;
    }
    case 'unbury': {
      const h = a.hist.find(x => x.id === +body.id); if (!h?.grave) throw new HttpErr(404, 'This trade isn’t buried');
      body.grave = h.grave; a.graves = (a.graves || []).filter(g => g.id !== h.grave); delete h.grave; return;
    }
    // Picking a mask only changes who talks to you. Joining its public story is a separate choice, and it can be undone.
    case 'mask': {
      if (a.isDuel) throw new HttpErr(400, 'Pick a mask outside a challenge');
      if (body.forget) { body.gone = storyKeys(a); delete a.maskMem; if (a.mask) a.mask.story = false; return; }
      if (body.id === null) { delete a.mask; return; }
      if (!STORY_MASKS.includes(body.id) && !(a.wear && body.id === 'n' + a.wear.n)) throw new HttpErr(400, 'That mask isn’t one you can pick');
      pickMask(a, body.id, body.story === true, body.as); return;
    }
    case 'privacy': {
      a.priv = { shadow: !!body.shadow, sealed: !!body.sealed };
      if (a.priv.sealed) a.pos.forEach(sealPos);
      return;
    }
    case 'name': { const n = cleanName(body.name); if (!n) throw new HttpErr(400, 'Name must be 2–20 letters or numbers'); a.name = n; return; }
    case 'open': {
      const maxLev = body.challenge === true ? MAXLEV : 100;
      const s = body.s === -1 ? -1 : 1, col = num(body.col, 1, 1e9), lev = Math.round(num(body.lev, 1, maxLev));
      const fee = col * lev * FEE, tp = optPx(body.tp), sl = optPx(body.sl), px = await mid(cache, body.m);
      if (col + fee > a.bal + 1e-9) throw new HttpErr(400, 'Not enough balance');
      if (a.pos.length >= MAX_POS) throw new HttpErr(400, `Max ${MAX_POS} open positions`);
      const isLim = body.type === 'limit', lim = isLim ? num(body.px, 1e-12, 1e12) : null;
      const resting = isLim && ((s > 0 && lim < px) || (s < 0 && lim > px));
      const entry = resting ? lim : px, liq = liqOf(entry, lev, s);
      if (tp && (s > 0 ? tp <= entry : tp >= entry)) throw new HttpErr(400, 'Take profit is on the wrong side of entry');
      if (sl && (s > 0 ? (sl >= entry || sl <= liq) : (sl <= entry || sl >= liq))) throw new HttpErr(400, 'Stop loss must sit between entry and liquidation');
      if (resting && a.ord.length >= MAX_ORD) throw new HttpErr(400, `Max ${MAX_ORD} open orders`);
      const o = { id: uid(), m: body.m, s, col, lev, fee, tp, sl };
      a.bal -= col + fee; a.fees += fee; a.realized -= fee;
      if (resting) { a.ord.push({ ...o, px: lim, t: Date.now(), lc: Date.now() }); }
      else openInto(a, o, px);
      return;
    }
    case 'close': {
      const p = findPos(body.id), frac = body.frac == null ? 1 : num(body.frac, 0.01, 1);
      closeInto(a, p, await mid(cache, p.m), 'manual', frac); return;
    }
    case 'closeAll': { for (const p of [...a.pos]) closeInto(a, p, await mid(cache, p.m), 'manual'); return; }
    case 'cancel': {
      const o = a.ord.find(x => x.id === +body.id); if (!o) throw new HttpErr(404, 'Order not found');
      a.ord = a.ord.filter(x => x.id !== o.id); a.bal += o.col + o.fee; a.fees -= o.fee; a.realized += o.fee; return;
    }
    case 'margin': {
      const p = findPos(body.id), amt = num(body.amt, 0.01, 1e9);
      if (amt > a.bal + 1e-9) throw new HttpErr(400, 'Not enough balance');
      const n = p.col * p.lev, add = Math.min(amt, Math.max(0, n - p.col)); if (add <= 0) throw new HttpErr(400, 'Already at 1x leverage');
      a.bal -= add; p.col += add; p.lev = n / p.col; p.liq = liqOf(p.entry, p.lev, p.s);
      if (p.sl && ((p.s > 0 && p.sl <= p.liq) || (p.s < 0 && p.sl >= p.liq))) p.sl = null;
      return;
    }
    case 'tpsl': {
      const p = findPos(body.id), tp = optPx(body.tp), sl = optPx(body.sl), px = await mid(cache, p.m);
      if (tp && (p.s > 0 ? tp <= px : tp >= px)) throw new HttpErr(400, 'Take profit must be beyond the mark price');
      if (sl && (p.s > 0 ? (sl >= px || sl <= p.liq) : (sl <= px || sl >= p.liq))) throw new HttpErr(400, 'Stop loss must sit between the mark price and liquidation');
      p.tp = tp; p.sl = sl; return;
    }
    case 'flip': {
      const p = findPos(body.id), px = await mid(cache, p.m), lev = Math.max(1, Math.min(MAXLEV, Math.round(p.lev))), want = p.col;
      closeInto(a, p, px, 'flip');
      const col = Math.min(want, a.bal / (1 + lev * FEE)); if (col < 1) return;
      const fee = col * lev * FEE; a.bal -= col + fee; a.fees += fee; a.realized -= fee;
      openInto(a, { m: p.m, s: -p.s, col, lev, fee }, px); return;
    }
    case 'refill': {
      if (a.isDuel) throw new HttpErr(400, 'Refills are unavailable during a trading challenge');
      if (a.pos.length || a.ord.length || a.bal >= 1) throw new HttpErr(400, 'Refills are only for empty accounts');
      a.bal = START; a.refills += 1; a.eq.push({ t: Date.now(), v: START }); return;
    }
    default: throw new HttpErr(404, 'Unknown action');
  }
}

// Isolate launch standings from prelaunch data without deleting account history.
function beginLaunchScores(a) {
 if(a.launchScores?.day===a.day)return false;
 a.launchScores={day:a.day,realized:a.realized,trades:a.trades,wins:a.wins,vol:a.vol,refills:a.refills,best:null};
 return true;
}
function scored(a){
 const base=a.launchScores;
 if(!base||base.day!==a.day)return a;
 return {...a,realized:a.realized-base.realized,trades:a.trades-base.trades,wins:a.wins-base.wins,vol:a.vol-base.vol,refills:a.refills-base.refills,best:base.best};
}
function boardRow(id, account) {
  const a=scored(account);
  const base = START * (1 + (a.refills || 0));
  const P = privOf(a);
  return { id, pk: pubKey(id, a), shadow: P.shadow, sealed: P.sealed, day: a.day, name: pubName(id, a), pnl: a.realized, roi: a.realized / base * 100, trades: a.trades, wins: a.wins, vol: a.vol, best: a.best, refills: a.refills, open: a.pos.length, face: a.wear ? { n: a.wear.n, name: a.wear.name, img: a.wear.img } : undefined,
    pos: P.sealed ? [] : a.pos.slice(0, 10).map(p => ({ m: p.m, s: p.s, lev: p.lev, entry: p.entry, t: p.t })),
    seals: P.sealed ? a.pos.slice(0, 10).map(p => ({ seal: p.seal || null, t: p.t })) : [], t: Date.now() };
}

async function leaderboard(day) {
  const cache = store('board'), ck = 'top-launch1-' + day, isToday = day === dayInfo().key;
  const hit = await cache.get(ck, { type: 'json' });
  if (hit && (!isToday || Date.now() - hit.t < BOARD_TTL)) return hit;
  const rows = [...(await store('lb-launch1-' + day).all()).values()].filter(r => r && r.trades > 0);
  rows.sort((x, y) => y.pnl - x.pnl);
  const out = { t: Date.now(), day, players: rows.length, rows: rows.slice(0, 100).map((r, i) => ({ rank: i + 1, ...r, id: undefined, pk: undefined, key: r.pk || r.id.slice(-8) })) };
  await cache.setJSON(ck, out);
  return out;
}
const periodBoardCache=new Map();
async function periodLeaderboard(period){
  const now=Date.now(),ttl=BOARD_TTL,hit=periodBoardCache.get(period);if(hit&&now-hit.t<ttl)return hit.data;
  const start=now-(period==='week'?7:30)*864e5,firstDay=dayInfo(start+864e5).key,accounts=await store('accounts').all();
  const rows=[];
  for(const [id,a] of accounts){
    if(!a)continue;
    const history=(Array.isArray(a.hist)?a.hist:[]).filter(h=>+h.t>=start&&+h.t<=now);
    // Add up daily results, the same numbers as the Today board, so opening fees always count.
    const daily=[...(Array.isArray(a.days)?a.days:[]).filter(d=>d?.day>=firstDay&&d.day!==a.day),...(a.day>=firstDay?[scored(a)].map(d=>({pnl:d.realized,trades:d.trades,wins:d.wins})):[])];
    const sum=k=>daily.reduce((s,d)=>s+(+d[k]||0),0),kept=!!a.day;
    const pnl=kept?sum('pnl'):history.reduce((s,h)=>s+(+h.pnl||0),0),wins=kept?sum('wins'):history.filter(h=>h.pnl>0).length,trades=kept?sum('trades'):history.length;
    if(!trades)continue;
    const bestTrade=history.reduce((best,h)=>{const roe=+h.col?100*(+h.pnl||0)/+h.col:0;return !best||roe>best.roe?{m:h.m,lev:h.lev,roe}:best},null);
    const privacy=privOf(a),open=Array.isArray(a.pos)?a.pos:[];
    rows.push({key:pubKey(id,a),name:pubName(id,a),shadow:privacy.shadow,sealed:privacy.sealed,pnl,roi:pnl/START*100,trades,wins,best:bestTrade,refills:0,open:open.length,face:a.wear?{n:a.wear.n,name:a.wear.name,img:a.wear.img}:undefined,pos:privacy.sealed?[]:open.slice(0,10).map(p=>({m:p.m,s:p.s,lev:p.lev,entry:p.entry,t:p.t})),seals:privacy.sealed?open.slice(0,10).map(p=>({seal:p.seal||null,t:p.t})):[],t:now});
  }
  rows.sort((a,b)=>b.pnl-a.pnl);
  const data={t:now,period,players:rows.length,rows:rows.slice(0,100).map((r,i)=>({rank:i+1,...r}))};
  periodBoardCache.set(period,{t:now,data});return data;
}

/* ---------- shared: conditional JSON update ---------- */
async function withJSON(st, key, fn, init) {
  for (let i = 0; i < 6; i++) {
    const got = await st.getWithMetadata(key, { type: 'json' });
    const cur = got?.data ?? structuredClone(init), etag = got?.etag;
    const out = await fn(cur);
    if (out === false) return cur;
    const r = got ? await st.setJSON(key, cur, { onlyIfMatch: etag }) : await st.setJSON(key, cur, { onlyIfNew: true });
    if (!r || r.modified !== false) return cur;
    await new Promise(z => setTimeout(z, 40 + Math.random() * 120));
  }
  throw new HttpErr(409, 'Busy, please retry');
}
/* ---------- Duels: 1v1, $1,000 each, separate from the main account ---------- */
const DUEL_START = 1000, DUEL_DURS = { '15m': 15 * 6e4, '1h': 36e5, '24h': 864e5 };
function duelSub(name) { return { name, bal: DUEL_START, pos: [], ord: [], hist: [], eq: [], refills: 0, realized: 0, fees: 0, trades: 0, wins: 0, vol: 0, best: null, isDuel: true }; }
// In a private challenge, neither player sees the other's balance, trades or score until the clock ends.
function duelView(d, viewer = null) {
  const hide = d.dark && d.status === 'live';
  return { id: d.id, status: d.status, dur: d.dur, dark: !!d.dark, created: d.created, start: d.start, end: d.end, by: d.by.slice(-8), winner: d.winner ?? null,
    players: Object.fromEntries(Object.entries(d.players).map(([k, p]) => [k.slice(-8), hide && k.slice(-8) !== viewer
      ? { name: p.name, hidden: true, bal: null, realized: null, trades: null, pos: [], final: null }
      : { name: p.name, bal: p.bal, reserved: (p.ord || []).reduce((sum, o) => sum + o.col + o.fee, 0), realized: p.realized, trades: p.trades,
        pos: p.pos.map(x => ({ m: x.m, s: x.s, lev: x.lev, col: x.col, entry: x.entry, liq: x.liq })), final: p.final ?? null }])) };
}
async function finishDuel(d, cache) {
  if (d.status !== 'live' || Date.now() < d.end) return false;
  for (const p of Object.values(d.players)) {
    await settle(p, d.end);
    for (const x of [...p.pos]) closeInto(p, x, await priceAt(x.m, d.end, cache), 'duel', 1, d.end);
    p.bal += p.ord.reduce((s2, o) => s2 + o.col + o.fee, 0); p.ord = [];
    p.final = p.bal;
  }
  const [a, b] = Object.entries(d.players);
  d.winner = !b ? null : Math.abs(a[1].final - b[1].final) < 0.005 ? 'draw' : (a[1].final > b[1].final ? a[0] : b[0]).slice(-8);
  d.status = 'done';
  return true;
}
async function indexDuel(uidv, id) { await withJSON(store('duelidx'), uidv, l => { if (!l.includes(id)) l.unshift(id); l.splice(30); }, []); }
async function duelRoute(req, parts, cache) {
  const st = store('duels');
  if (parts[1] === 'mine') {
    const id = await auth(req), ids = (await store('duelidx').get(id, { type: 'json' })) || [];
    const ds = (await Promise.all(ids.slice(0, 20).map(k => st.get(k, { type: 'json' })))).filter(Boolean);
    for (const [i, match] of ds.entries()) {
      if (match.status === 'live' && Date.now() >= match.end) {
        ds[i] = await withJSON(st, match.id, async current => (await finishDuel(current, cache)) ? undefined : false, null);
      }
    }
    return json({ me: id.slice(-8), duels: ds.map(x => duelView(x, id.slice(-8))) });
  }
  if (parts[1] === 'create') {
    const id = await auth(req), body = await req.json().catch(() => ({}));
    const dur = DUEL_DURS[body.dur] ? body.dur : '1h', acct = await store('accounts').get(id, { type: 'json' });
    const d = { id: Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4), by: id, dur, dark: !!body.dark, created: Date.now(), status: 'open', start: null, end: null, players: { [id]: duelSub(acct ? pubName(id, acct) : 'Trader ' + id.slice(-4)) } };
    await st.setJSON(d.id, d, { onlyIfNew: true }); await indexDuel(id, d.id);
    return json({ duel: duelView(d, id.slice(-8)), me: id.slice(-8) });
  }
  const did = String(parts[1] || '').replace(/[^a-z0-9]/g, '').slice(0, 20), act = parts[2] || 'view';
  if (!did) throw new HttpErr(404, 'Challenge not found');
  if (act === 'view' && req.method === 'GET') {
    let viewer = null; if (req.headers.get('authorization')) { try { viewer = (await auth(req)).slice(-8); } catch {} }
    let d = await st.get(did, { type: 'json' }); if (!d) throw new HttpErr(404, 'Challenge not found');
    if (d.status === 'live' && Date.now() >= d.end) d = await withJSON(st, did, async x => (await finishDuel(x, cache)) ? undefined : false, null);
    return json({ duel: duelView(d, viewer), me: viewer });
  }
  const id = await auth(req), body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
  let reply = null;
  const d = await withJSON(st, did, async x => {
    if (!x) throw new HttpErr(404, 'Challenge not found');
    if (act === 'join') {
      if (x.players[id]) { reply = { joined: true }; return false; }
      if (x.status !== 'open') throw new HttpErr(400, 'This challenge already has two players');
      const acct = await store('accounts').get(id, { type: 'json' });
      x.players[id] = duelSub(acct ? pubName(id, acct) : 'Trader ' + id.slice(-4));
      x.status = 'live'; x.start = Date.now(); x.end = x.start + DUEL_DURS[x.dur];
      return;
    }
    if (act === 'cancel') {
      if (x.by !== id || x.status !== 'open') throw new HttpErr(400, 'Only an unaccepted challenge you created can be cancelled');
      x.status = 'cancelled'; return;
    }
    const p = x.players[id]; if (!p) throw new HttpErr(403, 'You are not in this challenge');
    if (await finishDuel(x, cache)) { reply = { ended: true }; return; }
    if (x.status !== 'live') { if (act === 'me') return false; throw new HttpErr(400, x.status === 'open' ? 'Waiting for your opponent to accept' : 'This challenge has ended'); }
    await settle(p); await settleLive(p, cache);
    if (act !== 'me') await apply(p, act, body, cache);
  }, null);
  if (act === 'join') await indexDuel(id, did);
  return json({ duel: duelView(d, id.slice(-8)), account: d.players[id] || null, me: id.slice(-8), ...(reply || {}) });
}

/* ---------- Ink anchoring: hourly Merkle roots of sealed receipts and proofs ---------- */
// Every sealed-trade receipt and proof link goes into the current UTC hour's batch. Once the hour is
// over, the hourly job publishes the batch's Merkle root to the ReceiptAnchor contract on Ink.
// Only hashes go on-chain: no names, trades or account IDs.
const INK = inkConfig();
const CONTRACT_KEY = 'anchorContract:' + INK.network;
// On the test network the site can make its own wallet, so nobody has to handle a key. It holds only
// test ETH, which has no value. On Ink mainnet this is never used: INK_PRIVATE_KEY is required.
async function signer() {
  if (INK.key) return INK;
  if (INK.network !== 'ink-sepolia') return null;
  const meta = store('meta'); let w = await meta.get('testWallet', { type: 'json' });
  if (!w) {
    const { newWallet } = await import('./ink-anchor.mjs');
    await meta.setJSON('testWallet', { ...newWallet(), t: Date.now() }, { onlyIfNew: true });
    w = await meta.get('testWallet', { type: 'json' });
  }
  return { ...INK, key: w.key };
}
const batchOf = ts => { const d = new Date(ts); return d.getUTCFullYear() * 1e6 + (d.getUTCMonth() + 1) * 1e4 + d.getUTCDate() * 100 + d.getUTCHours(); };
const batchStart = b => Date.UTC(Math.floor(b / 1e6), Math.floor(b / 1e4) % 100 - 1, Math.floor(b / 100) % 100, b % 100);
const H = x => createHash('sha256').update(x).digest();
// Merkle tree: leaf = sha256("sl-leaf|" + value); parent = sha256(left || right); a lone node moves up unchanged.
function merkleLayers(values) {
  let level = values.map(v => H('sl-leaf|' + v)); const layers = [level];
  while (level.length > 1) { const nx = []; for (let i = 0; i < level.length; i += 2) nx.push(i + 1 < level.length ? H(Buffer.concat([level[i], level[i + 1]])) : level[i]); level = nx; layers.push(level); }
  return layers;
}
const rootFelt = hex => '0x' + hex.slice(0, 62); // the contract stores the first 248 bits
const explorerFor = network => INK_NETS[network]?.explorer || '';
function merklePath(layers, idx) {
  const path = [];
  for (let d = 0; d < layers.length - 1; d++) { const sib = idx ^ 1; if (sib < layers[d].length) path.push({ h: layers[d][sib].toString('hex'), r: idx % 2 === 0 }); idx >>= 1; }
  return path;
}
async function addLeaves(values) {
  if (!values.length) return;
  // never add to an hour that is already on-chain: its root must not change
  let t = Date.now(); while (await store('anchors').get(String(batchOf(t)), { type: 'json' })) t += 36e5;
  const b = String(batchOf(t));
  try { await withJSON(store('anchorleaves'), b, l => { l.l.push(...values); }, { l: [] }); } catch (e) { console.error('anchor leaves', e); }
}
const proofLeaf = rec => 'proof|' + sha(JSON.stringify(rec));
const sealsOf = a => new Set([...a.pos, ...a.hist].map(x => x.seal).filter(Boolean));
async function anchorContract() {
  if (INK.contract) return { address: INK.contract, network: INK.network };
  const c = await store('meta').get(CONTRACT_KEY, { type: 'json' });
  return c && c.network === INK.network ? c : null;
}
// Runs every hour. Each step is saved as soon as its transaction is sent, and confirmed on a later run if needed.
export async function runAnchor({ now = Date.now(), max = 24, settle = 3 * 6e4, budget = 20e3 } = {}) {
  const cfg = await signer(); if (!cfg) return { skipped: 'Set INK_PRIVATE_KEY first. The site never makes its own wallet on Ink mainnet.' };
  const t0 = Date.now(), left = () => budget - (Date.now() - t0), meta = store('meta'), out = { network: INK.network, anchored: [], confirmed: [] };
  const { inkClient, inkError } = await import('./ink-anchor.mjs');
  try {
    const ink = inkClient(cfg); await ink.check(); out.wallet = ink.address;
    if (await ink.balance() === 0n) return { ...out, waiting: 'test ETH for the wallet' };
    let c = INK.contract ? { address: INK.contract, network: INK.network, ready: true } : await meta.get(CONTRACT_KEY, { type: 'json' });
    if (c && !c.ready) { // a deploy was sent on an earlier run: confirm it
      const r = await ink.result(c.deployTx, Math.min(8e3, left()));
      if (r.ok) { c = { ...c, address: r.contract, ready: true }; await meta.setJSON(CONTRACT_KEY, c); out.deployed = c; }
      else if (r.ok === false || (Date.now() - c.t > 6e5 && !(await ink.known(c.deployTx)))) c = null;
      else return { ...out, waiting: 'contract deployment' };
    }
    if (!c) {
      if (INK.network === 'ink-mainnet') return { ...out, skipped: 'Set INK_ANCHOR_CONTRACT first. Automatic contract deployment is disabled on Ink mainnet.' };
      const deployTx = await ink.deploy();
      c = { address: null, network: INK.network, deployTx, ready: false, t: Date.now() }; await meta.setJSON(CONTRACT_KEY, c);
      const r = await ink.result(deployTx, Math.min(10e3, left())); if (!r.ok) return { ...out, waiting: 'contract deployment' };
      c = { ...c, address: r.contract, ready: true }; await meta.setJSON(CONTRACT_KEY, c); out.deployed = c;
    }
    const owner = await ink.owner(c.address);
    if (owner?.toLowerCase() !== ink.address.toLowerCase()) return { ...out, skipped: owner ? 'This wallet does not own the Ink contract' : 'No contract found at the Ink address' };
    out.contract = c.address;
    const lst = store('anchorleaves'), ast = store('anchors'), keys = [], done = new Set();
    for await (const page of lst.list({ paginate: true })) keys.push(...page.blobs.map(x => x.key));
    for (const [key, rec] of await ast.all()) {
      if (!rec) continue; done.add(key);
      if (rec.status !== 'sent' || left() < 4e3) continue;
      if (rec.network === INK.network && await ink.root(rec.contract, rec.batch) === BigInt(rec.felt)) { rec.status = 'confirmed'; await ast.setJSON(key, rec); out.confirmed.push(rec.batch); }
      else if (rec.network === INK.network && ((await ink.result(rec.tx, 1e3)).ok === false || (Date.now() - rec.t > 6e5 && !(await ink.known(rec.tx))))) { await ast.delete(key); done.delete(key); } // failed or dropped: send again
    }
    const cur = batchOf(now);
    for (const key of keys.sort()) {
      if (out.anchored.length >= max || left() < 6e3) break;
      const b = +key; if (!(b < cur) || now < batchStart(b) + 36e5 + settle || done.has(key)) continue;
      const leaves = (await lst.get(key, { type: 'json' }))?.l || []; if (!leaves.length) continue;
      const root = merkleLayers(leaves).at(-1)[0].toString('hex'), felt = rootFelt(root), onchain = await ink.root(c.address, b);
      const rec = { batch: b, root, felt, count: leaves.length, tx: null, contract: c.address, network: INK.network, t: Date.now(), status: 'confirmed' };
      if (onchain === 0n) {
        rec.tx = await ink.anchor(c.address, b, felt, leaves.length); rec.status = 'sent'; await ast.setJSON(key, rec);
        if ((await ink.result(rec.tx, Math.min(8e3, left()))).ok) { rec.status = 'confirmed'; await ast.setJSON(key, rec); }
      } else if (onchain !== BigInt(felt)) { console.error('anchor mismatch', key); continue; }
      else await ast.setJSON(key, rec);
      out.anchored.push(rec);
    }
    return out;
  } catch (e) { throw new Error('Ink anchoring: ' + inkError(e)); }
}
async function anchorRoute(req, parts, url) {
  const what = parts[1];
  if (what === 'info') {
    const c = await anchorContract();
    let wallet = null; if (INK.network === 'ink-sepolia' && !c) { const cfg = await signer(), { addressOf } = await import('./ink-anchor.mjs'); wallet = addressOf(cfg.key); }
    return json({ enabled: !!c?.address, network: INK.network, contract: c?.address || null, wallet, explorer: INK.explorer, rpc: INK.publicRpc || null, selector: INK_SELECTOR });
  }
  if (what === 'batches') {
    const all = await store('anchors').all(), keys = [...all.keys()];
    const rows = keys.sort().reverse().slice(0, 48).map(k => all.get(k));
    return json({ batches: rows.filter(Boolean).map(b=>({...b,explorer:explorerFor(b.network||INK.network)})), total: keys.length, contract: (await anchorContract())?.address || null, explorer: INK.explorer, network: INK.network });
  }
  if (what === 'proof') {
    const leaf = String(url.searchParams.get('leaf') || '').slice(0, 200), ts = +url.searchParams.get('ts') || Date.now();
    if (!leaf) throw new HttpErr(400, 'Missing leaf');
    const lst = store('anchorleaves');
    for (let k = 0; k < 6; k++) { // a receipt lands in the hour it was sealed, which can be a little after it opened
      const b = batchOf(ts + k * 36e5), got = await lst.get(String(b), { type: 'json' }), idx = got ? got.l.indexOf(leaf) : -1;
      if (idx < 0) continue;
      const layers = merkleLayers(got.l), root = layers.at(-1)[0].toString('hex');
      const a = await store('anchors').get(String(b), { type: 'json' });
      const anchor=a&&a.root===root?a:null,network=anchor?anchor.network||INK.network:INK.network;
      return json({ batch: b, index: idx, count: got.l.length, path: merklePath(layers, idx), root, felt: rootFelt(root), anchored: anchor, explorer: explorerFor(network), network, rpc: INK_NETS[network] && network !== INK.network ? INK_NETS[network].rpc : INK.publicRpc, selector: INK_SELECTOR });
    }
    throw new HttpErr(404, 'Receipt not in a batch yet');
  }
  throw new HttpErr(404, 'Not found');
}

/* ---------- Proof cards: signed, verifiable, anonymous by default ---------- */
const PROOF_DAY_MAX = 40;
const proofSig = rec => hmac('proof|' + JSON.stringify(rec));
async function proofRoute(req, parts) {
  const st = store('proofs');
  if (req.method === 'GET') {
    const pid = String(parts[1] || '').replace(/[^a-z0-9]/g, '').slice(0, 16);
    const got = pid && await st.get(pid, { type: 'json' });
    if (!got) throw new HttpErr(404, 'This proof does not exist');
    return json({ id: pid, proof: got.rec, verified: got.sig === proofSig(got.rec), created: got.created });
  }
  const id = await auth(req), body = await req.json().catch(() => ({}));
  const a = await store('accounts').get(id, { type: 'json' });
  if (!a) throw new HttpErr(400, 'Make a trade first');
  const who = body.named ? a.name : 'Anonymous trader';
  let rec;
  if (body.kind === 'trade') {
    const h = a.hist.find(x => x.id === +body.hid); if (!h) throw new HttpErr(404, 'Trade not found');
    rec = { kind: 'trade', who, m: h.m, side: h.s > 0 ? 'long' : 'short', lev: h.lev, entry: h.entry, exit: h.exit, roe: h.pnl / h.col * 100, pnl: h.pnl, why: h.why, opened: h.t0, closed: h.t, seal: h.seal || null, salt: h.salt || null };
  } else {
    const b = await leaderboard(a.day), pk = pubKey(id, a), row = b.rows.find(r => r.key === pk);
    const score=scored(a);rec = { kind: 'day', who, day: a.day, pnl: score.realized, roi: score.realized / (START * (1 + (score.refills || 0))) * 100, trades: score.trades, wins: score.wins, rank: row?.rank || null, players: b.players };
  }
  rec.issued = Date.now();
  const day = dayInfo().key;
  await withJSON(store('proofidx'), id, l => { if (l.day !== day) { l.day = day; l.n = 0; } if (++l.n > PROOF_DAY_MAX) throw new HttpErr(429, 'Proof limit reached for today'); }, { day, n: 0 });
  const pid = randomBytes(8).toString('hex').replace(/[^a-z0-9]/g, '').slice(0, 12);
  await st.setJSON(pid, { rec, sig: proofSig(rec), created: Date.now() }, { onlyIfNew: true });
  await addLeaves([proofLeaf(rec)]);
  return json({ id: pid, proof: rec, verified: true });
}
async function receiptRoute(pid) {
  const id=String(pid||'').replace(/[^a-z0-9]/gi,'').slice(0,16),got=id&&await store('proofs').get(id,{type:'json'});
  if(!got)throw new HttpErr(404,'This receipt does not exist');
  const rec=got.rec,leaf=proofLeaf(rec),leafHash=H('sl-leaf|'+leaf).toString('hex'),signatureValid=got.sig===proofSig(rec);
  for(let k=0;k<6;k++){
    const batch=batchOf(rec.issued+k*36e5),leaves=(await store('anchorleaves').get(String(batch),{type:'json'}))?.l||[],index=leaves.indexOf(leaf);
    if(index<0)continue;
    const layers=merkleLayers(leaves),root=layers.at(-1)[0].toString('hex'),anchor=await store('anchors').get(String(batch),{type:'json'});
    const included=!!anchor&&anchor.status==='confirmed'&&anchor.root===root&&rootFelt(root)===anchor.felt;
    const network=anchor?anchor.network||INK.network:INK.network;
    return json({id,receiptHash:leafHash,batch,index,count:leaves.length,root,felt:rootFelt(root),network,explorer:explorerFor(network),transaction:included?anchor.tx:null,verified:signatureValid&&included,signatureValid,included,anchorStatus:included?'confirmed':anchor?.status||'pending'});
  }
  return json({id,receiptHash:leafHash,batch:null,network:INK.network,explorer:INK.explorer,transaction:null,verified:false,signatureValid,included:false,anchorStatus:'pending'});
}
async function adminMetrics(req) {
  const expected=String(globalThis.SL_ENV?.ADMIN_TOKEN||process.env.ADMIN_TOKEN||'');
  if(!expected)throw new HttpErr(503,'Admin metrics are not configured');
  const supplied=String(req.headers.get('authorization')||'').replace(/^Bearer\s+/i,'');
  const a=Buffer.from(supplied),b=Buffer.from(expected);
  if(a.length!==b.length||!timingSafeEqual(a,b))throw new HttpErr(401,'Admin token is invalid');
  const now=Date.now(),dayAgo=now-864e5,weekAgo=now-7*864e5,accounts=await store('accounts').all(),accountKeys=[...accounts.keys()];
  let dailyActiveTraders=0,weeklyActiveTraders=0,totalTrades=0;const dailyCounts=new Map();
  for(const key of accountKeys){
    const account=accounts.get(key);if(!account)continue;
    const history=Array.isArray(account.hist)?account.hist:[],positions=Array.isArray(account.pos)?account.pos:[];
    totalTrades+=history.length+positions.length;
    const stamps=[...history.map(h=>+h.t||0),...positions.map(p=>+p.t||0)].filter(Boolean);
    if(stamps.some(t=>t>=dayAgo))dailyActiveTraders++;
    if(stamps.some(t=>t>=weekAgo))weeklyActiveTraders++;
    for(const h of history){const t=+h.t||0;if(t<weekAgo)continue;const day=new Date(t).toISOString().slice(0,10);dailyCounts.set(day,(dailyCounts.get(day)||0)+1)}
  }
  const tradesPerDay=Array.from({length:7},(_,i)=>{const d=new Date(now-(6-i)*864e5).toISOString().slice(0,10);return{date:d,trades:dailyCounts.get(d)||0}});
  const anchors=await store('anchors').all(),anchorKeys=[...anchors.keys()];
  let receiptsAnchored=0,mainnetAnchorTransactions=0;
  for(const key of anchorKeys){const a=anchors.get(key);if(a?.status!=='confirmed')continue;receiptsAnchored+=+a.count||0;if(a.network==='ink-mainnet'&&a.tx)mainnetAnchorTransactions++}
  return json({generatedAt:now,totalUsers:accountKeys.length,dailyActiveTraders,weeklyActiveTraders,totalTrades,tradesPerDay,receiptsAnchored,mainnetAnchorTransactions});
}
let publicStatsCache=null;
async function publicStats(){
  const now=Date.now();
  if(publicStatsCache&&now-publicStatsCache.at<300_000)return new Response(JSON.stringify(publicStatsCache.data),{headers:{'content-type':'application/json','cache-control':'public, max-age=60, s-maxage=300, stale-while-revalidate=300'}});
  const dayAgo=now-864e5,weekAgo=now-7*864e5,accounts=await store('accounts').all(),accountKeys=[...accounts.keys()];
  let dailyActiveTraders=0,weeklyActiveTraders=0,totalTrades=0;
  for(const key of accountKeys){
    const a=accounts.get(key);if(!a)continue;
    const history=Array.isArray(a.hist)?a.hist:[],positions=Array.isArray(a.pos)?a.pos:[];
    totalTrades+=history.length+positions.length;
    const stamps=[...history.map(h=>+h.t||0),...positions.map(p=>+p.t||0)].filter(Boolean);
    if(stamps.some(t=>t>=dayAgo))dailyActiveTraders++;
    if(stamps.some(t=>t>=weekAgo))weeklyActiveTraders++;
  }
  const anchors=await store('anchors').all(),anchorKeys=[...anchors.keys()];
  const mainnet=[],recent=[];let receiptsAnchored=0;
  for(const key of anchorKeys){const a=anchors.get(key);if(a?.status!=='confirmed')continue;receiptsAnchored+=+a.count||0;const net=a.network||INK.network;if(a.tx&&explorerFor(net))recent.push({batch:String(a.batch),count:+a.count||0,network:net,url:explorerFor(net)+'/tx/'+encodeURIComponent(a.tx)});if(a.network==='ink-mainnet'&&a.tx)mainnet.push({batch:a.batch,count:+a.count||0,transaction:a.tx,url:explorerFor('ink-mainnet')+'/tx/'+encodeURIComponent(a.tx),timestamp:+a.t||0})}
  mainnet.sort((a,b)=>b.timestamp-a.timestamp);
  const data={generatedAt:now,totalTraders:accountKeys.length,dailyActiveTraders,weeklyActiveTraders,totalTrades,receiptsAnchored,latestMainnetAnchors:mainnet.slice(0,10),latestAnchors:recent.sort((a,b)=>b.batch.localeCompare(a.batch)).slice(0,10)};
  publicStatsCache={at:now,data};
  return new Response(JSON.stringify(data),{headers:{'content-type':'application/json','cache-control':'public, max-age=60, s-maxage=300, stale-while-revalidate=300'}});
}

// Delete everything we keep about a player. Codenamed public records (past challenges, proofs) stay anonymous.
async function deleteAccount(req) {
  const id = await auth(req), day = dayInfo().key, was = await store('accounts').get(id, { type: 'json' }), graves = was?.graves || [];
  await Promise.all([...graves.map(g => store('graves').delete(g.id)), ...storyKeys(was).map(k => store('mask-story').delete(k)), store('accounts').delete(id), store('lb-' + day).delete(id), store('lb-' + prevDayKey()).delete(id), store('lb-launch1-' + day).delete(id), store('lb-launch1-' + prevDayKey()).delete(id), store('duelidx').delete(id), store('proofidx').delete(id), store('tmidx').delete(id)]);
  await store('board').delete('top-launch1-' + day); forgetGraves(); forgetStories(); await forgetOwner(store, id, was);
  return json({ deleted: true });
}

/* ---------- handler ---------- */
export default async (req) => {
  try {
    const url = new URL(req.url), path = url.pathname.replace(/^.*\/api\/?/, '').replace(/\/$/, '');
    if(path.startsWith('shadow/')){
      const response=await shadowRoute(req,store);
      return response;
    }
    if(path==='feedback')return await feedbackRoute(req,store);
    if(path==='weekly')return await weeklyRoute(req,store);
    if(path==='masks/early')return await earlyRoute(req,store);
    await loadSecret();
    if(path==='admin/metrics')return req.method==='GET'?await adminMetrics(req):new Response(null,{status:405,headers:{allow:'GET'}});
    if(path==='public/stats')return req.method==='GET'?await publicStats():new Response(null,{status:405,headers:{allow:'GET'}});
    if (path === 'proof' || path.startsWith('proof/')) return await proofRoute(req, path.split('/'));
    if (path.startsWith('receipt/')) return await receiptRoute(path.split('/')[1]);
    if (path.startsWith('anchor/')) return await anchorRoute(req, path.split('/'), url);
    if (path === 'account/delete' && req.method === 'POST') return await deleteAccount(req);
    if (path === 'tm' || path.startsWith('tm/')) return json({error:'Not found'},404);
    if (path === 'duel' || path.startsWith('duel/') || path === 'duels/mine') { const parts = path === 'duels/mine' ? ['duel', 'mine'] : path.split('/'); return await duelRoute(req, parts, new Map()); }
    if (req.method === 'GET' && path === 'masks/open') return json({ open: chainReader.on() });
    if (req.method === 'GET' && path === 'masks/token') { const m = await tokenPage(store, url.searchParams.get('n')); return m ? json(m) : json({ error: 'Mask not found' }, 404); }
    if (req.method === 'GET' && path === 'masks/story') { const m = url.searchParams.get('m'); return STORY_MASKS.includes(m) || /^n[1-9]\d{0,2}$/.test(m || '') ? json(await maskStory(store, m)) : json({ error: 'Mask not found' }, 404); }
    if (req.method === 'GET' && path === 'graveyard') return json(await graveyard(store));
    if (req.method === 'GET' && path === 'leaderboard') {
      const di = dayInfo(),period=url.searchParams.get('period');
      const day = url.searchParams.get('day') === 'yesterday' ? prevDayKey() : di.key;
      const b = period==='week'||period==='month'?await periodLeaderboard(period):await leaderboard(day);
      let me = null;
      const h = req.headers.get('authorization');
      if (h) { try { const id = await auth(req); if(period==='week'||period==='month'){const a=await store('accounts').get(id,{type:'json'}),k=a?pubKey(id,a):id.slice(-8),r=b.rows.find(x=>x.key===k);if(r)me={key:k,rank:r.rank,pnl:r.pnl,trades:r.trades}}else{const r=await store('lb-launch1-'+day).get(id,{type:'json'});if(r){const k=r.pk||id.slice(-8);me={key:k,rank:b.rows.find(x=>x.key===k)?.rank||null,pnl:r.pnl,trades:r.trades}}} } catch {} }
      return json({ ...b, me, resetAt: di.end, today: di.key });
    }
    const id = await auth(req);
    const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
    if (path === 'own' || path.startsWith('own/')) {
      if ((path === 'own') !== (req.method === 'GET')) return new Response(null, { status: 405 });
      const edit = async (who, fn) => { for (let i = 0; i < 5; i++) { const g = await store('accounts').getWithMetadata(who, { type: 'json' }); fn(g.data); if ((await store('accounts').setJSON(who, g.data, { onlyIfMatch: g.etag })).modified !== false) return; } throw new HttpErr(409, 'Busy, please retry'); };
      return json(await ownRoute(path.slice(4), id, body, { store, Err: HttpErr, edit }));
    }
    const act = path || 'me', accts = store('accounts'), cache = new Map();
    for (let attempt = 0; attempt < 4; attempt++) {
      const got = await accts.getWithMetadata(id, { type: 'json' });
      let a = got?.data, etag = got?.etag;
      const fresh = !a;
      if (fresh) { a = newAccount(cleanName(body.name) || 'Trader ' + id.slice(-4)); a.day = dayInfo().key; }
      const before = sealsOf(a), seen = new Set(a.hist.map(h => h.id)), nameAt = t => privOf(a).shadow ? aliasOf(id, dayInfo(t - 1).key) : a.name;
      const rolled = await rollover(id, a, cache);
      const firstLaunchVisit=beginLaunchScores(a);
      const settled = (await settle(a)) | (await settleLive(a, cache));
      if (act === 'mask') body.as = nameAt(Date.now());
      await apply(a, act, body, cache);
      const told = remember(a, seen, nameAt), worn = await checkWorn(a, store);
      const changed = worn || firstLaunchVisit || fresh || rolled || settled || act !== 'me';
      if (changed) {
        const res = fresh ? await accts.setJSON(id, a, { onlyIfNew: true }) : await accts.setJSON(id, a, { onlyIfMatch: etag });
        if (res && res.modified === false) continue; // someone else wrote first: reload and retry
        await store('lb-launch1-' + a.day).setJSON(id, boardRow(id, a));
        await addLeaves([...sealsOf(a)].filter(x => !before.has(x)));
        if (act === 'bury') { const h = a.hist.find(x => x.id === +body.id), name = privOf(a).shadow ? aliasOf(id, dayInfo(h.t - 1).key) : a.name; await store('graves').setJSON(h.grave, stone(h.grave, h, name, parseInt(h.grave.slice(0, 6), 16))); forgetGraves(); }
        if (told || (act === 'mask' && a.mask?.story)) { const x = storyPart(a); await store('mask-story').setJSON(x.k, x); forgetStories(); }
        if (act === 'mask' && body.gone) { await Promise.all(body.gone.map(k => store('mask-story').delete(k))); forgetStories(); }
        if (act === 'unbury') { await store('graves').delete(body.grave); forgetGraves(); }
      }
      return json({ account: a, firstAccount: fresh, resetAt: dayInfo().end, alias: aliasOf(id, a.day), pk: pubKey(id, a) });
    }
    throw new HttpErr(409, 'Busy, please retry');
  } catch (e) {
    if (e instanceof HttpErr) return json({ error: e.message }, e.status);
    console.error(e);
    return json({ error: 'Server error' }, 500);
  }
};

export const config = { path: '/api/*' };
