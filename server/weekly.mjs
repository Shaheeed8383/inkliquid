// Weekly prizes: people send in something they made, the owner picks the winners by hand. Entries are kept
// private (bucket "weekly"). Winners are added by the owner (bucket "weekly-winners") and shown on the page.
import {createHash,randomBytes} from 'node:crypto';
import {isAddress} from 'viem';
import {take} from './feedback.mjs';
const out=(v,status=200)=>Response.json(v,{status,headers:{'cache-control':'no-store'}});
const WEEK=7*864e5,FIRST_END=Date.UTC(2027,0,4),HOUR_MAX=4,DAY_MAX=400;
export const KINDS=['meme','line','art','help'];
/** Rounds end when Sunday ends (UTC). The first one is a few days longer. */
export function roundAt(now){const n=now<FIRST_END?1:Math.floor((now-FIRST_END)/WEEK)+2;return {n,ends:FIRST_END+(n-1)*WEEK}}
const clean=(v,max)=>String(v??'').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim().slice(0,max+1);
const link=v=>{const t=clean(v,300);if(!t)return '';try{const u=new URL(t);return u.protocol==='https:'&&u.hostname.includes('.')&&!u.username&&t.length<=300?u.href:null}catch{return null}};
export const looksSecret=w=>/^(0x)?[0-9a-f]{64}$/i.test(w)||w.split(/\s+/).length>5;
export async function weeklyRoute(req,store,now=Date.now()){
 const round=roundAt(now);
 if(req.method==='GET'){
  const all=[...(await store('weekly-winners').all()).values()].filter(w=>w?.round&&KINDS.includes(w.kind)).sort((a,b)=>b.round-a.round||KINDS.indexOf(a.kind)-KINDS.indexOf(b.kind)).slice(0,24);
  return out({round:round.n,ends:round.ends,winners:all.map(w=>({round:w.round,kind:w.kind,name:clean(w.name,24),line:clean(w.line,120),link:link(w.link)||''}))});
 }
 if(req.method!=='POST')return new Response(null,{status:405,headers:{allow:'GET, POST'}});
 if(req.headers.get('origin')!==new URL(req.url).origin)return out({error:'Invalid request'},403);
 const raw=await req.text();if(raw.length>3000)return out({error:'That’s too long.'},413);
 let b;try{b=JSON.parse(raw)}catch{return out({error:'Invalid request'},400)}
 if(!KINDS.includes(b?.kind))return out({error:'Choose what you’re sending.'},400);
 const name=clean(b.name,24),text=clean(b.text,300),url=link(b.link),w=String(b.wallet??'').trim();
 if([w,name,text].some(v=>/(^|\s)(0x)?[0-9a-f]{64}(\s|$)/i.test(v))||looksSecret(w))return out({error:'Stop. That looks like a secret key or recovery phrase. Never share it with anyone. We only need your public address, which starts with 0x.'},400);
 if(b.kind==='line'){if(text.length<4)return out({error:'Write your line first.'},400);if(text.length>90)return out({error:'Keep the line to 90 characters.'},400)}
 else if(url===null||(!url&&b.kind!=='help'))return out({error:'Add a full link to it, starting with https://'},400);
 if(b.kind==='help'&&text.length<10)return out({error:'Tell us in a sentence how you helped.'},400);
 if(text.length>300)return out({error:'Keep it to 300 characters.'},400);
 if(name.length<2||name.length>24)return out({error:'Add a name to show, 2 to 24 characters.'},400);
 if(!isAddress(w)||/^0x0{40}$/.test(w))return out({error:'That address doesn’t look right. It starts with 0x and has 42 characters.'},400);
 if(b.agree!==true)return out({error:'Tick the box to agree to the rules.'},400);
 const limits=store('weekly-limit'),who=createHash('sha256').update((req.headers.get('cf-connecting-ip')||'local')+'|'+Math.floor(now/3600000)).digest('hex');
 if(!await take(limits,who,HOUR_MAX))return out({error:'That’s enough entries for now. Try again in an hour.'},429);
 if(!await take(limits,new Date(now).toISOString().slice(0,10),DAY_MAX))return out({error:'We’ve had a lot of entries today. Please try again tomorrow.'},429);
 await store('weekly').setJSON(round.n+'.'+randomBytes(6).toString('hex'),{round:round.n,kind:b.kind,text,link:url||'',name,wallet:w.toLowerCase(),at:now},{onlyIfNew:true});
 return out({ok:true,round:round.n});
}
