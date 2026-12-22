/* ---------- terminal effects: personal masks, price light, danger mode, holographic card ----------
   Inserted into terminal.js by scripts/build-terminal.mjs. Decoration only: nothing here changes
   prices, orders or results. */

// Personal masks. The only input is the name already shown on screen. With Shadow on that is the
// daily codename, so the mask changes with it every day and cannot link one day to the next.
const MASK_TONES=[['#cdbdf2','#7d57c8'],['#9fe8ff','#2f7fb8'],['#7fd8b0','#1f8a66'],['#ffb38a','#c2502e'],['#ff9ccb','#b03a86'],['#ffe08a','#b98219'],['#a8b8ff','#4457d6'],['#ff8f8f','#b32f45'],['#c7f58a','#5d9a24'],['#e6e1ee','#7b7488'],['#8ff0e0','#1b8f8c'],['#e3a6ff','#8a35c4']];
const MASK_HOODS=['M50 4C30 6 17 26 13 52C10 71 14 86 22 97L50 97Z','M50 3L27 17L12 46L16 78L27 97L50 97Z','M50 2C44 10 24 15 16 38C9 60 13 82 25 97L50 97Z','M50 9C26 9 12 27 12 54C12 74 17 88 25 97L50 97Z','M50 2L43 13L33 7L28 20C16 32 11 47 12 60C13 77 18 88 26 97L50 97Z'];
const MASK_FACES=['M50 24C38 25 29 32 27 45C26 61 37 77 50 87Z','M50 23L31 30L27 50L34 69L50 86Z','M50 25C36 25 28 35 28 50C28 66 38 80 50 84Z','M50 22L35 28L26 43L33 61L43 71L46 86L50 88Z'];
const MASK_EYES=[
 'M30 43C36 46 42 50 44 57','M31 49L45 54L43 57L33 54Z','M31 52C34 46 42 46 45 53','M31 46L45 52M33 53L44 57',
 'M34 45L42 53L34 56Z','M38 44L38 58','M29 48L47 48L46 54L32 54Z','M31 55C35 57 41 57 45 51'];
