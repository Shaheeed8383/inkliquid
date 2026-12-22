/* ---------- pull take profit and stop loss on the chart ----------
   Handles sit on the chart for open trades and for the order being prepared. Letting go saves
   through the same TP / SL request as the Manage window, with the same limits. */
const pull={hold:0,touch:null,box:null,line:null,zone:null,els:new Map(),drag:null,saving:new Map(),raf:0,last:''};
function pullMount(){
 if(pull.box||!chart)return;
 const box=pull.box=document.createElement('div');box.id='pullLines';box.innerHTML='<i class="pullZone" hidden></i><i class="pullLine" hidden></i>';$('chart').append(box);
 [pull.zone,pull.line]=box.children;
 box.addEventListener('pointerdown',pullStart);box.addEventListener('pointermove',pullMove);box.addEventListener('pointerup',e=>pullEnd(e,true));box.addEventListener('pointercancel',e=>pullEnd(e,false));
 box.addEventListener('click',e=>{const x=e.target.closest('[data-off]');if(x){e.stopPropagation();pullSave(x.parentNode.handle,null)}});
 box.addEventListener('keydown',pullKey);
 box.addEventListener('touchmove',e=>{if(pull.drag)e.preventDefault()},{passive:false});box.addEventListener('contextmenu',e=>{if(e.target.closest('.pull'))e.preventDefault()});
}
const pullPnl=(h,px)=>Math.max(-h.col,Math.min(h.col*h.lev*(px/h.entry-1)*h.s,h.col*MAXWIN));
/* What can be pulled right now. price is null until one is set; the handle then waits on the entry line. */
function pullList(){
 const a=A(),out=[],px=M[cur]?.px;if(!a||!(px>0))return out;
 a.pos.filter(p=>p.m===cur).slice(-3).forEach((p,i)=>{for(const kind of ['tp','sl'])out.push({key:p.id+kind,id:p.id,kind,row:i,price:p[kind]||null,entry:p.entry,mark:px,liq:p.liq,s:p.s,lev:p.lev,col:p.col,tp:p.tp||null,sl:p.sl||null})});
 if($('tpsl').checked&&document.body.dataset.v!=='markets'){const t=ticket();if(t)for(const kind of ['tp','sl'])out.push({key:'new'+kind,kind,draft:true,row:3,price:t[kind]||null,entry:t.entry,mark:t.entry,liq:t.liq,s:side,lev:t.lev,col:t.col||0})}
 return out;
}
/* Keep a level on the side where it can work: profit beyond the price, loss between it and liquidation. */
function pullClamp(h,px){
 const gap=h.mark*.0002,up=(h.kind==='tp')===(h.s>0);
 if(h.kind==='tp')return up?Math.max(px,h.mark+gap):Math.max(h.mark*.0001,Math.min(px,h.mark-gap));
 const room=Math.abs(h.mark-h.liq)*.03;
 return h.s>0?Math.min(h.mark-gap,Math.max(px,h.liq+room)):Math.max(h.mark+gap,Math.min(px,h.liq-room));
}
function pullSync(){
 if(!pull.box)return;
 const list=pullList(),keep=new Set(list.map(h=>h.key));
 for(const [k,el] of pull.els)if(!keep.has(k)&&pull.drag?.h.key!==k){el.remove();pull.els.delete(k)}
 for(const h of list){
  let el=pull.els.get(h.key);
  if(!el){el=document.createElement('div');el.className='pull '+h.kind;el.tabIndex=0;el.setAttribute('role','slider');el.innerHTML='<b></b><span></span><button type="button" data-off tabindex="-1" aria-label="Remove">×</button>';pull.box.append(el);pull.els.set(h.key,el)}
  if(pull.drag?.h.key===h.key){h.price=pull.drag.h.price;pull.drag.h=h}
  el.handle=h;pullPaint(el);
 }
 pullWake();
}
// The tags follow the chart while it can move, then rest.
function pullWake(ms=500){pull.until=Math.max(pull.until||0,performance.now()+ms);if(pull.els.size&&!pull.raf&&!document.hidden)pull.raf=requestAnimationFrame(pullFrame)}
function pullPaint(el){
 const h=el.handle,price=pull.saving.get(h.key)??h.price,word=h.kind==='tp'?'Take profit':'Stop loss',hide=document.body.classList.contains('stealth');
 el.classList.toggle('empty',!price);el.classList.toggle('draft',!!h.draft);el.classList.toggle('saving',pull.saving.has(h.key));
 const [b,s]=el.children,name=price?(h.kind==='tp'?'TP':'SL'):(h.kind==='tp'?'+ TP':'+ SL'),text=price?(hide?fmtP(price):sgnUsd(pullPnl(h,price))):'';
 if(b.textContent!==name)b.textContent=name;if(s.textContent!==text)s.textContent=text;
 const say=price?`${word} at ${fmtP(price)}${hide?'':', '+text}`:`${word} not set. Pull to set it`;
 if(el.getAttribute('aria-valuetext')!==say){el.setAttribute('aria-label',word);el.setAttribute('aria-valuetext',say);el.setAttribute('aria-valuenow',price||0);el.title=price?'Drag to move. × removes it.':'Drag to set '+word.toLowerCase()}
}
function pullFrame(){
 pull.raf=0;if(!pull.els.size||document.hidden||!cs)return;
 const h=$('chart').clientHeight-chart.timeScale().height(),w=chart.timeScale().width(),ok=h>60&&w>120&&loadedFor===cur+'|'+iv;
 pull.box.hidden=!ok;
 const exits=$('chartQuickExits'),last=exits.hidden?null:exits.lastElementChild,clear=last?Math.min(w-150,last.offsetLeft+last.offsetWidth-4):0;
 if(ok)for(const el of pull.els.values()){
  const d=el.handle,price=pull.saving.get(d.key)??d.price,y=cs.priceToCoordinate(price||d.entry);if(y==null)continue;
  const at=Math.min(h-15,Math.max(15,y)),x=12+(at>h-62?clear:0)+(price?0:d.kind==='tp'?0:58)+d.row*(price?0:122);
  const t=`translate(${x}px,${at.toFixed(1)}px)`;if(el.style.transform!==t)el.style.transform=t;
  el.classList.toggle('off',Math.abs(at-y)>1);el.classList.toggle('above',y<at);
 }
 if(pull.drag||performance.now()<pull.until)pull.raf=requestAnimationFrame(pullFrame);
}
function pullShow(h){
 const H=$('chart').clientHeight-chart.timeScale().height(),w=chart.timeScale().width(),y=cs.priceToCoordinate(h.price),e=cs.priceToCoordinate(h.entry);
 pull.line.hidden=pull.zone.hidden=false;pull.box.dataset.kind=h.kind;
 pull.line.style.cssText=`width:${w}px;transform:translateY(${y}px)`;
 const top=Math.max(0,Math.min(y,e??y)),bottom=Math.min(H,Math.max(y,e??y));pull.zone.style.cssText=`width:${w}px;top:${top}px;height:${Math.max(0,bottom-top)}px`;
 pull.line.dataset.price=fmtP(h.price);
}
function pullStart(e){
 const el=e.target.closest('.pull');if(!el||e.button||e.target.closest('[data-off]')||pull.drag)return;
 if(e.pointerType!=='touch')e.preventDefault();e.stopPropagation();
 if(feedIsStale&&!el.handle.draft)return toast('Live prices are reconnecting. Try again in a moment.');
 if(busy)return toast('One moment…');
 // Fingers must rest on a tag before it moves, so scrolling past never changes a stop loss.
 if(e.pointerType==='touch'&&!e.held){
  pullLetGo();pull.touch={id:e.pointerId,x:e.clientX,y:e.clientY,el};
  const {pointerId,clientX,clientY}=e;pull.hold=setTimeout(()=>{pull.hold=0;if(!pull.touch||!el.isConnected)return;pull.touch=null;pullStart({held:true,target:el,button:0,pointerId,clientX,clientY,preventDefault(){},stopPropagation(){}});if(store.haptics)navigator.vibrate?.(12)},280);
  return;
 }
 try{el.setPointerCapture(e.pointerId)}catch{}const b=$('chart').getBoundingClientRect(),y=cs.priceToCoordinate(el.handle.price||el.handle.entry)??e.clientY-b.top;
 pull.drag={el,h:{...el.handle},was:el.handle.price,y0:e.clientY,off:y-(e.clientY-b.top),moved:false,id:e.pointerId};
 el.classList.add('held');
}
function pullLetGo(){clearTimeout(pull.hold);pull.hold=0;pull.touch=null}
function pullMove(e){
 if(pull.touch&&e.pointerId===pull.touch.id&&Math.hypot(e.clientX-pull.touch.x,e.clientY-pull.touch.y)>8)pullLetGo();
 const d=pull.drag;if(!d||e.pointerId!==d.id)return;e.preventDefault();
 if(!d.moved&&Math.abs(e.clientY-d.y0)<4)return;d.moved=true;
 const b=$('chart').getBoundingClientRect(),H=b.height-chart.timeScale().height(),y=Math.min(H-2,Math.max(2,e.clientY-b.top+d.off)),raw=cs.coordinateToPrice(y);if(!(raw>0))return;
 d.h.price=+pullClamp(d.h,raw).toFixed(dp(raw));d.el.handle=d.h;pullPaint(d.el);pullShow(d.h);
}
function pullDrop(){const d=pull.drag;pull.drag=null;d?.el.classList.remove('held');pull.line.hidden=pull.zone.hidden=true;return d}
function pullEnd(e,keep){
 if(pull.touch&&e.pointerId===pull.touch.id){const h=pull.touch.el.handle;pullLetGo();if(keep&&h)toast(`Hold the ${h.kind==='tp'?'TP':'SL'} tag, then drag to ${h.price?'move':'set'} it`);return}
 const d=pull.drag;if(!d||e.pointerId!==d.id)return;pullDrop();
 if(!d.moved){pullSync();if(keep)toast(d.was?'Drag this line to move it':`Drag up or down to set ${d.h.kind==='tp'?'take profit':'stop loss'}`);return}
 if(keep)pullSave(d.h,d.h.price);else pullSync();
}
async function pullSave(h,price){
 if(!h)return;
 if(h.draft){$(h.kind).value=price?String(price):'';calc();pullSync();return}
 const p=A()?.pos.find(x=>x.id===h.id);if(!p)return pullSync();
 if(price)pull.saving.set(h.key,price);pullSync();
 const next={id:h.id,tp:p.tp||null,sl:p.sl||null};next[h.kind]=price;
 const word=h.kind==='tp'?'Take profit':'Stop loss';
 await srv('tpsl',next,price?`${word} set at ${fmtP(price)}`:word+' removed');
 pull.saving.delete(h.key);lineKey='-';syncLines();
}
/* Arrow keys nudge by 0.1%, Enter saves, Escape cancels. */
function pullKey(e){
 const el=e.target.closest('.pull');if(!el)return;const h=el.handle;
 if(e.key==='Delete'||e.key==='Backspace'){if(h.price){e.preventDefault();pullSave(h,null)}return}
 if(e.key==='ArrowUp'||e.key==='ArrowDown'){
  e.preventDefault();e.stopPropagation();if(!pull.drag)pull.drag={el,h:{...h},key:true};
  const d=pull.drag,from=d.h.price||d.h.entry,next=from*(1+(e.key==='ArrowUp'?1:-1)*(e.shiftKey?.01:.001));
  d.h.price=+pullClamp(d.h,next).toFixed(dp(next));el.handle=d.h;pullPaint(el);pullShow(d.h);
 }else if(pull.drag?.key&&(e.key==='Enter'||e.key==='Escape')){e.preventDefault();e.stopPropagation();const d=pullDrop();e.key==='Enter'?pullSave(d.h,d.h.price):pullSync()}
}

