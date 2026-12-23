import test from 'node:test';import assert from 'node:assert/strict';import {gate} from '../cloudflare/gate.mjs';
const OPEN_AT='2030-01-01T12:30:00Z',env={GATE_CODE:'example-code',OPEN_AT},before=Date.parse(OPEN_AT)-36e5,after=Date.parse(OPEN_AT),U='https://inkliquid.xyz';
const enter=(code,to='/')=>new Request(U+'/api/gate',{method:'POST',body:new URLSearchParams({code,to})});
test('Pages and account services stay shut before opening, and artwork still loads',async()=>{
 for(const p of['/','/terminal','/terminal.html','/about','/receipt/abcdefabcdef','/nothing']){const r=await gate(new Request(U+p),env,before),b=await r.text();assert.equal(r.status,200);assert.match(b,/6 PM IST/);assert.match(b,/12:30 UTC/);assert.match(b,/x\.com\/INKliquidxyz/);assert.match(r.headers.get('cache-control'),/no-store/);assert.doesNotMatch(b,/example-code/)}
 assert.equal((await gate(new Request(U+'/api/leaderboard'),env,before)).status,423);
 assert.equal(await gate(new Request(U+'/og-ink.jpg'),env,before),null);
});
test('The right password lets a visitor in and a wrong one does not',async()=>{
 const no=await gate(enter('nope'),env,before);assert.equal(no.headers.get('location'),'/?wrong=1');assert.equal(no.headers.get('set-cookie'),null);
 const ok=await gate(enter(' example-code ','/terminal?open=login'),env,before);assert.equal(ok.headers.get('location'),'/terminal?open=login');
 const cookie=ok.headers.get('set-cookie').split(';')[0];assert.equal(await gate(new Request(U+'/terminal',{headers:{cookie}}),env,before),null);assert.equal(await gate(new Request(U+'/api/leaderboard',{headers:{cookie}}),env,before),null);
 assert.match(await(await gate(new Request(U+'/',{headers:{cookie:'ink_gate=x'}}),env,before)).text(),/opens/);
 for(const bad of['//evil.example','https://evil.example','/\\evil.example'])assert.equal((await gate(enter('example-code',bad),env,before)).headers.get('location'),'/');
});
test('It opens by itself at the set time, and is off when no password is set',async()=>{
 assert.equal(await gate(new Request(U+'/'),env,after),null);assert.equal(await gate(new Request(U+'/api/leaderboard'),env,after),null);
 assert.equal(await gate(new Request(U+'/'),{OPEN_AT},before),null);assert.equal(await gate(new Request(U+'/'),{GATE_CODE:'x'},before),null);
});