const MASK_FILLED=new Set([1,4,6]);
const MASK_MARKS=['','M34 62L42 74','M50 28L45 35L50 42','M33 60L38 60L41 66M36 66L42 73','M38 62L38 72M42 64L42 77','M45 62L50 67M45 69L50 74','M32 36C38 32 44 32 50 35','M50 27L50 45M44 66L50 66','M36 63a1.4 1.4 0 1 0 .1 0M40 69a1.4 1.4 0 1 0 .1 0M44.5 75a1.4 1.4 0 1 0 .1 0'];
const MASK_PLATES=[['#2b2736','#09080d'],['#4a4458','#14121b'],['#dcd6e6','#8d8699'],['#3a2a5c','#0e0a18']];
function maskHash(name){
 let a=0xdeadbeef,b=0x41c6ce57;
 for(const ch of String(name)){const c=ch.codePointAt(0);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}
 a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);
 let s=(a^b)>>>0;
 return n=>{s=s+0x6d2b79f5>>>0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)%n}
}
let maskUid=0;
// Rank adds metal, horns, flames and a crown around the same face. See mask-rank.js.
const MASK_METAL=[null,['#ffffff','#aab1c4','#f4f5fa','#6f768a'],['#fff6d2','#e6b13f','#ffefae','#96600f']];
function maskTrim(rank,hood,id,light,deep){
 if(!rank)return ['',''];
 const m=`url(#${id}m)`,both=s=>`<g>${s}</g><g transform="translate(100 0) scale(-1 1)">${s}</g>`;
 let back='',front=`<path d="${hood.slice(0,-1)}" fill="none" stroke="${m}" stroke-width="${rank>1?3.2:2.6}" stroke-linejoin="round"/><path d="M31 37C37 32 44 31 50 33" fill="none" stroke="${m}" stroke-width="2" stroke-linecap="round"/>`;
 if(rank>1)front+=`<path d="M23 73L31 84M20 62L27 72" fill="none" stroke="${m}" stroke-width="2.2" stroke-linecap="round"/>`;
 if(rank>3)back+=`<path class="mkFlame" d="M50 -24C45 -13 39 -12 37 -22C32 -9 25 -7 19 -13C21 1 9 6 5 -1C6 14 0 24 -7 22C1 36 0 50 -8 58C4 60 6 76 2 90L50 97Z" fill="${deep}" fill-opacity=".62"/><path class="mkFlame b" d="M50 -13C46 -5 41 -4 38 -12C34 -1 28 1 23 -4C23 9 14 14 10 9C11 23 7 32 2 32C8 44 7 56 1 65C10 67 11 80 9 92L50 97Z" fill="${light}" fill-opacity=".42"/>`;
 if(rank>2)back+=`<path d="M26 33C10 27 0 11 4 -13C8 3 17 11 35 15Z" fill="url(#${id}n)" stroke="${m}" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 5L14 2M13 14L20 9" stroke="${m}" stroke-width="1.5" stroke-linecap="round"/>`;
 if(rank>4)front+=`<path d="M50 11C42 11 35 12.5 30 15L25 -6L36 3L42 -13L50 -1Z" fill="${m}" stroke="#3d2606" stroke-width=".9" stroke-linejoin="round"/><circle cx="25" cy="-7" r="2.6" fill="${light}"/><circle cx="42" cy="-14.5" r="3" fill="${light}"/>`;
 back=both(back);front=both(front);
 if(rank>1)front+=`<path d="M50 14L55 21L50 30L45 21Z" fill="${light}" stroke="${m}" stroke-width="1.6" stroke-linejoin="round"/><path d="M50 14L52 21L50 30L45 21Z" fill="#fff" fill-opacity=".45"/>`;
 return [back,front];
}
function maskSvg(name,size=22,rank=0){
 const r=maskHash(name),[light,deep]=MASK_TONES[r(MASK_TONES.length)],[p0,p1]=MASK_PLATES[r(MASK_PLATES.length)],hood=MASK_HOODS[r(MASK_HOODS.length)],face=MASK_FACES[r(MASK_FACES.length)],eye=r(MASK_EYES.length),mark=MASK_MARKS[r(MASK_MARKS.length)],id='mk'+(++maskUid);
 const pale=p0==='#dcd6e6',ink=pale?deep:light;
 const half=`<path d="${hood}" fill="url(#${id}h)"/><path d="${hood.slice(0,-1)}" fill="none" stroke="${light}" stroke-opacity=".5" stroke-width="1.3"/><path d="${face}" fill="#050408" transform="translate(-3.5 -3.4) scale(1.07)"/><path d="${face}" fill="url(#${id}f)"/>${mark?`<path d="${mark}" fill="none" stroke="${ink}" stroke-opacity=".62" stroke-width="1.8" stroke-linecap="round"/>`:''}<path class="eye" d="${MASK_EYES[eye]}" fill="${MASK_FILLED.has(eye)?ink:'none'}" stroke="${ink}" stroke-width="${MASK_FILLED.has(eye)?1:3.4}" stroke-linecap="round" stroke-linejoin="round"/>`;
 const [back,front]=maskTrim(rank,hood,id,light,deep),metal=MASK_METAL[Math.min(2,rank)],extra=metal?`<linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1">${metal.map((c,i)=>`<stop offset="${[0,.38,.6,1][i]}" stop-color="${c}"/>`).join('')}</linearGradient><linearGradient id="${id}n" x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="${light}"/><stop offset=".3" stop-color="#5b4a2c"/><stop offset="1" stop-color="#120d18"/></linearGradient>`:'';
 return `<svg class="maskId${rank?' ranked':''}" xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${rank>2?'-15 -27 130 130':'0 0 100 100'}" aria-hidden="true"><defs>${extra}<linearGradient id="${id}h" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="${deep}"/><stop offset=".55" stop-color="#1a1524"/><stop offset="1" stop-color="#0a0810"/></linearGradient><linearGradient id="${id}f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p0}"/><stop offset="1" stop-color="${p1}"/></linearGradient></defs>${back}<g>${half}</g><g transform="translate(100 0) scale(-1 1)">${half}</g>${front}</svg>`;
}
// Repeated logos need their own gradient ids, or they turn blank when the first copy is hidden.
const ownIds=svg=>{const n='_'+(++maskUid);return svg.replace(/\bid="([^"]+)"/g,(_,id)=>`id="${id+n}"`).replace(/url\(#([^)]+)\)/g,(_,id)=>`url(#${id+n})`)};
const maskTone=name=>MASK_TONES[maskHash(name)(MASK_TONES.length)][0];
async function maskImage(name,size,rank=0){
 const i=new Image();i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(maskSvg(name,size,rank));
 try{await i.decode();return i}catch{return null}
}
async function drawCardMask(g,name,rank=0){
 const img=await maskImage(name,600,rank);if(!img)return;
 const tone=maskTone(name),x=932,y=322;
 const halo=g.createRadialGradient(x,y,20,x,y,250);halo.addColorStop(0,tone+'5c');halo.addColorStop(1,tone+'00');
 g.fillStyle=halo;g.fillRect(x-250,y-250,500,500);
 g.save();g.lineWidth=2;g.strokeStyle=tone+'66';g.beginPath();g.arc(x,y,196,0,7);g.stroke();
 g.setLineDash([2,11]);g.strokeStyle=tone+'aa';g.beginPath();g.arc(x,y,210,0,7);g.stroke();g.restore();
 g.drawImage(img,x-160,y-168,320,320);
}

