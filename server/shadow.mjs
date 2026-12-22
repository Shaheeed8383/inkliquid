import {generateRegistrationOptions,verifyRegistrationResponse,generateAuthenticationOptions,verifyAuthenticationResponse} from '@simplewebauthn/server';
import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
const random=()=>randomBytes(32).toString('base64url');
const hash=s=>createHash('sha256').update(s).digest('hex');
const out=(v,status=200)=>Response.json(v,{status,headers:{'cache-control':'no-store'}});
const fail=()=>{throw Error('Unable to verify access. Please try again.')};
export async function shadowRoute(req,store){
 try{
 const url=new URL(req.url),origin=url.origin,rpID=url.hostname;
 if(req.method!=='POST'||req.headers.get('origin')!==origin||!(url.protocol==='https:'||(url.protocol==='http:'&&rpID==='localhost'))||rpID==='127.0.0.1')return out({error:'Invalid request'},403);
 const b=await req.json(),action=url.pathname.split('/').pop();
 const db=store('shadow'),ch=store('shadow-challenges'),sessions=store('shadow-sessions');
 // Limit challenge creation and recovery attempts per network address.
 const ip=req.headers.get('cf-connecting-ip')||'local',bucket=hash(ip+'|'+Math.floor(Date.now()/60000));
 const rate=store('shadow-rate');
 let allowed=false;
 for(let i=0;i<8;i++){
  const old=await rate.getWithMetadata(bucket,{type:'json'}),n=old?.data?.n||0;
  if(n>=40)return out({error:'Too many attempts. Try again in a minute.'},429);
  const r=await rate.setJSON(bucket,{n:n+1},{...(old?{onlyIfMatch:old.etag}:{onlyIfNew:true})});
  if(r.modified){allowed=true;break}
 }
 if(!allowed)return out({error:'Please retry'},429);
 const issue=async id=>{
  const account=await db.get(id,{type:'json'});if(!account)fail();
  const token=random();await sessions.setJSON(hash(token),{id:'s:'+id,version:account.version||0,exp:Date.now()+86400000*7});
  return {token,id:'s:'+id}
 };
 const saveChallenge=async data=>{
  const ticket=random();await ch.setJSON(hash(ticket),{...data,exp:Date.now()+300000});return ticket
 };
 const consume=async ticket=>{
  if(typeof ticket!=='string'||ticket.length>100)fail();
  const key=hash(ticket),row=await ch.getWithMetadata(key,{type:'json'});
  if(!row||row.data.exp<Date.now())fail();
  const used=await ch.setJSON(key,{exp:0},{onlyIfMatch:row.etag});if(!used.modified)fail();
  return row.data
 };
 if(action==='logout'){
  const token=(req.headers.get('authorization')||'').replace(/^Bearer sl_/i,'');
  if(/^[A-Za-z0-9_-]{43}$/.test(token))await sessions.delete(hash(token));
  return out({ok:true})
 }
 if(action==='instant'){
  const id=random(),accessKey=random(),recovery=random();
  const name='Shadow '+random().slice(0,6).replace(/[-_]/g,'X').toUpperCase();
  const record={name,accessKey:hash(accessKey),recovery:hash(recovery)};
  if(!(await db.setJSON(id,record,{onlyIfNew:true})).modified)fail();
  await store('shadow-key-index').setJSON(hash(accessKey),{id},{onlyIfNew:true});
  await store('shadow-recovery').setJSON(hash(recovery),{id},{onlyIfNew:true});
  return out({...await issue(id),name,shadowId:id,accessKey,recovery})
 }
 if(action==='register-options'){  
  const name=String(b.name||'').trim();if(!/^[A-Za-z0-9 _-]{3,20}$/.test(name))return out({error:'Use 3–20 letters, numbers, spaces, _ or -'},400);
  const id=random(),options=await generateRegistrationOptions({rpName:'Ink Liquid',rpID,userName:name,userID:Buffer.from(id),attestationType:'none',authenticatorSelection:{residentKey:'required',userVerification:'required'},supportedAlgorithmIDs:[-7,-257]});
  return out({options,ticket:await saveChallenge({kind:'register',id,name,challenge:options.challenge})})
 }
 if(action==='register'){
  const c=await consume(b.ticket);if(c.kind!=='register')fail();
  const v=await verifyRegistrationResponse({response:b.response,expectedChallenge:c.challenge,expectedOrigin:origin,expectedRPID:rpID,requireUserVerification:true});
  if(!v.verified)fail();
  const cred=v.registrationInfo.credential,recovery=random(),accessKey=random();
  const record={name:c.name,credential:{...cred,publicKey:Buffer.from(cred.publicKey).toString('base64url')},recovery:hash(recovery),accessKey:hash(accessKey)};
  if(!(await db.setJSON(c.id,record,{onlyIfNew:true})).modified)fail();
  await store('shadow-key-index').setJSON(hash(accessKey),{id:c.id},{onlyIfNew:true});
  await store('shadow-recovery').setJSON(hash(recovery),{id:c.id},{onlyIfNew:true});
  return out({...await issue(c.id),name:c.name,recovery,accessKey,shadowId:c.id})
 }
 if(action==='login-options'){
  const options=await generateAuthenticationOptions({rpID,userVerification:'required'});
  return out({options,ticket:await saveChallenge({kind:'login',challenge:options.challenge})})
 }
 if(action==='login'){
  const c=await consume(b.ticket);if(c.kind!=='login')fail();
  const id=b.response?.response?.userHandle?Buffer.from(b.response.response.userHandle,'base64url').toString():null;
  if(!id||!/^[A-Za-z0-9_-]{43}$/.test(id))fail();
  const row=await db.getWithMetadata(id,{type:'json'});if(!row)fail();
  const cred=row.data.credential;if(!cred||cred.id!==b.response.id)fail();
  const v=await verifyAuthenticationResponse({response:b.response,expectedChallenge:c.challenge,expectedOrigin:origin,expectedRPID:rpID,credential:{...cred,publicKey:Buffer.from(cred.publicKey,'base64url')},requireUserVerification:true});
  if(!v.verified)fail();
  if(!(await db.setJSON(id,{...row.data,credential:{...cred,counter:v.authenticationInfo.newCounter}},{onlyIfMatch:row.etag})).modified)fail();
  return out({...await issue(id),name:row.data.name})
 }
 if(action==='key-login'){
  if(typeof b.key!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(b.key))fail();
  const fingerprint=hash(b.key),index=store('shadow-key-index');
  let id=typeof b.id==='string'&&/^[A-Za-z0-9_-]{43}$/.test(b.id)?b.id:(await index.get(fingerprint,{type:'json'}))?.id;
  if(!id&&db.findShadowAccessKey)id=await db.findShadowAccessKey(fingerprint);
  if(!id)fail();
  const row=await db.get(id,{type:'json'});
  const actual=Buffer.from(hash(b.key),'hex'),expected=Buffer.from(row?.accessKey||'0'.repeat(64),'hex');
  if(actual.length!==expected.length||!timingSafeEqual(actual,expected)||!row)fail();
  await index.setJSON(fingerprint,{id},{onlyIfNew:true});
  return out({...await issue(id),name:row.name})
 }
 if(action==='recover'){
  if(typeof b.code!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(b.code))fail();
  const key=hash(b.code),idx=await store('shadow-recovery').getWithMetadata(key,{type:'json'});if(!idx)fail();
  const row=await db.getWithMetadata(idx.data.id,{type:'json'});if(!row||row.data.recovery!==key)fail();
  const recovery=random(),accessKey=random();
  if(!(await db.setJSON(idx.data.id,{...row.data,version:(row.data.version||0)+1,accessKey:hash(accessKey),recovery:hash(recovery)},{onlyIfMatch:row.etag})).modified)fail();
  if(row.data.accessKey)await store('shadow-key-index').delete(row.data.accessKey);
  await store('shadow-key-index').setJSON(hash(accessKey),{id:idx.data.id},{onlyIfNew:true});
  await store('shadow-recovery').delete(key);
  await store('shadow-recovery').setJSON(hash(recovery),{id:idx.data.id},{onlyIfNew:true});
  return out({...await issue(idx.data.id),name:row.data.name,recovery,accessKey,shadowId:idx.data.id})
 }
 return out({error:'Not found'},404)
 }catch{return out({error:'Unable to verify access. Please try again.'},400)}
}


