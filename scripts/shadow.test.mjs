import test from 'node:test';
import assert from 'node:assert/strict';
import {shadowRoute} from '../server/shadow.mjs';
import {getStore} from './memory.mjs';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const store=name=>getStore({name});
const hash=x=>createHash('sha256').update(x).digest('hex');
async function call(action,body={},token){
 const r=await shadowRoute(new Request('http://localhost/api/shadow/'+action,{
  method:'POST',headers:{origin:'http://localhost','content-type':'application/json',...(token?{authorization:'Bearer sl_'+token}:{})},body:JSON.stringify(body)
 }),store);
 return {status:r.status,...await r.json()};
}
test('Shadow key login, recovery rotation and session revocation',async()=>{
 const a=await call('instant');assert.equal(a.status,200);
 const login=await call('key-login',{key:a.accessKey});assert.equal(login.id,a.id);
 const recovery=await call('recover',{code:a.recovery});assert.equal(recovery.id,a.id);
 assert.notEqual(recovery.accessKey,a.accessKey);assert.notEqual(recovery.recovery,a.recovery);
 assert.equal((await call('key-login',{key:a.accessKey})).status,400);
 assert.equal((await call('recover',{code:a.recovery})).status,400);
 assert.equal((await call('key-login',{key:recovery.accessKey})).id,a.id);
 const session=await store('shadow-sessions').get(hash(login.token));
 const account=await store('shadow').get(a.id.slice(2));
 assert.notEqual(session.version,account.version);
 await call('logout',{},recovery.token);
 assert.equal(await store('shadow-sessions').get(hash(recovery.token)),null);
});
test('The four special names show their own pictures on the home page only',()=>{
 const home=readFileSync('public/assets/home-shadow.js','utf8'),terminal=readFileSync('public/terminal.html','utf8');
 for(const n of ['arjun','mabel','campbell','regan']){assert.ok(home.includes(`${n.toUpperCase()}: ['/assets/mask-${n}.webp'`));assert.ok(readFileSync(`public/assets/mask-${n}.webp`).length>1000);assert.ok(!terminal.includes('mask-'+n))}
});
