import test from 'node:test';
import assert from 'node:assert/strict';
import {getStore} from './memory.mjs';
import {earlyRoute} from '../server/masks.mjs';
const O='https://inkliquid.test',store=name=>getStore({name}),A=n=>'0x'+String(n).padStart(40,'a');
const send=(wallet,{ip='1.1.1.1',origin=O,method='POST',now}={})=>earlyRoute(new Request(O+'/api/masks/early',{method,headers:{origin,'cf-connecting-ip':ip},body:method==='POST'?JSON.stringify({wallet}):undefined}),store,now);
test('an address joins once, and nothing else is kept',async()=>{
 const w='0x70997970C51812dc3A010C7d01b50e0d17dc79C8';assert.equal((await send(w)).status,200);assert.equal((await (await send(' '+w.toLowerCase()+' ')).json()).already,true);
 const all=await store('mask-early').all();assert.deepEqual([...all.keys()],[w.toLowerCase()]);assert.deepEqual(Object.keys([...all.values()][0]),['at']);
});
test('typos, secret keys, other sites and other methods are refused',async()=>{
 for(const v of ['','hello','0x123',A(1)+'1','0x'+'0'.repeat(40),'0x70997970c51812dc3A010C7d01b50e0d17dc79C8',null,{a:1}])assert.equal((await send(v,{ip:'2.2.2.2'})).status,400,String(v));
 for(const v of ['0x'+'ab'.repeat(32),'ab'.repeat(32),'one two three four five six seven eight nine ten eleven twelve'])assert.match((await (await send(v,{ip:'2.2.2.2'})).json()).error,/Never share it/);
 assert.equal((await send(A(1),{origin:'https://evil.test'})).status,403);assert.equal((await send(A(1),{method:'GET'})).status,405);
 assert.equal((await store('mask-early').all()).size,1);
});
test('one visitor can add five addresses an hour',async()=>{
 const now=Date.UTC(2027,0,1),got=[];for(let i=1;i<=6;i++)got.push((await send(A(i),{ip:'3.3.3.3',now})).status);assert.deepEqual(got,[200,200,200,200,200,429]);
});
