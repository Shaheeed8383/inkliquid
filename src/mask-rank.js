/* ---------- masks that evolve, and the mask that breaks ----------
   Your own mask gains metal, horns, flames and a crown as you trade well. The rank comes from
   your own daily results and is shown only to you, and on cards you choose to share. Other
   traders always see the plain mask, so a rank can never link one daily codename to the next. */
const RANKS=[[0,'Shade'],[10,'Silver'],[30,'Gold'],[75,'Horned'],[150,'Flame'],[300,'Crowned']];
const DAY_TRADES=5,DAY_PROFIT=5;
const dayPoints=d=>d&&d.trades>0?Math.min(DAY_TRADES,d.trades)+(d.pnl>0?DAY_PROFIT:0):0;
function rankOf(a){
 const points=a?dayPoints({trades:a.trades,pnl:a.realized})+(a.days||[]).reduce((s,d)=>s+dayPoints(d),0):0;
 let level=0;while(RANKS[level+1]&&points>=RANKS[level+1][0])level++;
 return {points,level,name:RANKS[level][1],next:RANKS[level+1]||null};
}
/* ---- end of rules ---- */
const myRank=()=>rankOf(mainAcct());
const myMaskName=()=>shadowOn()&&myAlias?myAlias:mainAcct()?.name||'Shadow';
function paintRank(){
 const a=mainAcct();
 const btn=$('acctBtn');btn.classList.toggle('hasMask',!!a);
 const name=myMaskName(),r=rankOf(a),worn=a?.wear?.img,key=(a?name:'')+r.level+(worn||'');
 if(btn.dataset.mask!==key){btn.dataset.mask=key;if(a)btn.style.setProperty('--mask',worn?`url("${encodeURI(worn)}")`:`url("data:image/svg+xml,${encodeURIComponent(maskSvg(name,48,r.level))}")`)}
 if(!a)return;
 let box=$('maskRank');
 if(!box){box=document.createElement('section');box.id='maskRank';box.setAttribute('aria-label','Your mask');$('kp').before(box)}
 const from=RANKS[r.level][0],to=r.next?.[0]??r.points,done=r.next?(r.points-from)/(to-from)*100:100,seen=name+'|'+r.points;
 if(box.dataset.key!==seen){
  box.dataset.key=seen;
  box.innerHTML=`<div class="rankNow">${maskSvg(name,132,r.level)}<div><small>Your mask</small><b>${r.name}</b><p>${r.next?`<span class="num">${r.points}</span> of ${to} points to reach ${r.next[1]}`:`<span class="num">${r.points}</span> points. You have the final mask.`}</p><i class="rankBar"><i style="width:${done.toFixed(1)}%"></i></i></div></div><div class="rankSteps">${RANKS.map(([n,t],i)=>`<div class="${i<=r.level?'got':''}">${maskSvg(name,54,i)}<b>${t}</b><small>${n?n+' pts':'Start'}</small></div>`).join('')}</div><p class="rankHow">Each day: 1 point per closed trade (up to ${DAY_TRADES}), plus ${DAY_PROFIT} points if the day ends in profit. Counts your last 60 trading days. Only you see your rank, unless you share a card.</p>`;
 }
 // Celebrate a new level once. The first visit only records where you are.
 const id=store.cur,was=store.maskLevel?.[id];
 if(was===undefined||was!==r.level){
  store.maskLevel={...(store.maskLevel||{}),[id]:r.level};save();
  if(was!==undefined&&r.level>was)setTimeout(()=>evolveMoment(r.level),3900);
 }
}
function evolveMoment(level){
 if(document.hidden)return;$('evolveFx')?.remove();
 const box=document.createElement('div'),name=myMaskName();box.id='evolveFx';box.setAttribute('role','status');box.style.setProperty('--tone',maskTone(name));
 box.innerHTML=`<div class="evStage"><div class="evOld">${maskSvg(name,230,level-1)}</div><div class="evRing"></div><div class="evNew">${maskSvg(name,260,level)}</div></div><small>Your mask has evolved</small><b>${RANKS[level][1]}</b>`;
 document.body.append(box);setTimeout(()=>box.remove(),4600);
}

