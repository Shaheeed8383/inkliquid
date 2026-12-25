import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { weeklyRoute, roundAt, KINDS } from '../server/weekly.mjs';
import { getStore } from './memory.mjs';
const store = name => getStore({ name }), base = 'https://fixture.invalid', now = Date.UTC(2026, 11, 28), addr = '0x' + 'ab'.repeat(20);
const good = { kind: 'meme', link: 'https://x.com/a/status/1', name: 'Pale Fox', wallet: addr, agree: true };
const send = (b, ip = '1.1.1.1', origin = base) => weeklyRoute(new Request(base + '/api/weekly', { method: 'POST', headers: { origin, 'cf-connecting-ip': ip }, body: JSON.stringify(b) }), store, now);
const get = async t => (await weeklyRoute(new Request(base + '/api/weekly'), store, t)).json();
test('Rounds end each Sunday, and the first one is a little longer', () => {
  assert.deepEqual(roundAt(now), { n: 1, ends: Date.UTC(2027, 0, 4) }); assert.equal(new Date(roundAt(now).ends).getUTCDay(), 1);
  assert.deepEqual(roundAt(Date.UTC(2027, 0, 4)), { n: 2, ends: Date.UTC(2027, 0, 11) }); assert.equal(roundAt(Date.UTC(2027, 0, 11) - 1).n, 2);
});
test('An entry needs the right parts, and secret keys are turned away', async () => {
  let i = 0; const bad = async (b, code = 400) => { const r = await send({ ...good, ...b }, '9.9.9.' + i++); assert.equal(r.status, code, JSON.stringify(b)); return (await r.json()).error };
  await bad({ kind: 'x' }); await bad({ link: '' }); await bad({ link: 'javascript:alert(1)' }); await bad({ link: 'http://x.com' }); await bad({ name: 'a' }); await bad({ agree: false }); await bad({ wallet: '0x123' }); await bad({ kind: 'line', text: 'x'.repeat(91) }); await bad({ kind: 'help', link: '', text: 'hi' });
  assert.match(await bad({ wallet: 'a1'.repeat(32) }), /secret key/); assert.match(await bad({ wallet: 'one two three four five six seven' }), /secret key/);
  assert.equal((await send(good, '8.8.8.8', 'https://else.invalid')).status, 403); assert.equal((await store('weekly').all()).size, 0);
});
test('Good entries are kept private, with a limit for each visitor', async () => {
  assert.equal((await send(good)).status, 200); assert.equal((await send({ ...good, kind: 'line', text: 'You did that\u202e on purpose?', link: '' })).status, 200); assert.equal((await send({ ...good, kind: 'help', link: '', text: 'I taught three friends' })).status, 200);
  await send(good); assert.equal((await send(good)).status, 429);
  const all = [...(await store('weekly').all()).values()]; assert.equal(all.length, 4); assert.ok(!JSON.stringify(all).includes('\u202e'));
  const seen = JSON.stringify(await get(now)); assert.ok(!seen.includes(addr) && !seen.includes('Pale Fox'));
});
test('Winners are shown without their address, and only safe links', async () => {
  await store('weekly-winners').setJSON('1.meme', { round: 1, kind: 'meme', name: 'Pale Fox', link: 'https://x.com/a', wallet: addr }); await store('weekly-winners').setJSON('1.line', { round: 1, kind: 'line', name: 'B', line: 'Nice.', link: 'javascript:1' });
  const j = await get(now); assert.equal(j.winners.length, 2); assert.equal(j.winners[0].kind, 'meme'); assert.equal(j.winners[1].link, ''); assert.ok(!JSON.stringify(j).includes(addr));
});
test('The page offers what the server accepts and keeps the promises simple', () => {
  const p = readFileSync('public/weekly.html', 'utf8'); for (const k of KINDS) assert.ok(p.includes(`value="${k}"`)); assert.equal(p.match(/<b>\$10<\/b>/g).length, 4); assert.match(p, /quality, not luck/); assert.match(p, /18 or older/);
});
