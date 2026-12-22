/* ---------- market galaxy ----------
   Every live market as a star. Size is 24 hour volume, colour is 24 hour change, and a star
   brightens when its price ticks. Nothing here is invented: no price, no star. */
const gx={open:false,raf:0,stars:[],yaw:.5,pitch:.8,zoom:1,cx:0,cy:0,cat:'all',find:'',hover:null,fly:null,last:0,ptr:new Map(),moved:0,dust:null,spr:{}};
const GX_CATS=[['all','All'],['up','Rising'],['down','Falling'],['crypto','Crypto'],['stocks','Stocks'],['cmdty','Commodities'],['index','Indices & FX']];
function galaxyInit(){
 const box=document.createElement('div');box.className='modal';box.id='mGalaxy';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-labelledby','gxTitle');
 box.innerHTML=`<div class="gx"><canvas aria-hidden="true"></canvas><div class="gxHead"><div><h2 id="gxTitle">Market galaxy</h2><p id="gxSum"></p></div><button type="button" class="mx" data-gx-close aria-label="Close">×</button></div><div class="gxTools"><input id="gxFind" type="search" placeholder="Find a market" autocomplete="off" aria-label="Find a market"><div id="gxCats" role="group" aria-label="Show">${GX_CATS.map(([k,t])=>`<button type="button" data-cat="${k}" aria-pressed="${k==='all'}">${t}</button>`).join('')}</div><div id="gxHits"></div></div><div id="gxTip" hidden></div><p class="gxKey"><span><i class="up"></i>Up</span><span><i class="dn"></i>Down</span><span>Bigger star = more traded</span><span class="gxHow">${matchMedia('(pointer: coarse)').matches?'Drag to turn, pinch to zoom, tap to trade':'Drag to turn, scroll to zoom, click to trade'}</span></p></div>`;
 document.body.append(box);const cv=box.querySelector('canvas');gx.box=box;gx.cv=cv;gx.g=cv.getContext('2d');
 for(const b of [$('galaxyOpen'),$('galaxyPick'),$('galaxyLab')])if(b)b.onclick=openGalaxy;
 box.querySelector('[data-gx-close]').onclick=()=>box.classList.remove('open');
 new MutationObserver(()=>{if(!box.classList.contains('open')&&gx.open){gx.open=false;cancelAnimationFrame(gx.raf);gx.raf=0;gx.ptr.clear();gx.back?.focus?.({preventScroll:true})}}).observe(box,{attributes:true,attributeFilter:['class']});
 $('gxCats').onclick=e=>{const b=e.target.closest('[data-cat]');if(!b)return;gx.cat=b.dataset.cat;$('gxCats').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));gxHits();gxWake()};
 $('gxFind').oninput=()=>{gx.find=$('gxFind').value.trim().toLowerCase();gxHits();gxWake()};
 $('gxFind').onkeydown=e=>{if(e.key==='Enter'){const m=gxMatch()[0];if(m)gxGo(m)}};
 $('gxHits').onclick=e=>{const b=e.target.closest('[data-go]');if(b)gxGo(gx.stars.find(s=>s.n===b.dataset.go))};
 cv.addEventListener('pointerdown',e=>{if(gx.fly)return;cv.setPointerCapture(e.pointerId);gx.ptr.set(e.pointerId,[e.clientX,e.clientY]);if(gx.ptr.size===1)gx.moved=0});
 cv.addEventListener('pointermove',e=>{
  const p=gx.ptr.get(e.pointerId);
  if(!p){gx.mouse=[e.clientX,e.clientY];gxHover(gxAt(e.clientX,e.clientY,16));return}
  const before=[...gx.ptr.values()].map(q=>[...q]);gx.moved+=Math.abs(e.clientX-p[0])+Math.abs(e.clientY-p[1]);
  if(gx.ptr.size===1){gx.yaw-=(e.clientX-p[0])*.006;gx.pitch=Math.min(1.45,Math.max(.25,gx.pitch-(e.clientY-p[1])*.004))}
  gx.ptr.set(e.pointerId,[e.clientX,e.clientY]);
  if(gx.ptr.size===2){const a=[...gx.ptr.values()],d=q=>Math.hypot(q[0][0]-q[1][0],q[0][1]-q[1][1]);gxZoom(d(a)/Math.max(1,d(before)),(a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2);gx.moved+=20}
  if(gx.moved>6)gxHover(null);gxWake()
 });
 const lift=e=>{const had=gx.ptr.delete(e.pointerId);if(had&&!gx.ptr.size&&gx.moved<8&&e.type==='pointerup'){const s=gxAt(e.clientX,e.clientY,e.pointerType==='mouse'?16:26);if(s)gxGo(s)}};
 cv.addEventListener('pointerup',lift);cv.addEventListener('pointercancel',lift);cv.addEventListener('pointerleave',()=>{if(!gx.ptr.size){gx.mouse=null;gxHover(null)}});
 cv.addEventListener('wheel',e=>{e.preventDefault();gxZoom(Math.exp(-e.deltaY*.0014),e.clientX,e.clientY)},{passive:false});
 new ResizeObserver(gxWake).observe(cv);document.addEventListener('visibilitychange',gxWake);
}
function openGalaxy(){
 const rows=byVol().filter(m=>m.px>0);if(!rows.length)return toast('Markets are still loading');
 gx.back=document.activeElement;qa('.modal.open').forEach(m=>m.classList.remove('open'));document.body.classList.remove('market-open');$('mobileMarketPicker').setAttribute('aria-expanded','false');
 const spread=v=>{let h=2166136261;for(const c of v)h=Math.imul(h^c.charCodeAt(0),16777619);return ((h>>>0)%10007)/10007};
 // The most traded markets sit in the middle; the rest wind outward along four arms.
 gx.stars=rows.map((m,i)=>{
  const a=spread(m.name),b=spread(m.name+'*'),r=i?9+10.4*Math.sqrt(i)*(.92+a*.16):0,ang=(i%3)*Math.PI*2/3+Math.sqrt(r)*.34+(a-.5)*(.95-r*.0014);
  return {n:m.name,x:Math.cos(ang)*r,z:Math.sin(ang)*r,y:i?(b-.5)*Math.max(4,26-r*.09):0,r:i?2.1+Math.max(0,Math.log10(Math.max(1,m.vol))-4.4)*2.35:17,i,px:m.px,hot:0};
 });
 gx.R=Math.max(...gx.stars.map(s=>Math.hypot(s.x,s.z)),40)*1.04;
 Object.assign(gx,{open:true,zoom:fxStill()?1:.55,cx:0,cy:0,fly:null,hover:null,find:'',last:0,aim:1});$('gxFind').value='';gxHover(null);gxHits();
 gx.box.classList.add('open');gx.box.querySelector('[data-gx-close]').focus({preventScroll:true});gxSum();gxWake();
}
function gxSum(){const L=gx.stars.map(s=>M[s.n]).filter(m=>m?.prev),up=L.filter(m=>chg(m)>0).length,dn=L.filter(m=>chg(m)<0).length;$('gxSum').innerHTML=`${gx.stars.length} live markets · <span class="up">${up} rising</span> · <span class="dn">${dn} falling</span>`}
const gxIn=s=>{const m=M[s.n];if(!m)return false;const c=chg(m);return (gx.cat==='all'||(gx.cat==='up'?c>0:gx.cat==='down'?c<0:m.cat===gx.cat))&&(!gx.find||m.short.toLowerCase().includes(gx.find)||m.name.toLowerCase().includes(gx.find))};
function gxMatch(){return gx.stars.filter(gxIn).sort((a,b)=>(M[b.n].short.toLowerCase()===gx.find)-(M[a.n].short.toLowerCase()===gx.find)||a.i-b.i)}
function gxHits(){
 const box=$('gxHits');if(!gx.find){box.replaceChildren();return}
 const L=gxMatch().slice(0,6);box.innerHTML=L.map(s=>{const m=M[s.n],c=chg(m);return `<button type="button" data-go="${esc(s.n)}"><b>${esc(m.short)}</b><span class="num">${fmtP(m.px)}</span><span class="num ${c>=0?'up':'dn'}">${pct(c)}</span></button>`}).join('')||'<p>No market with that name.</p>'
}
function gxZoom(f,x,y){const b=gx.cv.getBoundingClientRect(),z=Math.min(9,Math.max(.7,gx.zoom*f)),k=z/gx.zoom,px=x-b.left-b.width/2,py=y-b.top-b.height/2;gx.cx=px-(px-gx.cx)*k;gx.cy=py-(py-gx.cy)*k;if(z<=1){gx.cx*=.8;gx.cy*=.8}gx.zoom=z;gx.aim=0;gxWake()}
function gxAt(x,y,pad){const b=gx.cv.getBoundingClientRect();x-=b.left;y-=b.top;let best=null,d0=1e9;for(const s of gx.stars){if(s.sx===undefined||!s.on)continue;const d=Math.hypot(s.sx-x,s.sy-y)-s.sr*.8;if(d<pad&&d<d0){d0=d;best=s}}return best}
function gxHover(s){if(gx.hover===s)return;gx.hover=s;gx.cv.style.cursor=s?'pointer':'grab';$('gxTip').hidden=!s;if(s)gxTip();gxWake()}
function gxTip(){const s=gx.hover,m=s&&M[s.n],t=$('gxTip');if(!m)return;const c=chg(m),W=gx.cv.clientWidth;t.innerHTML=`<b>${esc(m.short)}-USD</b><span class="num">${fmtP(m.px)}</span><span class="num ${c>=0?'up':'dn'}">${pct(c)}</span><small>${esc(CATL[m.cat]||'')} · ${big(m.vol||0)} today</small>`;t.style.transform=`translate(${Math.min(W-190,Math.max(8,s.sx+16))}px,${Math.max(70,s.sy-34)}px)`}
function gxGo(s){
 if(!s||!M[s.n]||gx.fly)return;gxHover(null);
 const end=()=>{gx.box.classList.remove('open');gx.back=null;select(s.n);setView(marketView())};
 if(fxStill())return end();gx.fly={s,t:performance.now(),z:gx.zoom,cx:gx.cx,cy:gx.cy,end};gxWake();
}
function gxWake(){if(gx.open&&!document.hidden&&!gx.raf)gx.raf=requestAnimationFrame(gxFrame)}
function gxSprite(rgb){
 return gx.spr[rgb]||=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),f=g.createRadialGradient(64,64,0,64,64,64);f.addColorStop(0,'rgba(255,255,255,1)');f.addColorStop(.13,`rgba(255,255,255,.95)`);f.addColorStop(.2,`rgba(${rgb},.9)`);f.addColorStop(.42,`rgba(${rgb},.26)`);f.addColorStop(1,`rgba(${rgb},0)`);g.fillStyle=f;g.fillRect(0,0,128,128);return c})()
}
function gxFrame(now){
 gx.raf=0;if(!gx.open)return;
 const cv=gx.cv,g=gx.g,W=cv.clientWidth,H=cv.clientHeight,q=Math.min(devicePixelRatio||1,1.75),still=fxStill(),dt=Math.min(.06,(now-gx.last)/1000||.016);gx.last=now;if(!W||!H)return;
 if(cv.width!==Math.round(W*q)||cv.height!==Math.round(H*q)){cv.width=Math.round(W*q);cv.height=Math.round(H*q)}
 if(gx.aim&&gx.zoom<1)gx.zoom=Math.min(1,gx.zoom+(1.02-gx.zoom)*(1-Math.exp(-dt*3.2)));
 if(!still&&!gx.ptr.size&&!gx.hover&&!gx.fly)gx.yaw+=dt*.035;
 let fade=0;
 const phone=W<620,base=Math.min(W*(phone?.62:.47),H*(phone?.6:.72))/gx.R,cosY=Math.cos(gx.yaw),sinY=Math.sin(gx.yaw),tilt=Math.sin(gx.pitch),lean=Math.cos(gx.pitch),F=gx.R*3.1;
 // Turn, tilt, then perspective: the near edge of the disc is lower and larger.
 const flat=(x,y,z)=>{const X=x*cosY-z*sinY,Z=x*sinY+z*cosY,sc=F/(F-Z*lean-y*tilt);return [X*sc*base,(Z*tilt-y*lean)*sc*base,sc]};
 if(gx.fly){
  const f=gx.fly,k=Math.min(1,(now-f.t)/720),e=k*k*(3-2*k),at=flat(f.s.x,f.s.y,f.s.z);
  gx.zoom=f.z*Math.pow(16/f.z,e);gx.cx=f.cx*(1-e)-at[0]*gx.zoom*e;gx.cy=f.cy*(1-e)-at[1]*gx.zoom*e;fade=Math.max(0,(k-.62)/.38);
  if(k>=1){const end=f.end;gx.fly=null;end();return}
 }
 g.setTransform(q,0,0,q,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.fillStyle='#050408';g.fillRect(0,0,W,H);
 const ox=W/2+gx.cx,oy=H*(phone?.53:.52)+gx.cy;
 const core=g.createRadialGradient(ox,oy,0,ox,oy,gx.R*base*gx.zoom*1.15);core.addColorStop(0,'rgba(150,110,255,.30)');core.addColorStop(.35,'rgba(96,66,190,.13)');core.addColorStop(1,'rgba(40,24,90,0)');g.save();g.translate(ox,oy);g.scale(1,.25+.75*tilt);g.translate(-ox,-oy);g.fillStyle=core;g.fillRect(-W,-H*3,W*3,H*7);g.restore();
 // Background dust is only scenery and never carries a label or a price.
 gx.dust||=Array.from({length:phone?700:1700},(_,i)=>{const a=(i*.61803)%1,b=(i*.7548)%1,r=Math.pow(a,.62)*1.25,t=(i%3)*Math.PI*2/3+Math.sqrt(r*200)*.34+(b-.5)*(1.5-r*.55);return [Math.cos(t)*r,Math.sin(t)*r,(((i*.5698)%1)-.5)*.13*(1.3-r),.25+((i*.31)%1)*.6]});
 const proj=(x,y,z)=>{const p=flat(x,y,z);return [ox+p[0]*gx.zoom,oy+p[1]*gx.zoom,p[2]]};
 g.globalCompositeOperation='lighter';g.fillStyle='#b9a8ff';
 for(const [x,z,y,a] of gx.dust){const p=proj(x*gx.R,y*gx.R,z*gx.R);if(p[0]<-4||p[0]>W+4||p[1]<-4||p[1]>H+4)continue;g.globalAlpha=a*.8;const s=1.45*p[2];g.fillRect(p[0],p[1],s,s)}
 const zoomSize=Math.pow(gx.zoom,.62)*(phone?.58:.92);
 for(const s of gx.stars){
  const m=M[s.n];if(!m)continue;const p=proj(s.x,s.y,s.z);s.sx=p[0];s.sy=p[1];s.d=p[2];s.sr=s.r*p[2]*zoomSize;s.on=gxIn(s);
  if(m.px!==s.px){s.px=m.px;s.hot=1}s.hot*=Math.exp(-dt*2.4);
 }
 const order=[...gx.stars].sort((a,b)=>a.d-b.d);
 for(const s of order){
  const m=M[s.n];if(!m||s.sx<-80||s.sx>W+80||s.sy<-80||s.sy>H+80)continue;
  const c=m.prev?chg(m):0,rgb=Math.abs(c)<.25?'186,170,255':c>0?'96,226,166':'248,104,118',force=.5+.5*Math.min(1,Math.abs(c)/5),on=s.on,size=s.sr*4.4*(1+(still?0:s.hot*.16))*(gx.hover===s?1.35:1);
  g.globalAlpha=on?Math.min(1,force+s.hot*.35):.05;g.drawImage(gxSprite(rgb),s.sx-size/2,s.sy-size/2,size,size);
 }
 // Names: the most traded, the biggest movers, and anything you searched for or zoomed in on.
 g.globalCompositeOperation='source-over';g.textAlign='center';g.textBaseline='top';
 const room=[],movers=new Set([...gx.stars].filter(s=>s.on&&M[s.n]?.vol>1e6).sort((a,b)=>Math.abs(chg(M[b.n]))-Math.abs(chg(M[a.n]))).slice(0,6).map(s=>s.n)),max=Math.round((phone?16:34)*Math.min(4,gx.zoom*gx.zoom)),picked=gx.stars.filter(s=>s.on&&s.sx>0&&s.sx<W&&s.sy>64&&s.sy<H-46).sort((a,b)=>(b===gx.hover)-(a===gx.hover)||movers.has(b.n)*18-movers.has(a.n)*18+a.i-b.i);let drawn=0;
 for(const s of picked){
  if(drawn>=max)break;const m=M[s.n],fs=Math.min(17,10.5+s.sr*.28),y=s.sy+s.sr*.62+3;g.font=`500 ${fs}px Inter,Arial,sans-serif`;const w=g.measureText(m.short).width+8,h=fs*2+6,b=[s.sx-w/2,y,s.sx+w/2,y+h];
  if(room.some(r=>b[0]<r[2]&&b[2]>r[0]&&b[1]<r[3]&&b[3]>r[1]))continue;room.push(b);drawn++;
  g.globalAlpha=1;g.lineJoin='round';g.lineWidth=4;g.strokeStyle='rgba(5,4,8,.82)';g.strokeText(m.short,s.sx,y);g.fillStyle='#f3f0f8';g.fillText(m.short,s.sx,y);if(m.prev){const c=chg(m);g.font=`${Math.max(9.5,fs*.78)}px "JetBrains Mono",monospace`;g.fillStyle=c>=0?'#7fd8b0':'#f08a8a';g.strokeText(pct(c),s.sx,y+fs+2);g.fillText(pct(c),s.sx,y+fs+2)}
 }
 if(gx.hover){const s=gx.hover;g.globalAlpha=.9;g.strokeStyle='#ece8f2';g.lineWidth=1.2;g.beginPath();g.arc(s.sx,s.sy,Math.max(9,s.sr*1.25),0,7);g.stroke();gxTip()}
 if(fade>0){g.globalAlpha=fade;g.fillStyle='#070709';g.fillRect(0,0,W,H)}
 g.globalAlpha=1;if(!gx.sumAt||now-gx.sumAt>2000){gx.sumAt=now;gxSum();if(gx.find)gxHits()}
 if(!still||gx.fly)gxWake();else setTimeout(gxWake,1000);
}

/* ---------- mini charts in the market list ----------
   Real hourly closes for the last day. Only rows on screen ask for one, slowly, so the price
   feed is never flooded. A row without data simply shows no line. */
const spark={have:new Map(),wait:[],busy:0,sent:[],timer:0};
const sparkSeen=typeof IntersectionObserver==='function'?new IntersectionObserver(es=>{for(const e of es){const n=e.target.dataset.n;if(e.isIntersecting){if(!spark.wait.includes(n))spark.wait.push(n)}else spark.wait=spark.wait.filter(x=>x!==n)}sparkNext()},{rootMargin:'40px'}):null;
function sparkPaint(row){
 const s=spark.have.get(row.dataset.n),box=row.querySelector('.mini');if(!box||!s?.d||box.dataset.t===String(s.t))return;
 box.dataset.t=s.t;box.innerHTML=`<svg viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true"><path d="${s.d}" fill="none" stroke="${s.up?'#7fd8b0':'#f08a8a'}" stroke-width="1.6" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`;
}
function sparkNext(){
 clearTimeout(spark.timer);const now=Date.now();spark.sent=spark.sent.filter(t=>now-t<60000);
 spark.wait=spark.wait.filter(n=>{const s=spark.have.get(n);return M[n]&&!(s&&now-s.t<600000)});
 if(!spark.wait.length||spark.busy>2)return;
 if(spark.sent.length>=36){spark.timer=setTimeout(sparkNext,3000);return}
 const n=spark.wait.shift();spark.busy++;spark.sent.push(now);
 post({type:'candleSnapshot',req:{coin:n,interval:'1h',startTime:now-25*36e5,endTime:now}}).then(r=>{
  const v=(Array.isArray(r)?r:[]).map(k=>+k.c).filter(x=>x>0);
  if(v.length<4){spark.have.set(n,{t:now});return}
  const lo=Math.min(...v),hi=Math.max(...v),span=hi-lo||1;
  spark.have.set(n,{t:now,up:v[v.length-1]>=v[0],d:v.map((x,i)=>(i?'L':'M')+(i/(v.length-1)*100).toFixed(1)+' '+(29-(x-lo)/span*26).toFixed(1)).join('')});
  const row=[...$('list').children].find(x=>x.dataset?.n===n);if(row)sparkPaint(row);
 }).catch(()=>spark.have.set(n,{t:now-540000})).finally(()=>{spark.busy--;spark.timer=setTimeout(sparkNext,140)});
 spark.timer=setTimeout(sparkNext,140);
}