const fxStill=()=>document.documentElement.matches('.still')||matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Light on the live price. The trail follows the real closes on the chart. */
const glow={cv:null,g:null,y:null,pulses:[],raf:0,last:0,avg:0,px:0,mkt:''};
function glowMount(){
 if(glow.cv||!chart)return;
 const cv=document.createElement('canvas');cv.id='priceGlow';cv.setAttribute('aria-hidden','true');$('chart').append(cv,$('dangerPill'));pullMount();glow.cv=cv;glow.g=cv.getContext('2d');
 chart.timeScale().subscribeVisibleLogicalRangeChange(()=>{glowWake();pullWake()});
 $('chart').addEventListener('pointermove',e=>{if(e.buttons){glowWake();pullWake()}},{passive:true});
 $('chart').addEventListener('wheel',()=>{glowWake();pullWake()},{passive:true});
 if('ResizeObserver' in window)new ResizeObserver(()=>{glowWake();pullWake()}).observe($('chart'));
}
function glowPrice(){
 const px=candles[candles.length-1]?.c;if(!(px>0))return;
 const key=cur+'|'+iv;
 if(glow.mkt!==key){glow.mkt=key;glow.px=px;glow.avg=0;glow.y=null;glow.pulses=[]}
 const move=Math.abs(px/glow.px-1);
 // A pulse marks a tick well above the recent average, so quiet markets stay quiet.
 if(move>0){if(glow.avg&&move>glow.avg*2.6&&!fxStill())glow.pulses.push({t:performance.now(),up:px>glow.px});if(glow.pulses.length>3)glow.pulses.shift();glow.avg=glow.avg?glow.avg*.94+move*.06:move;glow.px=px}
 glowWake();
}
function glowWake(){if(!glow.raf&&glow.cv&&!document.hidden)glow.raf=requestAnimationFrame(glowFrame)}
function glowFrame(now){
 glow.raf=0;const {cv,g}=glow;if(!cv)return;
 if(innerWidth<=760&&now-glow.last<30){glow.raf=requestAnimationFrame(glowFrame);return}// 30 pictures a second is plenty on a phone
 const ts=chart.timeScale(),host=$('chart'),w=ts.width(),h=host.clientHeight-ts.height(),r=Math.min(devicePixelRatio||1,2);
 if(w<40||h<40)return;
 if(cv.width!==Math.round(w*r)||cv.height!==Math.round(h*r)){cv.width=Math.round(w*r);cv.height=Math.round(h*r);cv.style.width=w+'px';cv.style.height=h+'px'}
 // Wipe every pixel first. At screen zooms like 125% the last column is only partly inside w, and light would pile up there.
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);g.setTransform(r,0,0,r,0,0);
 const n=candles.length;if(!n||loadedFor!==cur+'|'+iv)return;
 const end=candles[n-1],hx=ts.timeToCoordinate(T(end)),target=cs.priceToCoordinate(end.c);
 if(hx==null||target==null){glow.y=null;return}
 const dt=Math.min(.1,(now-glow.last)/1000);glow.last=now;
 const still=fxStill();
 if(glow.y==null||still||Math.abs(glow.y-target)>h*.5)glow.y=target;else glow.y+=(target-glow.y)*(1-Math.exp(-dt*11));
 const moving=Math.abs(glow.y-target)>.3,y=glow.y,rgb=end.c>=end.o?'127,216,176':'240,138,138';
 const pts=[];
 for(let i=Math.max(0,n-26);i<n-1;i++){const X=ts.timeToCoordinate(T(candles[i])),Y=cs.priceToCoordinate(candles[i].c);if(X!=null&&Y!=null)pts.push([X,Y])}
 pts.push([hx,y]);
 g.save();g.beginPath();g.rect(0,0,w,h);g.clip();g.globalCompositeOperation='lighter';g.lineJoin=g.lineCap='round';
 if(pts.length>1&&hx-pts[0][0]>4){
  const fade=a=>{const f=g.createLinearGradient(pts[0][0],0,hx,0);f.addColorStop(0,`rgba(${rgb},0)`);f.addColorStop(1,`rgba(${rgb},${a})`);return f};
  g.beginPath();pts.forEach(([X,Y],i)=>i?g.lineTo(X,Y):g.moveTo(X,Y));
  for(const [lw,a] of [[13,.07],[7,.12],[3,.26],[1.3,.8]]){g.lineWidth=lw;g.strokeStyle=fade(a);g.stroke()}
 }
 if(w-hx>2){
  const f=g.createLinearGradient(hx,0,w,0);f.addColorStop(0,`rgba(${rgb},.75)`);f.addColorStop(1,`rgba(${rgb},.12)`);
  g.fillStyle=f;g.fillRect(hx,y-.6,w-hx,1.2);
  const s=g.createLinearGradient(0,y-9,0,y+9);s.addColorStop(0,`rgba(${rgb},0)`);s.addColorStop(.5,`rgba(${rgb},.13)`);s.addColorStop(1,`rgba(${rgb},0)`);g.fillStyle=s;g.fillRect(hx,y-9,w-hx,18);
 }
 const dot=g.createRadialGradient(hx,y,0,hx,y,17);dot.addColorStop(0,'rgba(255,255,255,.95)');dot.addColorStop(.16,`rgba(${rgb},.85)`);dot.addColorStop(.42,`rgba(${rgb},.24)`);dot.addColorStop(1,`rgba(${rgb},0)`);
 g.fillStyle=dot;g.fillRect(hx-17,y-17,34,34);
 glow.pulses=glow.pulses.filter(p=>now-p.t<1100);
 for(const p of glow.pulses){const k=Math.max(0,(now-p.t)/1100),e=1-(1-k)**3;g.strokeStyle=`rgba(${p.up?'127,216,176':'240,138,138'},${.75*(1-k)})`;g.lineWidth=1.6*(1-k)+.4;g.beginPath();g.arc(hx,y,6+e*46,0,7);g.stroke()}
 g.restore();
 if(moving||glow.pulses.length)glowWake();
}

