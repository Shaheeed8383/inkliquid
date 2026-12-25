// Early access for the 777 masks. Keeps only the wallet address and when it was added (bucket "mask-early").
import {createHash} from 'node:crypto';
import {isAddress} from 'viem';
import {take} from './feedback.mjs';
const out=(v,status=200)=>Response.json(v,{status,headers:{'cache-control':'no-store'}});
const HOUR_MAX=5,DAY_MAX=1000;
export async function earlyRoute(req,store,now=Date.now()){
 if(req.method!=='POST')return new Response(null,{status:405,headers:{allow:'POST'}});
 if(req.headers.get('origin')!==new URL(req.url).origin)return out({error:'Invalid request'},403);
 const raw=await req.text();if(raw.length>500)return out({error:'Invalid request'},413);
 let b;try{b=JSON.parse(raw)}catch{return out({error:'Invalid request'},400)}
 const w=String(b?.wallet??'').trim();
 if(/^(0x)?[0-9a-f]{64}$/i.test(w)||w.split(/\s+/).length>5)return out({error:'Stop. That looks like a secret key or recovery phrase. Never share it with anyone. We only need your public address, which starts with 0x.'},400);
 // A mixed-case address carries its own spelling check, so a typo is caught here.
 if(!isAddress(w)||/^0x0{40}$/.test(w))return out({error:'That address doesn’t look right. It starts with 0x and has 42 characters.'},400);
 const list=store('mask-early'),key=w.toLowerCase();
 if(await list.get(key))return out({ok:true,already:true});
 const limits=store('mask-early-limit'),who=createHash('sha256').update((req.headers.get('cf-connecting-ip')||'local')+'|'+Math.floor(now/3600000)).digest('hex');
 if(!await take(limits,who,HOUR_MAX))return out({error:'That’s enough addresses for now. Try again in an hour.'},429);
 if(!await take(limits,new Date(now).toISOString().slice(0,10),DAY_MAX))return out({error:'The list is very busy today. Please try again tomorrow.'},429);
 await list.setJSON(key,{at:now},{onlyIfNew:true});
 return out({ok:true});
}
