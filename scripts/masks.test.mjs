import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { encodeFunctionData, encodeDeployData } from 'viem';
const abi = JSON.parse(readFileSync('nft/abi.json', 'utf8'));
const { fn } = await import('../public/assets/masks-calls.js');
const src = readFileSync('public/assets/masks-chain.js', 'utf8').replace(/'\.\/masks-calls\.js[^']*'/, JSON.stringify(new URL('../public/assets/masks-calls.js', import.meta.url).href));
const { word, text, args, call, eth, wei } = await import('data:text/javascript,' + encodeURIComponent(src));
const config = readFileSync('public/assets/masks-config.js', 'utf8'), page = readFileSync('public/masks.html', 'utf8');

test('The page builds the same calls as a standard library', () => {
  const same = (functionName, a, mine) => assert.equal(mine, encodeFunctionData({ abi, functionName, args: a }));
  same('mint', [3n], call('mint', word(3)));
  same('setPrice', [2000000000000000n], call('setPrice', word(wei('0.002'))));
  same('setMintOpen', [true], call('setMintOpen', word(1)));
  same('reveal', ['https://inkliquid.xyz/masks-art/'], call('reveal', { tail: text('https://inkliquid.xyz/masks-art/') }));
  const to = ['0x' + '1'.repeat(40), '0x' + 'a'.repeat(40)]; same('gift', [to], call('gift', { tail: word(2) + to.map(a => word(a)).join('') }));
  same('setEarly', [to, true], call('setEarly', { tail: word(2) + to.map(a => word(a)).join('') }, word(1)));
  const p = '0x' + '7'.repeat(64), h = 'https://inkliquid.xyz/masks-art/hidden.json', c = 'https://inkliquid.xyz/masks-art/collection.json';
  assert.equal('0x60' + args([p.slice(2), { tail: text(h) }, { tail: text(c) }]), encodeDeployData({ abi, bytecode: '0x60', args: [p, h, c] }));
  assert.ok(Object.keys(fn).length > 20);
});
test('Prices are read and shown exactly', () => {
  for (const v of ['0.002', '1', '12.5', '0.00000001']) assert.equal(eth(wei(v)), v);
  for (const v of ['', '.', '-1', '1e3', '0.0000000000000000001', 'abc']) assert.equal(wei(v), null);
});
test('Nothing can be bought until a contract is set', () => {
  assert.match(config, /^export const contract=(null|'0x[0-9a-fA-F]{40}');/m);
  assert.match(page, /id="mint" hidden/); assert.match(page, /not investments/i);
});
test('The hidden art is not published before the reveal, and every picture on the page exists', () => {
  if (/contract=null/.test(config)) assert.equal(execFileSync('git', ['ls-files', '-co', '--exclude-standard', 'public/masks-art'], { encoding: 'utf8' }).trim().split('\n').filter(f => /\/\d+\.(jpg|json)$/.test(f)).length, 0);
  for (const f of ['hidden.json', 'hidden.jpg', 'collection.json', 'collection.jpg']) assert.ok(existsSync('public/masks-art/' + f), f);
  for (const m of (page + readFileSync('public/index.html', 'utf8')).matchAll(/src="(\/assets\/masks\/[^"]+)"/g)) assert.ok(existsSync('public' + m[1]), m[1]);
  assert.doesNotMatch(readFileSync('public/assets/masks-provenance.js', 'utf8'), /0x0{64}/);
});
