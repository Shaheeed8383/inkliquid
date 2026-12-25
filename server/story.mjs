// It remembers: the public story of each mask. A trader joins a mask's story by choice, and only paper
// trades opened after that and already closed are added. The page never says which codenames are the same
// trader. Each trader's part is kept in one record, so it can be removed on its own.
import {randomBytes} from 'node:crypto';
import {epitaph} from './graves.mjs';
export const STORY_MASKS=['wicked-drifter','broken-oracle','quiet-marlin','spectral-drifter','wicked-mantis','broken-whale','sunken-badger','sleepless-raven','burning-ghost','patient-fox','distant-prophet','sleepless-hornet','feral-oracle','distant-heron','restless-shark','velvet-shark'];
const KEEP=5,SHOWN=14;
const cache=new Map();export const forgetStories=()=>cache.clear();
/** Pick a mask, or join its story. Returns the records to write. */
export function pickMask(a,id,story,name,now=Date.now()){
 a.mask={id,story:!!story,since:a.mask?.story&&story&&a.mask.id===id?a.mask.since:now};
 if(!story)return;
 const mem=a.maskMem||={};
 if(!mem[id])mem[id]={k:id+'.'+randomBytes(9).toString('hex'),m:id,first:now,n:0,wins:0,wiped:0,best:null,quick:null,log:[{e:'join',name,t:now}]};
}
/** Add newly closed trades. Runs before the account is saved, so a trade is counted once. */
export function remember(a,seen,nameAt){
 if(!a.mask?.story||(/^n\d/.test(a.mask.id)&&a.mask.id!=='n'+a.wear?.n))return false;const x=a.maskMem?.[a.mask.id];if(!x)return false;let any=false;
 for(const h of [...a.hist].reverse()){
  if(seen.has(h.id)||h.part||!(h.t0>=a.mask.since))continue;
  const roe=h.col>0?h.pnl/h.col*100:0,row={name:nameAt(h.t),m:h.m,s:h.s,lev:h.lev,roe:+roe.toFixed(1),life:Math.max(0,h.t-h.t0),t:h.t};
  x.n++;if(h.pnl>0)x.wins++;if(roe>0&&(!x.best||roe>x.best.roe))x.best=row;
  if(h.why==='liq'){x.wiped++;if(!x.quick||row.life<x.quick.life)x.quick=row;row.line=epitaph(h,randomBytes(3).readUIntBE(0,3))}
  x.log=[{e:h.why==='liq'?'liq':h.pnl>0?'win':'loss',...row},...x.log].slice(0,KEEP);any=true;
 }
 return any;
}
export const storyPart=a=>a.maskMem?.[a.mask?.id]||null;
export const storyKeys=a=>Object.values(a?.maskMem||{}).map(x=>x.k);
export async function maskStory(store,id,now=Date.now()){
 const old=cache.get(id);if(old&&now-old.at<15000)return old.data;
 const parts=[...(await store('mask-story').all()).values()].filter(x=>x?.m===id);
 const sum=k=>parts.reduce((n,x)=>n+(+x[k]||0),0),top=(k,better)=>parts.map(x=>x[k]).filter(Boolean).reduce((a,b)=>!a||better(b,a)?b:a,null);
 const log=parts.flatMap(x=>x.log||[]).sort((a,b)=>b.t-a.t);
 const data={id,traders:parts.length,trades:sum('n'),wins:sum('wins'),wiped:sum('wiped'),since:parts.reduce((t,x)=>Math.min(t,x.first),Infinity),best:top('best',(b,a)=>b.roe>a.roe),quick:top('quick',(b,a)=>b.life<a.life),last:log.find(x=>x.e==='liq')||null,log:log.slice(0,SHOWN)};
 if(!parts.length)data.since=null;cache.set(id,{at:now,data});return data;
}