/* Danger mode: the edges redden as the closest open position nears liquidation. */
let dangerStep=-1;
function paintDanger(){
 const a=A(),box=$('danger');if(!box)return;
 let worst=null;
 for(const p of a?.pos||[]){
  const m=M[p.m];if(!m||!(m.px>0)||!(p.liq>0)||p.entry===p.liq)continue;
  const left=(m.px-p.liq)/(p.entry-p.liq);
  if(!worst||left<worst.left)worst={left,p,m,away:Math.abs(m.px/p.liq-1)*100};
 }
 // 1 at entry, 0 at liquidation. Nothing shows until half of the room is gone.
 const level=worst?Math.min(1,Math.max(0,(.5-worst.left)/.5)):0;
 sfx?.tension(level);box.style.setProperty('--danger',level.toFixed(3));
 box.classList.toggle('beat',level>.6);
 $('dangerPill').hidden=!level;
 const stepNow=level<=0?0:level<.6?1:level<.85?2:3;
 box.hidden=!level;
 if(!level){dangerStep=0;return}
 const hide=document.body.classList.contains('stealth'),pill=$('dangerPill');
 const text=hide?'A position is close to liquidation':`${worst.m.short} ${worst.p.s>0?'Long':'Short'} · ${worst.away.toFixed(worst.away<1?2:1)}% from liquidation`;
 if(pill.textContent!==text)pill.textContent=text;
 // Screen readers hear each stage once, not every tick.
 if(stepNow>dangerStep&&stepNow>1)$('dangerSay').textContent=text;
 dangerStep=stepNow;
}

