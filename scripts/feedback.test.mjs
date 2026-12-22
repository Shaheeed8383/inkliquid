import test from 'node:test';
import assert from 'node:assert/strict';
import {getStore} from './memory.mjs';
import {feedbackRoute} from '../server/feedback.mjs';
const O='https://inkliquid.test',store=name=>getStore({name});
const send=(body,{ip='1.1.1.1',origin=O,method='POST',now}={})=>feedbackRoute(new Request(O+'/api/feedback',{method,headers:{origin,'cf-connecting-ip':ip,'user-agent':'Test'},body:method==='POST'?(typeof body==='string'?body:JSON.stringify(body)):undefined}),store,now);
const saved=async()=>{const all=[];for await(const p of store('feedback').list())for(const b of p.blobs)all.push(await store('feedback').get(b.key));return all};
test('a note is saved without the network address',async()=>{
 assert.equal((await send({kind:'idea',text:'Add more coins please',contact:'@me',screen:'390x844',secret:'x'})).status,200);
 const [n]=await saved();assert.deepEqual(Object.keys(n).sort(),['at','browser','contact','kind','screen','text']);
 assert.equal(n.text,'Add more coins please');assert.ok(!JSON.stringify(n).includes('1.1.1.1'));
});
test('bad notes and other sites are refused',async()=>{
 for(const [b,o,s] of [[{text:'hi'},{},400],['null',{},400],['{',{},400],[{text:'x'.repeat(1501)},{},400],['x'.repeat(9000),{},413],[{text:'hello there'},{origin:'https://evil.test'},403],[null,{method:'GET'},405]])assert.equal((await send(b,{ip:'2.2.2.2',...o})).status,s);
});
test('one visitor can send five notes an hour',async()=>{
 const now=Date.UTC(2027,0,1),got=[];for(let i=0;i<6;i++)got.push((await send({text:'note number '+i},{ip:'3.3.3.3',now})).status);
 assert.deepEqual(got,[200,200,200,200,200,429]);
 assert.equal((await send({text:'later note'},{ip:'3.3.3.3',now:now+3600000})).status,200);
});
