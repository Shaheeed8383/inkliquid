import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';

// Isolated integration tests. No live tokens, cloud stores or market calls.
for(const key of Object.keys(process.env))if(/^(INK_|ADMIN_|SL_)/.test(key))delete process.env[key];
registerHooks({resolve(specifier,context,next){
  if(specifier.endsWith('cloudflare/store.mjs'))return {shortCircuit:true,url:new URL('./memory.mjs',import.meta.url).href};
  return next(specifier,context)
}});
const {default:api}=await import('../server/api.mjs');
// Every test player signs up the way a visitor does.
const players=new Map(),ids=new Map();
async function token(name){
 if(!players.has(name)){const r=await api(new Request('https://fixture.invalid/api/shadow/instant',{method:'POST',headers:{origin:'https://fixture.invalid','content-type':'application/json'},body:'{}'}));assert.equal(r.status,200);const j=await r.json();players.set(name,'sl_'+j.token);ids.set(name,j.id)}
 return players.get(name);
}
const first=await token('first'),second=await token('second');
let quote=50000;
globalThis.fetch=async(url,init)=>{
 const href=typeof url==='string'?url:url.href;
 assert.equal(href,'https://api.hyperliquid.xyz/info');
 const {type}=JSON.parse(init.body);
 if(type==='allMids')return Response.json({BTC:String(quote)});
 if(type==='candleSnapshot')return Response.json([]);
 throw Error('Unexpected feed '+type)
};
async function call(path,user,body,status=200){
 const r=await api(new Request('https://fixture.invalid/api/'+path,{
   method:body?'POST':'GET',headers:user?{authorization:'Bearer '+user}:{},body:body?JSON.stringify(body):undefined
 }));
 const data=await r.json();assert.equal(r.status,status,path+' '+(data.error||''));return data;
}
const order={m:'BTC',s:1,lev:5,col:100};
test('Login required and account defaults private',async()=>{
 await call('me',null,null,401);
 const {account}=await call('me',first,{name:'Example'});
 assert.equal(account.bal,10000);
 assert.deepEqual(account.priv,{sealed:true,shadow:true});
});
test('First login onboarding completion is stored on the server account',async()=>{
 const onboardingToken=await token('onboarding-player');
 const firstLogin=await call('me',onboardingToken,{});
 assert.equal(firstLogin.firstAccount,true);
 assert.equal(firstLogin.account.onboardingDone,undefined);
 const saved=await call('onboarding',onboardingToken,{});
 assert.equal(saved.account.onboardingDone,true);
 assert.equal((await call('me',onboardingToken,{})).firstAccount,false);
});
test('Limit order cancellation restores available funds',async()=>{
 const placed=await call('open',first,{...order,type:'limit',px:49000});
 const cancelled=await call('cancel',first,{id:placed.account.ord[0].id});
 assert.equal(cancelled.account.ord.length,0);
 assert.equal(cancelled.account.bal,10000);
});
test('Normal leverage is capped at 100x and 1000x requires explicit challenge mode',async()=>{
  await call('open',second,{...order,lev:101},400);
  await call('open',second,{...order,lev:1000,challenge:false},400);
  const result=await call('open',second,{...order,lev:1000,challenge:true});
  assert.equal(result.account.pos[0].lev,1000);
});
test('Sealed trade, public leaderboard and signed anonymous proof',async()=>{
 const p=(await call('open',first,order)).account.pos[0];
 assert.ok(p.seal);
 quote=50100;
 const closed=await call('close',first,{id:p.id});
 const h=closed.account.hist[0];
 assert.equal(h.seal,p.seal);assert.equal(h.exit,quote);
 const made=await call('proof',first,{kind:'trade',hid:h.id});
 const {proof,verified}=await call('proof/'+made.id);
 assert.ok(verified);assert.equal(proof.who,'Anonymous trader');assert.equal(proof.seal,p.seal);
 const receipt=await call('receipt/'+made.id);
 assert.match(receipt.receiptHash,/^[a-f0-9]{64}$/);assert.equal(receipt.network,'ink-sepolia');
 assert.equal(receipt.signatureValid,true);assert.equal(receipt.included,false);assert.equal(receipt.anchorStatus,'pending');
 await call('open',first,order);
 const [row]=(await call('leaderboard')).rows;
 assert.equal(row.shadow,true);assert.notEqual(row.name,'Example');assert.equal(row.id,undefined);
 assert.deepEqual(row.pos,[]);assert.equal(row.seals.length,1);
});
test('admin metrics require the configured bearer token and aggregate existing storage',async()=>{
  delete process.env.ADMIN_TOKEN;
  const denied=await api(new Request('https://fixture.invalid/api/admin/metrics'));
  assert.equal(denied.status,503);
  process.env.ADMIN_TOKEN='local-test-admin-token';
  const wrong=await api(new Request('https://fixture.invalid/api/admin/metrics',{headers:{authorization:'Bearer wrong'}}));
  assert.equal(wrong.status,401);
  const response=await api(new Request('https://fixture.invalid/api/admin/metrics',{headers:{authorization:'Bearer local-test-admin-token'}}));
  const metrics=await response.json();assert.equal(response.status,200);assert.ok(metrics.totalUsers>=2);
  assert.ok(Array.isArray(metrics.tradesPerDay));assert.equal(metrics.mainnetAnchorTransactions,0);
  delete process.env.ADMIN_TOKEN;
});
test('Public stats are cached and expose aggregates without account details',async()=>{
 const response=await api(new Request('https://fixture.invalid/api/public/stats'));
 const stats=await response.json();
 assert.equal(response.status,200);assert.match(response.headers.get('cache-control'),/s-maxage=300/);
 for(const key of ['totalTraders','dailyActiveTraders','weeklyActiveTraders','totalTrades','receiptsAnchored','latestMainnetAnchors'])assert.ok(key in stats);
 assert.equal('rows' in stats,false);assert.equal('account' in stats,false);
 assert.ok(Array.isArray(stats.latestMainnetAnchors));assert.ok(Array.isArray(stats.latestAnchors));
});
test('Weekly and monthly leaderboards include recent closed paper trades without identifiers',async()=>{
 const player=await token('period-player');const p=(await call('open',player,order)).account.pos[0];await call('close',player,{id:p.id});
 for(const period of ['week','month']){const board=await call('leaderboard?period='+period,player);assert.equal(board.period,period);assert.ok(board.rows.some(r=>r.trades>=1));for(const row of board.rows){assert.equal('id' in row,false);assert.equal('pk' in row,false)}}
});
test('Weekly profit matches the Today board, opening fee included',async()=>{
 const player=await token('week-fee');const p=(await call('open',player,order)).account.pos[0];await call('close',player,{id:p.id});
 const day=(await call('leaderboard',player)).me,week=(await call('leaderboard?period=week',player)).me;
 assert.ok(day.pnl<0);if(week)assert.ok(Math.abs(day.pnl-week.pnl)<1e-9);
});
test('Only a trader can bury a liquidated trade, the stone is anonymous, and it can be dug up',async()=>{
 const t=await token('grave'),other=await token('grave-other');quote=50000;
 const q=(await call('open',t,order)).account.pos[0];
 const kept=(await call('close',t,{id:q.id})).account.hist[0];await call('bury',t,{id:kept.id},400);await call('open',t,{...order,lev:100});
 quote=49000;const h=(await call('me',t,{})).account.hist.find(x=>x.why==='liq');quote=50000;assert.ok(h);
 assert.equal((await call('graveyard')).count,0);await call('bury',other,{id:h.id},404);
 const r=await call('bury',t,{id:h.id}),g=r.account.hist.find(x=>x.id===h.id).grave;assert.match(g,/^[a-f0-9]{12}$/);await call('bury',t,{id:h.id},400);
 const yard=await call('graveyard');assert.equal(yard.count,1);const s=yard.stones[0];
 assert.deepEqual(Object.keys(s).sort(),['id','lev','life','line','lost','m','name','s','t']);assert.equal(s.name,r.alias);assert.equal(s.lost,100);assert.ok(s.line.length>3);
 assert.ok(!JSON.stringify(yard).includes(ids.get('grave')));
 await call('unbury',t,{id:h.id});assert.equal((await call('graveyard')).count,0);
 await call('bury',t,{id:h.id});assert.equal((await call('graveyard')).count,1);await call('account/delete',t,{});assert.equal((await call('graveyard')).count,0);
});
test('Closed history records a non-liquidated five percent price move',async()=>{
 const badgeToken=await token('badge-player');const p=(await call('open',badgeToken,order)).account.pos[0];quote=53000;
 await call('me',badgeToken,{});const closed=await call('close',badgeToken,{id:p.id});
 assert.equal(closed.account.hist[0].moved5,true);quote=50000;
});
test('Journal notes are optional, length limited and stored only with the account history',async()=>{
 const journalToken=await token('journal-player');const p=(await call('open',journalToken,order)).account.pos[0],h=(await call('close',journalToken,{id:p.id})).account.hist[0];
 const saved=await call('journal',journalToken,{id:h.id,note:'Waited for confirmation.'});assert.equal(saved.account.hist[0].note,'Waited for confirmation.');
 await call('journal',journalToken,{id:h.id,note:'x'.repeat(501)},400);
 const cleared=await call('journal',journalToken,{id:h.id,note:'   '});assert.equal(cleared.account.hist[0].note,undefined);
});
test('Dark Duel hides both players from spectators',async()=>{
 await call('me',second,{name:'Opponent'});
 const {duel}=await call('duel/create',first,{dark:true,dur:'1h'});
 await call('duel/'+duel.id+'/join',second,{});
 const view=(await call('duel/'+duel.id)).duel;
 assert.equal(view.status,'live');assert.equal(Object.keys(view.players).length,2);
 for(const player of Object.values(view.players)){assert.ok(player.hidden);assert.deepEqual(player.pos,[])}
});
test('Legacy leaderboard and cached scores do not carry into launch',async()=>{
 const {getStore}=await import('./memory.mjs');
 const old=await token('legacy-account');
 const id=ids.get('legacy-account');
 const accounts=getStore('accounts');
 const a=(await call('me',old,{})).account;
 delete a.launchScores;
 Object.assign(a,{trades:8,realized:420,wins:6,bal:10420});
 await accounts.setJSON(id,a);
 await getStore('lb-'+a.day).setJSON(id,{id,pnl:420,trades:8});
 await getStore('board').setJSON('top-'+a.day,{t:Date.now(),rows:[{id,pnl:420}]});
 await getStore('board').delete('top-launch1-'+a.day);
 const current=await call('me',old);
 assert.equal(current.account.bal,10420);
 const lb=await call('leaderboard',old);
 assert.equal(lb.rows.some(x=>x.key===current.pk||x.id===id),false);
 const active=await call('open',old,order);
 await call('close',old,{id:active.account.pos[0].id});
 await getStore('board').delete('top-launch1-'+a.day);
 const row=(await call('leaderboard',old)).rows.find(x=>x.key===current.pk);
 assert.equal(row.trades,1);assert.ok(Math.abs(row.pnl)<1);
});