/* Holographic result card: foil and shine follow the pointer, or the phone's tilt. */
function holoCard(){
 const box=document.querySelector('#mCard .motionFrame');if(!box)return;
 const foil=document.createElement('i'),shine=document.createElement('i');foil.className='holoFoil';shine.className='holoShine';foil.setAttribute('aria-hidden','true');shine.setAttribute('aria-hidden','true');box.append(foil,shine);box.classList.add('holo');
 const open=()=>$('mCard').classList.contains('open');
 const set=(x,y,on)=>{box.style.setProperty('--hx',x.toFixed(3));box.style.setProperty('--hy',y.toFixed(3));box.classList.toggle('lit',on)};
 set(.5,.5,false);
 box.addEventListener('pointermove',e=>{if(fxStill())return;const b=box.getBoundingClientRect();set(Math.min(1,Math.max(0,(e.clientX-b.left)/b.width)),Math.min(1,Math.max(0,(e.clientY-b.top)/b.height)),true)},{passive:true});
 box.addEventListener('pointerleave',()=>set(.5,.5,false));
 let base=null,listening=false;
 const tilt=e=>{if(!open()||fxStill()||e.gamma==null)return;if(!base)base=[e.gamma,e.beta];
  base[0]+=(e.gamma-base[0])*.01;base[1]+=(e.beta-base[1])*.01;
  set(Math.min(1,Math.max(0,.5+(e.gamma-base[0])/44)),Math.min(1,Math.max(0,.5+(e.beta-base[1])/44)),true)};
 const listen=()=>{if(listening)return;listening=true;addEventListener('deviceorientation',tilt)};
 const D=window.DeviceOrientationEvent;
 if(!D||!matchMedia('(pointer: coarse)').matches)return;
 // iPhones ask before sharing motion, and only after a tap on the card.
 if(D.requestPermission)box.addEventListener('click',()=>{if(!listening&&!fxStill())D.requestPermission().then(s=>{if(s==='granted')listen()}).catch(()=>{})});
 else listen();
}

/* Order book: price steps that suit each coin. Hyperliquid groups the levels, so every step
   still returns a full book. Prices there carry five significant figures. */
const BOOK_ASKS=[[1,{}],[2,{nSigFigs:5,mantissa:2}],[5,{nSigFigs:5,mantissa:5}],[10,{nSigFigs:4}],[100,{nSigFigs:3}]];
let bookPick=0,bookTick=0;
const stepDigits=v=>Math.max(0,-Math.floor(Math.log10(v)+1e-9));
function bookLevel(){
 const px=M[cur]?.px;
 if(!bookTick&&px>0)bookTick=10**(Math.floor(Math.log10(px))-4);
 const [mult,ask]=BOOK_ASKS[bookPick]||BOOK_ASKS[0];
 return {step:(bookTick||1)*mult,ask};
}
function bookSteps(){
 bookTick=0;bookLevel();const sel=$('bookGrouping');
 sel.replaceChildren(...BOOK_ASKS.map(([m],i)=>{const o=document.createElement('option'),v=(bookTick||1)*m;o.value=String(i);o.textContent=v.toLocaleString('en-US',{minimumFractionDigits:stepDigits(v),maximumFractionDigits:8});return o}));
 sel.selectedIndex=bookPick;
}
/* As many rows as fit while the last five trades stay in view. */
function bookRows(){
 const room=$('bookDetails').clientHeight-48;
 if(innerWidth<=760||room<200)return innerWidth<=1400?6:8;
 return Math.max(4,Math.min(12,Math.floor((room-238)/52)));
}
/* Big resting orders glow. Heat is relative to the other levels on screen. */
function bookHeat(levels){
 const s=levels.map(l=>+l.sz).filter(v=>v>0).sort((a,b)=>a-b),mid=s[s.length>>1]||1,top=s[s.length-1]||1;
 return (n,sz)=>{
  const wall=s.length>5&&sz>=mid*3&&sz>=top*.55;
  n.classList.toggle('wall',wall);n.style.setProperty('--heat',Math.min(1,Math.sqrt(sz/top)).toFixed(2));
  const was=+n.dataset.sz||0;n.dataset.sz=sz;
  if(was&&Math.abs(sz/was-1)>.4&&!fxStill()&&n.animate)n.lastChild.animate([{opacity:.35},{opacity:1}],{duration:420,easing:'ease-out'});
 }
}
/* New trades flash; unusually large ones stay marked. */
const tape={avg:0,mkt:''};
function flashTrade(n,t,rows){
 if(tape.mkt!==cur){tape.mkt=cur;tape.avg=0}
 const worth=+t.px*+t.sz,big=tape.avg>0&&worth>tape.avg*6&&worth>5000;
 tape.avg=tape.avg?tape.avg*.95+worth*.05:worth;
 if(big)n.classList.add('whale');
 if(fxStill()||!n.animate||!rows.querySelector('.tradeRow'))return;
 const rgb=t.side==='B'?'127,216,176':'240,138,138';
 n.animate([{background:`rgba(${rgb},${big?.5:.26})`},{background:`rgba(${rgb},0)`}],{duration:big?1500:650,easing:'ease-out'});
 const step=bookLevel().step,row=[...document.querySelectorAll('#asks .lv,#bids .lv')].find(r=>Math.abs(+r.dataset.p-+t.px)<step*.75);
 row?.animate?.([{boxShadow:`inset 0 0 0 1px rgba(${rgb},.85),0 0 16px rgba(${rgb},.45)`},{boxShadow:`inset 0 0 0 1px rgba(${rgb},0),0 0 16px rgba(${rgb},0)`}],{duration:600,easing:'ease-out'});
}

