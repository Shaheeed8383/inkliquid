import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const read = f => readFileSync(f, 'utf8'), page = read('public/masks.html'), home = read('public/index.html'), config = read('public/assets/masks-config.js');
test('The site only ever sends buyers to OpenSea', () => {
  assert.match(config, /^export const opensea=(null|'https:\/\/opensea\.io\/[^']+');/m);
  assert.match(page, /data-opensea hidden/); assert.match(page, /not investments/i);
  assert.doesNotMatch(read('public/assets/masks.js') + read('public/assets/masks-early.js'), /ethereum|sendTransaction/);
});
test('The full set and its order stay unpublished, and every picture shown exists', () => {
  assert.ok(!existsSync('public/masks-art')); assert.match(page, /0x[0-9a-f]{64}/);
  const seen = new Set([...(page + home).matchAll(/src="(\/assets\/masks\/[^"]+)"/g)].map(m => m[1])); assert.ok(seen.size >= 16);
  for (const f of seen) assert.ok(existsSync('public' + f), f);
});
test('Both pages have the early access form', () => { for (const p of [page, home]) { assert.match(p, /id="early"/); assert.match(p, /masks/); } });
test('The docs match the rules in the server and every link in the list has a section', () => {
  const docs = read('public/docs.html'), api = read('server/api.mjs');
  for (const m of docs.matchAll(/href="#([a-z]+)"/g)) assert.ok(docs.includes(`<article id="${m[1]}">`), m[1]);
  assert.match(api, /START = 10000, MAXWIN = 25, FEE = 0\.0001, MAXLEV = 1000, MAX_POS = 25, MAX_ORD = 25/); assert.match(api, /DUEL_START = 1000/); // change the docs too if these change
});
