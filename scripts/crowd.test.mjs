// A busy day must not need more database queries than a quiet one. The free database plan allows 50 in one request.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import worker from '../cloudflare/worker.mjs';

const sql = new DatabaseSync(':memory:'); sql.exec(readFileSync('cloudflare/schema.sql', 'utf8'));
let queries = 0;
const DB = { prepare: text => { const make = args => { const run = m => { queries++; const st = sql.prepare(text); return st[m](...args) }; return { bind: (...a) => make(a), first: async () => run('get') ?? null, all: async () => ({ results: run('all') }), run: async () => ({ meta: { changes: Number(run('run').changes) } }) } }; return make([]) } };
const env = { DB, INK_NETWORK: 'sepolia', ASSETS: { fetch: async () => new Response('', { status: 404 }) } };
const get = path => { queries = 0; return worker.fetch(new Request('https://inkliquid.test' + path), env) };
const put = (bucket, id, value) => sql.prepare('INSERT INTO records VALUES(?,?,?,?)').run(bucket, id, JSON.stringify(value), 'x');
const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
for (let i = 0; i < 900; i++) {
  const id = 's:' + String(i).padStart(4, '0'), t = Date.now() - 6e4;
  put('lb-launch1-' + day, id, { id, name: 'Trader ' + i, pnl: i, roi: i / 100, trades: 1, wins: 1 });
  put('accounts', id, { name: 'Trader ' + i, bal: 1e4, pos: [], ord: [], hist: [{ id: i, m: 'BTC', s: 1, lev: 5, col: 100, pnl: i, t }] });
}
for (let h = 0; h < 120; h++) put('anchors', String(2026120100 + h), { batch: 2026120100 + h, status: 'confirmed', count: 2, tx: '0x1', network: 'ink-sepolia', t: 1 });

test('boards, stats and records stay cheap with 900 traders', async () => {
  for (const path of ['/api/leaderboard', '/api/leaderboard?period=week', '/api/leaderboard?period=month', '/api/public/stats', '/api/anchor/batches']) {
    const r = await get(path), j = await r.json(); assert.equal(r.status, 200, path + ' ' + JSON.stringify(j).slice(0, 200));
    assert.ok(queries < 15, `${path} used ${queries} queries`);
    if (path.includes('leaderboard')) { assert.equal(j.players, 900, path); assert.equal(j.rows.length, 100); assert.equal(j.rows[0].pnl, 899); }
    if (path.includes('stats')) { assert.equal(j.totalTraders, 900); assert.equal(j.receiptsAnchored, 240); }
    if (path.includes('batches')) { assert.equal(j.total, 120); assert.equal(j.batches.length, 48); }
  }
});
