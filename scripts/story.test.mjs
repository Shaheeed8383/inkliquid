import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
for (const k of Object.keys(process.env)) if (/^(INK_|ADMIN_|SL_)/.test(k)) delete process.env[k];
registerHooks({ resolve(s, c, n) { return s.endsWith('cloudflare/store.mjs') ? { shortCircuit: true, url: new URL('./memory.mjs', import.meta.url).href } : n(s, c); } });
const { default: api } = await import('../server/api.mjs'), { STORY_MASKS } = await import('../server/story.mjs');
const { VOICE_MASKS, VOICES, voiceMask, voiceLine } = await import('../public/assets/mask-voice.js');
const { voiceMoment } = await import('data:text/javascript,' + encodeURIComponent(readFileSync('src/mask-voice.js', 'utf8') + '\nexport{voiceMoment}'));
let quote = 50000;
globalThis.fetch = async (u, init) => { const { type } = JSON.parse(init.body); return Response.json(type === 'allMids' ? { BTC: String(quote) } : []); };
const base = 'https://fixture.invalid';
async function player() { const r = await api(new Request(base + '/api/shadow/instant', { method: 'POST', headers: { origin: base, 'content-type': 'application/json' }, body: '{}' })); return 'sl_' + (await r.json()).token; }
async function call(path, t, body, status = 200) { const r = await api(new Request(base + '/api/' + path, { method: body ? 'POST' : 'GET', headers: t ? { authorization: 'Bearer ' + t } : {}, body: body ? JSON.stringify(body) : undefined })), j = await r.json(); assert.equal(r.status, status, path + ' ' + (j.error || '')); return j; }
const story = id => call('masks/story?m=' + id), order = { m: 'BTC', s: 1, lev: 50, col: 100 };
const trade = async (t, to, from = 50000) => { quote = from; const p = (await call('open', t, order)).account.pos[0]; quote = to; const j = await call('me', t); return j.account.pos.length ? call('close', t, { id: p.id }) : j; };

test('Every mask that can be picked has a picture and a voice, and the server knows the same ones', () => {
  assert.deepEqual(VOICE_MASKS.map(m => m.id), STORY_MASKS);
  for (const m of VOICE_MASKS) { assert.ok(existsSync('public' + m.img)); assert.ok(VOICES[m.mood]); assert.equal(voiceMask(m.id), m); }
  for (const v of Object.values(VOICES)) for (const k of ['hello', 'crazy', 'win', 'big', 'loss', 'liq', 'quick', 'rest']) { assert.ok(v[k].length); for (const l of v[k]) assert.ok(l.length < 90, l); }
  const said = new Set(); let last = ''; for (let i = 0; i < 60; i++) { const l = voiceLine('cold', 'win'); assert.notEqual(l, last); said.add(last = l); } assert.equal(said.size, 4);
});
test('A mask reacts to what really happened', () => {
  const h = { col: 100, t0: 0, t: 60000 };
  assert.equal(voiceMoment({ ...h, pnl: -100, why: 'liq' }), 'liq'); assert.equal(voiceMoment({ ...h, pnl: 150 }), 'big'); assert.equal(voiceMoment({ ...h, pnl: 9 }), 'win'); assert.equal(voiceMoment({ ...h, pnl: -9 }), 'loss'); assert.equal(voiceMoment({ ...h, t: 5000, pnl: 1 }), 'quick');
});
test('A story holds only closed trades opened after joining, and nothing is public without joining', async () => {
  const t = await player(), m = 'burning-ghost'; await call('masks/story?m=nope', null, null, 404); await call('mask', t, { id: 'nope' }, 400);
  await call('mask', t, { id: m, story: false }); await trade(t, 50500); assert.equal((await story(m)).traders, 0);
  quote = 50000; const early = (await call('open', t, order)).account.pos[0]; await new Promise(r => setTimeout(r, 5));
  assert.equal((await call('mask', t, { id: m, story: true })).account.mask.story, true);
  await call('close', t, { id: early.id }); let s = await story(m); assert.equal(s.traders, 1); assert.equal(s.trades, 0); assert.equal(s.log[0].e, 'join');
  quote = 50000; const p = (await call('open', t, order)).account.pos[0]; assert.equal((await story(m)).trades, 0);
  await call('close', t, { id: p.id, frac: .5 }); assert.equal((await story(m)).trades, 0);
  quote = 50500; await call('close', t, { id: p.id }); s = await story(m); assert.equal(s.trades, 1); assert.ok(s.best.roe > 0);
  await trade(t, 40000); s = await story(m); assert.equal(s.trades, 2); assert.equal(s.wiped, 1); assert.ok(s.last.line); assert.equal(s.log[0].e, 'liq');
  await call('me', t); assert.equal((await story(m)).trades, 2);
  const seen = JSON.stringify(s); for (const secret of ['"k"', 'entry', 'salt', 'seal', '"bal"', '"col"', '"id":' + p.id]) assert.ok(!seen.includes(secret), secret);
});
test('Two traders share a story, and leaving or deleting takes only your own part away', async () => {
  const [a, b] = [await player(), await player()], m = 'velvet-shark';
  for (const t of [a, b]) { await call('mask', t, { id: m, story: true }); await trade(t, 50400); }
  let s = await story(m); assert.equal(s.traders, 2); assert.equal(s.trades, 2);
  await call('mask', a, { id: 'feral-oracle', story: true }); assert.equal((await story(m)).traders, 2);
  const left = (await call('mask', a, { forget: true })).account; assert.equal(left.maskMem, undefined); assert.equal(left.mask.story, false);
  assert.equal((await story(m)).traders, 1); assert.equal((await story('feral-oracle')).traders, 0);
  await trade(a, 50400); assert.equal((await story(m)).trades, 1);
  await call('account/delete', b, {}); assert.equal((await story(m)).traders, 0);
});
