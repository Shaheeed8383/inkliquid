// Mask owners. A trader proves they hold a mask by signing a message, which moves no money. Then their account can
// wear it, teach it lines and get its files. Off until the collection exists: set CONTRACT on launch day, and fill
// the "mask-set" bucket (token number -> {name,about,mood,img,files}) only after the reveal.
import {randomBytes} from 'node:crypto';
import {createPublicClient,http,isAddress} from 'viem';
export const CONTRACT='';            // the OpenSea collection contract on Ink, 0x…
const SUPPLY=777,RECHECK=6*36e5,NONCE_LIFE=6e5,KEYS=['win','loss','liq'];
const ABI=[{type:'function',name:'ownerOf',stateMutability:'view',inputs:[{type:'uint256'}],outputs:[{type:'address'}]}];
const chain={id:57073,name:'Ink',nativeCurrency:{name:'Ether',symbol:'ETH',decimals:18},rpcUrls:{default:{http:['https://rpc-gel.inkonchain.com']}},contracts:{multicall3:{address:'0xcA11bde05977b3631167028862bE2a173976CA11'}}};
let live=null;const client=()=>live||=createPublicClient({chain,transport:http(undefined,{timeout:8000})});
/** Everything that reads the chain, in one place, so tests can stand in for it. */
export const chainReader={
 on:()=>!!CONTRACT,
 verify:(address,message,signature)=>client().verifyMessage({address,message,signature}),
 async ownerOf(n){const r=await client().multicall({contracts:[{address:CONTRACT,abi:ABI,functionName:'ownerOf',args:[BigInt(n)]}]});return r[0].status==='success'?r[0].result.toLowerCase():null},
 async held(wallet){const r=await client().multicall({batchSize:4096,contracts:Array.from({length:SUPPLY},(_,i)=>({address:CONTRACT,abi:ABI,functionName:'ownerOf',args:[BigInt(i+1)]}))});if(r.every(x=>x.status!=='success'))throw Error('Ink did not answer');return r.flatMap((x,i)=>x.status==='success'&&x.result.toLowerCase()===wallet?[i+1]:[])}
};
export const ownMessage=(w,n)=>`Ink Liquid: prove you own a mask.\n\nThis only links your wallet to your Ink Liquid account. It moves no money and gives no permission to spend.\n\nWallet: ${w}\nCode: ${n}`;
const clean=(v,max)=>String(v??'').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim().slice(0,max);
const tokenNo=v=>Number.isInteger(+v)&&+v>=1&&+v<=SUPPLY?+v:null;
const setOf=async(store,n)=>{const m=await store('mask-set').get(String(n));return m?.name&&m?.img?m:null};
const face=(n,m,at)=>({n,name:m.name,img:m.img,mood:m.mood,at});
/** Take the mask off if it was sold. When Ink can't be reached, it stays on for up to two days. */
export async function checkWorn(a,store,now=Date.now()){
 if(!a.wear||now-a.wear.at<RECHECK)return false;
 try{if(!chainReader.on()||!a.wallet||await chainReader.ownerOf(a.wear.n)!==a.wallet){delete a.wear;return true}a.wear.at=now;return true}catch{if(now-a.wear.at>2*864e5){delete a.wear;return true}return false}
}
/** What everyone can see about one mask, once the art is out. */
export async function tokenPage(store,v){
 const n=tokenNo(v),m=n&&await setOf(store,n);if(!m)return null;const own=await store('mask-own').get(String(n));
 return {n,name:m.name,about:m.about||'',mood:m.mood,img:m.img,owner:own?.ok&&own.name||null,lines:own?.ok?KEYS.map(k=>own[k]).filter(Boolean):[]};
}
export async function ownRoute(act,id,body,{store,Err,edit}){
 const accts=store('accounts'),now=Date.now(),a=await accts.get(id,{type:'json'});if(!a)throw new Err(404,'Open the terminal once first, then come back.');
 const mine=async()=>{if(!a.wallet||(await store('mask-wallet').get(a.wallet))?.id!==id)throw new Err(403,'Connect your wallet first.');return a.wallet};
 const holds=async n=>{const w=await mine();let who;try{who=await chainReader.ownerOf(n)}catch{throw new Err(503,'The Ink network isn’t answering. Try again in a minute.')}if(who!==w)throw new Err(403,'That mask isn’t in your wallet.')};
 if(!chainReader.on())return {open:false};
 if(act===''){
  const linked=a.wallet&&(await store('mask-wallet').get(a.wallet))?.id===id;let masks=[];
  if(linked){let held;try{held=await chainReader.held(a.wallet)}catch{throw new Err(503,'The Ink network isn’t answering. Try again in a minute.')}
   masks=(await Promise.all(held.map(async n=>{const m=await setOf(store,n),own=await store('mask-own').get(String(n)),me=own?.w===a.wallet?own:null;return m?{n,name:m.name,about:m.about||'',mood:m.mood,img:m.img,files:m.files||{},say:me?{win:me.win,loss:me.loss,liq:me.liq,name:me.name,ok:!!me.ok}:null}:{n,sealed:true}})))}
  return {open:true,wallet:linked?a.wallet:null,masks,wear:a.wear?.n||null};
 }
 if(act==='start'){
  const w=String(body.wallet||'').trim().toLowerCase();if(!isAddress(w))throw new Err(400,'That wallet address doesn’t look right.');
  const code=randomBytes(12).toString('hex');await store('mask-nonce').setJSON(id,{w,code,t:now});return {message:ownMessage(w,code)};
 }
 if(act==='prove'){
  const q=await store('mask-nonce').get(id);if(!q||now-q.t>NONCE_LIFE)throw new Err(400,'That took too long. Please try again.');
  await store('mask-nonce').delete(id);const sig=String(body.signature||'');let ok=false;if(/^0x[0-9a-f]{130,4000}$/i.test(sig))try{ok=await chainReader.verify(q.w,ownMessage(q.w,q.code),sig)}catch{throw new Err(503,'The Ink network isn’t answering. Try again in a minute.')}
  if(!ok)throw new Err(403,'That signature doesn’t match the wallet.');
  await store('mask-wallet').setJSON(q.w,{id,t:now});await edit(id,x=>{if(x.wallet!==q.w)delete x.wear;x.wallet=q.w});return {ok:true};
 }
 if(act==='wear'){
  if(body.n===null){await edit(id,x=>{delete x.wear});return {ok:true}}
  const n=tokenNo(body.n);if(!n)throw new Err(400,'Choose one of your masks.');await holds(n);const m=await setOf(store,n);if(!m)throw new Err(400,'The art isn’t out yet.');
  const own=await store('mask-own').get(String(n)),say=own?.w===a.wallet?Object.fromEntries(KEYS.map(k=>[k,own[k]||''])):null;
  await edit(id,x=>{x.wear={...face(n,m,now),say}});return {ok:true};
 }
 if(act==='teach'){
  const n=tokenNo(body.n);if(!n)throw new Err(400,'Choose one of your masks.');await holds(n);if(!await setOf(store,n))throw new Err(400,'The art isn’t out yet.');
  const say={};for(const k of KEYS){const t=clean(body[k],91);if(t.length>90)throw new Err(400,'Keep each line to 90 characters.');say[k]=t}
  const name=clean(body.name,25);if(name&&(name.length<2||name.length>24))throw new Err(400,'The owner name needs 2 to 24 characters.');
  await store('mask-own').setJSON(String(n),{n,w:a.wallet,...say,name,ok:false,t:now});await edit(id,x=>{if(x.wear?.n===n)x.wear.say=say});return {ok:true};
 }
 if(act==='unlink'){if(a.wallet&&(await store('mask-wallet').get(a.wallet))?.id===id)await store('mask-wallet').delete(a.wallet);await edit(id,x=>{delete x.wallet;delete x.wear});return {ok:true}}
 throw new Err(404,'Not found');
}
/** Remove everything that ties an account to a wallet. */
export async function forgetOwner(store,id,a){
 await store('mask-nonce').delete(id);if(!a?.wallet)return;if((await store('mask-wallet').get(a.wallet))?.id===id)await store('mask-wallet').delete(a.wallet);
 for(const [k,v] of await store('mask-own').all())if(v?.w===a.wallet)await store('mask-own').delete(k);
}