/* The break. A copy of the chart cracks from the live price and falls away, then the mask
   shatters and rebuilds. Clicks pass through, so it never blocks a trade. */
function shards(w,h,cx,cy,spokes,rings,reach){
 const out=[],rnd=(i,j)=>{const v=Math.sin(i*127.1+j*311.7)*43758.5453;return v-Math.floor(v)};
 const pt=(s,r)=>{const n=((s%spokes)+spokes)%spokes,a=(n+(r?rnd(n,r)*.7-.35:0))/spokes*Math.PI*2,d=r?reach*Math.pow(r/rings,1.55)*(.82+rnd(r,n)*.36):0;return [cx+Math.cos(a)*d,cy+Math.sin(a)*d]};
 for(let r=0;r<rings;r++)for(let s=0;s<spokes;s++){
  const p=r?[pt(s,r),pt(s+1,r),pt(s+1,r+1),pt(s,r+1)]:[pt(0,0),pt(s+1,1),pt(s,1)];
  const mx=p.reduce((t,q)=>t+q[0],0)/p.length,my=p.reduce((t,q)=>t+q[1],0)/p.length;
  if(p.every(q=>q[0]<0)||p.every(q=>q[0]>w)||p.every(q=>q[1]<0)||p.every(q=>q[1]>h))continue;
  const a=Math.atan2(my-cy,mx-cx),v=rnd(s+3,r+9);
  out.push({p,mx,my,r,vx:Math.cos(a)*(50+v*190),vy:Math.sin(a)*(60+v*120)-90*v,spin:(rnd(r+5,s+2)-.5)*5,wait:r*.055+v*.09});
 }
 return out;
}
function shardPath(g,p){g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath()}
let breakRun=0;
async function liquidationMoment(list){
 const hs=list.filter(h=>Date.now()-h.t<90000);if(!hs.length||fxStill()||document.hidden)return;
 const run=++breakRun,h=hs[0],name=myMaskName(),hide=document.body.classList.contains('stealth'),level=myRank().level;
 const img=await maskImage(name,520,level);if(run!==breakRun)return;
 $('breakFx')?.remove();
 const box=document.createElement('div');box.id='breakFx';box.setAttribute('aria-hidden','true');
 const sym=esc(M[h.m]?.short||h.m.split(':').pop()),room=100/h.lev,nice=v=>+v.toFixed(v<1?2:1),sum=hs.reduce((s,x)=>s+x.pnl,0);
 box.innerHTML=`<canvas></canvas><div class="bkText"><b>Liquidated</b><strong>${hide?'Hidden':sgnUsd(sum)}</strong><span>${hs.length>1?hs.length+' trades closed':`${sym} moved ${nice(room)}% against your ${lx(h.lev)} ${h.s>0?'long':'short'}`}</span>${hs.length>1?'':`<small>At half the leverage, it would have taken ${nice(room*2)}%.</small>`}</div>`;
 document.body.append(box);
 const cv=box.firstChild,W=innerWidth,H=innerHeight,q=Math.min(devicePixelRatio||1,1.5);cv.width=Math.round(W*q);cv.height=Math.round(H*q);
 const g=cv.getContext('2d');
 // The chart as it looks right now, if it is on screen.
 const host=$('chart').getBoundingClientRect();let shot=null,pieces=[],hit=null;
 if(chart&&host.width>80&&host.height>80&&host.bottom>0&&host.top<H)try{
  shot=chart.takeScreenshot();const c=candles[candles.length-1],x=c?chart.timeScale().timeToCoordinate(T(c)):null,y=c?cs.priceToCoordinate(c.c):null;
  hit=[Math.min(host.width*.9,Math.max(host.width*.1,x??host.width/2)),Math.min(host.height*.85,Math.max(host.height*.15,y??host.height/2))];
  pieces=shards(host.width,host.height,hit[0],hit[1],15,6,Math.hypot(host.width,host.height));
 }catch{shot=null}
 const S=Math.min(300,W*.62,H*.4),mx=W/2,my=H*.36,bits=shards(S,S,S*.5,S*.46,11,4,S*.8),T0=performance.now(),END=4900,k=(a,b,v)=>Math.min(1,Math.max(0,(v-a)/(b-a)));
 function frame(now){
  if(run!==breakRun||!box.isConnected)return;
  const t=now-T0;g.setTransform(q,0,0,q,0,0);g.clearRect(0,0,W,H);
  const veil=k(120,700,t)*(1-k(END-600,END,t));g.fillStyle=`rgba(5,4,8,${.8*veil})`;g.fillRect(0,0,W,H);
  if(shot&&t<2300){
   g.save();g.translate(host.left,host.top);g.beginPath();g.rect(0,0,host.width,host.height+H);g.clip();
   g.globalAlpha=1-k(1900,2300,t);g.fillStyle='#050408';g.fillRect(0,0,host.width,host.height);
   for(const s of pieces){
    const u=Math.max(0,(t-430)/1000-s.wait),dx=s.vx*u,dy=s.vy*u+980*u*u;if(s.my+dy>H)continue;
    g.save();g.translate(s.mx+dx,s.my+dy);g.rotate(s.spin*u);g.translate(-s.mx,-s.my);shardPath(g,s.p);g.save();g.clip();g.drawImage(shot,0,0,host.width,host.height);g.fillStyle=`rgba(255,70,90,${.13+.1*Math.min(1,u)})`;g.fillRect(0,0,host.width,host.height);g.restore();
    // Cracks run outward before anything falls.
    if(t>s.r*55){g.strokeStyle=`rgba(255,226,232,${.75-.09*s.r})`;g.lineWidth=1;g.stroke()}
    g.restore();
   }
   const f=1-k(0,420,t);if(f>0){const r=40+(1-f)*240,l=g.createRadialGradient(hit[0],hit[1],0,hit[0],hit[1],r);l.addColorStop(0,`rgba(255,255,255,${f})`);l.addColorStop(.3,`rgba(255,90,110,${f*.7})`);l.addColorStop(1,'rgba(255,60,90,0)');g.fillStyle=l;g.fillRect(hit[0]-r,hit[1]-r,r*2,r*2)}
   g.restore();
  }
  if(img&&t>450){
   const out=k(1250,2250,t),back=k(2350,3500,t),e=back?1-(1-(1-back))**2:out;// 0 whole, 1 scattered
   const show=k(450,850,t)*(1-k(END-600,END,t)),amount=back?(1-back)**2.2:1-(1-out)**2;
   g.save();g.translate(mx-S/2,my-S/2);g.globalAlpha=show;
   const heal=back>0?Math.sin(back*Math.PI):0,hue=back>.02?'190,160,255':'255,70,96',halo=g.createRadialGradient(S/2,S/2,S*.1,S/2,S/2,S*.95);halo.addColorStop(0,`rgba(${hue},${.34+.3*heal})`);halo.addColorStop(1,`rgba(${hue},0)`);g.fillStyle=halo;g.fillRect(-S/2,-S/2,S*2,S*2);
   for(const s of bits){
    const u=amount;g.save();g.globalAlpha=show*(1-.45*u);g.translate(s.mx+s.vx*u*.95,s.my+s.vy*u*.95+70*u*u);g.rotate(s.spin*u*.55);g.translate(-s.mx,-s.my);shardPath(g,s.p);
    if(u>.001){g.save();g.clip();g.drawImage(img,0,0,S,S);g.restore()}
    const c=t<1250?k(850,1250,t)*(s.r<3?1:.6):back?(1-back)*.9:.9;if(c>0&&e>=0&&s.r<3){g.strokeStyle=`rgba(${back>.02?'214,190,255':'255,190,200'},${c*.55})`;g.lineWidth=1.1;g.stroke()}
    g.restore();
   }
   if(amount<=.001)g.drawImage(img,0,0,S,S);
   g.restore();
  }
  if(t<END)requestAnimationFrame(frame);else box.remove();
 }
 requestAnimationFrame(frame);setTimeout(()=>box.isConnected&&box.remove(),END+1500);
}
