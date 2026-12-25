import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { verifyMessage } from 'viem';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
for (const k of Object.keys(process.env)) if (/^(INK_|ADMIN_|SL_)/.test(k)) delete process.env[k];
registerHooks({ resolve(s, c, n) { return s.endsWith('cloudflare/store.mjs') ? { shortCircuit: true, url: new URL('./memory.mjs', import.meta.url).href } : n(s, c); } });
const { default: api } = await import('../server/api.mjs'), { chainReader, checkWorn, CONTRACT } = await import('../server/owners.mjs'), { getStore } = await import('./memory.mjs');
globalThis.fetch = async (u, i) => Response.json(JSON.parse(i.body).type === 'allMids' ? { BTC: String(px) } : []); let px = 50000;
const base = 'https://fixture.invalid', store = name => getStore({ name }), held = {};
async function player() { const r = await api(new Request(base + '/api/shadow/instant', { method: 'POST', headers: { origin: base, 'content-type': 'application/json' }, body: '{}' })), t = 'sl_' + (await r.json()).token; await call('me', t); return t; }
async function call(path, t, body, status = 200) { const r = await api(new Request(base + '/api/' + path, { method: body ? 'POST' : 'GET', headers: t ? { authorization: 'Bearer ' + t } : {}, body: body ? JSON.stringify(body) : undefined })), j = await r.json(); assert.equal(r.status, status, path + ' ' + (j.error || '')); return j; }
const link = async (t, who, status = 200, signer = who) => { const { message } = await call('own/start', t, { wallet: who.address }); return call('own/prove', t, { signature: await signer.signMessage({ message }) }, status); };
const [A, B] = [1, 2].map(() => privateKeyToAccount(generatePrivateKey())), low = x => x.address.toLowerCase();

test('Everything about owning is off until the collection exists', async () => {
  assert.equal(CONTRACT, ''); const t = await player(); assert.deepEqual(await call('own', t), { open: false }); assert.deepEqual(await call('masks/open'), { open: false }); assert.deepEqual(await call('own/start', t, { wallet: A.address }), { open: false }); await call('masks/token?n=5', null, null, 404); await call('own', null, null, 401);
});
test('Only the real holder can link a wallet, wear a mask and teach it', async () => {
  Object.assign(chainReader, { on: () => true, verify: (address, message, signature) => verifyMessage({ address, message, signature }), ownerOf: async n => held[n] || null, held: async w => Object.keys(held).filter(n => held[n] === w).map(Number) });
  held[5] = low(A); held[6] = low(A); const t = await player(), u = await player();
  await call('own/wear', t, { n: 5 }, 403); await link(t, A, 403, B); await call('own/prove', t, { signature: '0x' + '11'.repeat(65) }, 400); await link(t, A); await link(u, B);
  assert.deepEqual((await call('own', t)).masks, [{ n: 5, sealed: true }, { n: 6, sealed: true }]); await call('own/wear', t, { n: 5 }, 400);
  await store('mask-set').setJSON('5', { name: 'Test Fox', about: 'Epic. Obsidian', mood: 'savage', img: '/assets/x.webp', files: { model: '/m.glb' } });
  await call('own/wear', u, { n: 5 }, 403); await call('own/teach', u, { n: 5, loss: 'mine' }, 403); await call('own/wear', t, { n: 5 }); await call('own/teach', t, { n: 5, loss: 'x'.repeat(91) }, 400);
  await call('own/teach', t, { n: 5, win: 'Good.', loss: 'Really?', name: 'Pale Fox' });
  const me = (await call('me', t)).account; assert.equal(me.wear.n, 5); assert.equal(me.wear.say.loss, 'Really?');
  let page = await call('masks/token?n=5'); assert.equal(page.owner, null); assert.deepEqual(page.lines, []); assert.ok(!JSON.stringify(page).includes('m.glb')); // words and files are not public
  const own = await store('mask-own').get('5'); await store('mask-own').setJSON('5', { ...own, ok: true }); page = await call('masks/token?n=5'); assert.equal(page.owner, 'Pale Fox'); assert.deepEqual(page.lines, ['Good.', 'Really?']);
  await call('mask', t, { id: 'n6', story: true }, 400); await call('mask', t, { id: 'n5', story: true });
  const p = (await call('open', t, { m: 'BTC', s: 1, lev: 5, col: 100 })).account.pos[0]; px = 50500; await call('close', t, { id: p.id }); assert.equal((await call('masks/story?m=n5')).trades, 1);
  const board = await call('leaderboard'); assert.deepEqual(board.rows[0].face, { n: 5, name: 'Test Fox', img: '/assets/x.webp' }); assert.ok(!JSON.stringify(board).toLowerCase().includes(low(A)));
  // Moving the wallet to another account takes it away from the first.
  await link(u, A); assert.equal((await call('own', t)).wallet, null); await call('own/wear', t, { n: 5 }, 403);
  await call('own/unlink', u, {}); assert.equal((await call('own', u)).wallet, null);
});
test('A sold mask comes off by itself, and a quiet network does not take it off at once', async () => {
  const at = Date.now(), a = { wallet: low(A), wear: { n: 5, at } }; held[5] = low(A); assert.equal(await checkWorn(a, store, at + 1000), false); await checkWorn(a, store, at + 7 * 36e5); assert.equal(a.wear.n, 5);
  const keep = chainReader.ownerOf; chainReader.ownerOf = async () => { throw Error('down') }; assert.equal(await checkWorn(a, store, a.wear.at + 7 * 36e5), false); chainReader.ownerOf = keep; held[5] = low(B); await checkWorn(a, store, a.wear.at + 7 * 36e5); assert.equal(a.wear, undefined);
});
test('The page never asks for a payment or an approval, and the sample files are there', () => {
  const js = readFileSync('public/assets/own.js', 'utf8'); assert.doesNotMatch(js, /sendTransaction|approve|signTypedData|eth_sign\b/); for (const f of ['jpg', 'mp4', 'glb']) assert.ok(existsSync('public/assets/own/burning-ghost.' + f)); assert.match(readFileSync('public/own.html', 'utf8'), /not investments/);
});