/* Scrolling on the price scale stretches or squeezes prices around the pointer. The chart library only
   zooms time with the wheel, so for one frame we hand it the wanted range, then hold that range.
   Double-click the scale, press Fit or change market to go back to automatic. */
const priceZoom={want:null,dy:0,y:0,busy:false};
function priceZoomMount(){
 const host=$('chart'),auto=keep=>original=>priceZoom.want?(keep?{priceRange:{minValue:priceZoom.want[0],maxValue:priceZoom.want[1]}}:null):original();
 const apply=()=>{cs.applyOptions({autoscaleInfoProvider:auto(true)});es.applyOptions({autoscaleInfoProvider:auto(false)});sma.applyOptions({autoscaleInfoProvider:auto(false)})};
 const step=()=>{
  const h=host.clientHeight-chart.timeScale().height(),m=cs.priceScale().options().scaleMargins,top=cs.coordinateToPrice(h*m.top),low=cs.coordinateToPrice(h*(1-m.bottom)),at=cs.coordinateToPrice(priceZoom.y);
  const k=Math.exp(Math.max(-1,Math.min(1,priceZoom.dy*.0013)));priceZoom.dy=0;
  const lo=at-(at-low)*k,hi=at+(top-at)*k,span=(hi-lo)/at;
  // Stop before the view gets too flat, too tight or below zero.
  if(![lo,hi].every(Number.isFinite)||!(at>0)||span<2e-5||(span>1.2&&k>1)||lo<=0&&k>1){priceZoom.busy=false;return}
  priceZoom.busy=true;priceZoom.want=[lo,hi];apply();cs.priceScale().applyOptions({autoScale:true});
  requestAnimationFrame(()=>requestAnimationFrame(()=>{cs.priceScale().applyOptions({autoScale:false});priceZoom.want=null;priceZoom.busy=false;glowWake();pullSync();if(priceZoom.dy)step()}));
 };
 host.addEventListener('wheel',e=>{
  const b=host.getBoundingClientRect(),h=host.clientHeight-chart.timeScale().height(),y=e.clientY-b.top;
  if(!candles.length||e.clientX-b.left<chart.timeScale().width()||y>h)return;
  e.preventDefault();e.stopPropagation();
  priceZoom.dy+=e.deltaY*(e.deltaMode===1?33:e.deltaMode===2?400:1);priceZoom.y=y;
  if(!priceZoom.busy)step();
 },{passive:false,capture:true});
 host.addEventListener('dblclick',()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{glowWake();pullSync()})));
}