/* Trade sealed. A trade's fingerprint is made when it opens. On close this browser hashes the
   revealed details and plays the moment only if they match that fingerprint. */
let sealRun=0;
async function sealMoment(h){
 if(!h||fxStill()||document.hidden||Date.now()-h.t>90000)return;
 const run=++sealRun;
 const ok=await sealCheck({m:h.m,side:h.s>0?'long':'short',lev:h.lev,entry:h.entry,t:h.t0,salt:h.salt,seal:h.seal});
 if(!ok||run!==sealRun)return;
 $('sealFx')?.remove();
 const hide=document.body.classList.contains('stealth'),win=h.pnl>=0,name=shadowOn()?(myAlias||'Trader'):A()?.name||'Trader',sym=esc(M[h.m]?.short||h.m.split(':').pop());
 const box=document.createElement('div');box.id='sealFx';box.setAttribute('aria-hidden','true');box.style.setProperty('--tone',maskTone(name));
 box.innerHTML=`<div class="sfStage"><div class="sfPaper"><div class="sfPanel sfTop"><div class="sfFace"><small>Receipt</small><small>${esc(h.seal.slice(0,10))}</small></div><i></i></div><div class="sfPanel sfMid"><div class="sfFace"><b>${sym}-USD</b><span>${h.s>0?'Long':'Short'} ${lx(h.lev)}</span><strong class="${win?'up':'dn'}">${hide?'Hidden':sgnUsd(h.pnl)}</strong></div></div><div class="sfPanel sfLow"><div class="sfFace"><span>Entry <b>${fmtP(h.entry)}</b></span><span>Exit <b>${fmtP(h.exit)}</b></span></div><i></i></div></div><div class="sfRing"></div><div class="sfSeal">${maskSvg(name,58)}</div>${Array.from({length:14},(_,i)=>`<em style="--a:${i*25.7}deg;--d:${70+i*37%52}px"></em>`).join('')}</div><p><b>Receipt verified</b><span>Matches the fingerprint made when you opened</span></p>`;
 // It ends by flying into the History tab.
 const to=document.querySelector('#tabs [data-t=hist]')?.getBoundingClientRect();
 if(to?.width){box.style.setProperty('--fx',to.left+to.width/2-innerWidth/2+'px');box.style.setProperty('--fy',Math.min(innerHeight,to.top+to.height/2)-innerHeight*.44+'px')}
 document.body.append(box);setTimeout(()=>{if(box.isConnected)sfx?.play('seal')},1800);setTimeout(()=>box.remove(),3700);
}
