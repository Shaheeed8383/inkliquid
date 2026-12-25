// Notes from the Feedback page. Kept in D1 (bucket "feedback") for the owner to read.
import {createHash,randomBytes} from 'node:crypto';
const out=(v,status=200)=>Response.json(v,{status,headers:{'cache-control':'no-store'}});
const HOUR_MAX=5,DAY_MAX=500;
export async function take(limits,key,max){
 for(let i=0;i<8;i++){
  const old=await limits.getWithMetadata(key,{type:'json'}),n=old?.data?.n||0;
  if(n>=max)return false;
  if((await limits.setJSON(key,{n:n+1},old?{onlyIfMatch:old.etag}:{onlyIfNew:true})).modified)return true;
 }
 return false;
}
const line=(v,max)=>String(v??'').replace(/[\u0000-\u001f\u007f]+/g,' ').trim().slice(0,max);
export async function feedbackRoute(req,store,now=Date.now()){
 if(req.method!=='POST')return new Response(null,{status:405,headers:{allow:'POST'}});
 if(req.headers.get('origin')!==new URL(req.url).origin)return out({error:'Invalid request'},403);
 const raw=await req.text();if(raw.length>8000)return out({error:'Please keep it under 1,500 characters.'},413);
 let b;try{b=JSON.parse(raw)}catch{return out({error:'Invalid request'},400)}
 if(!b||typeof b!=='object')return out({error:'Invalid request'},400);
 const text=String(b.text??'').replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g,' ').trim();
 if(text.length<5)return out({error:'Please write a few words first.'},400);
 if(text.length>1500)return out({error:'Please keep it under 1,500 characters.'},400);
 const day=new Date(now).toISOString().slice(0,10),limits=store('feedback-limit');
 const who=createHash('sha256').update((req.headers.get('cf-connecting-ip')||'local')+'|'+Math.floor(now/3600000)).digest('hex');
 if(!await take(limits,who,HOUR_MAX))return out({error:'Thanks, we have your notes. Please try again in an hour.'},429);
 if(!await take(limits,day,DAY_MAX))return out({error:'The inbox is full today. Please try again tomorrow.'},429);
 const kind=['problem','idea','account','other'].includes(b.kind)?b.kind:'other';
 const id=new Date(now).toISOString()+'-'+randomBytes(4).toString('hex');
 await store('feedback').setJSON(id,{at:id.slice(0,24),kind,text,contact:line(b.contact,120),screen:line(b.screen,20),browser:line(req.headers.get('user-agent'),200)},{onlyIfNew:true});
 return out({ok:true});
}
