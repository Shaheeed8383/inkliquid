import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { inkConfig } from '../server/ink-config.mjs';
import { abi, bytecode, selector } from '../server/lib/anchor-ink.mjs';
import { getStore } from './memory.mjs';

for (const k of Object.keys(process.env)) if (/^(INK_|ADMIN_|SL_)/.test(k)) delete process.env[k];
registerHooks({ resolve(s, c, n) { return s.endsWith('cloudflare/store.mjs') ? { shortCircuit: true, url: new URL('./memory.mjs', import.meta.url).href } : n(s, c); } });
const { default: api, runAnchor } = await import('../server/api.mjs');

test('Ink defaults to its test network and ignores malformed keys and addresses', () => {
  const c = inkConfig({ INK_PRIVATE_KEY: 'hello', INK_ANCHOR_CONTRACT: '0x12', INK_NETWORK: 'mainent' });
  assert.deepEqual([c.network, c.chainId, c.key, c.contract], ['ink-sepolia', 763373, '', '']);
  assert.equal(inkConfig({ INK_NETWORK: 'mainnet' }).chainId, 57073);
});
test('The compiled contract has the functions the site calls', () => {
  assert.deepEqual(abi.filter(x => x.type === 'function').map(x => x.name).sort(), ['anchor', 'getAnchor', 'lastBatch', 'owner', 'totalReceipts']);
  assert.ok(bytecode.includes(selector.slice(2)));
});
test('The site makes one test wallet, shows only its address and waits for test ETH', async () => {
  const info = async () => (await api(new Request('https://x.invalid/api/anchor/info'))).json();
  const a = await info(), b = await info(), saved = await getStore('meta').get('testWallet');
  assert.match(a.wallet, /^0x[0-9a-fA-F]{40}$/); assert.equal(a.wallet, b.wallet); assert.equal(a.wallet, saved.address); assert.equal(a.enabled, false);
  assert.ok(!JSON.stringify(a).includes(saved.key.slice(2)));
  const real = globalThis.fetch;
  globalThis.fetch = async (u, o) => { const q = JSON.parse(o.body), one = x => ({ jsonrpc: '2.0', id: x.id, result: x.method === 'eth_chainId' ? '0xba5ed' : '0x0' }); return Response.json(Array.isArray(q) ? q.map(one) : one(q)); };
  try { const r = await runAnchor(); assert.equal(r.waiting, 'test ETH for the wallet'); assert.equal(r.wallet, a.wallet); assert.ok(!JSON.stringify(r).includes(saved.key.slice(2))); } finally { globalThis.fetch = real; }
});
