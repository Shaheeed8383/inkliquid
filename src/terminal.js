
{
const API='https://api.hyperliquid.xyz/info',WS='wss://api.hyperliquid.xyz/ws',SITE=location.host;
const MAXWIN=25,FEE=.0001,START=10000;
const $=id=>document.getElementById(id),qa=(s,r=document)=>[...r.querySelectorAll(s)];
/*@fx*/
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dp=p=>p>=1000?1:p>=100?2:p>=1?4:p>=.01?5:7;
const nfs=[],digits=(v,min,max)=>(nfs[min*32+max]??=new Intl.NumberFormat('en-US',{minimumFractionDigits:min,maximumFractionDigits:max})).format(v);// one formatter for each shape of number
const fmtP=p=>p==null||!isFinite(p)?'—':digits(+p,Math.min(2,dp(p)),dp(p));
const usd=v=>(v<0?'-$':'$')+digits(Math.abs(v),2,2);
const sgnUsd=v=>(v>=0?'+':'')+usd(v);
const pct=v=>(v>=0?'+':'')+digits(v,0,v>-100&&Math.abs(v)<100?2:1)+'%';
const big=v=>v>=1e9?'$'+(v/1e9).toFixed(2)+'B':v>=1e6?'$'+(v/1e6).toFixed(1)+'M':v>=1e3?'$'+(v/1e3).toFixed(1)+'K':'$'+Math.round(v);
const szf=v=>v>=1e6?(v/1e6).toFixed(2)+'M':v>=1e4?(v/1e3).toFixed(1)+'K':v>=100?v.toFixed(0):v>=1?v.toFixed(2):v.toFixed(4);
const lx=l=>(Math.abs(l-Math.round(l))<.05?Math.round(l):(+l).toFixed(1))+'x';
const toast=m=>{const t=$('toast');t.classList.remove('fill');t.textContent=m;t.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),2800)};
const post=b=>fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(r=>{if(!r.ok)throw Error(r.status);return r.json()});

/* ---------- accounts ---------- */
let store={accts:{},cur:null};
try{const s=JSON.parse(localStorage.getItem('sl_store'));if(s&&s.accts)store=s}catch(e){}
const save=()=>{try{localStorage.setItem('sl_store',JSON.stringify(store))}catch(e){}};
if(store.cur==='guest'){store.cur=null;save()}
if(store.cur==='guest'&&store.accts.guest?.reset<=Date.now()){delete store.accts.guest;store.cur=null}
if(store.cur&&!['p:','s:'].some(prefix=>String(store.cur).startsWith(prefix)))store.cur=null;
let duelCtx=null;
const LOCKI='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',MASKI='<svg class="ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M2 9c0-1.1.9-2 2-2h16a2 2 0 0 1 2 2v1c0 3.9-2.7 7-6 7-1.7 0-3-1-4-2.4C11 16 9.7 17 8 17c-3.3 0-6-3.1-6-7V9zm5.5 1.2c-1.3 0-2.3.6-2.6 1.6 1 .7 2.4.9 3.7.5.5-.2.9-.6.9-1.1-.4-.6-1.1-1-2-1zm9 0c-.9 0-1.6.4-2 1 0 .5.4.9.9 1.1 1.3.4 2.7.2 3.7-.5-.3-1-1.3-1.6-2.6-1.6z"/></svg>';
let myAlias=null;
const privOf=a=>({shadow:a?.priv?.shadow!==false,sealed:a?.priv?.sealed!==false});
const mainAcct=()=>store.accts[store.cur]||null;
const shadowOn=()=>mainAcct()?.type==='privy'&&privOf(mainAcct()).shadow;
const A=()=>duelCtx?duelCtx.sub:(store.accts[store.cur]||null);
function paintAcct(){
  const a=A();$('acctName').textContent=a?(a.priv?.shadow!==false&&!/^shadow/i.test(a.name)?'Shadow · ':'')+a.name:'Log in';
  $('guestUpgrade').hidden=a?.type!=='guest';if(a?.type==='guest'){$('mType').textContent='Guest account';$('mWho').textContent='Practice trades are saved in this browser.';return}if(a){$('mType').textContent='Ranked account';
    $('mWho').textContent='Ink Liquid checks your trades for the leaderboard.';$('nick').value=a.name}
}
$('acctBtn').onclick=e=>{e.stopPropagation();if(!A())return openModal('mLogin');openPriv()};
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))$('menu').classList.remove('open')});
$('nick').onchange=()=>{const v=$('nick').value.trim();if(mainAcct()&&v)srv('name',{name:v},'Name saved')};
const traderSheet=$('traderSheet'),art=$('traderArt');
/* Liquid Passport. Decorative names are local and never change ranked identities. */
const passNames=["Lunar Echo","Neon Mirage","Amber Lynx","Velvet Ghost","Night Raven","Solar Wisp","Violet Ash","Frost Byte","Echo Drift","Astral Fox","Cinder Wolf","Nova Rain","Jade Orbit","Silver Fang","Onyx Rush","Sable Moon","Iris Zero","Cold Ember","Ghost Tide","Indigo Ray","Void Pilot","Rose Cipher","Dusk Falcon","Aqua Viper","Mint Rebel","Opal Hawk","Zenith Arc","Ruby Dusk","Polar Flare","Silent Wave","Azure Mist","Comet Kid","Blaze Rune","Storm Halo","Iron Lotus","Flint Star","Prism Sky","Coral Dash","Night Shift","Pale Tiger","Glitch Cat","Blue Specter","Sonic Dawn","Atlas Bloom","Ivory Bolt","Orbit Sage","Pixel Wolf","Cloud Rift","Lime Shade","Magma Owl","Glass Rose","Cyber Swan","Pearl Flux","Zero Hour","Thunder Ace","Mars Knight","Plasma Bee","Juno Spark","Ember King","Vega Frost","Gold Phantom","Rogue Iris","Crimson Sun","Terra Nova","Shadow Jet","Aurora Hex","Steel Kite","Chaos Mint","Quartz Lion","Ocean Pulse","Velvet Nova","Saturn Soul","Lava Pearl","Stellar Ace"];
let passIndex=0,unusedPass=passNames.map((_,i)=>i).slice(1)
const passObserver=new IntersectionObserver(entries=>entries.forEach(e=>e.target.classList.toggle('lp-seen',e.isIntersecting)))
function fitPass(holder){
 const el=holder.querySelector('[data-part=alias]')
 el.style.fontSize='7.55cqw'
 const max=el.parentElement.clientWidth*.63
 if(max&&el.scrollWidth>max)el.style.fontSize=7.4*max/el.scrollWidth+'cqw'
}
function setPassSide(root,back){
 const card=root.querySelector('.lp-tilter')
 card.classList.toggle('lp-turned',back)
 card.setAttribute('aria-pressed',String(back))
 card.querySelector('.lp-front').setAttribute('aria-hidden',String(back))
 card.querySelector('.lp-back').setAttribute('aria-hidden',String(!back))
 root.querySelector('[data-part=flip]').textContent=back?'↻  Back to codename':root.closest('#hero')?'↻  Flip for sample stats':'↻  Flip for daily stats'
}
function resetPass(root){setPassSide(root,false)}
function clearPass(root){
 resetPass(root)
 root.querySelector('[data-part=alias]').textContent='—'
 qa('.lp-statline b',root).forEach(el=>el.textContent='—')
}
function finishPass(index){
 qa('.lp-holder').forEach(h=>{
  h.dataset.f=index
  qa('.lp-finishes button',h).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
 })
 try{localStorage.setItem('sl_pass_finish',String(index))}catch{}
}
qa('.lp-liquid').forEach(root=>{
 const h=root.querySelector('.lp-holder'),card=root.querySelector('.lp-tilter')
 passObserver.observe(root)
 new ResizeObserver(()=>fitPass(h)).observe(h)
 card.onclick=root.querySelector('[data-part=flip]').onclick=()=>setPassSide(root,!card.classList.contains('lp-turned'))
 qa('.lp-finishes button',h).forEach((b,i)=>b.onclick=()=>finishPass(i))
 card.onpointermove=e=>{
  if(document.documentElement.classList.contains('still')||e.pointerType!=='mouse')return
  const r=h.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/card.offsetHeight
  card.style.cssText='--rx:'+((.5-y)*16)+'deg;--ry:'+((x-.5)*22)+'deg;--x:'+x*100+'%;--y:'+y*100+'%'
 }
 card.onpointerleave=()=>card.removeAttribute('style')
})
try{const finish=Number(localStorage.getItem('sl_pass_finish'));if([0,1,2].includes(finish))finishPass(finish)}catch{}
$('lpRoll').onclick=()=>{
 if(!unusedPass.length)unusedPass=passNames.map((_,i)=>i)
 let j
 do{j=Math.floor(Math.random()*unusedPass.length)}while(unusedPass[j]===passIndex)
 passIndex=unusedPass.splice(j,1)[0]
 const h=$('lpPreview').querySelector('.lp-holder')
 resetPass(h)
 h.querySelector('[data-part=alias]').textContent=passNames[passIndex]
 h.querySelector('[data-part=number]').textContent='SL / '+String(42+passIndex).padStart(4,'0')
 fitPass(h)
}
$('lpLearn').onclick=()=>{$('receiptGuide').open=true;$('receiptGuide').scrollIntoView({block:'center'})}
$('lpPass').onclick=()=>$('lpPreview').scrollIntoView({block:'center'})
$('lpMarkets').onclick=()=>$('hExplore').click()
$('lpSocial').onclick=()=>openBoard()
/* On-demand market snapshots reuse the existing market store. */
let dataRank='vol',favOnly=false
function loadDataView(){
 let rows=byVol().filter(m=>Number.isFinite(m.px)&&m.px>0)
 if(favOnly)rows=rows.filter(m=>(store.fav||[]).includes(m.name))
 $('scopeCount').textContent=rows.length+(favOnly?' starred':' markets')
 const known=rows.filter(m=>m.prev>0),rising=known.filter(m=>chg(m)>0).length,falling=known.filter(m=>chg(m)<0).length,total=known.length||1
 $('breadth').innerHTML=known.length?'<div><span class="up">'+rising+' rising</span><span class="mute">'+(known.length-rising-falling)+' flat</span><span class="dn">'+falling+' falling</span></div><div class="spread"><i style="width:'+rising/total*100+'%"></i><i style="width:'+falling/total*100+'%"></i></div>':''
 if(dataRank!=='vol'){
  const dir=dataRank==='up'?1:-1
  rows=rows.filter(m=>m.prev>0&&chg(m)*dir>0).sort((a,b)=>(chg(b)-chg(a))*dir)
 }
 $('dataSource').textContent='Hyperliquid · Snapshot at '+new Date().toLocaleTimeString()+' · '+$('conn').textContent
 const peak=Math.max(0.01,...rows.slice(0,12).map(m=>Math.abs(chg(m))))
 $('dataRows').scrollTop=0
 $('dataRows').innerHTML=rows.slice(0,12).map(m=>'<button class="dataLine" data-market="'+esc(m.name)+'"><b>'+esc(m.short)+'</b><span>'+fmtP(m.px)+'</span><span class="'+(chg(m)>=0?'up':'dn')+' changeCell" style="--pct:'+Math.min(100,Math.abs(chg(m))/peak)*.94+'%">'+(m.prev?pct(chg(m)):'—')+'</span><span>'+big(m.vol||0)+'</span></button>').join('')||'<p class="empty">'+(favOnly&&!(store.fav||[]).length?'Star a market in Markets to add it here.':dataRank==='vol'?'No prices yet. Refresh when the feed is connected.':'No matching moves in this group.')+'</p>'
}
$('dataOpen').onclick=()=>{loadDataView();openModal('mData')}
$('dataRefresh').onclick=loadDataView
$('dataFav').onclick=()=>{
 favOnly=!favOnly
 $('dataFav').setAttribute('aria-pressed',String(favOnly))
 $('dataFav').textContent=(favOnly?'★':'☆')+' Favourites'
 loadDataView()
}
$('dataSort').onclick=e=>{
 const b=e.target.closest('[data-rank]');if(!b)return
 dataRank=b.dataset.rank
 qa('#dataSort button').forEach(el=>{el.classList.toggle('on',el===b);el.setAttribute('aria-pressed',String(el===b))})
 loadDataView()
}
$('dataRows').onclick=e=>{
 const b=e.target.closest('[data-market]');if(!b)return
 closeModal('mData');select(b.dataset.market);setView(marketView())
}
/* Market breadth is calculated from the same 24h reference as the ticker. */
$('listData').onclick=$('dataOpen').onclick
$('portfolioPassport').onclick=()=>{closeModal('mStats');$('traderCardBtn').click()}
const irisView=document.querySelector('.labStage')
new IntersectionObserver(([e])=>irisView.classList.toggle('lp-running',e.isIntersecting)).observe(irisView)

let signatureVisible=true,signatureRun=0,signatureCache=null;
async function paintSignature(){
 const art=$('signatureArt'),button=$('signatureToggle'),owner=store.cur,run=++signatureRun;
 if(!art||!button)return;
 button.textContent=signatureVisible?'Hide':'Reveal';
 button.setAttribute('aria-pressed',String(signatureVisible));
 art.hidden=!signatureVisible;
 if(!signatureVisible){art.replaceChildren();return}
 if(!owner||!crypto.subtle){art.textContent='Signature unavailable on this device.';return}
 try{
  let bytes=signatureCache?.owner===owner?signatureCache.bytes:null;
  if(!bytes){
   const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('ink-liquid-private-signature-v1|'+owner));
   bytes=new Uint8Array(digest);signatureCache={owner,bytes}
  }
  if(run!==signatureRun||store.cur!==owner||!traderSheet.open)return;
  const hue=190+bytes[0]%91,other=190+bytes[1]%91;
  const f1=2+bytes[2]%4,f2=3+bytes[3]%5,phase=bytes[4]/255*Math.PI*2;
  const paths=[];
  for(let j=0;j<24;j++){
   let d='';
   for(let k=0;k<=100;k++){
    const t=k/100,x=12+276*t,envelope=Math.sin(Math.PI*t);
    const y=44+(j-11.5)*1.05+envelope*(15*Math.sin(t*Math.PI*2*f1+phase+j*.13)+7*Math.cos(t*Math.PI*f2-j*.19));
    d+=(k?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)
   }
   paths.push('<path d="'+d+'" opacity="'+(.38+(j%5)*.12).toFixed(2)+'"/>')
  }
  art.innerHTML='<svg viewBox="0 0 300 88" preserveAspectRatio="none" role="img" aria-label="Unique private Shadow Signature"><defs><linearGradient id="signatureInk"><stop stop-color="hsl('+hue+' 85% 70%)"/><stop offset=".52" stop-color="#f0ddff"/><stop offset="1" stop-color="hsl('+other+' 90% 72%)"/></linearGradient></defs><g fill="none" stroke="url(#signatureInk)" stroke-width=".85">'+paths.join('')+'</g></svg>'
 }catch{art.textContent='Signature unavailable on this device.'}
}
$('signatureToggle').onclick=()=>{signatureVisible=!signatureVisible;paintSignature()};
let cardSession=0;
$('dismissTrader').onclick=()=>traderSheet.close();
traderSheet.addEventListener('close',()=>{signatureRun++;$('signatureArt').replaceChildren();signatureCache=null;cardSession++;clearPass(traderSheet);art.width=1200;art.setAttribute('aria-label','Trader snapshot');$('saveTrader').disabled=true});
function drawTrader(a,sky,logo){
 const ctx=art.getContext('2d'),guest=a.type==='guest',masked=document.body.classList.contains('stealth');
 const alias=guest?'Guest':privOf(a).shadow&&myAlias?myAlias:'Shadow Trader';
 const H=a.hist||[],win=H.filter(h=>h.pnl>0).length,badges=earnedBadges(H);
 const values=masked?['Hidden','Hidden','Hidden']:[String(H.length),H.length?Math.round(100*win/H.length)+'%':'—',H.length?sgnUsd(H.reduce((v,h)=>v+h.pnl,0)):'—'];
 const holder=traderSheet.querySelector('.lp-holder')
 const nameEl=holder.querySelector('[data-part="alias"]')
 nameEl.textContent=masked?'Hidden':alias
 holder.querySelector('[data-part="number"]').textContent=guest?'GUEST':'DAILY'
 holder.querySelectorAll('.lp-statline b').forEach((el,i)=>el.textContent=values[i])
 holder.querySelector('.lp-statline').classList.toggle('longStats',values.some(x=>x.length>10))
 fitPass(holder)
 const kind=guest?'GUEST   /   UNRANKED':'RANKED   /   PAPER';
 const day=new Date().toLocaleDateString('en-US',{timeZone:'America/New_York',month:'short',day:'numeric',year:'numeric'}).toUpperCase();
 const gradient=(x,y,u,v,...colors)=>{const g=ctx.createLinearGradient(x,y,u,v);colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g};
 function label(str,x,y,size,font,color,width=1060){
  ctx.font='700 '+size+'px '+font+', Arial';ctx.fillStyle=color;ctx.fillText(str,x,y,width)
 }
 ctx.fillStyle='#111022';ctx.fillRect(0,0,1200,680);
 if(sky)ctx.drawImage(sky,-100,0,1360,680);
 ctx.fillStyle=gradient(0,0,1140,0,'#080719fc','#090922ba','#08091915');ctx.fillRect(0,0,1200,680);
 ctx.fillStyle=gradient(0,235,0,620,'#09091a00','#09091aed','#080817');ctx.fillRect(0,235,1200,445);
 const foil=gradient(65,0,850,0,'#c2bbff','#fff4db','#ffaedc','#a7f3fe','#d5c7ff');
 ctx.strokeStyle=foil;ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(18,18,1164,644,30);ctx.stroke();
 if(logo)ctx.drawImage(logo,52,46,84,84);
 label('INK LIQUID',logo?145:65,100,34,'Oxanium','#fff');
 label(kind,68,206,30,'JetBrainsMono','#e9c3fc');
 label(alias,62,315,94,'Oxanium',foil,865);
 label('DAILY SNAPSHOT   /   '+day+' ET',68,381,28,'JetBrainsMono','#e3d9f1');
 ctx.fillStyle='#ffffff29';ctx.fillRect(68,419,1060,2);
 ['CLOSED','WIN RATE','REALIZED PNL'].forEach((l,i)=>{
  let x=[68,348,675][i];label(l,x,485,32,'Oxanium','#c3bbdb');
  label(values[i],x,563,56,'JetBrainsMono',i===2&&!masked&&H.length?(values[i][0]==='-'?'#ff889f':'#79f3c9'):'#fff',i===2?448:270)
 });
 if(badges.length)label('BADGES   /   '+badges.slice(0,3).join('   ·   '),68,598,17,'JetBrainsMono','#d6c9ff',1060);
 label('PAPER TRADING   /   INK LIQUID',68,626,24,'JetBrainsMono','#aaa6c6');
 art.setAttribute('aria-label',[alias,kind,day,values[0]+' closed',values[1]+' win rate',values[2]+' realized PnL'].join(', '));
 $('traderNote').textContent=masked?'Stealth is on. Results are hidden.':H.length?'Today’s closed trades. The card leaves out your balance and open positions.':'Close your first trade to see your win rate and realized PnL here.';
}
$('traderCardBtn').onclick=async()=>{
 const a=mainAcct();if(!a)return;
 const owner=store.cur,session=++cardSession;
 $('menu').classList.remove('open');$('saveTrader').disabled=true;
 $('exportView').open=false;traderSheet.showModal();signatureVisible=!document.body.classList.contains('stealth');paintSignature();resetPass(traderSheet);drawTrader(a);
 const load=async url=>{const img=new Image();img.src=url;try{await img.decode();return img}catch{return null}};
 const [sky,logo]=await Promise.all([load('/shadow.webp'),load('/assets/logo-compact.webp'),document.fonts.load('700 94px Oxanium').catch(()=>{}),document.fonts.load('700 47px JetBrainsMono').catch(()=>{})]);
 if(session!==cardSession||!traderSheet.open)return;
 if(store.cur!==owner||!mainAcct()||mainAcct().type!==a.type)return traderSheet.close();
 drawTrader(a,sky,logo);$('saveTrader').disabled=false;
};
$('saveTrader').onclick=()=>{
 const session=cardSession;
 art.toBlob(blob=>{
  if(!blob||session!==cardSession||!traderSheet.open)return;
  const link=document.createElement('a');link.download='Ink-Liquid-Trader.png';link.href=URL.createObjectURL(blob);link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 })
};
$('mPriv').onclick=()=>{$('menu').classList.remove('open');openPriv()};
$('shBtn').onclick=()=>openPriv();
$('mOut').onclick=()=>{if(store.cur?.startsWith('s:')){const t=(sessionStorage.getItem('sl_shadow_token')||localStorage.getItem('sl_shadow_device'));if(t)fetch('/api/shadow/logout',{method:'POST',headers:{authorization:'Bearer '+t,'content-type':'application/json'},body:'{}',keepalive:true}).catch(()=>{});sessionStorage.removeItem('sl_shadow_token');localStorage.removeItem('sl_shadow_device')}else if(SRV()&&PV().logout)PV().logout();store.cur=null;duelCtx=null;clearTimeout(duelEndT);resetDuelWatch();save();$('menu').classList.remove('open');paintAcct();refreshAll();openModal('mLogin')};

/* ---------- modals & nav ---------- */
function openModal(id){const modal=$(id);if(!modal.classList.contains('open')){modal.classList.add('open');glideIn(modal.querySelector('.sheet'))}const f=$(id).querySelector('input')||$(id).querySelector('button:not(.mx)');f&&setTimeout(()=>f.focus({preventScroll:true}),30)}
function closeModal(id){$(id).classList.remove('open')}
qa('.modal').forEach(m=>m.addEventListener('click',e=>{if(e.target===m||e.target.closest('[data-x]'))m.classList.remove('open')}));
document.addEventListener('keydown',e=>{if(e.key==='Escape')qa('.modal.open').forEach(m=>m.classList.remove('open'))});
document.querySelector('nav').onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.go==='lb')return openBoard();
  if(b.dataset.go==='duels')return openDuels();
  if(b.dataset.go==='observatory')return openLab('markets');
  if(b.dataset.go==='stats'){if(!A())return openModal('mLogin');openModal('mStats');requestAnimationFrame(paintStats)}else if(b.dataset.go==='how')openModal('mHow');else if(b.dataset.go==='learn')openModal('mLearn')};
$('bnav').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.v==='home'){location.href='/';return}if(b.dataset.v==='lb')return openBoard();if(b.dataset.v==='duels')return openDuels();if(b.dataset.v==='stats'){if(!A())return openModal('mLogin');openModal('mStats');requestAnimationFrame(paintStats);return}setView(b.dataset.v)};
function glideIn(node){
 if(!node?.animate||document.documentElement.classList.contains('lite')||document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.classList.contains('still'))return;
 node.animate([{opacity:.65,translate:'0 6px'},{opacity:1,translate:'0 0'}],{duration:210,easing:'cubic-bezier(.16,1,.3,1)'});
}
function setView(v){const changed=document.body.dataset.v!==v;if(innerWidth<=760&&document.body.dataset.v!==v)window.scrollTo({top:0,behavior:'instant'});document.body.dataset.v=v;
 if(changed&&innerWidth<=760)glideIn($({markets:'mk',trade:'trMk',chart:'plot',pos:'pos'}[v]));
 if((v==='chart'||v==='pos'||v==='trade')&&cs)requestAnimationFrame(()=>{setAll()});qa('#bnav button').forEach(x=>x.classList.toggle('on',x.dataset.v===v||(x.dataset.v==='trade'&&v==='markets')));if(v==='chart'&&$('bookDetails').open){paintBookSoon()}if(v==='chart'||v==='pos')requestAnimationFrame(()=>chart&&chart.timeScale().scrollToRealTime())}

const marketView=()=>innerWidth<=760?'trade':'chart';
/* ---------- markets ---------- */
let M={},cur='BTC',filt='all',q='',iv='1m',candles=[],side=1,otype='market',tab='pos';
const CMD=new Set(['GOLD','SILVER','CL','OIL','WTI','BRENT','USOIL','UKOIL','NATGAS','NG','COPPER','HG','PLATINUM','PALLADIUM','URANIUM','XAU','XAG','CORN','WHEAT','SOYBEAN','COFFEE','COCOA','SUGAR','COTTON','ALUMINIUM','ALUMINUM','NICKEL','ZINC','LITHIUM']);
const IDX=new Set(['XYZ100','SPX','SP500','US500','NDX','NAS100','US100','NASDAQ','DJI','DOW','US30','RUT','RUSSELL','VIX','DAX','GER40','JP225','NIKKEI','HSI','FTSE','UK100','DXY','EUR','JPY','GBP','EURUSD','USDJPY','GBPUSD','AUD','AUDUSD','CAD','USDCAD','CHF','CNH','INR','MXN','KRW','BRL','TRY','NIFTY','SENSEX']);
const catOf=(dex,s)=>!dex?'crypto':CMD.has(s)?'cmdty':IDX.has(s)?'index':'stocks';
const CATL={crypto:'Crypto',stocks:'Stock',cmdty:'Commodity',index:'Index / FX'};
let DEXES=[null],UNQ={},sortBy='vol';
try{sortBy=JSON.parse(localStorage.getItem('sl_store')||'{}').sort||'vol'}catch(e){}
const req=d=>d?{type:'metaAndAssetCtxs',dex:d}:{type:'metaAndAssetCtxs'};
// Markets this site does not list, by ticker.
const hidden=new Set([['S','T','R','K'].join('')]);
function ingest(dex,meta,ctx,fresh){
  if(meta?.universe?.length)notePriceUpdate();
  meta.universe.forEach((u,i)=>{
    const c=ctx[i];if(!c||u.isDelisted)return;
    const name=!dex||u.name.includes(':')?u.name:dex+':'+u.name,short=name.includes(':')?name.split(':').pop():name,px=+c.markPx||+c.midPx,vol=+c.dayNtlVlm||0;
    if(hidden.has(short))return;
    const m=M[name];
    if(m){m.prev=+c.prevDayPx;m.vol=vol;m.fund=+c.funding;m.oi=+c.openInterest*m.px;return}
    if(!fresh||!(px>0)||(dex&&vol<1000))return;
    M[name]={name,short,dex,cat:catOf(dex,short),px,prev:+c.prevDayPx,vol,fund:+c.funding,oi:+c.openInterest*px,dir:0};
  });
}
async function loadAll(){
 try{const [meta,ctx]=await post(req(null));ingest(null,meta,ctx,true)}catch{}
}
let venuesIn=false,venuesDone;const venuesReady=new Promise(r=>{venuesDone=r});
async function loadVenues(){
 try{
  const pd=await post({type:'perpDexs'});
  DEXES=[null,...(pd||[]).filter(d=>d&&d.name).map(d=>d.name)].slice(0,16)
 }catch{DEXES=[null,'xyz']}
 await Promise.all(DEXES.filter(Boolean).map(d=>post(req(d)).then(([meta,ctx])=>ingest(d,meta,ctx,true)).catch(()=>{})));
 const cnt={};Object.values(M).forEach(m=>{if(m.dex)cnt[m.short]=(cnt[m.short]||0)+1});
 UNQ={};Object.values(M).forEach(m=>{if(m.dex&&cnt[m.short]===1&&!M[m.short])UNQ[m.short]=m.name});
 venuesIn=true;venuesDone();renderList();hdr()
}
async function refreshCtx(){
  await Promise.all(DEXES.map(d=>post(req(d)).then(([meta,ctx])=>ingest(d,meta,ctx,false)).catch(()=>{})));
  renderList();hdr();
}
const chg=m=>m.prev?(m.px/m.prev-1)*100:0;
// Hot: the biggest moves among markets with real trading today.
const hotness=m=>m.vol>=1e6?Math.abs(chg(m))*Math.log10(m.vol):-1/Math.max(1,m.vol);
const byVol=()=>Object.values(M).sort((a,b)=>b.vol-a.vol);
const mlist=()=>{const L=Object.values(M);return sortBy==='chg'?L.sort((a,b)=>chg(b)-chg(a)):sortBy==='dn'?L.sort((a,b)=>chg(a)-chg(b)):sortBy==='hot'?L.sort((a,b)=>hotness(b)-hotness(a)):sortBy==='az'?L.sort((a,b)=>a.short.localeCompare(b.short)||(a.dex||'').localeCompare(b.dex||'')):L.sort((a,b)=>b.vol-a.vol)};
const hue=s=>{let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))%360;return h};
const ini=s=>esc(s.replace(/^k(?=[A-Z])/,'').slice(0,s.length>4?2:3));
const sub=m=>`${CATL[m.cat]}${m.dex?' · '+esc(m.dex):''} · ${big(m.vol||0)}`;
/* ---------- market logos: tries each source in turn, falls back to letters ---------- */
const METAL={GOLD:['Au','#f5c451','#8a5a00'],XAU:['Au','#f5c451','#8a5a00'],PAXG:['Au','#f5c451','#8a5a00'],SILVER:['Ag','#e6e8ec','#6d7380'],XAG:['Ag','#e6e8ec','#6d7380'],COPPER:['Cu','#f0a070','#7a3510'],HG:['Cu','#f0a070','#7a3510'],PLATINUM:['Pt','#dfe3ea','#5d6573'],PALLADIUM:['Pd','#d6dbe3','#59606c'],URANIUM:['U','#c9f27a','#3d6b07'],CL:['Oil','#9aa0a8','#1c1f24'],OIL:['Oil','#9aa0a8','#1c1f24'],WTI:['Oil','#9aa0a8','#1c1f24'],BRENT:['Oil','#9aa0a8','#1c1f24'],USOIL:['Oil','#9aa0a8','#1c1f24'],NATGAS:['Gas','#9ad1ff','#1f4f7a'],NG:['Gas','#9ad1ff','#1f4f7a']};
const MARKET_LOGOS={"crypto:BTC":"token-BTC.svg","crypto:ETH":"token-ETH.svg","crypto:ATOM":"token-ATOM.svg","crypto:DYDX":"token-DYDX.svg","crypto:SOL":"token-SOL-gradient.svg","crypto:AVAX":"token-AVAX.svg","crypto:BNB":"token-BNB.svg","crypto:APE":"token-APE.svg","crypto:OP":"token-OP.svg","crypto:LTC":"token-LTC.svg","crypto:ARB":"token-ARB.svg","crypto:DOGE":"token-DOGE.svg","crypto:SUI":"token-SUI.svg","crypto:PEPE":"token-PEPE.svg","crypto:CRV":"token-CRV.svg","crypto:LDO":"token-LDO.svg","crypto:LINK":"token-LINK.svg","crypto:STX":"token-STX.svg","crypto:CFX":"token-CFX.svg","crypto:GMX":"token-GMX.svg","crypto:SNX":"token-SNX.svg","crypto:XRP":"token-XRP.svg","crypto:BCH":"token-BCH.svg","crypto:APT":"token-APT.svg","crypto:AAVE":"token-AAVE.svg","crypto:COMP":"token-COMP.svg","crypto:YGG":"token-YGG.svg","crypto:TRX":"token-TRX.svg","crypto:SHIB":"token-SHIB.svg","crypto:UNI":"token-UNI.svg","crypto:SEI":"token-SEI.svg","crypto:RUNE":"token-RUNE.svg","crypto:DOT":"token-DOT.svg","crypto:TRB":"token-TRB.svg","crypto:KAS":"token-KAS.svg","crypto:BLUR":"token-BLUR.svg","crypto:TIA":"token-TIA.svg","crypto:BSV":"token-BSV.svg","crypto:ADA":"token-ADA.svg","crypto:MINA":"token-MINA.svg","crypto:POLYX":"token-POLYX.svg","crypto:GAS":"token-GAS.svg","crypto:PENDLE":"token-PENDLE.svg","crypto:FET":"token-FET.svg","crypto:NEAR":"token-NEAR.svg","crypto:MEME":"token-MEME.svg","crypto:ORDI":"token-ORDI.svg","crypto:NEO":"token-NEO.svg","crypto:ZEN":"token-ZEN.svg","crypto:FIL":"token-FIL.svg","crypto:PYTH":"token-PYTH.svg","crypto:SUSHI":"token-SUSHI.svg","crypto:IMX":"token-IMX.svg","crypto:GMT":"token-GMT.svg","crypto:JUP":"token-JUP.svg","crypto:LUNC":"token-LUNC.svg","crypto:RSR":"token-RSR.svg","crypto:GALA":"token-GALA.svg","crypto:CAKE":"token-CAKE.svg","crypto:PEOPLE":"token-PEOPLE.svg","crypto:ENS":"token-ENS.svg","crypto:ETC":"token-ETC.svg","crypto:UMA":"token-UMA.svg","crypto:TAO":"token-TAO.svg","crypto:AR":"token-AR.svg","crypto:MNT":"token-MNT.svg","crypto:HBAR":"token-HBAR.svg","crypto:POPCAT":"token-POPCAT.svg","crypto:POL":"token-POL.svg","crypto:CELO":"token-CELO.svg","crypto:XLM":"token-XLM.svg","crypto:SAND":"token-SAND.svg","crypto:IOTA":"token-IOTA.svg","crypto:ALGO":"token-ALGO.svg","crypto:MOVE":"token-MOVE.svg","crypto:SPX":"token-SPX.svg","crypto:LAYER":"token-LAYER.svg","crypto:PAXG":"token-PAXG.svg","crypto:SOPH":"token-SOPH.svg","crypto:SKY":"token-SKY.svg","crypto:APEX":"token-APEX.svg","crypto:ZEC":"token-ZEC.svg","crypto:MET":"token-MET.svg","crypto:CC":"token-CC.svg","crypto:ICP":"token-ICP.svg","crypto:FOGO":"token-FOGO.svg","crypto:LIT":"token-LIT.svg","crypto:XMR":"token-XMR.svg","crypto:AXS":"token-AXS.svg","crypto:DASH":"token-DASH.svg","crypto:GRAM":"token-GRAM.svg","stock:TSLA":"brand-TSLA.svg","stock:NVDA":"brand-NVDA.svg","stock:HOOD":"brand-HOOD.svg","stock:INTC":"brand-INTC.svg","stock:PLTR":"brand-PLTR.svg","stock:COIN":"brand-COIN.svg","stock:META":"brand-META.svg","stock:AAPL":"brand-AAPL.svg","stock:GOOGL":"brand-GOOGL.svg","stock:AMD":"brand-AMD.svg","stock:MSTR":"brand-MSTR.svg","stock:CRCL":"brand-CRCL.svg","stock:NFLX":"brand-NFLX.svg","stock:BABA":"brand-BABA.svg","stock:NKE":"brand-NKE.svg","stock:ZM":"brand-ZM.svg","stock:EBAY":"brand-EBAY.svg","stock:ARM":"brand-ARM.svg","stock:BB":"brand-BB.svg","stock:DELL":"brand-DELL.svg","stock:AVGO":"brand-AVGO.svg","stock:NOK":"brand-NOK.svg","stock:QCOM":"brand-QCOM.svg","stock:GEV":"brand-GEV.svg","stock:NET":"brand-NET.svg","stock:RDDT":"brand-RDDT.svg","stock:ACN":"brand-ACN.svg","stock:TTWO":"brand-TTWO.svg","stock:PANW":"brand-PANW.svg","stock:SNOW":"brand-SNOW.svg","stock:SMCI":"brand-SMCI.svg","stock:RBLX":"brand-RBLX.svg","stock:XIAOMI":"brand-XIAOMI.svg","stock:HYUNDAI":"brand-HYUNDAI.svg","stock:JIO":"brand-JIO.svg","stock:NOKIA":"brand-NOKIA.svg","stock:STX":"brand-STX.svg","stock:COINBASE":"brand-COINBASE.svg","crypto:INJ":"hl-INJ.svg","crypto:JTO":"hl-JTO.svg","crypto:SUPER":"hl-SUPER.svg","crypto:ZRO":"hl-ZRO.svg","crypto:ACE":"hl-ACE.svg","crypto:WLD":"hl-WLD.svg","crypto:BIGTIME":"hl-BIGTIME.svg","crypto:MANTA":"hl-MANTA.svg","crypto:XAI":"hl-XAI.svg","crypto:BANANA":"hl-BANANA.svg","crypto:WIF":"hl-WIF.svg","crypto:W":"hl-W.svg","crypto:ALT":"hl-ALT.svg","crypto:ONDO":"hl-ONDO.svg","crypto:ENA":"hl-ENA.svg","crypto:ETHFI":"hl-ETHFI.svg","crypto:DYM":"hl-DYM.svg","crypto:TNSR":"hl-TNSR.svg","crypto:MERL":"hl-MERL.svg","crypto:BOME":"hl-BOME.svg","crypto:ZETA":"hl-ZETA.svg","crypto:SAGA":"hl-SAGA.svg","crypto:RENDER":"hl-RENDER.svg","crypto:ZK":"hl-ZK.svg","crypto:REZ":"hl-REZ.svg","crypto:EIGEN":"hl-EIGEN.svg","crypto:TURBO":"hl-TURBO.svg","crypto:BRETT":"hl-BRETT.svg","crypto:GOAT":"hl-GOAT.svg","crypto:MOODENG":"hl-MOODENG.svg","crypto:IO":"hl-IO.svg","crypto:HMSTR":"hl-HMSTR.svg","crypto:NOT":"hl-NOT.svg","crypto:HYPE":"hl-HYPE.svg","crypto:GRASS":"hl-GRASS.svg","crypto:PURR":"hl-PURR.svg","crypto:VIRTUAL":"hl-VIRTUAL.svg","crypto:FARTCOIN":"hl-FARTCOIN.svg","crypto:PENGU":"hl-PENGU.svg","crypto:BIO":"hl-BIO.svg","crypto:GRIFFAIN":"hl-GRIFFAIN.svg","crypto:ME":"hl-ME.svg","crypto:AIXBT":"hl-AIXBT.svg","crypto:PNUT":"hl-PNUT.svg","crypto:USUAL":"hl-USUAL.svg","crypto:NIL":"hl-NIL.svg","crypto:S":"hl-S.svg","crypto:KAITO":"hl-KAITO.svg","crypto:MORPHO":"hl-MORPHO.svg","crypto:BERA":"hl-BERA.svg","crypto:VVV":"hl-VVV.svg","crypto:BABY":"hl-BABY.svg","crypto:TRUMP":"hl-TRUMP.svg","crypto:WCT":"hl-WCT.svg","crypto:HYPER":"hl-HYPER.svg","crypto:MELANIA":"hl-MELANIA.svg","crypto:ANIME":"hl-ANIME.svg","crypto:LINEA":"hl-LINEA.svg","crypto:WLFI":"hl-WLFI.svg","crypto:XPL":"hl-XPL.svg","crypto:RESOLV":"hl-RESOLV.svg","crypto:INIT":"hl-INIT.svg","crypto:SYRUP":"hl-SYRUP.svg","crypto:PROVE":"hl-PROVE.svg","crypto:AVNT":"hl-AVNT.svg","crypto:PUMP":"hl-PUMP.svg","crypto:NXPC":"hl-NXPC.svg","crypto:ASTER":"hl-ASTER.svg","crypto:ZORA":"hl-ZORA.svg","crypto:HEMI":"hl-HEMI.svg","crypto:MON":"hl-MON.svg","crypto:STBL":"hl-STBL.svg","crypto:AZTEC":"hl-AZTEC.svg","crypto:2Z":"hl-2Z.svg","crypto:CHIP":"hl-CHIP.svg","crypto:0G":"hl-0G.svg","crypto:MEGA":"hl-MEGA.svg","crypto:STABLE":"hl-STABLE.svg","crypto:SKR":"hl-SKR.svg","crypto:AERO":"hl-AERO.svg","crypto:CASHCAT":"hl-CASHCAT.svg","crypto:XTEN":"hl-XTEN.svg","crypto:USELESS":"hl-USELESS.svg","crypto:PONS":"hl-PONS.svg","venue:io:NBIS":"venue-io-NBIS.svg","venue:io:GPRO":"venue-io-GPRO.svg","venue:io:SNDK":"venue-io-SNDK.svg","venue:io:ANTH":"venue-io-ANTH.svg","venue:io:OAI":"venue-io-OAI.svg","venue:para:CIEN":"venue-para-CIEN.svg","venue:para:RDDT":"venue-para-RDDT.svg","venue:para:AAOI":"venue-para-AAOI.svg","venue:para:UNITREE":"venue-para-UNITREE.svg","venue:para:VST":"venue-para-VST.svg","venue:para:TER":"venue-para-TER.svg","venue:para:IREN":"venue-para-IREN.svg","venue:para:STX":"venue-para-STX.svg","venue:para:NET":"venue-para-NET.svg","venue:para:GLW":"venue-para-GLW.svg","venue:para:LRCX":"venue-para-LRCX.svg","venue:para:BTCD":"venue-para-BTCD.svg","venue:para:TOTAL2":"venue-para-TOTAL2.svg","venue:para:CRDO":"venue-para-CRDO.svg","venue:para:COHR":"venue-para-COHR.svg","venue:para:AVGO":"venue-para-AVGO.svg","venue:xyz:RBLX":"venue-xyz-RBLX.svg","venue:xyz:TQQQ":"venue-xyz-TQQQ.svg","venue:xyz:SOXS":"venue-xyz-SOXS.svg","venue:xyz:SMCI":"venue-xyz-SMCI.svg","venue:xyz:SNOW":"venue-xyz-SNOW.svg","venue:xyz:PANW":"venue-xyz-PANW.svg","venue:xyz:ICE":"venue-xyz-ICE.svg","venue:xyz:ANT":"venue-xyz-ANT.svg","venue:para:OTHERS":"venue-para-OTHERS.svg","venue:xyz:TTWO":"venue-xyz-TTWO.svg","venue:xyz:MUU":"venue-xyz-MUU.svg","venue:xyz:JIO":"venue-xyz-JIO.svg","venue:xyz:RELIANCE":"venue-xyz-RELIANCE.svg","venue:xyz:TWST":"venue-xyz-TWST.svg","venue:xyz:GLW":"venue-xyz-GLW.svg","venue:xyz:UMC":"venue-xyz-UMC.svg","venue:xyz:CAMBRICON":"venue-xyz-CAMBRICON.svg","venue:xyz:LRCX":"venue-xyz-LRCX.svg","venue:xyz:TLT":"venue-xyz-TLT.svg","venue:xyz:HO":"venue-xyz-HO.svg","venue:xyz:CVX":"venue-xyz-CVX.svg","venue:xyz:SNXX":"venue-xyz-SNXX.svg","venue:xyz:AAOI":"venue-xyz-AAOI.svg","venue:xyz:RDDT":"venue-xyz-RDDT.svg","venue:xyz:CRWD":"venue-xyz-CRWD.svg","venue:xyz:BMNR":"venue-xyz-BMNR.svg","venue:xyz:NET":"venue-xyz-NET.svg","venue:xyz:IREN":"venue-xyz-IREN.svg","venue:xyz:MAGS":"venue-xyz-MAGS.svg","venue:xyz:SOXL":"venue-xyz-SOXL.svg","venue:xyz:NCLD":"venue-xyz-NCLD.svg","venue:xyz:LYTE":"venue-xyz-LYTE.svg","venue:xyz:KORU":"venue-xyz-KORU.svg","venue:xyz:CXMT":"venue-xyz-CXMT.svg","venue:xyz:GEV":"venue-xyz-GEV.svg","venue:xyz:SKHY":"venue-xyz-SKHY.svg","venue:xyz:SHAZ":"venue-xyz-SHAZ.svg","venue:xyz:UNITREE":"venue-xyz-UNITREE.svg","venue:xyz:AMAT":"venue-xyz-AMAT.svg","venue:xyz:STRC":"venue-xyz-STRC.svg","venue:xyz:ZHIPU":"venue-xyz-ZHIPU.svg","venue:xyz:NOK":"venue-xyz-NOK.svg","venue:xyz:SMH":"venue-xyz-SMH.svg","venue:xyz:WDC":"venue-xyz-WDC.svg","venue:xyz:NBIS":"venue-xyz-NBIS.svg","venue:xyz:NOW":"venue-xyz-NOW.svg","venue:xyz:IBM":"venue-xyz-IBM.svg","venue:xyz:DELL":"venue-xyz-DELL.svg","venue:xyz:QNT":"venue-xyz-QNT.svg","venue:xyz:BB":"venue-xyz-BB.svg","venue:xyz:MINIMAX":"venue-xyz-MINIMAX.svg","venue:xyz:ASML":"venue-xyz-ASML.svg","venue:xyz:SPCX":"venue-xyz-SPCX.svg","venue:xyz:GBP":"venue-xyz-GBP.svg","venue:xyz:ZM":"venue-xyz-ZM.svg","venue:xyz:NIFTY":"venue-xyz-NIFTY.svg","venue:xyz:EWZ":"venue-xyz-EWZ.svg","venue:xyz:CBRS":"venue-xyz-CBRS.svg","venue:xyz:DRAM":"venue-xyz-DRAM.svg","venue:xyz:MRVL":"venue-xyz-MRVL.svg","venue:xyz:BX":"venue-xyz-BX.svg","venue:xyz:XLE":"venue-xyz-XLE.svg","venue:xyz:RKLB":"venue-xyz-RKLB.svg","venue:xyz:LITE":"venue-xyz-LITE.svg","venue:xyz:SP500":"venue-xyz-SP500.svg","venue:xyz:DKNG":"venue-xyz-DKNG.svg","venue:xyz:BRENTOIL":"venue-xyz-BRENTOIL.svg","venue:xyz:HIMS":"venue-xyz-HIMS.svg","venue:xyz:EWJ":"venue-xyz-EWJ.svg","venue:xyz:JP225":"venue-xyz-JP225.svg","venue:xyz:KIOXIA":"venue-xyz-KIOXIA.svg","venue:xyz:SOFTBANK":"venue-xyz-SOFTBANK.svg","venue:xyz:EWY":"venue-xyz-EWY.svg","venue:xyz:HYUNDAI":"venue-xyz-HYUNDAI.svg","venue:xyz:GME":"venue-xyz-GME.svg","venue:xyz:PALLADIUM":"venue-xyz-PALLADIUM.svg","venue:xyz:CRWV":"venue-xyz-CRWV.svg","venue:xyz:USAR":"venue-xyz-USAR.svg","venue:xyz:PLATINUM":"venue-xyz-PLATINUM.svg","venue:xyz:SMSN":"venue-xyz-SMSN.svg","venue:xyz:CL":"venue-xyz-CL.svg","venue:xyz:BABA":"venue-xyz-BABA.svg","venue:xyz:RIVN":"venue-xyz-RIVN.svg","venue:xyz:KR200":"venue-xyz-KR200.svg","venue:xyz:EUR":"venue-xyz-EUR.svg","venue:xyz:SILVER":"venue-xyz-SILVER.svg","venue:xyz:JPY":"venue-xyz-JPY.svg","venue:xyz:TSM":"venue-xyz-TSM.svg","venue:xyz:SKHX":"venue-xyz-SKHX.svg","venue:xyz:COST":"venue-xyz-COST.svg","venue:xyz:NFLX":"venue-xyz-NFLX.svg","venue:xyz:CRCL":"venue-xyz-CRCL.svg","venue:xyz:MSTR":"venue-xyz-MSTR.svg","venue:xyz:SNDK":"venue-xyz-SNDK.svg","venue:xyz:AMD":"venue-xyz-AMD.svg","venue:xyz:MU":"venue-xyz-MU.svg","venue:xyz:AMZN":"venue-xyz-AMZN.svg","venue:xyz:GOOGL":"venue-xyz-GOOGL.svg","venue:xyz:ORCL":"venue-xyz-ORCL.svg","venue:xyz:MSFT":"venue-xyz-MSFT.svg","venue:xyz:AAPL":"venue-xyz-AAPL.svg","venue:xyz:COIN":"venue-xyz-COIN.svg","venue:xyz:PLTR":"venue-xyz-PLTR.svg","venue:xyz:LLY":"venue-xyz-LLY.svg","venue:xyz:INTC":"venue-xyz-INTC.svg","venue:xyz:HOOD":"venue-xyz-HOOD.svg","venue:xyz:GOLD":"venue-xyz-GOLD.svg","venue:xyz:NVDA":"venue-xyz-NVDA.svg","venue:xyz:TSLA":"venue-xyz-TSLA.svg","venue:xyz:XYZ100":"venue-xyz-XYZ100.svg","venue:xyz:META":"venue-xyz-META.svg","venue:xyz:AVGO":"venue-para-AVGO.svg","venue:xyz:STX":"venue-para-STX.svg","venue:xyz:COHR":"venue-para-COHR.svg","venue:para:CRWD":"venue-xyz-CRWD.svg","venue:para:SMCI":"venue-xyz-SMCI.svg","venue:para:ANTH":"venue-io-ANTH.svg","venue:para:TTWO":"venue-xyz-TTWO.svg","venue:para:SMH":"venue-xyz-SMH.svg","venue:io:EWY":"venue-xyz-EWY.svg","venue:io:DRAM":"venue-xyz-DRAM.svg","venue:io:NVDA":"venue-xyz-NVDA.svg","venue:io:SKHX":"venue-xyz-SKHX.svg","venue:io:AAPL":"venue-xyz-AAPL.svg","venue:io:CRCL":"venue-xyz-CRCL.svg","venue:io:GOOGL":"venue-xyz-GOOGL.svg","venue:io:MU":"venue-xyz-MU.svg","venue:io:META":"venue-xyz-META.svg","venue:io:INTC":"venue-xyz-INTC.svg","venue:io:AMD":"venue-xyz-AMD.svg","venue:io:SOXS":"venue-xyz-SOXS.svg","venue:io:SOXL":"venue-xyz-SOXL.svg","venue:para:CIFR":"quote-CIFR.png","venue:para:GDX":"quote-GDX.png","venue:para:DRV":"quote-DRV.png","venue:io:NVDL":"quote-NVDL.png","venue:io:IONQ":"quote-IONQ.png","venue:para:SOFI":"quote-SOFI.png","venue:para:IGV":"quote-IGV.png","venue:xyz:KRE":"quote-KRE.png","venue:para:MELI":"quote-MELI.png","venue:xyz:APP":"quote-APP.png","venue:xyz:WULF":"quote-WULF.png","venue:xyz:XBI":"quote-XBI.png","venue:xyz:MRNA":"quote-MRNA.png","venue:xyz:BE":"quote-BE.png","venue:xyz:EWT":"quote-EWT.png","venue:xyz:BIRD":"quote-BIRD.png","venue:xyz:URNM":"quote-URNM.png","venue:kFLOKI":"quote-FLOKI.svg","venue:kBONK":"quote-BONK.svg","venue:kNEIRO":"quote-NEIRO.svg","venue:xyz:COPPER":"badge-COPPER.svg","venue:xyz:NATGAS":"badge-NATGAS.svg","venue:xyz:PURRDAT":"badge-PURRDAT.svg","venue:xyz:BOT":"badge-BOT.svg","venue:xyz:GIGADEV":"badge-GIGADEV.svg","venue:xyz:KSTR":"badge-KSTR.svg","venue:xyz:SHEIN":"badge-SHEIN.svg","venue:para:10Y":"badge-10Y.svg","venue:para:ANSEM":"badge-ANSEM.svg","venue:para:30Y":"badge-30Y.svg","venue:para:2Y":"badge-2Y.svg","venue:para:TREAD":"badge-TREAD.svg","venue:para:HYPE2":"badge-HYPE2.svg","venue:para:VAR":"badge-VAR.svg","venue:mkts:BVIV":"badge-BVIV.svg","venue:io:TCNT":"badge-TCNT.svg","venue:io:PRL":"badge-PRL.svg"};
const CORE_LOGOS={"BTC":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 32 32\"><g fill=\"none\" fill-rule=\"evenodd\"><circle cx=\"16\" cy=\"16\" r=\"16\" fill=\"#F7931A\"/><path fill=\"#FFF\" fill-rule=\"nonzero\" d=\"M23.189 14.02c.314-2.096-1.283-3.223-3.465-3.975l.708-2.84-1.728-.43-.69 2.765c-.454-.114-.92-.22-1.385-.326l.695-2.783L15.596 6l-.708 2.839c-.376-.086-.746-.17-1.104-.26l.002-.009-2.384-.595-.46 1.846s1.283.294 1.256.312c.7.175.826.638.805 1.006l-.806 3.235c.048.012.11.03.18.057l-.183-.045-1.13 4.532c-.086.212-.303.531-.793.41.018.025-1.256-.313-1.256-.313l-.858 1.978 2.25.561c.418.105.828.215 1.231.318l-.715 2.872 1.727.43.708-2.84c.472.127.93.245 1.378.357l-.706 2.828 1.728.43.715-2.866c2.948.558 5.164.333 6.097-2.333.752-2.146-.037-3.385-1.588-4.192 1.13-.26 1.98-1.003 2.207-2.538zm-3.95 5.538c-.533 2.147-4.148.986-5.32.695l.95-3.805c1.172.293 4.929.872 4.37 3.11zm.535-5.569c-.487 1.953-3.495.96-4.47.717l.86-3.45c.975.243 4.118.696 3.61 2.733z\"/></g></svg>","ETH":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 32 32\"><g fill=\"none\" fill-rule=\"evenodd\"><circle cx=\"16\" cy=\"16\" r=\"16\" fill=\"#627EEA\"/><g fill=\"#FFF\" fill-rule=\"nonzero\"><path fill-opacity=\".602\" d=\"M16.498 4v8.87l7.497 3.35z\"/><path d=\"M16.498 4L9 16.22l7.498-3.35z\"/><path fill-opacity=\".602\" d=\"M16.498 21.968v6.027L24 17.616z\"/><path d=\"M16.498 27.995v-6.028L9 17.616z\"/><path fill-opacity=\".2\" d=\"M16.498 20.573l7.497-4.353-7.497-3.348z\"/><path fill-opacity=\".602\" d=\"M9 16.22l7.498 4.353v-7.701z\"/></g></g></svg>","SOL":"<svg width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" xmlns=\"http://www.w3.org/2000/svg\"><defs><linearGradient id=\"sol\" x1=\"0%\" y1=\"100%\" x2=\"100%\" y2=\"0%\"><stop stop-color=\"#14F195\"/><stop offset=\".52\" stop-color=\"#7AA2FF\"/><stop offset=\"1\" stop-color=\"#9945FF\"/></linearGradient></defs><g fill=\"none\"><circle fill=\"#101018\" cx=\"16\" cy=\"16\" r=\"16\"/><path d=\"M9.925 19.687a.59.59 0 01.415-.17h14.366a.29.29 0 01.207.497l-2.838 2.815a.59.59 0 01-.415.171H7.294a.291.291 0 01-.207-.498l2.838-2.815zm0-10.517A.59.59 0 0110.34 9h14.366c.261 0 .392.314.207.498l-2.838 2.815a.59.59 0 01-.415.17H7.294a.291.291 0 01-.207-.497L9.925 9.17zm12.15 5.225a.59.59 0 00-.415-.17H7.294a.291.291 0 00-.207.498l2.838 2.815c.11.109.26.17.415.17h14.366a.291.291 0 00.207-.498l-2.838-2.815z\" fill=\"url(#sol)\"/></g></svg>","XRP":"<svg width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" xmlns=\"http://www.w3.org/2000/svg\"><g fill=\"none\"><circle cx=\"16\" cy=\"16\" r=\"16\" fill=\"#23292F\"/><path d=\"M23.07 8h2.89l-6.015 5.957a5.621 5.621 0 01-7.89 0L6.035 8H8.93l4.57 4.523a3.556 3.556 0 004.996 0L23.07 8zM8.895 24.563H6l6.055-5.993a5.621 5.621 0 017.89 0L26 24.562h-2.895L18.5 20a3.556 3.556 0 00-4.996 0l-4.61 4.563z\" fill=\"#FFF\"/></g></svg>","BNB":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 32 32\"><g fill=\"none\"><circle cx=\"16\" cy=\"16\" r=\"16\" fill=\"#F3BA2F\"/><path fill=\"#FFF\" d=\"M12.116 14.404L16 10.52l3.886 3.886 2.26-2.26L16 6l-6.144 6.144 2.26 2.26zM6 16l2.26-2.26L10.52 16l-2.26 2.26L6 16zm6.116 1.596L16 21.48l3.886-3.886 2.26 2.259L16 26l-6.144-6.144-.003-.003 2.263-2.257zM21.48 16l2.26-2.26L26 16l-2.26 2.26L21.48 16zm-3.188-.002h.002V16L16 18.294l-2.291-2.29-.004-.004.004-.003.401-.402.195-.195L16 13.706l2.293 2.293z\"/></g></svg>","DOGE":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 32 32\"><g fill=\"none\" fill-rule=\"evenodd\"><circle cx=\"16\" cy=\"16\" r=\"16\" fill=\"#C3A634\"/><path fill=\"#FFF\" d=\"M13.248 14.61h4.314v2.286h-4.314v4.818h2.721c1.077 0 1.958-.145 2.644-.437.686-.291 1.224-.694 1.615-1.21a4.4 4.4 0 00.796-1.815 11.4 11.4 0 00.21-2.252 11.4 11.4 0 00-.21-2.252 4.396 4.396 0 00-.796-1.815c-.391-.516-.93-.919-1.615-1.21-.686-.292-1.567-.437-2.644-.437h-2.721v4.325zm-2.766 2.286H9v-2.285h1.482V8h6.549c1.21 0 2.257.21 3.142.627.885.419 1.607.99 2.168 1.715.56.724.977 1.572 1.25 2.543.273.971.409 2.01.409 3.115a11.47 11.47 0 01-.41 3.115c-.272.97-.689 1.819-1.25 2.543-.56.725-1.282 1.296-2.167 1.715-.885.418-1.933.627-3.142.627h-6.549v-7.104z\"/></g></svg>","SUI":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" fill=\"none\" viewBox=\"0 0 24 24\" class=\"web3icons\">\n    <path fill=\"#4BA2FF\" d=\"M16.129 10.508a5.44 5.44 0 0 1 1.148 3.356 5.47 5.47 0 0 1-1.18 3.399l-.064.079-.015-.106a5 5 0 0 0-.053-.26c-.37-1.656-1.567-3.08-3.547-4.234-1.334-.773-2.102-1.705-2.303-2.763a4.1 4.1 0 0 1 .159-1.97c.15-.494.385-.96.694-1.376l.773-.963a.333.333 0 0 1 .518 0zm1.217-.963L12.19 3.092a.243.243 0 0 0-.38 0L6.652 9.55l-.016.016a7.1 7.1 0 0 0-1.519 4.404C5.118 17.85 8.2 21 12 21s6.881-3.15 6.881-7.03a7.1 7.1 0 0 0-1.519-4.404zm-9.46.942.461-.577.016.106.037.254c.302 1.604 1.366 2.938 3.15 3.97 1.55.905 2.45 1.943 2.71 3.081.106.476.127.942.08 1.35v.026l-.022.01c-.72.36-1.513.547-2.318.546-2.912 0-5.278-2.414-5.278-5.389 0-1.275.434-2.45 1.165-3.377\"/>\n</svg>","AVAX":"<svg width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" xmlns=\"http://www.w3.org/2000/svg\"><g fill=\"none\" fill-rule=\"evenodd\"><circle fill=\"#E84142\" fill-rule=\"nonzero\" cx=\"16\" cy=\"16\" r=\"16\"/><path d=\"M11.518 22.75H8.49c-.636 0-.95 0-1.142-.123A.77.77 0 017 22.025c-.012-.226.145-.503.46-1.055l7.472-13.193c.318-.56.48-.84.682-.944a.77.77 0 01.698 0c.203.104.364.384.682.944l1.536 2.686.008.014c.343.6.517.906.593 1.226a2.26 2.26 0 010 1.066c-.076.323-.249.63-.597 1.24l-3.926 6.95-.01.017c-.346.606-.52.913-.764 1.145a2.284 2.284 0 01-.93.54c-.319.089-.675.089-1.387.089zm7.643 0h4.336c.64 0 .962 0 1.154-.126a.768.768 0 00.348-.607c.011-.219-.142-.484-.443-1.005l-.032-.054-2.172-3.722-.025-.042c-.305-.517-.46-.778-.657-.879a.762.762 0 00-.693 0c-.2.104-.36.377-.678.925l-2.165 3.722-.007.013c-.317.548-.476.821-.464 1.046a.777.777 0 00.348.606c.188.123.51.123 1.15.123z\" fill=\"#FFF\"/></g></svg>","LINK":"<svg width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" xmlns=\"http://www.w3.org/2000/svg\"><g fill=\"none\"><circle fill=\"#2A5ADA\" cx=\"16\" cy=\"16\" r=\"16\"/><path d=\"M16 6l-1.799 1.055L9.3 9.945 7.5 11v10l1.799 1.055 4.947 2.89L16.045 26l1.799-1.055 4.857-2.89L24.5 21V11l-1.799-1.055-4.902-2.89L16 6zm-4.902 12.89v-5.78L16 10.22l4.902 2.89v5.78L16 21.78l-4.902-2.89z\" fill=\"#FFF\"/></g></svg>"};
const sym=m=>m.short.replace(/^k(?=[A-Z])/,'').toUpperCase();
function localLogo(m){
 const key=sym(m);
 const file=MARKET_LOGOS['venue:'+m.name]||MARKET_LOGOS[(m.cat==='crypto'?'crypto:':'stock:')+key];
 return file?'/assets/markets/'+file:null;
}
const logoObserver='IntersectionObserver' in window?new IntersectionObserver(entries=>{
 for(const entry of entries){
  const img=entry.target;
  if(!img.isConnected){logoObserver.unobserve(img);continue}
  if(entry.isIntersecting){logoObserver.unobserve(img);img.src=img.dataset.logoSrc}
 }
},{rootMargin:'100px'}):null;
function paintBadge(el,m){
 el.classList.remove('has','wh','mt','fallback');const old=el.querySelector('img');if(old){logoObserver?.unobserve(old);old.remove()}
 const mt=METAL[sym(m)];
 if(mt&&m.dex&&!localLogo(m)){el.textContent=mt[0];el.classList.add('mt');el.style.setProperty('--m1',mt[1]);el.style.setProperty('--m2',mt[2]);return}
 const core=!m.dex&&m.cat==='crypto'?CORE_LOGOS[sym(m)]:null;
 if(core){el.innerHTML=ownIds(core);el.classList.remove('fallback');el.classList.add('has');return}
 const src=localLogo(m);
 el.textContent=sym(m).slice(0,3);
 el.classList.add('fallback');
 if(!src)return;
 const img=document.createElement('img');
 img.alt='';img.decoding='async';img.loading='eager';
 img.onload=()=>{
   if(img.parentNode!==el)return;
   el.classList.remove('fallback');el.classList.add('has');
   el.classList.toggle('wh',/\/(brand-|quote-.*\.png)/.test(src));
 };
 img.onerror=()=>img.remove();
 el.appendChild(img);if(logoObserver){img.dataset.logoSrc=src;logoObserver.observe(img)}else img.src=src;
}
function hydrateBadges(root){
 qa('.badge[data-b]',root).forEach(el=>{
   const m=M[el.dataset.b];if(m)paintBadge(el,m);
 });
}
function badgeHTML(m){
 return `<span class="badge fallback" data-b="${esc(m.name)}" style="--h:${hue(m.short)}">${ini(m.short)}</span>`;
}
function renderPins(){
 const fav=store.fav||[],p=$('pin'),active=fav.includes(cur);
 p.disabled=!M[cur];p.textContent=active?'★ Watching':'☆ Watch';p.setAttribute('aria-pressed',String(active));
 const rail=$('rail'),left=rail.scrollLeft;
 rail.innerHTML=fav.filter(n=>M[n]).map(n=>'<button class="'+(n===cur?'active':'')+'" data-market="'+esc(n)+'">'+esc(M[n].short)+' <span class="num" data-px="'+esc(n)+'">'+fmtP(M[n].px)+'</span> <span class="num '+(chg(M[n])>=0?'up':'dn')+'" data-ch="'+esc(n)+'">'+pct(chg(M[n]))+'</span></button>').join('')||'<small>Star markets to keep them here</small>';
 rail.scrollLeft=left
}
$('pin').onclick=()=>{if(!M[cur])return;const fav=store.fav||[];store.fav=fav.includes(cur)?fav.filter(n=>n!==cur):[cur,...fav];save();renderList();$('rail').scrollLeft=0};
$('rail').onclick=e=>{const b=e.target.closest('[data-market]');if(b)select(b.dataset.market)};
// Keep price paints proportional to visible rows. Trading still processes every tick.
const visibleQuotes=new Set();
function paintQuote(row){
 const m=M[row.dataset.n];if(!m)return;
 const price=row.querySelector('[data-px]'),change=row.querySelector('[data-ch]');
 const p=fmtP(m.px),c=chg(m),label=pct(c);
 updateQuote(price,p,m);
 if(change.textContent!==label)change.textContent=label;
 change.classList.toggle('up',c>=0);change.classList.toggle('dn',c<0);
}
const quotesObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
 for(const e of entries){
  if(e.isIntersecting&&e.target.isConnected){visibleQuotes.add(e.target);paintQuote(e.target)}
  else visibleQuotes.delete(e.target);
 }
},{rootMargin:'160px'}):null;
function renderList(){
  renderPins();
  const favs=store.fav||[],all=Object.keys(M).length;
  const L=mlist().filter(m=>(filt==='all'||(filt==='fav'?favs.includes(m.name):m.cat===filt))&&(!q||m.short.toLowerCase().includes(q)||(m.dex||'').includes(q)));
  $('mkCount').textContent=L.length===all?`${all} markets`:`${L.length} of ${all}`;$('q').placeholder=`Search ${all} markets`;
  // Hundreds of rows are built only when the list can be seen: the first screenful at once, the rest a moment later.
  if(getComputedStyle($('mk')).display==='none'){renderList.late=true;return}
  renderList.late=false;
  if(!renderList.all&&L.length>50){L.length=50;clearTimeout(renderList.more);renderList.more=setTimeout(()=>{renderList.all=true;renderList()},120)}
  const list=$('list'),existing=new Map(Array.from(list.querySelectorAll('.row[data-n]'),el=>[el.dataset.n,el]));
  const keep=new Set(L.map(m=>m.name));
  for(const [n,row] of existing)if(!keep.has(n)){quotesObserver?.unobserve(row);sparkSeen?.unobserve(row);visibleQuotes.delete(row);row.remove()}
  if(!L.length||!existing.size)list.replaceChildren();
  let cursor=list.firstElementChild;
  const pending=document.createDocumentFragment(),template=document.createElement("template");
  for(const m of L){
    let row=existing.get(m.name);
    if(row){
      row.classList.toggle('on',m.name===cur);
      row.querySelector('.fav').classList.toggle('on',favs.includes(m.name));
      const label=row.querySelector('.nm small'),caption=sub(m);
      if(label.innerHTML!==caption)label.innerHTML=caption;
      if(row!==cursor)list.insertBefore(row,cursor);
      cursor=row.nextElementSibling;
      continue
    }
    const c=chg(m);
    template.innerHTML=`<div class="row${m.name===cur?' on':''}" data-n="${esc(m.name)}" role="button" tabindex="0"><button class="fav${favs.includes(m.name)?' on':''}" data-fav="${esc(m.name)}" aria-label="Favourite">★</button>${badgeHTML(m)}<div class="nm"><b>${esc(m.short)}-USD</b><small>${sub(m)}</small></div><span class="mini"></span><div class="pr"><span class="p num" data-px="${esc(m.name)}">${fmtP(m.px)}</span><span class="chp num ${c>=0?'up':'dn'}" data-ch="${esc(m.name)}">${pct(c)}</span></div></div>`;
    row=template.content.firstElementChild;
    hydrateBadges(row);
    if(cursor)list.insertBefore(row,cursor);else pending.append(row);
    if(quotesObserver)quotesObserver.observe(row);else visibleQuotes.add(row);
    sparkSeen?.observe(row)
  }
  list.append(pending);list.querySelectorAll('.row').forEach(sparkPaint);
  if(!L.length)list.innerHTML=filt==='fav'?'<p class="empty">Tap ★ on a market to pin it here.</p>':'<p class="empty">No markets match.</p>';
  const leaders=byVol().slice(0,30),key=leaders.map(m=>m.name).join('|');
  if(renderList.tapeKey===key)return;
  renderList.tapeKey=key;
  $('tape').innerHTML=[0].map(()=>leaders.map(m=>{const c=chg(m);return `<span>${badgeHTML(m)}<b>${esc(m.short)}</b><span class="num" data-px="${esc(m.name)}" style="margin:0">${fmtP(m.px)}</span> <span class="num ${c>=0?'up':'dn'}" data-ch="${esc(m.name)}" style="margin:0 0 0 6px">${pct(c)}</span></span>`}).join('')).join('');
  hydrateBadges($('tape'));
}
new MutationObserver(()=>{if(renderList.late)renderList()}).observe(document.body,{attributes:true,attributeFilter:['class','data-v']});addEventListener('resize',()=>{if(renderList.late)renderList()});
$('sort').onclick=e=>{const b=e.target.closest('[data-sort]');if(!b)return;sortBy=store.sort=b.dataset.sort;save();qa('#sort button').forEach(x=>x.classList.toggle('on',x===b));renderList()};
qa('#sort button').forEach(x=>x.classList.toggle('on',x.dataset.sort===sortBy));
$('list').onclick=e=>{const f=e.target.closest('[data-fav]');if(f){e.stopPropagation();const n=f.dataset.fav,L=store.fav=store.fav||[];L.includes(n)?L.splice(L.indexOf(n),1):L.push(n);save();renderList();return}const r=e.target.closest('.row');if(r){select(r.dataset.n);document.body.classList.remove('market-open');$('mobileMarketPicker').setAttribute('aria-expanded','false');if(innerWidth<=760)setView('trade')}};
// Arrow keys move through the list; Enter opens a market and closes the picker.
const pickRow=r=>{if(!r)return;select(r.dataset.n);closePicker();if(innerWidth<=760)setView('trade')};
function closePicker(){document.body.classList.remove('market-open');$('mobileMarketPicker').setAttribute('aria-expanded','false')}
$('mk').addEventListener('keydown',e=>{
 const rows=[...$('list').querySelectorAll('.row')],at=rows.indexOf(e.target.closest('.row'));
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){if(e.target.closest('#sort,#filt'))return;e.preventDefault();const n=at+(e.key==='ArrowDown'?1:-1);n<0?$('q').focus():rows[Math.min(rows.length-1,n)]?.focus()}
 else if(e.key==='Enter'){if(e.target===$('q'))pickRow(rows[0]);else if(at>=0&&!e.target.closest('button'))pickRow(rows[at])}
 else if(e.key==='Escape'&&document.body.classList.contains('market-open')){closePicker();$('mobileMarketPicker').focus()}
});
document.addEventListener('pointerdown',e=>{if(document.body.classList.contains('market-open')&&!e.target.closest('#mk,#mobileMarketPicker'))closePicker()});
/* Indicators: stay inside the screen, close on a click elsewhere or once a tool is chosen. */
{const menu=$('indicatorMenu'),panel=menu.querySelector('div'),tools=$('tools');
 menu.addEventListener('toggle',()=>{panel.style.translate='';if(!menu.open)return;const r=panel.getBoundingClientRect(),over=r.right-(Math.min(document.documentElement.clientWidth,$('center').getBoundingClientRect().right)-8);if(over>0)panel.style.translate=-over+'px 0'});
 document.addEventListener('pointerdown',e=>{if(menu.open&&!menu.contains(e.target))menu.open=false});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary').focus()}});
 for(const id of ['chartTradeBtn','level','fit'])$(id).addEventListener('click',()=>{menu.open=false});
 new ResizeObserver(()=>{const w=tools.clientWidth;tools.classList.toggle('tight',w<660);tools.classList.toggle('tiny',w<430)}).observe(tools)}
$('q').oninput=()=>{q=$('q').value.trim().toLowerCase();cancelAnimationFrame(renderList.searchFrame);renderList.searchFrame=requestAnimationFrame(renderList)};
$('filt').onclick=e=>{const b=e.target.closest('button');if(!b)return;filt=b.dataset.f;qa('#filt button').forEach(x=>x.classList.toggle('on',x===b));renderList()};
$('trMk').onclick=()=>setView('markets');
$('mobileMarketPicker').onclick=()=>{document.body.classList.toggle('market-open');$('mobileMarketPicker').setAttribute('aria-expanded',String(document.body.classList.contains('market-open')));if(document.body.classList.contains('market-open')&&matchMedia('(pointer: fine)').matches)setTimeout(()=>$('q').focus(),0)};
$('ivs').onclick=e=>{const b=e.target.closest('button');if(!b)return;iv=b.dataset.i;qa('#ivs button').forEach(x=>x.classList.toggle('on',x===b));loadCandles();resub()};

let recentSymbols=[];
try{const saved=JSON.parse(sessionStorage.getItem('sl_recent_symbols')||'[]');if(Array.isArray(saved))recentSymbols=saved.filter(x=>typeof x==='string').slice(0,5)}catch{}
function paintRecent(){
 const recent=recentSymbols.filter(n=>M[n]);
 $('recentMarkets').hidden=recent.length<2;
 $('recentMarkets').innerHTML='<small>Recent</small>'+recent.map(n=>`<button data-symbol="${esc(n)}" aria-pressed="${n===cur}">${esc(M[n].short)}${M[n].dex?' · '+esc(M[n].dex):''}</button>`).join('');
 $('resumeName').textContent=recent.length?'Resume '+M[recent[0]].short+'-USD':'Explore markets'
}
$('recentMarkets').onclick=e=>{const n=e.target.closest('button')?.dataset.symbol;if(M[n]){select(n);setView(marketView())}};
document.querySelector('.arenaRoutes').onclick=e=>{
 const route=e.target.closest('button')?.dataset.route;if(!route)return;
 if(route==='duels')return openDuels();
 const n=recentSymbols.find(k=>M[k])||cur;
 if(!M[n])return toast('Waiting for market prices');
 hideHero(true);select(n);setView(marketView())
};
function select(n,record=true){if(!M[n])return;
 if(record){
  recentSymbols=[n,...recentSymbols.filter(k=>k!==n)].slice(0,5);
  try{sessionStorage.setItem('sl_recent_symbols',JSON.stringify(recentSymbols))}catch{}
 }
 const previous=cur;cur=n;paintRecent();$('dockMarket').textContent=M[n].short+'-USD';
 if(n!==previous){$('center').classList.remove('bookView');qa('#mobilePaneTabs [data-pane]').forEach(b=>{const on=b.dataset.pane==='chart';b.classList.toggle('on',on);b.setAttribute('aria-selected',String(on))});$('bookDetails').open=true;recentBookTrades=[]}
 if(!$('list').querySelector('[data-n]'))renderList();
 else{
   renderPins();
   for(const row of $('list').querySelectorAll('[data-n]')){
     if(row.dataset.n===previous||row.dataset.n===cur)row.classList.toggle('on',row.dataset.n===cur);
   }
 }
 $('sym').textContent=M[n].short+'-USD';$('pickerSymbol').textContent=M[n].short+'-USD';const PB=$('pickerBadge');PB.textContent=M[n].short.replace(/^k(?=[A-Z])/,'').slice(0,3);PB.style.setProperty('--h',hue(M[n].short));paintBadge(PB,M[n]);const B=$('symB');B.textContent=M[n].short.replace(/^k(?=[A-Z])/,'').slice(0,3);B.style.setProperty('--h',hue(M[n].short));paintBadge(B,M[n]);$('symCat').textContent=CATL[M[n].cat]+(M[n].dex?' · '+M[n].dex:'')+' · max 100x';$('obCoin').textContent=M[n].short;$('obSizeLabel').textContent='Size '+M[n].short;
  book=null;bookSteps();paintBook();hdr();loadCandles();resub();if($('bookDetails').open)loadBook();calc()}
function hdr(){const m=M[cur];if(!m)return;const c=chg(m);
  const snapshot=[cur,m.px,m.prev,m.dir,m.vol,m.oi,m.fund].join('|');
  if(hdr.snapshot===snapshot)return;
  hdr.snapshot=snapshot;
  const trend=c>.01?'up':c<-.01?'down':'flat';
  if(document.body.dataset.trend!==trend)document.body.dataset.trend=trend;
  const formatted=fmtP(m.px);
  updateQuote($('px'),formatted,m);$('px').className='big num '+(m.dir>0?'up':m.dir<0?'dn':'');
  $('chg').textContent=pct(c);$('chg').className='num '+(c>=0?'up':'dn');
  $('vol').textContent=big(m.vol||0);$('oi').textContent=big(m.oi||0);$('fund').textContent=((m.fund||0)*100).toFixed(4)+'%';
  $('trSym').textContent=m.short+'-USD';$('trCat').textContent=CATL[m.cat]+' · max 100x';updateQuote($('trPx'),formatted,m);$('trChg').textContent=pct(c);$('trChg').className='chp num '+(c>=0?'up':'dn');
  const TB=$('trB');if(TB.dataset.b!==m.name){TB.dataset.b=m.name;TB.textContent=m.short.replace(/^k(?=[A-Z])/,'').slice(0,3);TB.style.setProperty('--h',hue(m.short));paintBadge(TB,m)}
  document.title=fmtP(m.px)+' '+m.short+' · Ink Liquid'}

/* ---------- websocket ---------- */
let ws,retry=1000,subs=[],lastPriceUpdate=0,feedIsStale=false;
function notePriceUpdate(){lastPriceUpdate=Date.now();if(feedIsStale){feedIsStale=false;$('feedWarning').hidden=true;calc()}}
function checkPriceHealth(){const stale=!lastPriceUpdate||Date.now()-lastPriceUpdate>10000;if(stale===feedIsStale)return;feedIsStale=stale;$('feedWarning').hidden=!stale;calc()}
setInterval(checkPriceHealth,1000);
const send=o=>ws&&ws.readyState===1&&ws.send(JSON.stringify(o));
function connect(){
  ws=new WebSocket(WS);
  ws.onopen=()=>{retry=1000;$('conn').textContent='Live';$('conn').className='pill live';
    DEXES.forEach(d=>send({method:'subscribe',subscription:d?{type:'allMids',dex:d}:{type:'allMids'}}));
    subs=[];bboSubs=[];resub();ws.ping=setInterval(()=>send({method:'ping'}),45000)};
  ws.onmessage=e=>{let d;try{d=JSON.parse(e.data)}catch(x){return}
    const ch=d.channel;
    if(ch==='allMids'){const mids=d.data.mids;const dx=d.data.dex;if(mids&&Object.keys(mids).length)notePriceUpdate();for(const k in mids){const m=M[k]||(k.includes(':')?null:dx?M[dx+':'+k]:UNQ[k]?M[UNQ[k]]:null);if(m){const v=+mids[k];if(v!==m.px){m.dir=v>m.px?1:-1;m.px=v}}}tick()}
    else if(ch==='candle'){const c=d.data;if(c.s===cur&&c.i===iv)upsert(c)}
    else if(ch==='bbo'){const m=M[d.data.coin],b=d.data.bbo;if(m&&b&&b[0]&&b[1]){const v=(+b[0].px+ +b[1].px)/2;if(v>0){notePriceUpdate();if(v!==m.px){m.dir=v>m.px?1:-1;m.px=v;tick()}}}}
    else if(ch==='l2Book'){if(d.data.coin===cur){book=d.data.levels;paintBookSoon()}}
    else if(ch==='trades'&&Array.isArray(d.data)){const incoming=d.data.filter(t=>t.coin===cur);if(incoming.length){recentBookTrades=[...incoming,...recentBookTrades].slice(0,5);paintBookSoon()}}};
  ws.onclose=()=>{clearInterval(ws.ping);clearTimeout(reconnectT);$('conn').textContent='Reconnecting…';$('conn').className='pill';$('tradeRows').innerHTML='<span class="mute">Reconnecting…</span>';reconnectT=setTimeout(connect,retry);retry=Math.min(retry*2,15000)};
}
/* A phone that slept, or changed network, can hold a dead connection that never reports closing. Start a new one at once. */
let reconnectT=0,lastKick=0;
function freshPrices(limit){
 if(!ws||document.hidden||navigator.onLine===false||Date.now()-lastPriceUpdate<limit||Date.now()-lastKick<8000)return;
 lastKick=Date.now();clearTimeout(reconnectT);clearInterval(ws.ping);ws.onclose=ws.onmessage=ws.onopen=null;try{ws.close()}catch{}
 retry=1000;$('conn').textContent='Reconnecting…';$('conn').className='pill';connect();if(cur)loadCandles();
}
document.addEventListener('visibilitychange',()=>freshPrices(4000));addEventListener('online',()=>{lastKick=0;freshPrices(0)});addEventListener('pageshow',e=>{if(e.persisted)freshPrices(0)});
setInterval(()=>{if(lastPriceUpdate)freshPrices(20000)},5000);
let bboSubs=[];
function bboCoins(){const a=A(),S=new Set([cur]);if(a){a.pos.forEach(p=>S.add(p.m));a.ord.forEach(o=>S.add(o.m))}return [...S].filter(c=>M[c]).slice(0,20)}
function resubBbo(){
  if(!ws||ws.readyState!==1)return;const want=bboCoins();
  bboSubs.filter(c=>!want.includes(c)).forEach(c=>send({method:'unsubscribe',subscription:{type:'bbo',coin:c}}));
  want.filter(c=>!bboSubs.includes(c)).forEach(c=>send({method:'subscribe',subscription:{type:'bbo',coin:c}}));
  bboSubs=want;
}
function resub(){
  if(!ws||ws.readyState!==1)return;
  subs.forEach(s=>send({method:'unsubscribe',subscription:s}));
  subs=[{type:'candle',coin:cur,interval:iv},...($('bookDetails').open?[{type:'l2Book',coin:cur,...bookLevel().ask},{type:'trades',coin:cur}]:[])];
  subs.forEach(s=>send({method:'subscribe',subscription:s}));
  resubBbo();
}

/* ---------- order book & trades ---------- */
$('bookDetails').addEventListener('toggle',()=>{if(innerWidth>=1200&&!$('bookDetails').open){$('bookDetails').open=true;return}resub();if($('bookDetails').open){paintBook();loadBook()}});
qa('#mobilePaneTabs [data-pane]').forEach(b=>b.addEventListener('click',()=>{const showBook=b.dataset.pane==='book';$('center').classList.toggle('bookView',showBook);qa('#mobilePaneTabs [data-pane]').forEach(x=>{const on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-selected',String(on))});if($('bookDetails').open!==showBook)$('bookDetails').open=showBook;if(showBook){paintBook();loadBook()}else requestAnimationFrame(()=>{setAll();chart?.timeScale().scrollToRealTime()})}));
let book=null,bookRaf=0,recentBookTrades=[],bookLastPaint=0,bookTimer=0;
async function loadBook(){const c=cur,want=bookLevel();try{const r=await post({type:'l2Book',coin:c,...want.ask});if(c===cur&&want.step===bookLevel().step){book=r.levels;paintBook()}}catch(e){}}
const paintBookSoon=()=>{if(bookRaf||bookTimer)return;const wait=Math.max(0,250-(Date.now()-bookLastPaint));if(wait){bookTimer=setTimeout(()=>{bookTimer=0;paintBookSoon()},wait);return}bookRaf=requestAnimationFrame(()=>{bookRaf=0;bookLastPaint=Date.now();paintBook()})};
function paintBook(){
  if(innerWidth<=760&&['markets','trade','pos'].includes(document.body.dataset.v)&&!$('center').classList.contains('bookView'))return;
  if(!book){$('asks').innerHTML=$('bids').innerHTML='<p class="empty">Loading…</p>';$('sprPx').textContent='—';$('sprPct').textContent='';return}
  const N=bookRows(),step=bookLevel().step,places=Math.min(20,stepDigits(step)),show=v=>digits(v,places,places);
  const group=(levels,side)=>{const bins=new Map;for(const l of levels){const px=(side==='a'?Math.ceil(+l.px/step-1e-6):Math.floor(+l.px/step+1e-6))*step,key=px.toFixed(8),v=bins.get(key)||{px,sz:0};v.sz+=+l.sz;bins.set(key,v)}return [...bins.values()].sort((a,b)=>side==='a'?a.px-b.px:b.px-a.px).slice(0,N)};
  const asks=group(book[1],'a'),bids=group(book[0],'b');
  let ca=0,cb=0;const aT=asks.map(l=>ca+=+l.sz),bT=bids.map(l=>cb+=+l.sz),mx=Math.max(ca,cb)||1;
  const heat=bookHeat([...asks,...bids]);
  const keyedRows=(container,rows,side,totals)=>{const old=new Map([...container.children].map(n=>[n.dataset.key,n])),frag=document.createDocumentFragment();rows.forEach((l,i)=>{const key=side+l.px;let n=old.get(key);if(!n){n=document.createElement('div');n.className='lv';const bar=document.createElement('i'),p=document.createElement('span'),s=document.createElement('span');p.className=s.className='num';n.append(bar,p,s)}n.dataset.key=key;n.dataset.p=String(+(+l.px).toFixed(8));n.className='lv '+side;heat(n,+l.sz);n.children[0].style.width=(totals[i]/mx*100).toFixed(1)+'%';n.children[1].textContent=show(+l.px);n.children[2].textContent=szf(+l.sz);frag.append(n)});container.replaceChildren(frag)};
  keyedRows($('asks'),asks.slice().reverse(),'a',aT.slice().reverse());keyedRows($('bids'),bids,'b',bT);
  if(asks[0]&&bids[0]){const a=+asks[0].px,b=+bids[0].px;$('sprPx').textContent=fmtP((a+b)/2);$('sprPct').textContent='Spread '+((a-b)/((a+b)/2)*100).toFixed(3)+'%'}
  const rows=$('tradeRows'),old=new Map([...rows.children].map(n=>[n.dataset.key,n])),frag=document.createDocumentFragment();for(const t of recentBookTrades){const key=String(t.tid||`${t.time}-${t.px}-${t.sz}`);let n=old.get(key);if(!n){n=document.createElement('div');n.className='tradeRow';n.dataset.key=key;for(let i=0;i<3;i++){const e=document.createElement(i===2?'time':'span');e.className='num';n.append(e)}flashTrade(n,t,rows)}n.children[0].className='num '+(t.side==='B'?'up':'dn');n.children[0].textContent=fmtP(+t.px);n.children[1].textContent=szf(+t.sz);n.children[2].textContent=new Date(+t.time).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});frag.append(n)}if(recentBookTrades.length)rows.replaceChildren(frag);
}
$('bookGrouping').onchange=()=>{bookPick=$('bookGrouping').selectedIndex;book=null;paintBook();resub();loadBook()};
qa('#asks,#bids').forEach(el=>el.onclick=e=>{const r=e.target.closest('[data-p]');if(!r)return;setOtype('limit');$('lim').value=r.dataset.p;calc();if(innerWidth<=760)setView('trade')});

/* ---------- chart ---------- */
const MS={'1m':6e4,'5m':3e5,'15m':9e5,'1h':36e5,'4h':144e5,'1d':864e5};
const TZ=-new Date().getTimezoneOffset()*60,K=2/21;
let LC=null;
let sma,chart,cs,vs,es,emaArr=[],lines=[],lineKey='';
const scriptLoads=new Map();
function loadScript(src){
 if(scriptLoads.has(src))return scriptLoads.get(src);
 const promise=new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.src=src;script.onload=resolve;
  script.onerror=()=>{script.remove();scriptLoads.delete(src);reject(Error('Could not load '+src))};
  document.head.append(script)
 });scriptLoads.set(src,promise);return promise
}
let chartLoad=null;
function ensureChart(){
 if(chart)return Promise.resolve();
 if(!chartLoad)chartLoad=loadScript('/vendor/charts-4.1.3.js').then(()=>{
  LC=window.LightweightCharts;if(!LC)throw Error('Chart unavailable');
  initChart();setAll()
 }).catch(()=>{chartLoad=null;$('chart').innerHTML='<p class="empty">Chart could not load. Reopen the terminal to retry.</p>'});
 return chartLoad
}
let syncChartDraft=()=>{};
function initChart(){
let chartHidden=false;
if(LC&&'ResizeObserver' in window){new ResizeObserver(es=>{const r=es[0].contentRect;const hid=r.width<2||r.height<2;if(chartHidden&&!hid)requestAnimationFrame(()=>{setAll();legend(null)});chartHidden=hid}).observe($('chart'))}
if(LC){
  chart=LC.createChart($('chart'),{autoSize:true,handleScroll:{vertTouchDrag:false},// swiping up or down on the chart scrolls the page
   
    layout:{background:{type:'solid',color:'#070709'},textColor:'#8e879c',fontSize:10,fontFamily:'JetBrains Mono,Consolas,monospace'},
    grid:{vertLines:{color:'rgba(236,232,242,.05)'},horzLines:{color:'rgba(236,232,242,.05)'}},
    rightPriceScale:{borderColor:'rgba(236,232,242,.08)'},
    timeScale:{borderColor:'rgba(236,232,242,.08)',timeVisible:true,secondsVisible:false,rightOffset:8},
    crosshair:{mode:0,vertLine:{color:'#8e879c',labelBackgroundColor:'#17141f'},horzLine:{color:'#8e879c',labelBackgroundColor:'#17141f'}}});
  cs=chart.addCandlestickSeries({upColor:'#7fd8b0',downColor:'#f08a8a',borderVisible:false,wickUpColor:'#7fd8b0',wickDownColor:'#f08a8a',priceLineColor:'#f08a8a',priceLineStyle:2,priceLineWidth:1,lastValueVisible:true});
  cs.priceScale().applyOptions({scaleMargins:{top:.1,bottom:.22}});
  vs=chart.addHistogramSeries({priceFormat:{type:'volume'},priceScaleId:'vol',lastValueVisible:false,priceLineVisible:false});
  chart.priceScale('vol').applyOptions({scaleMargins:{top:.82,bottom:0}});
  es=chart.addLineSeries({color:'#cdbdf2',lineWidth:1,priceLineVisible:false,lastValueVisible:false,crosshairMarkerVisible:false});
  sma=chart.addLineSeries({color:'#cdbdf2',visible:false,lineWidth:1,priceLineVisible:false,lastValueVisible:false,crosshairMarkerVisible:false});
  for(const [id,series] of [['ema20',es],['sma50',sma],['volumeToggle',vs]]){
    const toggle=on=>{series.applyOptions({visible:on});$(id).setAttribute('aria-pressed',String(on));if(id==='ema20')$('plot').classList.toggle('hideEMA',!on);if(id==='volumeToggle')cs.priceScale().applyOptions({scaleMargins:{top:.08,bottom:on ? .22 : .08}})};
    toggle(store[id]??(id!=='sma50'));
    $(id).onclick=()=>{store[id]=$(id).getAttribute('aria-pressed')!=='true';toggle(store[id]);save()}
  }
  glowMount();priceZoomMount();
  $('fit').onclick=()=>{cs.priceScale().applyOptions({autoScale:true});chart.timeScale().fitContent()};
  const marks=new Map();let drawn=[],drawing=false;
  function arm(on){drawing=on;$('level').textContent=on?'Tap the chart':'Mark a price';$('level').setAttribute('aria-pressed',String(on))}
  function paintLevels(){drawn.forEach(l=>cs.removePriceLine(l));drawn=(marks.get(cur)||[]).map(price=>cs.createPriceLine({price,color:'#caa1ff',lineWidth:1,lineStyle:2,axisLabelVisible:true}));$('undoLevel').hidden=!drawn.length}
  $('level').onclick=()=>arm(!drawing);
  $('undoLevel').onclick=()=>{marks.get(cur)?.pop();paintLevels()};
  // Chart picks prepare an order or a TP/SL edit. Submission remains explicit.
  const panel=$('chartTradePanel'),target=$('chartTradeTarget'),choices=$('chartTradeChoices'),status=$('chartTradeStatus');
  let mode='',pending=null,draftMarket=null,draftLines=[],draftKey='';
  function clearDraft(){
    draftLines.forEach(l=>cs.removePriceLine(l));draftLines=[];draftKey='';draftMarket=null;
  }
  function closeChartPanel(){
    mode='';pending=null;panel.classList.remove('is-picking');panel.hidden=true;choices.hidden=false;status.hidden=true;$('chartTradeSave').hidden=true;
    $('chartTradeBtn').setAttribute('aria-expanded','false');$('chartTradeCancel').textContent='Close';
  }
  function openChartPanel(){
    mode='';pending=null;arm(false);panel.hidden=false;choices.hidden=false;status.hidden=true;$('chartTradeSave').hidden=true;
    $('chartTradeBtn').setAttribute('aria-expanded','true');$('chartTradeCancel').textContent='Close';
    target.replaceChildren(new Option('New order','draft'));
    for(const pos of A()?.pos||[])if(pos.m===cur)target.add(new Option((pos.s>0?'Long':'Short')+' · '+fmtP(pos.entry),String(pos.id)));
    updateModes();
  }
  function updateModes(){
    qa('[data-chart-mode]').forEach(b=>b.disabled=target.value!=='draft'&&['long','short'].includes(b.dataset.chartMode));
  }
  $('chartTradeBtn').onclick=()=>{
    if(!panel.hidden){closeChartPanel();return}
    if(innerWidth<=760&&document.body.dataset.v!=='trade')setView('trade');
    openChartPanel();
  };
  target.onchange=updateModes;
  panel.querySelectorAll('[data-chart-mode]').forEach(b=>b.onclick=()=>{
    mode=b.dataset.chartMode;pending=null;arm(false);panel.classList.add('is-picking');choices.hidden=true;status.hidden=false;
    status.textContent='Tap or click the chart to set '+({long:'long entry',short:'short entry',tp:'take profit',sl:'stop loss'}[mode])+'.';
    $('chartTradeCancel').textContent='Cancel';
  });
  $('chartTradeCancel').onclick=closeChartPanel;
  function pickChartPrice(price){
    const px=+price.toFixed(dp(price)),id=target.value;
    if(id!=='draft'){
      const pos=A()?.pos.find(p=>String(p.id)===id&&p.m===cur),mark=M[cur]?.px;
      if(!pos||!mark){closeChartPanel();toast('Position is no longer available');return}
      let tp=pos.tp||null,sl=pos.sl||null;
      if(mode==='tp')tp=px;else if(mode==='sl')sl=px;else return;
      if(tp&&(pos.s>0?tp<=mark:tp>=mark)){status.textContent='Take profit must be beyond the mark price. Pick another level.';return}
      if(sl&&(pos.s>0?(sl>=mark||sl<=pos.liq):(sl<=mark||sl>=pos.liq))){status.textContent='Stop loss must be between mark and liquidation. Pick another level.';return}
      pending={id:pos.id,tp,sl,market:cur};
      status.textContent=(mode==='tp'?'Take profit':'Stop loss')+' · '+fmtP(px)+' — review and save.';
      $('chartTradeSave').hidden=false;return;
    }
    draftMarket=cur;
    if(mode==='long'||mode==='short'){
      document.querySelector('#side [data-s="'+(mode==='long'?'1':'-1')+'"]').click();
      setOtype('limit');$('lim').value=px;
    }else{
      $('tpsl').checked=true;$('tpsl').dispatchEvent(new Event('change'));
      $(mode).value=px;
    }
    calc();closeChartPanel();toast('Chart level added to order settings');
  }
  $('chartTradeSave').onclick=async()=>{
    if(!pending||pending.market!==cur)return;
    const edit=pending,ok=await srv('tpsl',{id:edit.id,tp:edit.tp,sl:edit.sl},'TP / SL saved');
    if(ok){closeChartPanel();lineKey='-';syncLines()}
  };
  syncChartDraft=t=>{
    pullSync();
    if(!t||!(t.isLim||t.tp||t.sl)){if(draftLines.length)clearDraft();return}
    const key=[cur,t.isLim?t.lim:'',t.tp,t.sl].join('|');if(key===draftKey)return;
    draftLines.forEach(l=>cs.removePriceLine(l));draftLines=[];draftKey=key;
    const line=(price,color,title)=>{if(price>0)draftLines.push(cs.createPriceLine({price,color,lineWidth:2,lineStyle:2,axisLabelVisible:true,title}))};
    if(t.isLim)line(t.lim,'#b3a4ff','Draft entry');
    line(t.tp,'#3ddc97','');line(t.sl,'#ffa24d','');
  };
  $('plot').addEventListener('marketchange',()=>{closeChartPanel();clearDraft()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeChartPanel()});
  chart.subscribeClick(p=>{
    if(!p.point||!candles.length)return;
    const price=cs.coordinateToPrice(p.point.y);if(!(price>0))return;
    if(mode&&!panel.hidden&&!pending){pickChartPrice(price);return}
    if(!drawing)return;
    marks.set(cur,[...(marks.get(cur)||[]),price]);paintLevels();arm(false);
  });
  $('plot').addEventListener('marketchange',()=>{arm(false);paintLevels()});
  function zoom(on){document.body.classList.toggle('zoomPlot',on);$('expand').textContent=on?'×':'⛶';$('expand').title=on?'Exit expanded chart':'Expand chart';$('expand').setAttribute('aria-label',$('expand').title)}
  $('expand').onclick=()=>zoom(!document.body.classList.contains('zoomPlot'));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(drawing)arm(false);else zoom(false)}});
  chart.subscribeCrosshairMove(p=>legend(p&&p.time?p.seriesData.get(cs):null));
}else $('chart').innerHTML='<p class="empty" style="padding:40px 20px">The chart library could not load. Check your internet connection and reload.</p>';
}
const T=c=>Math.floor(c.t/1000)+TZ;
const bar=c=>({time:T(c),open:c.o,high:c.h,low:c.l,close:c.c});
const vbar=c=>({time:T(c),value:c.v||0,color:c.c>=c.o?'#7fd8b040':'#f08a8a40'});
function normalizeCandles(rows,symbol,interval){
  if(!Array.isArray(rows))return [];
  const byTime=new Map();
  for(const c of rows){
   if(!c||(c.s&&c.s!==symbol)||(c.i&&c.i!==interval))continue;
   const v={t:+c.t,o:+c.o,h:+c.h,l:+c.l,c:+c.c,v:+c.v||0};
   if(![v.t,v.o,v.h,v.l,v.c].every(Number.isFinite)||v.t<=0||Math.min(v.o,v.h,v.l,v.c)<=0)continue;
   byTime.set(v.t,v);
  }
  return [...byTime.values()].sort((a,b)=>a.t-b.t);
}
let loadSeq=0,loadedFor='';
async function loadCandles(){
  $('chart').classList.add('busy');$('chart').setAttribute('aria-busy','true');$('plot').dispatchEvent(new Event('marketchange'));
  const seq=++loadSeq,want=cur,wiv=iv;loadedFor='';candles=[];setAll();
  $('lgd').innerHTML='<span>Loading '+esc(M[cur]?.short||'')+' chart…</span>';
  const end=Date.now(),start=end-MS[wiv]*400;
  let r=null;try{r=await post({type:'candleSnapshot',req:{coin:want,interval:wiv,startTime:start,endTime:end}})}catch(e){}
  if(seq!==loadSeq||cur!==want||iv!==wiv)return; // a newer market or timeframe was picked meanwhile
  $('chart').classList.remove('busy');$('chart').setAttribute('aria-busy','false');candles=normalizeCandles(r,want,wiv);
  loadedFor=want+'|'+wiv;setAll();
  if(cs&&candles.length){cs.priceScale().applyOptions({autoScale:true});chart.timeScale().fitContent()}
  if(!candles.length)$('lgd').innerHTML='<span>No chart data for this market yet.</span>';
}
function upsert(c){if(loadedFor!==cur+'|'+iv||c.s!==cur||c.i!==iv)return;const o={t:c.t,o:+c.o,h:+c.h,l:+c.l,c:+c.c,v:+c.v},last=candles[candles.length-1];
  if(last&&last.t===o.t)candles[candles.length-1]=o;else if(!last||o.t>last.t)candles.push(o);else return;updLast()}
function avg50(i){let total=0;for(let j=i-49;j<=i;j++)total+=candles[j].c;return {time:T(candles[i]),value:total/50}}
function setAll(){
  if(!cs)return;const p=dp(M[cur]?.px||1);
  cs.applyOptions({priceFormat:{type:'price',precision:p,minMove:10**-p}});
  emaArr=[];candles.forEach((c,i)=>emaArr.push(i?c.c*K+emaArr[i-1]*(1-K):c.c));
  sma.setData(candles.slice(49).map((_,i)=>avg50(i+49)));cs.setData(candles.map(bar));vs.setData(candles.map(vbar));
  es.setData(candles.map((c,i)=>({time:T(c),value:emaArr[i]})).slice(20));
  chart.timeScale().scrollToRealTime();lineKey='-';syncLines();legend(null);glowPrice();
}
function updLast(){
  if(!cs||!candles.length)return;const i=candles.length-1,c=candles[i];
  while(emaArr.length<candles.length)emaArr.push(c.c);
  emaArr[i]=i?c.c*K+emaArr[i-1]*(1-K):c.c;
  try{if(i>=49)sma.update(avg50(i));cs.update(bar(c));vs.update(vbar(c));if(i>=20)es.update({time:T(c),value:emaArr[i]})}catch(e){}
  legend(null);glowPrice();
}
function legend(d){
  const c=d?{o:d.open,h:d.high,l:d.low,c:d.close}:candles[candles.length-1];
  if(!c){$('lgd').innerHTML='';return}
  const ch=(c.c/c.o-1)*100,e=emaArr[d?candles.findIndex(x=>T(x)===d.time):candles.length-1];
  $('lgd').innerHTML=`<span>O <b>${fmtP(c.o)}</b></span><span>H <b>${fmtP(c.h)}</b></span><span>L <b>${fmtP(c.l)}</b></span><span>C <b>${fmtP(c.c)}</b></span><span class="${ch>=0?'up':'dn'}">${pct(ch)}</span><span style="color:#ff9a6b">EMA 20 ${fmtP(e)}</span>`;
}
function syncLines(){
 const a=A(),ps=a?a.pos.filter(p=>p.m===cur):[],os=a?a.ord.filter(o=>o.m===cur):[];
  paintChartExits(ps);
 if(!cs)return;pullSync();
  const k=ps.map(p=>p.id+':'+p.tp+':'+p.sl).join()+'|'+os.map(o=>o.id).join();
  const trace=$('tradeTrace');
  trace.hidden=!ps.length;
  if(ps.length){const pl=ps.reduce((sum,p)=>sum+pnlOf(p),0);trace.textContent=ps.length+' open · '+sgnUsd(pl)+' PnL';trace.classList.toggle('positive',pl>=0)}
 if(k===lineKey)return;lineKey=k;lines.forEach(l=>cs.removePriceLine(l));lines=[];
  const L=(price,color,title,style=2)=>lines.push(cs.createPriceLine({price,color,lineWidth:2,lineStyle:style,axisLabelVisible:true,title}));
  ps.forEach(p=>{L(p.entry,p.s>0?'#55e6b1':'#ff829c',(p.s>0?'Long entry ':'Short entry ')+lx(p.lev));L(p.liq,'#ff5a6a','Liq');if(p.tp)L(p.tp,'#3ddc97','',1);if(p.sl)L(p.sl,'#ffa24d','',1)});
  os.forEach(o=>L(o.px,'#8d9097',(o.s>0?'Buy ':'Sell ')+'limit',3));
}
let chartExitKey='';
function paintChartExits(ps){
 const box=$('chartQuickExits');if(!box)return;
 const key=[store.cur,duelCtx?.id||'',cur,...ps.map(p=>p.id+':'+p.s)].join('|');
 if(key===chartExitKey)return;chartExitKey=key;box.replaceChildren();box.hidden=!ps.length;
 for(const p of ps){
  const b=document.createElement('button');b.type='button';b.className='chartExit';b.dataset.exit=String(p.id);
  const market=M[p.m]?.short||p.m.split(':').pop();
  b.textContent='× Exit '+market+' '+(p.s>0?'Long':'Short');
  b.setAttribute('aria-label','Quick exit '+market+' '+(p.s>0?'long':'short')+' position at market price');
  box.append(b)
 }
}

/* ---------- trading engine ---------- */
const liqOf=(e,lev,s)=>e*(1-s/lev);
const rawPnl=(p,px)=>p.col*p.lev*(px/p.entry-1)*p.s;
const pnlOf=p=>{const m=M[p.m];return m?Math.min(rawPnl(p,m.px),p.col*MAXWIN):0};
const equity=a=>a.bal+a.pos.reduce((s,p)=>s+p.col+pnlOf(p),0)+a.ord.reduce((s,o)=>s+o.col+o.fee,0);
let raf=0;
// Prices can arrive 60 times a second. About ten repaints a second look the same and leave the page free to scroll.
const TICK_GAP=innerWidth<=760?125:95;let tickAt=0,tickTimer=0;
// The ticker strips are only on some layouts, so they are painted only while they show.
const strips=new Set();if(typeof IntersectionObserver==='function'){const io=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting?strips.add(e.target.id):strips.delete(e.target.id)));for(const id of ['pins','tape'])if($(id))io.observe($(id))}
function tick(){if(raf||tickTimer)return;const wait=TICK_GAP-(performance.now()-tickAt);if(wait>4){tickTimer=setTimeout(()=>{tickTimer=0;tick()},wait);return}raf=requestAnimationFrame(()=>{raf=0;tickAt=performance.now();
  const welcome=heroOn();
  if(!welcome)visibleQuotes.forEach(paintQuote);
  if(welcome||strips.size)qa(welcome?'#hTick [data-px]':'#pins [data-px],#tape [data-px]').forEach(el=>{const m=M[el.dataset.px];if(m){const next=fmtP(m.px);if(el.closest('#tape')){if(el.textContent!==next)el.textContent=next}else updateQuote(el,next,m)}});
  if(welcome||strips.size)qa(welcome?'#hTick [data-ch]':'#pins [data-ch],#tape [data-ch]').forEach(el=>{const m=M[el.dataset.ch];if(m){const c=chg(m),next=pct(c);if(el.textContent===next&&el.classList.contains(c>=0?'up':'dn'))return;el.textContent=next;el.classList.toggle('up',c>=0);el.classList.toggle('dn',c<0)}});
  hdr();const m=M[cur],l=candles[candles.length-1];
  if(m&&l&&l.c!==m.px&&loadedFor===cur+'|'+iv){l.c=m.px;l.h=Math.max(l.h,m.px);l.l=Math.min(l.l,m.px);updLast()}
  engine();syncLines();calc();renderTbl();paintDanger();if(duelCtx)paintDuelBar();{const a=A(),k=a?a.pos.map(p=>p.m).concat(a.ord.map(o=>o.m)).join():'';if(k!==tick.k){tick.k=k;resubBbo()}}if($('mPos').classList.contains('open'))paintManage();})}
function engine(){if(store.cur==='guest'&&mainAcct()?.reset<=Date.now()){requestSync();return}
  const a=A();if(!a)return;let hit=false;
  for(const o of a.ord){const m=M[o.m];if(m&&((o.s>0&&m.px<=o.px)||(o.s<0&&m.px>=o.px)))hit=true}
  for(const p of a.pos){const m=M[p.m];if(!m)continue;const px=m.px;
    if((p.s>0&&px<=p.liq)||(p.s<0&&px>=p.liq)||rawPnl(p,px)>=p.col*MAXWIN||(p.tp&&((p.s>0&&px>=p.tp)||(p.s<0&&px<=p.tp)))||(p.sl&&((p.s>0&&px<=p.sl)||(p.s<0&&px>=p.sl))))hit=true}
  if(hit)requestSync();
}

/* ---------- order panel ---------- */
const sideBtn=$('side'),go=$('go');
qa('[data-dock-side]').forEach(b=>b.onclick=()=>{document.querySelector('#side [data-s="'+b.dataset.dockSide+'"]')?.click();if(innerWidth<=767&&!document.body.classList.contains('fullOrder'))$('orderFold').click()});
$('dockExpand').onclick=()=>{if(!document.body.classList.contains('fullOrder'))$('orderFold').click();$('tr').scrollTop=0};
sideBtn.onclick=e=>{const b=e.target.closest('button');if(!b)return;side=+b.dataset.s;qa('#side button').forEach(x=>x.classList.toggle('on',x===b));calc()};
function setOtype(o){otype=o;qa('#otype button').forEach(x=>x.classList.toggle('on',x.dataset.o===o));$('limWrap').hidden=o!=='limit';if(o==='limit'&&!$('lim').value&&M[cur])$('lim').value=+M[cur].px.toFixed(dp(M[cur].px));calc()}
$('otype').onclick=e=>{const b=e.target.closest('button');b&&setOtype(b.dataset.o)};
$('limMid').onclick=()=>{const m=M[cur];if(m){$('lim').value=+m.px.toFixed(dp(m.px));calc()}};
$('pct').onclick=e=>{const b=e.target.closest('button'),a=A();if(!b||!a)return;const lev=+$('lev').value;$('col').value=Math.floor(a.bal*b.dataset.p/(1+lev*FEE)*100)/100;calc()};
$('levp').onclick=e=>{const b=e.target.closest('button');if(!b)return;$('lev').value=b.dataset.l;calc()};
$('riskChallenge').onchange=e=>{const enabled=e.target.checked;if(enabled&&!window.confirm('At 1000x, a 0.1% price move against you liquidates the position.')){e.target.checked=false;return}
  const max=enabled?1000:100;$('lev').max=String(max);$('levRangeLabel').textContent=`1x – ${max}x`;$('riskChallengeWarning').hidden=!enabled;
  qa('#levp .challengeOnly').forEach(b=>b.hidden=!enabled);if(!enabled&&+$('lev').value>max)$('lev').value=String(max);calc()};
$('tpsl').onchange=()=>{$('tpslWrap').hidden=!$('tpsl').checked;calc()};
['lev','col','lim','tp','sl'].forEach(id=>$(id).addEventListener('input',calc));
// A swipe that starts on the leverage bar scrolls the page, so put the leverage back.
{let was=null;$('lev').addEventListener('pointerdown',e=>{was=e.pointerType==='touch'?$('lev').value:null},true);$('lev').addEventListener('pointercancel',()=>{if(was!==null&&$('lev').value!==was){$('lev').value=was;calc()}was=null})}
function ticket(){
  const m=M[cur],a=A(),col=+$('col').value||0,lev=Math.max(1,Math.min(+$('lev').max||100,+$('lev').value|0));
  if(!m)return null;
  const lim=+$('lim').value,isLim=otype==='limit'&&lim>0,marketable=isLim&&((side>0&&lim>=m.px)||(side<0&&lim<=m.px));
  const entry=isLim&&!marketable?lim:m.px,fee=col*lev*FEE,liq=liqOf(entry,lev,side);
  const use=$('tpsl').checked,tp=use&&+$('tp').value>0?+$('tp').value:null,sl=use&&+$('sl').value>0?+$('sl').value:null;
  let err='';
  if(!a)err='login';else if(!(col>=1))err='Minimum collateral is $1';else if(col+fee>a.bal+1e-9)err='Not enough balance';
  else if(otype==='limit'&&!(lim>0))err='Enter a limit price';
  else if(tp&&(side>0?tp<=entry:tp>=entry))err='Take profit must be '+(side>0?'above':'below')+' entry';
  else if(sl&&(side>0?(sl>=entry||sl<=liq):(sl<=entry||sl>=liq)))err='Stop loss must sit between entry and liquidation';
  return {m,a,col,lev,entry,fee,liq,tp,sl,isLim,lim,marketable,err};
}
function calc(){
  const a=A(),LV=+$('lev').value,levMax=+$('lev').max||100;
  const dock=LV+'|'+otype+'|'+side;if(calc.dock!==dock){calc.dock=dock;if($('dockSummary'))$('dockSummary').textContent=LV+'× · '+(otype==='limit'?'Limit':'Market');
  qa('[data-dock-side]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.dockSide===side)))}if($('lev').dataset.painted!==`${LV}/${levMax}`){
    $('lev').dataset.painted=`${LV}/${levMax}`;
    $('titanWing').style.setProperty('--wing-scale',(.46+.54*(LV-1)/Math.max(1,levMax-1)).toFixed(5));
    $('lev').style.setProperty('--progress',((LV-1)/Math.max(1,levMax-1)*100)+'%');
    $('levv').textContent=LV+'×';
    qa('#levp button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.l===LV)));
    $('levv').dataset.r=LV<=25?1:LV<=150?2:LV<=600?3:4;
  }
  const available=a?'Available '+usd(a.bal):'';
  if($('avail').textContent!==available)$('avail').textContent=available;
  const t=ticket();if(!t){if(feedIsStale){go.disabled=true;go.textContent='Price feed paused'}return} syncChartDraft(t);
  const signature=[cur,side,t.col,t.lev,levMax,t.entry,t.liq,t.isLim,t.lim,t.marketable,t.fee,t.tp,t.sl,t.err,busy,a?.bal,go.disabled,feedIsStale].join('|');
  if(calc.signature===signature)return;
  calc.signature=signature;
  $('sSz').textContent=usd(t.col*t.lev);$('sEn').textContent=fmtP(t.entry)+(t.isLim&&!t.marketable?' (limit)':' (est.)');$('sLq').textContent=fmtP(t.liq);
  $('sDs').textContent=(100/t.lev).toFixed(3)+'%';$('sMx').textContent=usd(t.col*MAXWIN);$('sFee').textContent=usd(t.fee);
  const riskMove=Math.abs(t.liq-t.entry),riskPct=(riskMove/t.entry*100),riskDigits=riskPct<1?2:1;
  {const rn=$('sRiskNote');rn.innerHTML=`<span>Liquidated if ${esc(t.m.short)} moves ${riskPct.toFixed(riskDigits)}% against you</span><b>−${usd(t.col)}</b><i style="--w:${Math.max(4,Math.min(100,100-riskPct*10)).toFixed(0)}%"></i>`;rn.title=`A ${riskPct.toFixed(riskDigits)}% move is about ${usd(riskMove)} on the price. Liquidation closes the trade and loses the collateral.`}
  const h=px=>px?`${pct(Math.min((px/t.entry-1)*side*t.lev*100,MAXWIN*100))} · ${sgnUsd(Math.max(-t.col,Math.min(t.col*t.lev*(px/t.entry-1)*side,t.col*MAXWIN)))}`:'';
  $('tpH').textContent=h(t.tp);$('slH').textContent=h(t.sl);
  go.className='go'+(side<0?' s':'');
  if(t.err==='login'){go.disabled=false;go.textContent='Log in';return}
  if(feedIsStale){go.disabled=true;go.textContent='Price feed paused';$('orderBalanceHint').hidden=true;return}
  const shortBalance=t.err==='Not enough balance';
  const hint=$('orderBalanceHint');
  hint.hidden=!shortBalance;
  hint.textContent=shortBalance?'Required '+usd(t.col+t.fee)+' · Available '+usd(a.bal)+'. Reduce collateral or use Max.':'';
  go.disabled=!!t.err&&!shortBalance;
  go.innerHTML=shortBalance?'Adjust collateral':t.err?esc(t.err):`${t.isLim?'Place limit · ':''}${side>0?'Long':'Short'} ${esc(t.m.short)} · ${t.lev}× · ${usd(t.col*t.lev).replace(/\.00$/,'')}`;
}
go.onclick=async()=>{
  if(feedIsStale){toast('Orders are paused while live prices reconnect');return}
  const t=ticket();if(!t)return;if(t.err==='login')return openModal('mLogin');
  if(t.err==='Not enough balance'){if(innerWidth<=760&&!document.body.classList.contains('fullOrder'))$('orderFold').click();$('col').focus();return}
  if(t.err)return;
  const before=new Set(t.a.ord.map(o=>o.id)),market=cur,context=duelCtx;
  const ok=await srv('open',{m:market,s:side,col:t.col,lev:t.lev,challenge:$('riskChallenge').checked,type:t.isLim?'limit':'market',px:t.isLim?t.lim:undefined,tp:t.tp,sl:t.sl});
  if(!ok||context!==duelCtx)return;
  const pending=t.isLim&&A()?.ord.find(o=>o.m===market&&!before.has(o.id)&&o.px===t.lim);
  if(pending)toast(document.body.classList.contains('stealth')?'Limit order placed':'Limit order placed at '+fmtP(pending.px));
  tab=pending?'ord':'pos';
  qa('#tabs [data-t]').forEach(x=>x.classList.toggle('on',x.dataset.t===tab));
  renderTbl(true);
};

/* ---------- tables ---------- */
const WHY={duel:'Challenge ended',reset:'Daily reset',manual:'Closed',flip:'Flipped',liq:'Liquidated',cap:'25x max win',tp:'Take profit',sl:'Stop loss'};
let tblKey='';
function renderTbl(force){
  const a=A();
  $('bal').textContent=a?usd(a.bal):'—';$('eq').textContent=a?usd(equity(a)):'—';
  $('nPos').textContent=a&&a.pos.length?'('+a.pos.length+')':'';$('nOrd').textContent=a&&a.ord.length?'('+a.ord.length+')':'';
  $('closeAll').hidden=!(a&&tab==='pos'&&a.pos.length>1);
  $('refill').hidden=!(a&&!a.pos.length&&!a.ord.length&&a.bal<1);
  const key=a?tab+'|'+a.pos.map(p=>p.id+':'+p.col+':'+p.tp+':'+p.sl).join()+'|'+a.ord.map(o=>o.id).join()+'|'+a.hist.length+'|'+store.cur:'none';
  if(!force&&key===tblKey){liveTbl();return}tblKey=key;
  if(!a){$('tbl').innerHTML='<p class="empty">Log in to start paper trading with $10,000.</p>';return}
  const nm=k=>esc(M[k]?.short||k.split(':').pop());
  if(tab==='pos')$('tbl').innerHTML=a.pos.length?`<table><tr><th>Market</th><th>Size</th><th>Entry</th><th>Mark</th><th>Liq.</th><th>TP / SL</th><th>PnL (ROE)</th><th></th></tr>${a.pos.map(p=>{const pl=pnlOf(p);
      return `<tr><td><b>${nm(p.m)}</b> <span class="tag ${p.s>0?'up':'dn'}">${p.s>0?'Long':'Short'} ${lx(p.lev)}</span>${p.seal?`<br><span class="sltag" title="Sealed receipt: ${p.seal}">${LOCKI}Sealed · ${p.seal.slice(0,10)}</span>`:''}</td><td class="num">${usd(p.col*p.lev)}</td><td class="num">${fmtP(p.entry)}</td><td class="num" data-mk="${p.id}">${fmtP(M[p.m]?.px)}</td><td class="num dn">${fmtP(p.liq)}</td><td class="num mute">${p.tp?fmtP(p.tp):'—'} / ${p.sl?fmtP(p.sl):'—'}</td><td class="num ${pl>=0?'up':'dn'}" data-pl="${p.id}">${sgnUsd(pl)} (${pct(pl/p.col*100)})</td><td><div class="acts"><button class="x" data-share="p:${p.id}">Share</button><button class="x" data-manage="${p.id}">Manage</button><button class="x cl" data-close="${p.id}">Close</button></div></td></tr>`}).join('')}</table>`
    :'<p class="empty">No open positions. Choose a market and open a paper trade.</p>';
  else if(tab==='ord')$('tbl').innerHTML=a.ord.length?`<table><tr><th>Market</th><th>Limit price</th><th>Mark</th><th>Collateral</th><th>Size</th><th></th></tr>${a.ord.map(o=>`<tr><td><b>${nm(o.m)}</b> <span class="tag ${o.s>0?'up':'dn'}">${o.s>0?'Buy':'Sell'} ${o.lev}x</span></td><td class="num">${fmtP(o.px)}</td><td class="num" data-om="${o.id}">${fmtP(M[o.m]?.px)}</td><td class="num">${usd(o.col)}</td><td class="num">${usd(o.col*o.lev)}</td><td><div class="acts"><button class="x cl" data-cancel="${o.id}">Cancel</button></div></td></tr>`).join('')}</table>`
    :'<p class="empty">No open limit orders. Switch to Limit in the order panel, or click a price in the order book.</p>';
  else $('tbl').innerHTML=a.hist.length?`<table><tr><th>Market</th><th>Entry</th><th>Exit</th><th>Result</th><th>PnL (ROE)</th><th>Closed</th><th></th></tr>${a.hist.slice(0,100).map(h=>`<tr><td><b>${nm(h.m)}</b> <span class="tag ${h.s>0?'up':'dn'}">${h.s>0?'Long':'Short'} ${lx(h.lev)}</span>${h.seal?`<br><button class="sltag ok" data-verify="${h.id}">✓ Revealed · verify receipt</button>`:''}<p class="journalText">${h.note?esc(h.note):'No note added.'}</p></td><td class="num">${fmtP(h.entry)}</td><td class="num">${fmtP(h.exit)}</td><td>${WHY[h.why]||'Closed'}${h.part?' ('+Math.round(h.part*100)+'%)':''}${h.why==='liq'?`<p class="liqNote"><b>What happened:</b> Entry ${fmtP(h.entry)} at ${lx(h.lev)}; price moved ${pct(Math.abs(h.exit/h.entry-1)*100)} against the position before liquidation at ${fmtP(h.exit)}. Lower leverage gives more room before liquidation.</p>`:''}</td><td class="num ${h.pnl>=0?'up':'dn'}">${sgnUsd(h.pnl)} (${pct(h.pnl/h.col*100)})</td><td class="num mute">${new Date(h.t).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</td><td><div class="acts"><button class="x" data-journal="${h.id}">${h.note?'Edit note':'Add note'}</button><button class="x" data-share="h:${h.id}">Share card</button>${h.why==='liq'&&!duelCtx&&a.type!=='guest'?h.grave?`<a class="x" href="/graveyard#${h.grave}">Its stone</a><button class="x" data-unbury="${h.id}">Dig it up</button>`:`<button class="x" data-bury="${h.id}">Bury it</button>`:''}</div></td></tr>`).join('')}</table>`
    :'<p class="empty">No closed trades yet.</p>';
}
function labelCells(root){qa('table',root).forEach(t=>{const h=[...(t.rows[0]?.cells||[])].map(c=>c.textContent.trim());[...t.rows].slice(1).forEach(r=>[...r.cells].forEach((c,i)=>{if(h[i])c.dataset.l=h[i]}))})}
const _lbObs=new MutationObserver(()=>{['tbl','lbTbl','best'].forEach(id=>{const el=$(id);if(el&&el.querySelector('td:not([data-l])'))labelCells(el)})});
['tbl','lbTbl','best'].forEach(id=>_lbObs.observe($(id),{childList:true}));
function liveTbl(){
  const a=A();if(!a)return;const Q=(k,v)=>document.querySelector(`[${k}="${v}"]`);
  if(tab==='pos')a.pos.forEach(p=>{const pl=pnlOf(p),mk=Q('data-mk',p.id),pc=Q('data-pl',p.id);if(mk)mk.textContent=fmtP(M[p.m]?.px);if(pc){pc.textContent=`${sgnUsd(pl)} (${pct(pl/p.col*100)})`;pc.className='num '+(pl>=0?'up':'dn')}});
  else if(tab==='ord')a.ord.forEach(o=>{const el=Q('data-om',o.id);if(el)el.textContent=fmtP(M[o.m]?.px)});
}
$('tbl').onclick=e=>{const a=A();if(!a)return;const b=e.target.closest('button');if(!b)return;
  if(b.dataset.close)srv('close',{id:+b.dataset.close});
  else if(b.dataset.cancel)srv('cancel',{id:+b.dataset.cancel},'Order cancelled');
  else if(b.dataset.manage)openManage(+b.dataset.manage);
  else if(b.dataset.journal){const h=a.hist.find(x=>x.id===+b.dataset.journal);if(!h)return;currentJournalId=h.id;$('journalMarket').textContent=(M[h.m]?.short||h.m)+' · '+(h.s>0?'Long':'Short')+' '+lx(h.lev);$('journalNote').value=h.note||'';openModal('mJournal')}
  else if(b.dataset.bury)askBury(+b.dataset.bury);
  else if(b.dataset.unbury){b.disabled=true;srv('unbury',{id:+b.dataset.unbury},'Dug up. Its stone is gone.').finally(()=>{if(b.isConnected)b.disabled=false})}
  else if(b.dataset.share)shareFrom(b.dataset.share)};
let currentJournalId=null;
$('journalSave').onclick=async()=>{if(!currentJournalId)return;const ok=await srv('journal',{id:currentJournalId,note:$('journalNote').value},'Journal note saved privately');if(ok){closeModal('mJournal');renderTbl(true)}};
$('tabs').onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;tab=b.dataset.t;qa('#tabs [data-t]').forEach(x=>x.classList.toggle('on',x===b));renderTbl(true)};
$('closeAll').onclick=()=>{if(A())srv('closeAll',{})};
$('chartQuickExits').onclick=e=>{const b=e.target.closest('[data-exit]');if(!b)return;const id=+b.dataset.exit,p=A()?.pos.find(x=>x.id===id&&x.m===cur);if(!p)return toast('Position already closed');b.disabled=true;srv('close',{id,frac:1},'Position exited at market').finally(()=>{if(b.isConnected)b.disabled=false})};
function refreshAll(){lineKey='-';calc();renderTbl(true);syncLines();renderList&&Object.keys(M).length&&renderList()}

/* ---------- PnL card ---------- */

const rootUI=document.documentElement,osMotion=matchMedia('(prefers-reduced-motion: reduce)')
let reduceMotion=false
try{reduceMotion=localStorage.getItem('sl_still')==='1'}catch{}
function motionPref(){
 const still=reduceMotion||osMotion.matches
 rootUI.classList.toggle('still',still)
 $('still').checked=still
 $('still').disabled=osMotion.matches
}
$('still').onchange=()=>{reduceMotion=$('still').checked;try{localStorage.setItem('sl_still',reduceMotion?'1':'0')}catch{}motionPref()}
osMotion.onchange=motionPref;motionPref()

let cardData=null,cardBlob=null,paintId=0,previewFrame=0;
function earnedBadges(history=[]){
 const h=Array.isArray(history)?history:[],days=new Set(h.filter(x=>+x.t>0).map(x=>{const d=nyP(+x.t);return `${d.year}-${String(d.month).padStart(2,'0')}-${String(d.day).padStart(2,'0')}`}));
 const now=nyP(Date.now()),today=`${now.year}-${String(now.month).padStart(2,'0')}-${String(now.day).padStart(2,'0')}`;
 let cursor=today;if(!days.has(cursor)){const p=new Date(Date.UTC(now.year,now.month-1,now.day-1));cursor=p.toISOString().slice(0,10)}
 let streak=0;while(days.has(cursor)&&streak<366){streak++;const [y,m,d]=cursor.split('-').map(Number);cursor=new Date(Date.UTC(y,m-1,d-1)).toISOString().slice(0,10)}
 const badges=[];if(streak)badges.push(`${streak} day streak`);if(h.some(x=>x.pnl>0))badges.push('First win');if(h.some(x=>x.pnl>0&&+x.lev>=10))badges.push('First 10x win');if(h.length>=10)badges.push('10 trades');if(h.some(x=>x.moved5))badges.push('Survived a 5% move');return badges;
}
function shareFrom(key){
  const a=A(),[k,id]=key.split(':'),n=+id;let d;
  if(k==='p'){const p=a.pos.find(x=>x.id===n);if(!p)return;const m=M[p.m],pl=pnlOf(p);d={id:p.id,m:p.m,s:p.s,lev:p.lev,entry:p.entry,exit:m?.px,pnl:pl,col:p.col,open:true}}
  else{const h=a.hist.find(x=>x.id===n);if(!h)return;d={...h,open:false}}
  if(k==='p'){const p=a.pos.find(x=>x.id===n);d.seal=p&&p.seal}
  d.sym=M[d.m]?.short||d.m.split(':').pop();d.name=shadowOn()?(myAlias||'Anonymous trader'):a.name;d.roi=d.pnl/d.col*100;d.when=new Date();d.badges=earnedBadges(a.hist);
  cardData=d;$('cProofBox').hidden=d.open||!SRV()||!!duelCtx;$('cProofOut').innerHTML='';openModal('mCard');drawCard();
}
function dropPath(g,cx,cy,r){g.beginPath();g.moveTo(cx,cy-1.55*r);g.bezierCurveTo(cx+.35*r,cy-.95*r,cx+r,cy-.4*r,cx+r,cy+.15*r);g.arc(cx,cy+.15*r,r,0,Math.PI);g.bezierCurveTo(cx-r,cy-.4*r,cx-.35*r,cy-.95*r,cx,cy-1.55*r);g.closePath()}
function metal(g,y0,y1){const m=g.createLinearGradient(0,y0,0,y1);m.addColorStop(0,'#fdfdfd');m.addColorStop(.4,'#c4c6cc');m.addColorStop(.62,'#8d9097');m.addColorStop(1,'#e2e4e8');return m}
let _mk=null;
const markImg=()=>_mk||(_mk=new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=document.querySelector('.logo img').src}));
async function drawCard(){
  const d=cardData;if(!d)return;
  const idPaint=++paintId;cardBlob=null;
  cancelAnimationFrame(previewFrame);$('sparkCv').getContext('2d').clearRect(0,0,1200,675);
  $('cardCv').style.visibility='hidden';
  for(const id of ['cDl','cCp','cSh','clipBtn'])$(id).disabled=true;
  const showUsd=$('cUsd').checked;
  try{await Promise.all(['800 26px Manrope','800 40px Manrope','600 20px Manrope'].map(f=>document.fonts.load(f)))}catch(e){}
  if(idPaint!==paintId)return;const c=document.createElement('canvas');c.width=1200;c.height=675;const W=1200,H=675,g=c.getContext('2d'),win=d.pnl>=0,col=win?'#3ddc97':'#ff5a6a';
  g.clearRect(0,0,W,H);
  g.fillStyle='#121116';g.fillRect(0,0,W,H);
  const nb=nebula(600,338,Math.floor(d.id%100000)||7,.58);g.imageSmoothingEnabled=false;g.drawImage(nb,0,0,W,H);g.imageSmoothingEnabled=true;
  let sh=g.createLinearGradient(0,0,W,0);sh.addColorStop(0,'rgba(18,17,22,.97)');sh.addColorStop(.42,'rgba(18,17,22,.85)');sh.addColorStop(.75,'rgba(18,17,22,.15)');sh.addColorStop(1,'rgba(18,17,22,0)');g.fillStyle=sh;g.fillRect(0,0,W,H);
  let sb=g.createLinearGradient(0,440,0,H);sb.addColorStop(0,'rgba(18,17,22,0)');sb.addColorStop(1,'rgba(18,17,22,.9)');g.fillStyle=sb;g.fillRect(0,440,W,H-440);
  const rim=g.createLinearGradient(0,0,W,H);['#bbaeff','#ffe2ba','#ffb3e7','#98defe','#e5d9ff'].forEach((c,i)=>rim.addColorStop(i/4,c));g.strokeStyle=rim;g.lineWidth=3;g.beginPath();g.roundRect(4,4,W-8,H-8,28);g.stroke();
  await drawCardMask(g,d.name,duelCtx?0:myRank().level);if(idPaint!==paintId)return;
  try{g.drawImage(await markImg(),46,34,80,80)}catch(e){}
  g.font='800 26px Manrope, sans-serif';g.fillStyle='#f3f1f6';g.textBaseline='alphabetic';g.fillText('INKLIQUID',132,96);
  g.font='600 15px Manrope, sans-serif';g.fillStyle='#85878e';g.fillText(d.open?'OPEN POSITION':'CLOSED TRADE',132,120);
  if(d.seal){g.font='800 16px Manrope, sans-serif';g.fillStyle='#c9b8ff';g.textAlign='right';g.fillText(d.open?'SEALED TRADE':'SEALED · RECEIPT VERIFIED',W-72,96);g.textAlign='left'}
  g.font='800 46px Manrope, sans-serif';g.fillStyle='#ecedf0';const pair=d.sym+'-USD';g.fillText(pair,70,214);
  const pw=g.measureText(pair).width,bt=(d.s>0?'LONG ':'SHORT ')+lx(d.lev);g.font='800 22px Manrope, sans-serif';const bw=g.measureText(bt).width+32;
  g.fillStyle=win?'rgba(61,220,151,.14)':'rgba(255,90,106,.14)';g.strokeStyle=d.s>0?'#3ddc97':'#ff5a6a';
  g.fillStyle=d.s>0?'rgba(61,220,151,.13)':'rgba(255,90,106,.13)';g.beginPath();g.roundRect(70+pw+22,180,bw,44,22);g.fill();g.lineWidth=1.5;g.stroke();
  g.fillStyle=d.s>0?'#3ddc97':'#ff5a6a';g.fillText(bt,70+pw+38,210);
  g.font='600 18px Manrope, sans-serif';g.fillStyle='#85878e';g.fillText('Return on collateral',72,270);
  const roi=pct(d.roi);let fs=150;g.font=`800 ${fs}px Manrope, sans-serif`;while(g.measureText(roi).width>720&&fs>70){fs-=6;g.font=`800 ${fs}px Manrope, sans-serif`}
  const rgd=g.createLinearGradient(0,280,0,400);rgd.addColorStop(0,win?'#b4ffd9':'#ffb3bb');rgd.addColorStop(1,col);g.fillStyle=rgd;g.shadowColor=win?'rgba(61,220,151,.35)':'rgba(255,90,106,.35)';g.shadowBlur=40;g.fillText(roi,64,280+fs*.86);g.shadowBlur=0;
  const cols=[['Entry price',fmtP(d.entry)],[d.open?'Mark price':'Exit price',fmtP(d.exit)]];
  if(showUsd)cols.push(['PnL',sgnUsd(d.pnl)]);else cols.push(['Leverage',lx(d.lev)]);
  cols.forEach(([l,v],i)=>{const x=72+i*215;g.font='600 16px Manrope, sans-serif';g.fillStyle='#85878e';g.fillText(l,x,502);g.font='700 30px Manrope, sans-serif';g.fillStyle=i===2&&showUsd?col:'#ecedf0';g.fillText(v,x,542)});
  const cardBadges=(d.badges||[]).slice(0,3);if(cardBadges.length){g.font='700 15px Manrope, sans-serif';g.fillStyle='#d6c9ff';g.fillText('BADGES  ·  '+cardBadges.join('   ·   '),72,580,1040)}
  g.fillStyle='rgba(255,255,255,.08)';g.fillRect(70,590,W-140,1);
  g.font='700 20px Manrope, sans-serif';g.fillStyle='#ecedf0';g.fillText('@'+d.name,72,630);
  g.font='600 17px Manrope, sans-serif';g.fillStyle='#85878e';g.textAlign='right';
  const dateLabel=d.when.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
  if(d.proof){g.fillStyle='#5ff0ae';g.fillText(`Receipt · ${location.host}/receipt/${d.proof} · ${dateLabel}`,W-72,630)}else g.fillText(`${SITE} · paper trading · ${dateLabel}`,W-72,630);g.textAlign='left';
  const png=await new Promise(r=>c.toBlob(r,'image/png'));
  if(idPaint!==paintId)return;
  cardBlob=png;$('cardCv').getContext('2d').drawImage(c,0,0);$('cardCv').style.visibility='visible';
  for(const id of ['cDl','cCp','cSh','clipBtn'])$(id).disabled=false;
  playGlow(col);
  const txt=`${d.s>0?'Long':'Short'} ${d.sym} ${lx(d.lev)}: ${pct(d.roi)} on Ink Liquid. Paper trade receipt with Ink batch proof${d.proof?' below':''}.`;
  $('cX').href='https://x.com/intent/tweet?text='+encodeURIComponent(txt)+'&url='+encodeURIComponent(d.proof?proofUrl(d.proof):location.origin);
  $('cSh').hidden=!(navigator.canShare&&navigator.canShare({files:[new File([cardBlob],'pnl.png',{type:'image/png'})]}));
}

function cardLight(ctx,phase,color,tone){
 ctx.save();ctx.globalCompositeOperation='screen';
 const angle=phase*2*Math.PI;
 const x=905+65*Math.sin(angle),y=325+38*Math.cos(angle);
 const glow=ctx.createRadialGradient(x,y,0,x,y,330);
 glow.addColorStop(0,color+'55');glow.addColorStop(1,color+'00');
 ctx.fillStyle=glow;ctx.fillRect(550,0,650,675);
 for(let j=0;j<48;j++){
   const sx=710+j*137%465+9*Math.sin(angle+j),sy=136+(j*59%415)+15*Math.cos(angle+j);
   const r=1.1+Math.sin(angle*2+j);ctx.fillStyle=j%3?tone:'#fff';ctx.globalAlpha=.25+.32*r;
   ctx.fillRect(sx,sy,2*r,2*r);
   if(j%7===0){ctx.fillRect(sx-3*r,sy,8*r,1);ctx.fillRect(sx,sy-3*r,1,8*r)}
 }
 ctx.globalAlpha=1;ctx.transform(1,0,-.38,1,0,0);
 const dx=phase*1800-140,beam=ctx.createLinearGradient(dx,0,dx+210,0);
 beam.addColorStop(0,'#ffffff00');beam.addColorStop(.5,'#ffffff20');beam.addColorStop(1,'#ffffff00');ctx.fillStyle=beam;ctx.fillRect(dx,0,210,675);
 ctx.restore()
}
function playGlow(color){
 const g=$('sparkCv').getContext('2d'),start=performance.now(),tone=rootUI.style.getPropertyValue('--tone');
 function step(now){
   g.clearRect(0,0,1200,675);
   if(!$('mCard').classList.contains('open')||rootUI.classList.contains('still')||now-start>=4000)return;
   cardLight(g,(now-start)/4000,color,tone);previewFrame=requestAnimationFrame(step)
 }
 previewFrame=requestAnimationFrame(step)
}
const videoType=window.MediaRecorder&&HTMLCanvasElement.prototype.captureStream&&['video/webm;codecs=vp8','video/webm','video/mp4'].find(v=>MediaRecorder.isTypeSupported(v));
const clip=$('clipBtn');clip.hidden=!videoType;
clip.onclick=async()=>{
 if(!cardBlob||clip.disabled||!videoType)return;
 const seq=paintId,out=document.createElement('canvas');out.width=1200;out.height=674;
 const g=out.getContext('2d'),tone=rootUI.style.getPropertyValue('--tone'),col=cardData.pnl>=0?'#3ddc97':'#ff5a6a';
 const base=document.createElement('canvas');base.width=1200;base.height=675;base.getContext('2d').drawImage($('cardCv'),0,0);
 const name=fname().replace('.png',videoType.includes('mp4')?'.mp4':'.webm');
 let stream,timer,watch;clip.disabled=true;clip.textContent='Recording…';
 try{
   stream=out.captureStream(25);
   const rec=new MediaRecorder(stream,{mimeType:videoType,videoBitsPerSecond:4200000}),chunks=[];
   const done=new Promise((resolve,reject)=>{
     rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
     rec.onerror=reject;rec.onstop=resolve;
     rec.start();const start=performance.now();
     function frame(){
       const t=Math.min(1,(performance.now()-start)/4000);
       g.drawImage(base,0,0);cardLight(g,t,col,tone);
       if(t>=1||seq!==paintId||!$('mCard').classList.contains('open'))rec.stop();
       else timer=setTimeout(frame,40)
     }
     frame();watch=setTimeout(()=>reject(Error('Timeout')),10000)
   });
   await done;
   if(seq!==paintId||!$('mCard').classList.contains('open'))return;
   if(!chunks.length)throw Error('Empty clip');
   const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob(chunks,{type:videoType}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }catch{toast('Video unavailable. Download the PNG instead.')}
 finally{clearTimeout(timer);clearTimeout(watch);stream?.getTracks().forEach(t=>t.stop());clip.disabled=false;clip.textContent='Save animation'}
};
$('cUsd').onchange=drawCard;
const fname=()=>`ink-liquid-${cardData.sym}-${Math.round(cardData.roi)}pct.png`;
$('cDl').onclick=()=>{if(!cardBlob)return;const u=URL.createObjectURL(cardBlob),l=document.createElement('a');l.href=u;l.download=fname();document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);toast('Card downloaded')};
$('cCp').onclick=async()=>{try{await navigator.clipboard.write([new ClipboardItem({'image/png':cardBlob})]);toast('Image copied. Paste it into your post.')}catch(e){toast('Copy is not supported here. Use Download instead.')}};
$('cSh').onclick=async()=>{try{await navigator.share({files:[new File([cardBlob],fname(),{type:'image/png'})],text:'My trade on Ink Liquid',url:location.origin})}catch(e){}};
$('cX').addEventListener('click',()=>toast('Tip: copy or download the card first, then attach it to the post.'));

/* ---------- portfolio ---------- */
function paintPast(a){const D=(a&&a.days)||[];$('pastDays').innerHTML=D.length?`<div class="lbl" style="margin-top:16px"><span>Previous days</span></div><div class="tbl" id="pastTbl"><table><tr><th>Day (ET)</th><th>PnL</th><th>Trades</th><th>Win rate</th><th>Refills</th></tr>${D.slice(0,14).map(x=>`<tr><td>${esc(fmtDay(x.day))}</td><td class="num ${x.pnl>=0?'up':'dn'}">${sgnUsd(x.pnl)}</td><td class="num">${x.trades}</td><td class="num">${x.trades?Math.round(x.wins/x.trades*100)+'%':'—'}</td><td class="num">${x.refills||0}</td></tr>`).join('')}</table></div>`:''}
function paintStats(){
  const base=duelCtx?1000:START;
  paintPast(A());
  const a=A();if(!a)return;const H=a.hist,n=H.length,w=H.filter(h=>h.pnl>0).length,tot=H.reduce((s,h)=>s+h.pnl,0),vol=H.reduce((s,h)=>s+h.col*h.lev,0);
  const best=[...H].sort((x,y)=>y.pnl/y.col-x.pnl/x.col),liq=H.filter(h=>h.why==='liq').length,eq=equity(a);
  $('stWho').textContent=shadowOn()&&myAlias?myAlias+' (codename today)':a.name;
  const k=[['Equity',usd(eq),eq>=base?'up':'dn'],["Today's PnL",sgnUsd(eq-base),eq>=base?'up':'dn'],['Realised PnL',sgnUsd(tot),tot>=0?'up':'dn'],['Win rate',n?(w/n*100).toFixed(0)+'%':'—',''],['Trades',String(n),''],['Volume',big(vol),''],['Best ROE',n?pct(best[0].pnl/best[0].col*100):'—',n&&best[0].pnl>0?'up':''],['Liquidations',String(liq),liq?'dn':''],['Refills',String(a.refills||0),'']];
  $('kp').innerHTML=k.map(([l,v,c],i)=>`<div style="--lag:${i*28}ms"><span>${l}</span><strong class="num ${c}">${esc(v)}</strong></div>`).join('');
  const badges=earnedBadges(H);$('badgePanel').hidden=!badges.length;$('badgeStrip').innerHTML=badges.map(x=>`<span class="earnedBadge">✦ ${esc(x)}</span>`).join('');
  const avgLev=n?H.reduce((s,h)=>s+(+h.lev||0),0)/n:0,avgHold=n?H.reduce((s,h)=>s+Math.max(0,(+h.t||0)-(+h.t0||h.t||0)),0)/n:0,holdLabel=avgHold<60000?'under 1 min':avgHold<36e5?Math.round(avgHold/60000)+' min':avgHold<864e5?(avgHold/36e5).toFixed(1)+' hr':(avgHold/864e5).toFixed(1)+' days',largestLoss=n?Math.min(0,...H.map(h=>+h.pnl||0)):0;
  const journalStats=[['Win rate',n?Math.round(w/n*100)+'%':'—'],['Average leverage',n?avgLev.toFixed(1)+'x':'—'],['Average hold',n?holdLabel:'—'],['Largest loss',n?sgnUsd(largestLoss):'—']];$('journalKp').innerHTML=journalStats.map(([l,v])=>`<div><span>${l}</span><strong class="num">${esc(v)}</strong></div>`).join('');
  const noted=H.filter(h=>h.note).slice(0,4);$('journalEntries').innerHTML=noted.map(h=>`<div class="journalEntry"><b>${esc(M[h.m]?.short||h.m)} · ${new Date(h.t).toLocaleDateString()}</b><br>${esc(h.note)}</div>`).join('')||'<p class="mute" style="font-size:12px">Add a note from the History tab after closing a trade.</p>';
  $('accountMode').textContent=duelCtx?'CHALLENGE / PAPER TRADING':a.type==='guest'?'GUEST / PAPER TRADING':'RANKED / PAPER TRADING';
  const review=$('sessionReview');
  const latest=H.slice().sort((x,y)=>y.t-x.t).slice(0,5);
  review.innerHTML='<div class="lbl">Recent closed trades</div>'+(latest.length?latest.map(h=>`<button data-review="${esc(h.m)}"><span>${esc(M[h.m]?.short||h.m)} <small>${h.s>0?'Long':'Short'} · ${lx(h.lev)}</small></span><b class="${h.pnl>=0?'up':'dn'}">${sgnUsd(h.pnl)} ↗</b></button>`).join(''):'<p class="mute">Closed paper trades will appear here. Select one to revisit its market.</p>');
  review.onclick=e=>{const symbol=e.target.closest('button')?.dataset.review;if(!symbol)return;if(!M[symbol])return toast('Market unavailable');closeModal('mStats');select(symbol);setView(marketView())};

  const s=$('eqSvg'),pts=a.eq.length>1?a.eq:[{v:base},{v:eq}],W=s.clientWidth||700,Hh=s.clientHeight||220,P=16;
  const vals=pts.map(p=>p.v),lo=Math.min(...vals,base),hi=Math.max(...vals,base),sp=hi-lo||1;
  const X=i=>P+i*(W-2*P)/Math.max(1,pts.length-1),Y=v=>Hh-P-(v-lo)/sp*(Hh-2*P);
  const d=pts.map((p,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(p.v).toFixed(1)).join(' '),up=vals[vals.length-1]>=base;
  s.setAttribute('viewBox',`0 0 ${W} ${Hh}`);
  s.innerHTML=`<defs><linearGradient id="eg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${up?'#3ddc97':'#ff5a6a'}" stop-opacity=".25"/><stop offset="1" stop-color="${up?'#3ddc97':'#ff5a6a'}" stop-opacity="0"/></linearGradient></defs>
    <line x1="${P}" x2="${W-P}" y1="${Y(base)}" y2="${Y(base)}" stroke="#2a2a2f" stroke-dasharray="4 4"/><text x="${W-P}" y="${Y(base)-6}" fill="#85878e" font-size="11" text-anchor="end">${usd(base)} start</text>
    <path d="${d} L${X(pts.length-1)} ${Hh-P} L${P} ${Hh-P}Z" fill="url(#eg)"/><path d="${d}" fill="none" stroke="${up?'#3ddc97':'#ff5a6a'}" stroke-width="2"/>`;
  $('best').innerHTML=n?`<table><tr><th>Market</th><th>Result</th><th>PnL (ROE)</th><th></th></tr>${best.slice(0,5).map(h=>`<tr><td><b>${esc(M[h.m]?.short||h.m)}</b> <span class="tag ${h.s>0?'up':'dn'}">${h.s>0?'Long':'Short'} ${lx(h.lev)}</span></td><td>${WHY[h.why]}</td><td class="num ${h.pnl>=0?'up':'dn'}">${sgnUsd(h.pnl)} (${pct(h.pnl/h.col*100)})</td><td><div class="acts"><button class="x" data-share="h:${h.id}">Share</button></div></td></tr>`).join('')}</table>`:'<p class="empty">Close a trade to see it here.</p>';
}
$('best').onclick=e=>{const b=e.target.closest('[data-share]');if(b){closeModal('mStats');shareFrom(b.dataset.share)}};

/* ---------- manage position ---------- */
let mpId=null;
const curPos=()=>{const a=A();return a&&a.pos.find(x=>x.id===mpId)};
function openManage(id){mpId=id;const p=curPos();if(!p)return;$('mpAdd').value='';$('mpTp').value=p.tp??'';$('mpSl').value=p.sl??'';$('mpTsH').textContent='';openModal('mPos');paintManage()}
function paintManage(){
  const a=A(),p=curPos();if(!p){closeModal('mPos');return}const m=M[p.m],pl=pnlOf(p),nm=m?m.short:p.m;
  $('mpT').textContent=`${nm} ${p.s>0?'Long':'Short'} ${lx(p.lev)}`;
  $('mpSub').textContent=`Entry ${fmtP(p.entry)} · Mark ${fmtP(m?.px)} · Liquidation ${fmtP(p.liq)}`;
  $('mpKp').innerHTML=[['Collateral',usd(p.col),''],['Position size',usd(p.col*p.lev),''],['PnL',sgnUsd(pl),pl>=0?'up':'dn'],['ROE',pct(pl/p.col*100),pl>=0?'up':'dn']].map(([l,v,c])=>`<div><span>${l}</span><strong class="num ${c}">${esc(v)}</strong></div>`).join('');
  $('mpFlip').textContent=`Flip to ${p.s>0?'short':'long'}`;
  const amt=+$('mpAdd').value;
  if(amt>0){const n=p.col*p.lev,nc=p.col+amt,nl=Math.max(1,n/nc);$('mpAddH').textContent=amt>a.bal?'Not enough balance':`New leverage ${lx(nl)} · new liquidation ${fmtP(liqOf(p.entry,nl,p.s))}`}else $('mpAddH').textContent='Available '+usd(a.bal);
}
$('mpAdd').oninput=paintManage;
$('mpClose').onclick=async e=>{const b=e.target.closest('[data-f]'),p=curPos();if(!b||!p)return;const f=+b.dataset.f;if(await srv('close',{id:p.id,frac:f})&&f>=1)closeModal('mPos')};
$('mpAddGo').onclick=()=>{const a=A(),p=curPos(),amt=+$('mpAdd').value;if(!p)return;
  if(!(amt>0))return toast('Enter an amount');if(amt>a.bal)return toast('Not enough balance');
  srv('margin',{id:p.id,amt},'Margin added').then(ok=>{if(ok)$('mpAdd').value=''})};
$('mpTsGo').onclick=()=>{const p=curPos();if(!p)return;const px=M[p.m]?.px,tp=+$('mpTp').value||null,sl=+$('mpSl').value||null;
  let err='';if(tp&&(p.s>0?tp<=px:tp>=px))err='Take profit must be '+(p.s>0?'above':'below')+' the mark price';
  else if(sl&&(p.s>0?(sl>=px||sl<=p.liq):(sl<=px||sl>=p.liq)))err='Stop loss must sit between the mark price and liquidation';
  $('mpTsH').textContent=err;$('mpTsH').style.color=err?'var(--dn)':'';if(err)return;
  srv('tpsl',{id:p.id,tp,sl},tp||sl?'TP / SL saved':'TP / SL removed')};
$('mpFlip').onclick=async()=>{const p=curPos();if(!p)return;
  if(await srv('flip',{id:p.id},'Flipped'))closeModal('mPos')};
$('mpShare').onclick=()=>{const p=curPos();if(p){closeModal('mPos');shareFrom('p:'+p.id)}};

/* ---------- sound ---------- */
let actx=null;
function beep(kind){
  if(!sfx?.on())return;
  try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();if(actx.state==='suspended')actx.resume();
    const S={open:[[660,.06],[880,.09]],fill:[[740,.06],[990,.09]],win:[[660,.07],[880,.07],[1320,.14]],loss:[[392,.1],[294,.16]],liq:[[200,.12],[130,.3]]}[kind]||[[600,.08]];
    let t=actx.currentTime;S.forEach(([f,d])=>{const o=actx.createOscillator(),g=actx.createGain();o.type=kind==='liq'?'triangle':'sine';o.frequency.value=f;
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.1,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(actx.destination);o.start(t);o.stop(t+d+.03);t+=d*.85});
  }catch(e){}
}

/* ---------- refill, export, shortcuts ---------- */
$('refill').onclick=()=>{if(A())srv('refill',{},'Refilled to $10,000')};
$('csv').onclick=()=>{const a=A();if(!a||!a.hist.length)return toast('No closed trades to export yet');
  const rows=[['closed_at','market','side','leverage','collateral_usd','entry','exit','result','pnl_usd','roe_pct']].concat(a.hist.map(h=>[new Date(h.t).toISOString(),M[h.m]?.short||h.m.split(':').pop(),h.s>0?'long':'short',(+h.lev).toFixed(1),h.col.toFixed(2),h.entry,h.exit,(WHY[h.why]||'Closed')+(h.part?' '+Math.round(h.part*100)+'%':''),h.pnl.toFixed(2),(h.pnl/h.col*100).toFixed(2)]));
  const csv=rows.map(r=>r.map(v=>{v=String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}).join(',')).join('\n');
  const u=URL.createObjectURL(new Blob([csv],{type:'text/csv'})),l=document.createElement('a');l.href=u;l.download='ink-liquid-history.csv';document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);toast('History exported')};
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,textarea,select')||qa('.modal.open').length)return;
  const k=e.key.toLowerCase();
  if(k==='/'){e.preventDefault();if(innerWidth<=760)setView('markets');$('q').focus()}
  else if(k==='b'||k==='s'){const b=document.querySelector(`#side [data-s="${k==='b'?1:-1}"]`);b&&b.click()}
  else if(k==='m'||k==='l')setOtype(k==='m'?'market':'limit');
});

/* ---------- server accounts (Privy) ---------- */

let onboardStep=0;
function paintOnboard(step){
 onboardStep=step;const done=step===4;
 $('onboardProgress').textContent=done?'GUIDED PAPER TRADE COMPLETE':`FIRST TRADE · STEP ${step} OF 3`;
 $('onboardTitle').textContent=done?'Your first position is open':'Start with '+(step===1?'BTC':step===2?'10x leverage':'a small long');
 $('onboardText').textContent=done?'Nice work. Your position is in the Positions panel below the chart. It shows size, entry, mark price and simulated PnL; you can close it any time.':step===1?'Choose BTC-USD for this guided paper trade.':step===2?'Set leverage to 10x. Lower leverage leaves more room before liquidation.':'Open a $10 virtual collateral long on BTC-USD at 10x. This is a paper trade.';
 $('onboardCallout').textContent=done?'Your position and PnL are simulated. No deposits, real money or onchain execution.':'No deposits or real money. Your simulated balance is $10,000.';
 $('onboardNext').textContent=done?'View positions':step===1?'Choose BTC-USD':step===2?'Set leverage to 10x':'Open $10 paper long';
 $('onboardSkip').hidden=done;
}
function startOnboarding(){paintOnboard(1);openModal('mOnboard')}
$('onboardSkip').onclick=async()=>{if(await srv('onboarding',{}))closeModal('mOnboard')};
$('onboardNext').onclick=async()=>{
 if(onboardStep===1){if(M.BTC)select('BTC');setView('chart');paintOnboard(2);return}
 if(onboardStep===2){$('lev').value='10';calc();paintOnboard(3);return}
 if(onboardStep===3){if(!mainAcct())return openModal('mLogin');if(!M.BTC)return toast('Waiting for BTC market data');select('BTC');side=1;qa('#side button').forEach(b=>b.classList.toggle('on',b.dataset.s==='1'));setOtype('market');$('col').value='10';$('lev').value='10';calc();const ok=await srv('open',{m:'BTC',s:1,col:10,lev:10,challenge:false,type:'market'});if(ok){await srv('onboarding',{});paintOnboard(4)}return}
 closeModal('mOnboard');setView('pos');tab='pos';qa('#tabs [data-t]').forEach(b=>b.classList.toggle('on',b.dataset.t==='pos'));renderTbl(true);
};

const guestEngine=(()=>{
 const MAXLEV=1000, MAX_POS=25, MAX_ORD=25;
 class HttpErr extends Error{constructor(status,message){super(message)}}
 const mid=async (_,coin)=>{const px=M[coin]?.px;if(!(px>0)||ws?.readyState!==1)throw Error('Waiting for live prices');return px};
 const liqOf = (e, lev, s) => e * (1 - s / lev);
const capOf = (e, lev, s) => e * (1 + s * MAXWIN / lev);
const rawPnl = (p, px) => p.col * p.lev * (px / p.entry - 1) * p.s;
const num = (v, lo, hi) => { const n = +v; if (!Number.isFinite(n) || n < lo || n > hi) throw new HttpErr(400, 'Invalid number'); return n; };
const optPx = v => (v == null || v === '' ? null : num(v, 1e-12, 1e12));
const uid = () => Date.now() + Math.random();

function newAccount(name) {
  return { name, priv: { shadow: true, sealed: true }, bal: START, pos: [], ord: [], hist: [], eq: [{ t: Date.now(), v: START }], refills: 0, realized: 0, fees: 0, trades: 0, wins: 0, vol: 0, best: null, created: Date.now(), v: 1 };
}
 function closeInto(a, p, exit, why, frac = 1, at = Date.now()) {
  const part = frac >= 1 ? 1 : Math.max(0.01, frac), col = p.col * part;
  const pnl = why === 'liq' ? -col : why === 'cap' ? col * MAXWIN : Math.max(-col, Math.min(rawPnl(p, exit) * part, col * MAXWIN));
  a.bal += col + pnl;
  if (part >= 1) a.pos = a.pos.filter(x => x.id !== p.id); else { p.col -= col; p.fee = (p.fee || 0) * (1 - part); }
  const h = { id: uid(), m: p.m, s: p.s, lev: p.lev, col, entry: p.entry, exit, pnl, why, moved5: !!p.moved5, part: part < 1 ? part : undefined, t0: p.t, t: at, seal: p.seal, salt: p.salt };
  a.hist.unshift(h); a.hist = a.hist.slice(0, 300);
  a.realized += pnl; a.trades += 1; if (pnl > 0) a.wins += 1;
  const roe = pnl / col * 100;
  if (!a.best || roe > a.best.roe) a.best = { roe, m: p.m, lev: p.lev, s: p.s };
  a.eq.push({ t: at, v: equityRealized(a) }); a.eq = a.eq.slice(-500);
  return h;
}
const equityRealized = a => a.bal + a.pos.reduce((s, p) => s + p.col, 0) + a.ord.reduce((s, o) => s + o.col + o.fee, 0);

function openInto(a, o, entry, at = Date.now()) {
  const p = { id: o.id || uid(), m: o.m, s: o.s, col: o.col, lev: o.lev, fee: o.fee, entry, liq: liqOf(entry, o.lev, o.s), tp: o.tp || null, sl: o.sl || null, t: at, lc: at };

  a.pos.push(p);
  a.vol += o.col * o.lev;
}
 async function settleLive(a, cache) {
  let changed = false;
  for (const o of [...a.ord]) {
    let px; try { px = await mid(cache, o.m); } catch { continue; }
    if ((o.s > 0 && px <= o.px) || (o.s < 0 && px >= o.px)) { a.ord = a.ord.filter(x => x.id !== o.id); openInto(a, o, o.px); changed = true; }
  }
  for (const p of [...a.pos]) {
    let px; try { px = await mid(cache, p.m); } catch { continue; }
    const L = p.s > 0, cap = capOf(p.entry, p.lev, p.s);
    const liqHit=L?px<=p.liq:px>=p.liq;if(!liqHit&&p.entry>0&&Math.abs(px/p.entry-1)>=.05)p.moved5=true;
    if (liqHit) closeInto(a, p, p.liq, 'liq');
    else if (p.sl && (L ? px <= p.sl : px >= p.sl)) closeInto(a, p, p.sl, 'sl');
    else if (p.tp && (L ? px >= p.tp : px <= p.tp) && (L ? p.tp <= cap : p.tp >= cap)) closeInto(a, p, p.tp, 'tp');
    else if (L ? px >= cap : px <= cap) closeInto(a, p, cap, 'cap');
    else continue;
    changed = true;
  }
  return changed;
}

/* ---------- actions ---------- */
async function apply(a, act, body, cache) {
  const findPos = id => { const p = a.pos.find(x => x.id === +id); if (!p) throw new HttpErr(404, 'Position not found'); return p; };
  switch (act) {
    case 'me': return;
    case 'journal': {const h=a.hist.find(x=>x.id===+body.id);if(!h)throw Error('Closed trade not found');const note=String(body.note||'').trim();if(note.length>500)throw Error('Journal notes are limited to 500 characters');if(note)h.note=note;else delete h.note;return;}
     case 'open': {
      const maxLev=body.challenge===true?MAXLEV:100;
      const s = body.s === -1 ? -1 : 1, col = num(body.col, 1, 1e9), lev = Math.round(num(body.lev, 1, maxLev));
      const fee = col * lev * FEE, tp = optPx(body.tp), sl = optPx(body.sl), px = await mid(cache, body.m);
      if (col + fee > a.bal + 1e-9) throw new HttpErr(400, 'Not enough balance');
      if (a.pos.length >= MAX_POS) throw new HttpErr(400, `Max ${MAX_POS} open positions`);
      const isLim = body.type === 'limit', lim = isLim ? num(body.px, 1e-12, 1e12) : null;
      const resting = isLim && ((s > 0 && lim < px) || (s < 0 && lim > px));
      const entry = resting ? lim : px, liq = liqOf(entry, lev, s);
      if (tp && (s > 0 ? tp <= entry : tp >= entry)) throw new HttpErr(400, 'Take profit is on the wrong side of entry');
      if (sl && (s > 0 ? (sl >= entry || sl <= liq) : (sl <= entry || sl >= liq))) throw new HttpErr(400, 'Stop loss must sit between entry and liquidation');
      if (resting && a.ord.length >= MAX_ORD) throw new HttpErr(400, `Max ${MAX_ORD} open orders`);
      const o = { id: uid(), m: body.m, s, col, lev, fee, tp, sl };
      a.bal -= col + fee; a.fees += fee; a.realized -= fee;
      if (resting) { a.ord.push({ ...o, px: lim, t: Date.now(), lc: Date.now() }); }
      else openInto(a, o, px);
      return;
    }
    case 'close': {
      const p = findPos(body.id), frac = body.frac == null ? 1 : num(body.frac, 0.01, 1);
      closeInto(a, p, await mid(cache, p.m), 'manual', frac); return;
    }
    case 'closeAll': { for (const p of [...a.pos]) closeInto(a, p, await mid(cache, p.m), 'manual'); return; }
    case 'cancel': {
      const o = a.ord.find(x => x.id === +body.id); if (!o) throw new HttpErr(404, 'Order not found');
      a.ord = a.ord.filter(x => x.id !== o.id); a.bal += o.col + o.fee; a.fees -= o.fee; a.realized += o.fee; return;
    }
    case 'margin': {
      const p = findPos(body.id), amt = num(body.amt, 0.01, 1e9);
      if (amt > a.bal + 1e-9) throw new HttpErr(400, 'Not enough balance');
      const n = p.col * p.lev, add = Math.min(amt, Math.max(0, n - p.col)); if (add <= 0) throw new HttpErr(400, 'Already at 1x leverage');
      a.bal -= add; p.col += add; p.lev = n / p.col; p.liq = liqOf(p.entry, p.lev, p.s);
      if (p.sl && ((p.s > 0 && p.sl <= p.liq) || (p.s < 0 && p.sl >= p.liq))) p.sl = null;
      return;
    }
    case 'tpsl': {
      const p = findPos(body.id), tp = optPx(body.tp), sl = optPx(body.sl), px = await mid(cache, p.m);
      if (tp && (p.s > 0 ? tp <= px : tp >= px)) throw new HttpErr(400, 'Take profit must be beyond the mark price');
      if (sl && (p.s > 0 ? (sl >= px || sl <= p.liq) : (sl <= px || sl >= p.liq))) throw new HttpErr(400, 'Stop loss must sit between the mark price and liquidation');
      p.tp = tp; p.sl = sl; return;
    }
    case 'flip': {
      const p = findPos(body.id), px = await mid(cache, p.m), lev = Math.max(1, Math.min(MAXLEV, Math.round(p.lev))), want = p.col;
      closeInto(a, p, px, 'flip');
      const col = Math.min(want, a.bal / (1 + lev * FEE)); if (col < 1) return;
      const fee = col * lev * FEE; a.bal -= col + fee; a.fees += fee; a.realized -= fee;
      openInto(a, { m: p.m, s: -p.s, col, lev, fee }, px); return;
    }
    case 'refill': {
  if (a.isDuel) throw new HttpErr(400, 'Refills are unavailable during a trading challenge');
      if (a.pos.length || a.ord.length || a.bal >= 1) throw new HttpErr(400, 'Refills are only for empty accounts');
      a.bal = START; a.refills += 1; a.eq.push({ t: Date.now(), v: START }); return;
    }
    default: throw new HttpErr(404, 'Unknown action');
  }
}
 function fresh(){const a=newAccount('Guest');a.type='guest';a.priv={shadow:false,sealed:false};a.reset=nextReset();return a}
 async function trade(act,body){
  const current=mainAcct();
  const a=current.reset<=Date.now()?fresh():structuredClone(current);
  await settleLive(a);await apply(a,act,body||{},null);
  return {account:a}
 }
 return {fresh,trade};
})();
function enterGuest(){return; // Guest entry is disabled.

 if(busy||duelCtx||SRV())return;
 wantPrivy=false;myAlias=null;store.cur='guest';
 if(!store.accts.guest||store.accts.guest.reset<=Date.now())store.accts.guest=guestEngine.fresh();
 save();closeModal('mLogin');hideHero(true);paintAcct();refreshAll();paintShadow();
 if(innerWidth<=760)setView(marketView());
 toast('Guest mode. Trades stay in this browser.');
}

$('guestUpgrade').onclick=()=>{ $('menu').classList.remove('open');openModal('mLogin') };

const SRV=()=>A()?.type==='privy';
const PV=()=>window.SLPrivy||{};
async function api(act,body){
  const P=PV();const tok=store.cur?.startsWith('s:')?sessionStorage.getItem('sl_shadow_token'):(P.getAccessToken?await P.getAccessToken():null);if(!tok)throw Error('Please log in again');
  const r=await fetch('/api/'+act,{method:body?'POST':'GET',headers:{'content-type':'application/json',authorization:'Bearer '+tok},body:body?JSON.stringify(body):undefined});
  const j=await r.json().catch(()=>({error:'Server is not reachable'}));if(!r.ok)throw Error(j.error||'Server error');return j;
}
let busy=false;
async function srv(act,body,msg){
  if(busy){toast('One moment…');return false}busy=true;go.disabled=true;
  try{const dc=duelCtx,owner=store.cur;const j=owner==='guest'&&!dc?await guestEngine.trade(act,body):await api(dc?`duel/${dc.id}/${act}`:act,body);if(store.cur!==owner||duelCtx!==dc)return false;lastSync=Date.now();if(dc){duelApply(j)}else{if(j.alias)myAlias=j.alias;applyServer(j.account);paintShadow();if(act==='me'&&j.firstAccount&&!j.account.onboardingDone)setTimeout(startOnboarding,350)}if(msg)toast(msg);return true}
  catch(e){toast(e.message);return false}finally{busy=false;calc()}
}
function applyServer(acc){
  const id=store.cur,prev=store.accts[id]||{},seenH=new Set((prev.hist||[]).map(h=>h.id)),seenP=new Set((prev.pos||[]).map(p=>p.id));
  store.accts[id]={...acc,type:id==='guest'?'guest':'privy',did:prev.did};save();
  const newH=acc.hist.filter(h=>!seenH.has(h.id)),newP=acc.pos.filter(p=>!seenP.has(p.id));
  if(prev.hist){newH.slice(0,3).forEach(h=>{const s=M[h.m]?.short||h.m.split(':').pop();beep(h.why==='liq'?'liq':h.pnl>=0?'win':'loss');
    toast(h.why==='liq'?`${s} ${lx(h.lev)} liquidated: ${usd(h.pnl)}`:`${WHY[h.why]||'Closed'}${h.part?' '+Math.round(h.part*100)+'%':''} ${s}: ${sgnUsd(h.pnl)}`)});
    if(newP.length&&!newH.length){newP[0].seal?sfx?.play('seal'):beep('open');confirmFill(newP[0]);
     // The full order sheet closes by itself, so the chart and the Exit button are in view.
     if(document.body.classList.contains('fullOrder'))$('orderFold').click()}
    if(!newH.some(h=>h.why==='liq'))sealMoment(newH.find(h=>h.seal&&!h.part))}
  if(prev.hist){if(newH.some(h=>h.why==='liq')){const gone=newH.filter(h=>h.why==='liq');liqFx(gone);offerBury(gone)}else if(newH.some(h=>h.why==='tp'||h.why==='cap'||(h.pnl>0&&h.pnl>=h.col)))confetti()}
  if(prev.hist)voiceReact(newH,newP,acc.hist);
  paintAcct();lineKey='-';tblKey='';tick();renderTbl(true);if($('mPos').classList.contains('open'))paintManage();
}
let syncT=0;
let lastAuto=0;
function requestSync(){if(store.cur==='guest'){if(!busy&&Date.now()-lastAuto>750){lastAuto=Date.now();srv('me')}return}if(syncT)return;const wait=Math.max(1200,lastAuto+15000-Date.now());syncT=setTimeout(()=>{syncT=0;lastAuto=Date.now();if((SRV()||store.cur==='guest')&&!busy)srv('me')},wait)}
let lastSync=0;const _srv0=srv;
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&(SRV()||store.cur==='guest')&&!busy&&Date.now()-lastSync>60000){lastSync=Date.now();srv('me')}});
const didOf=tok=>{try{return JSON.parse(atob(tok.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).sub}catch(e){return null}};
let wantPrivy=false;
async function onPrivy(){
  const P=PV(),btn=$('privyBtn');
  if(!btn)return;if(P.missing){btn.disabled=true;btn.textContent='Email / Google / X login: not set up yet';$('privyNote').textContent='Add your Privy App ID in the settings at the top of index.html to turn this on.';}
  else if(!P.ready){btn.disabled=true;btn.textContent='Loading login…'}
  else{btn.disabled=false;btn.textContent='Continue with Email, Google or X'}
  if(!P.ready||P.missing)return;
  if(store.cur?.startsWith('s:')&&!wantPrivy)return;
  if(P.authenticated){
    const tok=await P.getAccessToken().catch(()=>null),did=tok&&didOf(tok);if(!did)return;
    const id='p:'+did;
    if(store.cur!==id&&!wantPrivy&&store.cur)return; // user is on another account; don't hijack it
    wantPrivy=false;
    if(!store.accts[id])store.accts[id]={type:'privy',did,name:P.name||'Trader',bal:START,pos:[],ord:[],hist:[],eq:[{t:Date.now(),v:START}],refills:0};
    store.accts[id].did=did;store.cur=id;save();closeModal('mLogin');if(heroOn())hideHero(false);paintAcct();refreshAll();
    srv('me',{name:P.name||undefined}).then(ok=>{if(!ok)return;toast('Welcome, '+A().name);if(pendingAccept){const d=pendingAccept;setPending(null);acceptDuel(d)}else checkLiveDuel()});
  }else if(SRV()){store.cur=null;duelCtx=null;clearTimeout(duelEndT);resetDuelWatch();save();paintAcct();refreshAll();openModal('mLogin');toast('Your session ended. Log in again.')}
}
window.addEventListener('privy:state',onPrivy);
$('privyBtn').disabled=true;$('privyBtn').textContent='Loading login…';
setTimeout(()=>{if(!window.SLPrivy){const b=$('privyBtn');b.disabled=true;b.textContent='Email / Google / X login unavailable here';$('privyNote').textContent='Login works on the live site (it needs the files in the privy folder and a Privy App ID).'}},8000);
$('privyBtn').onclick=()=>{const P=PV();if(!P.login)return;wantPrivy=true;if(P.authenticated)onPrivy();else P.login()};

/* ---------- daily reset (00:00 America/New_York) ---------- */
const _nyF=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
const nyP=ts=>{const o={};for(const p of _nyF.formatToParts(new Date(ts)))o[p.type]=+p.value;return o};
const nyOff=ts=>{const p=nyP(ts);return Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second)-Math.floor(ts/1000)*1000};
const nyMid=(y,m,d)=>{const t=Date.UTC(y,m-1,d);return t-nyOff(t+4.5*36e5)};
function nextReset(ts=Date.now()){const p=nyP(ts),n=new Date(Date.UTC(p.year,p.month-1,p.day+1));return nyMid(n.getUTCFullYear(),n.getUTCMonth()+1,n.getUTCDate())}
function untilReset(){const ms=Math.max(0,nextReset()-Date.now()),h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4);return h?`${h}h ${m}m`:`${m}m`}
const fmtDay=k=>{if(!k)return '';const [y,m,d]=k.split('-').map(Number);return new Date(Date.UTC(y,m-1,d,12)).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})};
function paintReset(){$('rstNote').textContent='next in '+untilReset()}
setInterval(paintReset,30000);
let resetT=0;
function armReset(){clearTimeout(resetT);resetT=setTimeout(async()=>{
  if(SRV()||store.cur==='guest'){const ok=await srv('me');if(ok)toast('New day! Balance reset to $10,000. Good luck.')}
  if($('mBoard').classList.contains('open')){lbDay='today';qa('#lbDay button').forEach(x=>x.classList.toggle('on',x.dataset.d==='today'));paintBoard()}
  paintReset();armReset()},Math.max(1000,nextReset()-Date.now()+4000))}
setTimeout(()=>{paintReset();armReset()},0);

/* ---------- leaderboard ---------- */
let boardT=0;
async function openBoard(){openModal('mBoard');await paintBoard();clearInterval(boardT);boardT=setInterval(()=>{if($('mBoard').classList.contains('open'))paintBoard();else clearInterval(boardT)},30000)}
let lbDay='today';
$('lbDay').onclick=e=>{const b=e.target.closest('[data-d]');if(!b)return;lbDay=b.dataset.d;qa('#lbDay button').forEach(x=>x.classList.toggle('on',x===b));$('lbTbl').innerHTML='';paintBoard()};
async function paintBoard(){
  const T=$('lbTbl');if(!T.innerHTML)T.innerHTML='<p class="empty">Loading…</p>';
  let d;try{const h={};if(SRV()){const t=store.cur?.startsWith('s:')?sessionStorage.getItem('sl_shadow_token'):null;if(t)h.authorization='Bearer '+t}
    const query=lbDay==='week'||lbDay==='month'?'?period='+lbDay:lbDay==='yesterday'?'?day=yesterday':'';const r=await fetch('/api/leaderboard'+query,{headers:h});d=await r.json();if(!r.ok)throw Error(d.error)}
  catch(e){T.innerHTML='<p class="empty">The leaderboard is only available on the live site. It needs the Ink Liquid server.</p>';$('lbMe').innerHTML='';return}
  $('lbSub').textContent=lbDay==='yesterday'?`Final results for ${fmtDay(d.day)} · ${d.players} trader${d.players===1?'':'s'}`:lbDay==='today'?`${d.players} ranked trader${d.players===1?'':'s'} today · resets in ${untilReset()} (00:00 ET)`: `${d.players} ranked trader${d.players===1?'':'s'} · ${lbDay==='week'?'last 7 days':'last 30 days'}`;
  const me=d.me,X=$('lbPost');X.hidden=!SRV();
  if(SRV())X.href='https://x.com/intent/tweet?text='+encodeURIComponent(`I'm paper trading on @INKliquidxyz${me?.rank&&lbDay==='today'?`, #${me.rank} on today's leaderboard`:''}. Trader name: ${A().name}`)+'&url='+encodeURIComponent(location.origin);
  $('lbMe').innerHTML=SRV()&&me?`<div class="lbme"><div><b>You</b> <span class="mute">· ${esc(A().name)}</span></div><div class="num"><b>${me.rank?'#'+me.rank:'Outside top 100'}</b> <span class="${me.pnl>=0?'up':'dn'}">${sgnUsd(me.pnl)}</span></div></div>`
    :`<div class="lbme"><span>${SRV()?(lbDay==='yesterday'?'You had no closed trades yesterday.':lbDay==='week'?'Close a paper trade this week to join the board.':lbDay==='month'?'Close a paper trade in the last 30 days to join the board.':'Close your first trade today to get ranked.'):'Log in to join the leaderboard.'}</span>${SRV()?'':'<button class="btn metal" id="lbLogin">Log in</button>'}</div>`;
  const L=$('lbLogin');if(L)L.onclick=()=>{closeModal('mBoard');openModal('mLogin')};
  T.innerHTML=d.rows.length?`<table><tr><th>#</th><th>Trader</th><th>PnL</th><th>ROI</th><th>Win rate</th><th>Trades</th><th>Best trade</th></tr>${d.rows.map(r=>{
    const best=r.best?`${esc(M[r.best.m]?.short||String(r.best.m).split(':').pop())} ${lx(r.best.lev)} ${pct(r.best.roe)}`:'—';
    return `<tr data-tk="${esc(r.key)}" class="${me&&me.key===r.key?'me':''}"><td><span class="rk ${r.rank<4?'g'+r.rank:''}">${r.rank}</span></td><td style="text-align:left">${r.face?`<img class="ownFace" src="${esc(r.face.img)}" width="30" height="30" alt="" title="${esc(r.face.name)}, mask ${+r.face.n} of 777">`:maskSvg(r.name,26,me&&me.key===r.key?myRank().level:0)} <b>${esc(r.name)}</b>${r.sealed&&r.open?` <span class="dktag" title="Sealed open trades">${LOCKI}${r.open}</span>`:''}${r.refills?` <span class="mute" style="font-size:11px">· ${r.refills} refill${r.refills>1?'s':''}</span>`:''}</td><td class="num ${r.pnl>=0?'up':'dn'}">${sgnUsd(r.pnl)}</td><td class="num ${r.roi>=0?'up':'dn'}">${pct(r.roi)}</td><td class="num">${r.trades?Math.round(r.wins/r.trades*100)+'%':'—'}</td><td class="num">${r.trades}</td><td class="num mute">${best}</td></tr>`}).join('')}</table>`
    :'<p class="empty">No ranked trades yet. Be the first.</p>';
  boardRows=d.rows;boardMe=me;
}

/* ---------- legal ---------- */
document.addEventListener('click',e=>{const l=e.target.closest('.lglink');if(!l)return;e.preventDefault();qa('.modal.open').forEach(m=>m.classList.remove('open'));
  openModal('mLegal')});
if(location.hash==='#legal')setTimeout(()=>openModal('mLegal'),300);

/* ---------- nebula art (procedural, stippled) ---------- */
function mkNoise(seed){let s=(seed*2654435761)>>>0||1;const r=()=>(s=(s*1664525+1013904223)>>>0)/4294967296;
  const pm=[...Array(256).keys()];for(let i=255;i>0;i--){const j=r()*(i+1)|0;[pm[i],pm[j]]=[pm[j],pm[i]]}const p=new Uint8Array(512);for(let i=0;i<512;i++)p[i]=pm[i&255];
  const h=(x,y)=>p[p[x&255]+(y&255)]/255,f=t=>t*t*(3-2*t);
  const n=(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),u=f(x-xi),v=f(y-yi),a=h(xi,yi),b=h(xi+1,yi),c=h(xi,yi+1),d=h(xi+1,yi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v};
  const fbm=(x,y,o)=>{let t=0,a=.5,q=1;for(let i=0;i<o;i++){t+=a*n(x*q,y*q);q*=2.03;a*=.5}return t};return{fbm,r}}
const PAL=[[0,[44,22,86]],[.3,[86,40,160]],[.52,[196,56,128]],[.7,[255,110,96]],[.86,[255,184,110]],[1,[255,244,214]]];
function pal(t){for(let i=1;i<PAL.length;i++)if(t<=PAL[i][0]){const[a,ca]=PAL[i-1],[b,cb]=PAL[i],k=(t-a)/(b-a);return ca.map((v,j)=>v+(cb[j]-v)*k)}return PAL[PAL.length-1][1]}
function nebula(W,H,seed,cx){
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),img=g.createImageData(W,H),D=img.data,N=mkNoise(seed),r=N.r;
  const ax=cx-.3,dx=.8,dy=.6,ar=H/W;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const nx=x/W,ny=y/W,i=(y*W+x)*4;
    const wx=nx+.18*(N.fbm(nx*3,ny*3,3)-.5),wy=ny+.18*(N.fbm(nx*3+9,ny*3+9,3)-.5);
    const dist=Math.abs((wx-ax)*dy-(wy+.05)*dx),band=Math.exp(-((dist/.17)**2));
    const n=N.fbm(wx*5,wy*5,5),lane=N.fbm(wx*8+3,wy*8+3,4);
    let dens=band*(n*1.9-.42)-Math.max(0,lane-.56)*1.6;dens=Math.max(0,Math.min(1,dens));
    const q=r();let col=null,al=255;
    if(q<dens*1.15)col=pal(Math.min(1,dens*1.2+(r()-.5)*.18));
    else if(q<dens*1.15+.05*band)col=pal(.12+r()*.2),al=150;
    if(r()<.0016){const b=180+r()*75;col=[b,b,b+10]}
    if(col){D[i]=col[0];D[i+1]=col[1];D[i+2]=col[2];D[i+3]=al}else{D[i]=18;D[i+1]=17;D[i+2]=22;D[i+3]=255}
  }
  g.putImageData(img,0,0);return c;
}


/* ---------- social: shared nav ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('[data-soc]');if(!b)return;qa('.modal.open').forEach(m=>m.classList.remove('open'));
  const t=b.dataset.soc;t==='lb'?openBoard():openDuels()});
const needLogin=()=>{if(store.cur&&store.accts[store.cur]?.type==='privy')return false;qa('.modal.open').forEach(m=>m.classList.remove('open'));openModal('mLogin');toast('Log in to use this');return true};
const apiMain=(path,body)=>api(path,body); // these routes never depend on duel mode
const fmtWhen=t=>new Date(t).toLocaleString([], {weekday:'short',hour:'2-digit',minute:'2-digit'});
const left=ms=>{ms=Math.max(0,ms);const h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4),s2=Math.floor(ms%6e4/1e3);return h?`${h}h ${String(m).padStart(2,'0')}m`:`${m}:${String(s2).padStart(2,'0')}`};
const LINK=()=>location.origin+location.pathname;

/* ---------- copy trades: trader view ---------- */
let boardRows=[],boardMe=null,curTrader=null;
$('lbTbl').addEventListener('click',e=>{const tr=e.target.closest('tr[data-tk]');if(!tr)return;const r=boardRows.find(x=>x.key===tr.dataset.tk);if(r)openTrader(r)});
function openTrader(r){curTrader=r;closeModal('mBoard');$('trT').textContent=r.name;$('trSub').textContent=`Rank #${r.rank} · ${lbDay==='week'?'last 7 days':lbDay==='month'?'last 30 days':lbDay} · ${r.trades} trade${r.trades===1?'':'s'}`;
  $('trKp').innerHTML=[['PnL today',sgnUsd(r.pnl),r.pnl>=0?'up':'dn'],['ROI',pct(r.roi),r.roi>=0?'up':'dn'],['Win rate',r.trades?Math.round(r.wins/r.trades*100)+'%':'—',''],['Open positions',String(r.open??(r.pos||[]).length),'']].map(([l,v,c])=>`<div><span>${l}</span><strong class="num ${c}">${esc(v)}</strong></div>`).join('');
  paintTrader();openModal('mTrader')}
function paintTrader(){const r=curTrader;if(!r)return;const mine=boardMe&&boardMe.key===r.key,P=r.pos||[];
  if(r.sealed){const S=r.seals||[];$('trPos').innerHTML=S.length?`<p class="mute" style="font-size:13px;margin:0">${esc(r.name)} trades sealed. You can see that these trades exist, but not what they are until they close.</p>`+S.map(x=>`<div class="tp"><div><b>${LOCKI} Sealed trade</b><br><small class="mute">Opened ${new Date(x.t).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})} · receipt <span class="sltag" style="margin:0">${esc((x.seal||'').slice(0,16))}…</span></small></div><span class="mute" style="font-size:12px;text-align:right">Revealed<br>on close</span></div>`).join(''):'<p class="empty">No open trades right now.</p>';return}
  $('trPos').innerHTML=P.length?P.map((p,i)=>{const m=M[p.m],px=m?.px,u=px?((px/p.entry-1)*p.s*p.lev*100):0;
    return `<div class="tp"><div><b>${esc(m?.short||p.m.split(':').pop())}</b> <span class="tag ${p.s>0?'up':'dn'}">${p.s>0?'Long':'Short'} ${lx(p.lev)}</span><br><small class="mute">Entry ${fmtP(p.entry)} · now ${fmtP(px)} · <span class="${u>=0?'up':'dn'}">${pct(Math.max(-100,Math.min(u,2500)))}</span></small></div>
      ${mine?'<span class="mute" style="font-size:12px">You</span>':''}</div>`}).join('')
    :'<p class="empty">No open positions right now. Check back later.</p>'}

/* ---------- Duels ---------- */
let duDur='1h',duT=0;
let duWatchOwner=null,duWatching=false,duListSeq=0;
const waitingDuels=new Set();
function resetDuelWatch(){
 clearTimeout(duT);waitingDuels.clear();duWatchOwner=store.cur;duListSeq++;
 $('duLink').replaceChildren();$('duList').replaceChildren();$('recentForm').hidden=true;
 if(!duelCtx)$('duelBar').hidden=true;
}
function scheduleDuelWatch(delay=6000){
 clearTimeout(duT);
 if(waitingDuels.size&&duWatchOwner===store.cur&&!document.hidden)duT=setTimeout(pollWaitingDuels,delay)
}
function trackInvites(j){
 if(duWatchOwner!==store.cur)resetDuelWatch();
 for(const d of j.duels){
  if(d.by!==j.me)continue;
  if(d.status==='open')waitingDuels.add(d.id);
  else if(waitingDuels.delete(d.id)){
   if(d.status==='live')announceJoin(d,j.me);
   else if($('duLink').dataset.id===d.id)$('duLink').replaceChildren()
  }
 }
 scheduleDuelWatch()
}
function announceJoin(d,me){
 const other=Object.entries(d.players).find(([key])=>key!==me)?.[1];
 const label=(other?.name||'Player 2')+' joined your challenge';
 toast(label);
 if($('mInvite').classList.contains('open')&&$('ivBody').dataset.id===d.id)closeModal('mInvite');
 const box=$('duLink');box.dataset.id=d.id;
 box.innerHTML='<div class="du" role="status"><b></b><button class="btn metal">Enter challenge</button></div>';
 box.querySelector('b').textContent=label;
 box.querySelector('button').onclick=()=>{closeModal('mDuels');enterDuel(d.id)};
 if(!duelCtx)showDuelReady(d,me,label)
}
function showDuelReady(d,me,label){
 const bar=$('duelBar'),other=Object.entries(d.players).find(([key])=>key!==me)?.[1];
 bar.hidden=false;bar.dataset.ready=d.id;
 bar.innerHTML='<span class="sw" role="status"></span><span class="mute" id="duReadyTime"></span><span class="sp"></span><button class="btn metal" id="duEnter">Enter challenge</button>';
 bar.querySelector('.sw').textContent=label||'Live challenge vs '+(other?.name||'Opponent');
 const timer=$('duReadyTime');timer.dataset.end=d.end;timer.textContent=left(d.end-Date.now())+' left';
 $('duEnter').onclick=()=>enterDuel(d.id)
}
async function pollWaitingDuels(){
 if(duWatching||document.hidden||!waitingDuels.size||duWatchOwner!==store.cur)return;
 const owner=store.cur;duWatching=true;
 try{
  const j=await apiMain('duels/mine');
  if(owner!==store.cur)return;
  const changed=j.duels.some(d=>waitingDuels.has(d.id)&&d.status!=='open');
  trackInvites(j);
  if(changed&&$('mDuels').classList.contains('open'))await loadDuels(j);
 }catch{scheduleDuelWatch(15000)}
 finally{duWatching=false}
}
document.addEventListener('visibilitychange',()=>scheduleDuelWatch(100));
window.addEventListener('online',()=>scheduleDuelWatch(100));
let pendingAccept=(()=>{try{return sessionStorage.getItem('sl_pending_duel')}catch(e){return null}})();
const setPending=v=>{pendingAccept=v;try{v?sessionStorage.setItem('sl_pending_duel',v):sessionStorage.removeItem('sl_pending_duel')}catch(e){}};
$('duDur').onclick=e=>{const b=e.target.closest('[data-d]');if(!b)return;duDur=b.dataset.d;qa('#duDur button').forEach(x=>x.classList.toggle('on',x===b))};
const DURL={'15m':'15-minute','1h':'1-hour','24h':'24-hour'};
const duelUrl=id=>LINK()+'?duel='+id;
function linkBox(id,dur){const u=duelUrl(id),txt=`Join my free ${DURL[dur]||''} paper trading challenge on Ink Liquid. We each get virtual funds; no entry fee or stakes. ⚔️`;
  return `<div class="dlink"><code>${esc(u)}</code><div class="row2"><button class="btn metal" data-copy="${esc(u)}">Copy link</button>${navigator.share?`<button class="btn" data-sharelink="${esc(u)}" data-txt="${esc(txt)}">Share</button>`:''}<a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(txt+' '+u)}">WhatsApp</a><a class="btn" target="_blank" rel="noopener" href="https://x.com/intent/tweet?text=${encodeURIComponent(txt)}&url=${encodeURIComponent(u)}">Post on X</a></div></div>`}
document.addEventListener('click',async e=>{const c=e.target.closest('[data-copy]');if(c){try{await navigator.clipboard.writeText(c.dataset.copy);toast('Link copied. Send it to a friend.')}catch(x){toast('Copy failed. Press and hold the link to copy it.')}return}
  const s2=e.target.closest('[data-sharelink]');if(s2){try{await navigator.share({title:'Ink Liquid trading challenge',text:s2.dataset.txt,url:s2.dataset.sharelink})}catch(x){}}});
async function openDuels(){if(duWatchOwner!==store.cur)resetDuelWatch();openModal('mDuels');if(!(store.cur&&store.accts[store.cur]?.type==='privy')){$('duList').innerHTML='<p class="empty">Log in to create and join free trading challenges.</p>';return}loadDuels()}
$('duGo').onclick=async()=>{if(needLogin())return;const b=$('duGo');b.disabled=true;
  try{const owner=store.cur,j=await apiMain('duel/create',{dur:duDur,dark:$('duDark').checked});
  if(owner!==store.cur)return;
  waitingDuels.add(j.duel.id);scheduleDuelWatch();$('duLink').dataset.id=j.duel.id;$('duLink').innerHTML=`<p style="margin:12px 0 0"><b>Challenge created.</b> Send this link to a friend. The ${DURL[j.duel.dur]} clock starts when they accept. This is free paper practice.</p>`+linkBox(j.duel.id,j.duel.dur);loadDuels()}
  catch(e){toast(e.message)}finally{b.disabled=false}};
async function loadDuels(snapshot){
  const owner=store.cur,seq=++duListSeq;let j;
  try{j=snapshot||await apiMain('duels/mine')}catch(e){if(owner===store.cur&&seq===duListSeq)$('duList').textContent=e.message||'Unable to load challenges.';return}
  if(owner!==store.cur||seq!==duListSeq)return;
  trackInvites(j);
  if(!j.duels.some(d=>d.id===$('duLink').dataset.id&&['open','live'].includes(d.status)))$('duLink').replaceChildren();
  const me=j.me,D=j.duels.filter(d=>d.status!=='cancelled');
  const recent=D.filter(d=>d.status==='done').sort((a,b)=>b.end-a.end).slice(0,5);
  $('recentForm').hidden=!recent.length;
  $('recentForm').innerHTML='<span>Recent results</span>'+recent.reverse().map(d=>{
    const result=d.winner===me?'Win':d.winner==='draw'?'Draw':'Loss';
    return `<button type="button" data-match="${esc(d.id)}" data-result="${result}" aria-label="${result} · ${esc(fmtWhen(d.end))} · view recap">${result[0]}</button>`
  }).join('');
  $('recentForm').onclick=e=>{
    const d=recent.find(d=>d.id===e.target.dataset.match);
    if(d){closeModal('mDuels');showResult(d,me)}
  };
  $('duList').innerHTML=D.length?D.map(d=>{const opp=Object.entries(d.players).find(([k])=>k!==me),mp=d.players[me]||{},op=opp?opp[1]:null;
    const vs=(op?`You vs ${esc(op.name)}`:'Waiting for a friend')+(d.dark?'<span class="dktag">Dark</span>':'');
    let info='',acts='';
    if(d.status==='open'){info=`${DURL[d.dur]} challenge · created ${fmtWhen(d.created)}`;acts=`<button class="btn metal" data-copy="${esc(duelUrl(d.id))}">Copy link</button>${d.by===me?`<button class="btn" data-dcancel="${d.id}">Cancel</button>`:''}`}
    else if(d.status==='live'){info=`Live · ${left(d.end-Date.now())} left`;acts=`<button class="go" style="padding:9px 14px;width:auto" data-denter="${d.id}">${duelCtx&&duelCtx.id===d.id?'Trading now':'Enter challenge'}</button>`}
    else{const w=d.winner==='draw'?'Draw':d.winner===me?'You won':'You lost';info=`${w} · ${usd(mp.final??mp.bal)} vs ${op?usd(op.final??op.bal):'—'}`;acts=`<button class="btn" data-dres="${d.id}">Result</button>`}
  return `<div class="du" data-stage="${d.status==='live'?'live':d.status==='open'?'open':'done'}"><div><span class="vs">${vs}</span><small>${info}</small></div><div class="acts2">${acts}</div></div>`}).join(''):'<p class="empty">No challenges yet. Create a free one and send the link to a friend.</p>';
  duelCache=Object.fromEntries(j.duels.map(d=>[d.id,d]));duelMe=me}
let duelCache={},duelMe=null;
$('duList').onclick=async e=>{const en=e.target.closest('[data-denter]'),ca=e.target.closest('[data-dcancel]'),rs=e.target.closest('[data-dres]');
  if(en){closeModal('mDuels');enterDuel(en.dataset.denter)}
  else if(ca){try{await apiMain(`duel/${ca.dataset.dcancel}/cancel`,{});toast('Challenge cancelled');loadDuels()}catch(x){toast(x.message)}}
  else if(rs){const d=duelCache[rs.dataset.dres];if(d){closeModal('mDuels');showResult(d,duelMe)}}};
async function enterDuel(id){
  try{const j=await apiMain(`duel/${id}/me`);if(j.duel.status!=='live'){if(j.duel.status==='done')return showResult(j.duel,j.me);return toast('This challenge has not started yet')}
    $('duLink').replaceChildren();delete $('duelBar').dataset.ready;
    const main=store.accts[store.cur];duelCtx={id,view:j.duel,me:j.me,sub:{...j.account,type:'privy',name:main?.name||j.account.name}};
    lineKey='-';tblKey='';paintAcct();renderTbl(true);tick();paintDuelBar();$('duelBar').hidden=false;
    toast('Challenge mode: your paper trades use a separate $1,000 virtual balance');armDuelEnd()}
  catch(e){toast(e.message)}}
function exitDuel(){$('duelBar').hidden=true;duelCtx=null;clearTimeout(duelEndT);lineKey='-';tblKey='';paintAcct();renderTbl(true);tick();checkLiveDuel()}
function duelApply(j){
  if(!duelCtx)return;const prev=duelCtx.sub,seen=new Set((prev.hist||[]).map(h=>h.id));
  if(j.account)duelCtx.sub={...j.account,type:'privy',name:prev.name};duelCtx.view=j.duel;
  (j.account?.hist||[]).filter(h=>!seen.has(h.id)).slice(0,2).forEach(h=>{const s3=M[h.m]?.short||h.m;beep(h.why==='liq'?'liq':h.pnl>=0?'win':'loss');toast(`${h.why==='liq'?'Liquidated':WHY[h.why]||'Closed'} ${s3}: ${sgnUsd(h.pnl)}`)});
  if(j.duel.status==='done'){const d=j.duel,me=duelCtx.me;exitDuel();showResult(d,me);return}
  {const out=(j.account?.hist||[]).filter(h=>!seen.has(h.id)&&h.why==='liq');if(out.length)liqFx(out)}
  lineKey='-';tblKey='';paintAcct();renderTbl(true);tick();paintDuelBar()}
const eqOf=p=>p.bal+(p.reserved||0)+(p.pos||[]).reduce((s3,x)=>{const m=M[x.m];if(!m)return s3+x.col;const u=x.col*x.lev*(m.px/x.entry-1)*x.s;return s3+x.col+Math.max(-x.col,Math.min(u,x.col*MAXWIN))},0);
function updateDuelClock(){
 if(!duelCtx)return;
 const {start,end}=duelCtx.view,remain=Math.max(0,end-Date.now());
 const timer=$('duTm');if(timer)timer.textContent=remain?left(remain):'Settling…';
 $('duelBar').style.setProperty('--remaining',Math.min(100,100*remain/Math.max(1,end-start))+'%')
}
function paintDuelBar(){const bar=$('duelBar');
  if(!duelCtx){return}
  const v=duelCtx.view,me=duelCtx.me,mp={...v.players[me],bal:duelCtx.sub.bal,reserved:duelCtx.sub.ord.reduce((s,o)=>s+o.col+o.fee,0),pos:duelCtx.sub.pos},op=Object.entries(v.players).find(([k])=>k!==me)?.[1];
  const hid=!!op?.hidden,r1=(eqOf(mp)/1000-1)*100,r2=op&&!hid?(eqOf(op)/1000-1)*100:0,lead=hid?'Private challenge · scores revealed at the end':r1>r2?'You lead':r1<r2?`${esc(op?.name||'')} leads`:'Level';
  const key=[v.id,me,op?.name,hid,pct(r1),pct(r2),lead].join('|');
  if(bar.dataset.score===key&&$('duMain'))return;
  bar.dataset.score=key;
  bar.innerHTML=`<span class="sw">⚔ Challenge vs ${esc(op?.name||'…')}</span><span class="sc"><span>You <b class="num ${r1>=0?'up':'dn'}">${pct(r1)}</b></span><span>${esc(op?.name||'Them')} ${hid?`<b class="dktag" style="margin:0">${LOCKI}Hidden</b>`:`<b class="num ${r2>=0?'up':'dn'}">${pct(r2)}</b>`}</span><span class="mute">${lead}</span></span><span class="sp"></span><span class="tm" id="duTm">${left(v.end-Date.now())}</span><button class="btn" id="duMain">Main account</button>`;
  updateDuelClock();
  $('duMain').onclick=()=>{exitDuel();toast('Back to your main account')}}
let duelEndT=0,duelTick=0,duelPoll=0;
function armDuelEnd(){clearTimeout(duelEndT);if(!duelCtx)return;duelEndT=setTimeout(()=>{if(duelCtx)srv('me')},Math.max(1000,duelCtx.view.end-Date.now()+2500))}
setInterval(updateDuelClock,1000);
setInterval(async()=>{if(!duelCtx||busy||document.visibilityState!=='visible')return;try{const j=await apiMain(`duel/${duelCtx.id}`);if(duelCtx&&j.duel){duelCtx.view=j.duel;if(j.duel.status==='done')srv('me');else paintDuelBar()}}catch(e){}},20000);
async function checkLiveDuel(){
  if(duelCtx||!(store.cur&&store.accts[store.cur]?.type==='privy'))return;
  const owner=store.cur;
  try{
    const j=await apiMain('duels/mine');
    if(owner!==store.cur)return;
    trackInvites(j);
    if(duelCtx)return;
    const bar=$('duelBar'),live=j.duels.filter(d=>d.status==='live'&&d.end>Date.now());
    if(!live.length){bar.hidden=true;return}
    if(!bar.hidden&&live.some(d=>d.id===bar.dataset.ready))return;
    showDuelReady(live[0],j.me)
  }catch{}
}
setInterval(()=>{
 const timer=$('duReadyTime');if(!timer||$('duelBar').hidden)return;
 const remaining=+timer.dataset.end-Date.now();
 if(remaining<=0){$('duelBar').hidden=true;timer.remove();checkLiveDuel();if($('mDuels').classList.contains('open'))loadDuels()}
 else timer.textContent=left(remaining)+' left'
},1000);
function showResult(d,me){
  const opp=Object.entries(d.players).find(([k])=>k!==me),mp=d.players[me],op=opp?.[1];
  const r1=((mp?.final??mp?.bal??1000)/1000-1)*100,r2=op?((op.final??op.bal)/1000-1)*100:0;
  const head=d.winner==='draw'?'It\'s a draw':d.winner===me?'You topped the challenge 🏆':`${esc(op?.name||'They')} topped the challenge`;
  const txt=d.winner===me?`I topped a free ${DURL[d.dur]} paper trading challenge on Ink Liquid (${pct(r1)} vs ${pct(r2)}). Virtual funds only. Who's next? ⚔️`:`Ready for another free ${DURL[d.dur]} paper trading challenge on Ink Liquid? ⚔️`;
  const gap=Math.abs((mp?.final??mp?.bal??1000)-(op?.final??op?.bal??1000));
  const change=(mp?.final??mp?.bal??1000)-1000;
  $('rsBody').innerHTML=`<div class="arenaHead"><small>${d.dark?'PRIVATE':'OPEN'} CHALLENGE · ${DURL[d.dur].toUpperCase()}</small><h2 id="rsT">Challenge recap</h2></div><div class="rsbig ${d.winner===me?'up':d.winner==='draw'?'':'dn'}">${head}</div>
    <div class="rsvs"><div><b class="num ${r1>=0?'up':'dn'}">${pct(r1)}</b><span class="mute">You · ${usd(mp?.final??mp?.bal??0)}</span></div><span class="mid">VS</span><div><b class="num ${r2>=0?'up':'dn'}">${pct(r2)}</b><span class="mute">${esc(op?.name||'')} · ${op?usd(op.final??op.bal):'—'}</span></div></div>
    <div class="duMetrics"><div>Your paper PnL<b>${sgnUsd(change)}</b></div><div>Final gap<b>${usd(gap)}</b></div><div>Trades closed<b>${mp?.trades??0}</b></div></div>
    <p class="mute">Both players started with $1,000 in virtual funds. This free challenge has no entry fee, stakes, deposits or user funded prizes. ${d.dark?'Scores were hidden until the finish.':''}</p>
    <div class="crow"><a class="btn metal" target="_blank" rel="noopener" href="https://x.com/intent/tweet?text=${encodeURIComponent(txt)}&url=${encodeURIComponent(LINK())}" style="text-decoration:none;display:grid;place-items:center">Post on X</a><button class="btn" id="rsAgain">Set up rematch</button></div><button class="btn" data-x id="rsDone">Done</button>`;
  $('rsAgain').onclick=()=>{
    closeModal('mResult');openDuels();
    $('duDark').checked=!!d.dark;
    $('duDur').querySelector('[data-d="'+d.dur+'"]')?.click();
    $('duLink').replaceChildren();
    $('duGo').focus();toast('Same duration and privacy. Create a fresh free challenge link to send to your opponent.')
  };openModal('mResult');if(d.winner===me)confetti()}
// invite links: ?duel=ID
async function openInvite(id){
  openModal('mInvite');$('ivBody').dataset.id=id;$('ivBody').innerHTML='<p class="mute">Loading…</p>';
  let j;try{const h={};if(store.accts[store.cur]?.type==='privy'){const t=store.cur?.startsWith('s:')?sessionStorage.getItem('sl_shadow_token'):null;if(t)h.authorization='Bearer '+t}
    const r=await fetch('/api/duel/'+encodeURIComponent(id),{headers:h});j=await r.json();if(!r.ok)throw Error(j.error)}
  catch(e){$('ivBody').innerHTML=`<p>${esc(e.message||'This challenge link is not valid.')}</p>`;return}
  const d=j.duel,me=j.me,host=d.players[d.by],inIt=me&&d.players[me];
  if(d.status==='cancelled'){$('ivBody').innerHTML='<p>This challenge was cancelled.</p>';return}
  if(d.status==='done'){if(!inIt){$('ivBody').textContent='This challenge has ended.';return}closeModal('mInvite');return showResult(d,me)}
  if(d.status==='live'){$('ivBody').innerHTML=inIt?`<p>Your challenge is live.</p><button class="go" id="ivEnter">Enter challenge</button>`:'<p>This challenge already has two players.</p>';const b=$('ivEnter');if(b)b.onclick=()=>{closeModal('mInvite');enterDuel(id)};return}
  if(me&&d.by===me){if(duWatchOwner!==store.cur)resetDuelWatch();waitingDuels.add(id);scheduleDuelWatch();$('ivBody').innerHTML=`<p>Waiting for a friend to accept your free ${DURL[d.dur]} challenge. Share this link:</p>`+linkBox(id,d.dur);return}
  $('ivBody').innerHTML=`<p style="font-size:17px;margin:6px 0 4px"><b>${esc(host?.name||'A trader')}</b> invites you to a free <b>${DURL[d.dur]}</b> trading challenge.</p>
    <p class="mute" style="margin:0 0 16px">You each get $1,000 in virtual funds, separate from your main balance. Compare simulated results when the clock runs out. No entry fee, stakes or deposits.${d.dark?' <b>Private challenge:</b> neither of you sees the other\'s trades or score until the end.':''}</p>
    <button class="go" id="ivAccept">Join challenge</button>`;
  const lab=()=>{const b=$('ivAccept');if(b)b.textContent=store.accts[store.cur]?.type==='privy'?'Join challenge':'Log in'};lab();setTimeout(lab,1500);setTimeout(lab,4000);
  $('ivAccept').onclick=()=>{if(store.accts[store.cur]?.type==='privy')acceptDuel(id);else{setPending(id);closeModal('mInvite');const P=PV();if(P.login&&!P.missing){wantPrivy=true;P.authenticated?onPrivy():P.login()}else openModal('mLogin')}}}
async function acceptDuel(id){try{const j=await apiMain(`duel/${id}/join`,{});closeModal('mInvite');toast('Challenge started. The clock is running.');beep('win');enterDuel(id)}catch(e){toast(e.message)}}
const _dq=new URLSearchParams(location.search).get('duel');
if(_dq){history.replaceState(null,'',location.pathname+location.hash);setTimeout(()=>{if(heroOn())hideHero(false);openInvite(_dq.replace(/[^a-z0-9]/gi,''))},900)}


/* ---------- Shadow: privacy panel, stealth, receipts, proofs ---------- */
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
function scramble(el,dur=800){if(RM||!el)return;const fin=el.dataset.txt||(el.dataset.txt=el.textContent),G='▓▒░<>/\\#%&*01xX',t0=performance.now();
  const step=now=>{const k=Math.min(1,(now-t0)/dur);el.textContent=[...fin].map((c,i)=>c===' '||i/fin.length<k?c:G[Math.floor(Math.random()*G.length)]).join('');if(k<1)requestAnimationFrame(step);else el.textContent=fin};requestAnimationFrame(step)}
function paintShadow(){const a=mainAcct(),logged=a?.type==='privy',P=privOf(a);
  $('shBtn').classList.toggle('on',!logged||P.shadow);$('shTxt').textContent=!logged||P.shadow?'Shadow':'Public';
  const mc=$('mCode');mc.hidden=!(logged&&P.shadow&&myAlias);if(!mc.hidden)mc.innerHTML=`${maskSvg(myAlias,24)} Codename today: <b>${esc(myAlias)}</b>`;
  $('stProofBox')&&($('stProofBox').hidden=!logged);paintRank()}
function fillPriv(){const a=mainAcct(),logged=a?.type==='privy',P=privOf(a);
  $('pvShadow').checked=P.shadow;$('pvSealed').checked=P.sealed;$('nick').disabled=!logged;$('nick').value=logged?a.name:'';$('pvShadow').disabled=$('pvSealed').disabled=!logged;
  $('pvStealth').checked=document.body.classList.contains('stealth');
  $('pvWho').innerHTML=!logged?'<div class="pvwho"><small>You are not logged in</small><b>Shadow by default</b><small>Log in and you get a codename automatically.</small></div>'
    :P.shadow?`<div class="pvwho hasMask">${maskSvg(myAlias||'…',84,myRank().level)}<small>Today you appear as</small><b id="pvAlias">${esc(myAlias||'…')}</b><small>A new codename and mask every day at 00:00 ET. Nobody can link codenames to you or to each other.</small></div>`
    :`<div class="pvwho hasMask">${maskSvg(a.name,84,myRank().level)}<small>Shadow mode is off. Other players see</small><b>${esc(a.name)}</b></div>`;
  $('pvDataControls').hidden=!logged;$('pvExport').disabled=$('pvDelete').disabled=!logged;$('pvDelete').classList.remove('arm');$('pvDelete').textContent='Delete my account';$('pvDelNote').textContent='';
  scramble($('pvAlias'),700)}
function openPriv(){fillPriv();openModal('mPrivacy')}
async function setPriv(){if(needLogin())return;const P={shadow:$('pvShadow').checked,sealed:$('pvSealed').checked};
  try{const j=await apiMain('privacy',P);if(j.alias)myAlias=j.alias;applyServer(j.account);paintShadow();fillPriv();
    toast(P.shadow?(P.sealed?'Full Shadow: codename and sealed trades':'Codename on, positions visible'):(P.sealed?'Real name shown, trades still sealed':'Public: name and positions visible'))}
  catch(e){toast(e.message);fillPriv()}}
$('pvShadow').onchange=setPriv;$('pvSealed').onchange=setPriv;
function setStealth(on,animate=true){if(traderSheet.open)traderSheet.close();document.body.classList.toggle('stealth',on);
 if(animate&&on&&!document.hidden&&!document.documentElement.matches('.still,.lite')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const pill=$('stealthPill');
   for(let i=0;i<18;i++){
     const dot=document.createElement('i');
     dot.setAttribute('aria-hidden','true');dot.style.left=(5+i*5)+'%';pill.append(dot);
     const fx=dot.animate([{opacity:0,transform:'translateY(0)'},{opacity:1,offset:.28},{opacity:0,transform:'translate('+(i%2?1:-1)*(8+i%5*4)+'px,-'+(22+i*13%32)+'px) rotate(90deg)'}],{duration:540,delay:i%6*30,easing:'ease-out'});
     fx.onfinish=fx.oncancel=()=>dot.remove()
   }
 }
 try{localStorage.setItem('sl_stealth',on?'1':'')}catch(e){}if($('pvStealth'))$('pvStealth').checked=on}
try{if(localStorage.getItem('sl_stealth'))setStealth(true,false)}catch(e){}
$('pvStealth').onchange=e=>{setStealth(e.target.checked);toast(e.target.checked?'Stealth screen on. Press H to toggle.':'Stealth screen off')};
$('stealthPill').onclick=()=>setStealth(false);
document.addEventListener('keydown',e=>{if((e.key==='h'||e.key==='H')&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||'')){setStealth(!document.body.classList.contains('stealth'))}});
$('pvExport').onclick=()=>{const a=mainAcct();if(!a)return;const data={exported:new Date().toISOString(),codenameToday:myAlias,account:a};
  const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),l=document.createElement('a');l.href=u;l.download='ink-liquid-my-data.json';document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);toast('Your data is downloading')};
$('pvDelete').onclick=async()=>{const b=$('pvDelete');
  if(!b.classList.contains('arm')){b.classList.add('arm');b.textContent='Tap again to delete everything';$('pvDelNote').textContent='This removes your account, balances, history and rankings. It cannot be undone.';return}
  b.disabled=true;try{await apiMain('account/delete',{});delete store.accts[store.cur];store.cur=null;save();try{PV().logout&&PV().logout()}catch(e){}
    closeModal('mPrivacy');toast('Your account has been deleted');setTimeout(()=>location.reload(),1400)}catch(e){toast(e.message);b.disabled=false}};
async function sha256hex(t){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const sealText=(m,side,lev,entry,t,salt)=>`inkliquid|${m}|${side}|${+(+lev).toFixed(4)}|${entry}|${t}|${salt}`;
async function sealCheck(o){try{return o.seal&&o.salt&&(await sha256hex(sealText(o.m,o.side,o.lev,o.entry,o.t,o.salt)))===o.seal}catch(e){return null}}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-verify]');if(!b)return;const a=mainAcct(),h=a?.hist.find(x=>String(x.id)===b.dataset.verify);if(!h)return;
  const ok=await sealCheck({m:h.m,side:h.s>0?'long':'short',lev:h.lev,entry:h.entry,t:h.t0,salt:h.salt,seal:h.seal}),sym=esc(M[h.m]?.short||h.m.split(':').pop());
  $('prBody').innerHTML=`<p class="mute" style="margin:0">Sealed trade receipt</p><div class="${ok?'pv-ok':'pv-bad'}">${ok?'✓ Receipt matches':ok===null?'Cannot check here':'✗ Receipt does not match'}</div>
    <p style="margin:0 0 6px">While open, other players saw only this fingerprint:</p><div class="seal">${esc(h.seal)}</div>
    <p style="margin:12px 0 6px">Now revealed: ${sym} ${h.s>0?'long':'short'} ${lx(h.lev)} from ${fmtP(h.entry)}. Hashing the revealed details with the secret salt gives the same fingerprint, so the trade wasn't changed after it was sealed.</p>
    <div class="seal">${esc(sealText(h.m,h.s>0?'long':'short',h.lev,h.entry,h.t0,h.salt))}</div><div class="anchorbox" id="anchorBox" hidden></div>`;openModal('mProof');anchorBox($('anchorBox'),h.seal,h.t0,'This receipt')});
const proofUrl=id=>location.origin+'/receipt/'+id;
function proofBox(id,txt){const u=proofUrl(id);return `<div class="plink"><code>${esc(u)}</code><div class="row2"><button class="btn metal" data-copy="${esc(u)}">Copy link</button><a class="btn" target="_blank" rel="noopener" href="https://x.com/intent/tweet?text=${encodeURIComponent(txt)}&url=${encodeURIComponent(u)}" style="text-decoration:none;display:grid;place-items:center">Post on X</a></div></div>`}
$('cProof').onclick=async()=>{if(needLogin()||!cardData)return;const b=$('cProof');b.disabled=true;
  try{const j=await apiMain('proof',{kind:'trade',hid:cardData.id,named:$('cNamed').checked});cardData.proof=j.id;await drawCard();
    $('cProofOut').innerHTML=proofBox(j.id,`Paper trade proof on Ink: ${pct(cardData.roi)} on ${cardData.sym} ${lx(cardData.lev)}. Check the receipt and hourly Ink batch 👇`);toast('Proof created. The card now shows the receipt link.')}
  catch(e){toast(e.message)}finally{b.disabled=false}};
$('stProof').onclick=async()=>{if(needLogin())return;const b=$('stProof');b.disabled=true;
  try{const j=await apiMain('proof',{kind:'day',named:$('stNamed').checked}),p=j.proof;
    $('stProofOut').innerHTML=proofBox(j.id,`Ink receipt proof for my Ink Liquid paper trading result: ${sgnUsd(p.pnl)} (${pct(p.roi)}). Check the receipt 👇`)}
  catch(e){toast(e.message)}finally{b.disabled=false}};
async function openProof(id){openModal('mProof');$('prBody').innerHTML='<p class="mute">Checking the signature…</p>';
  let j,receipt;try{const [r,rr]=await Promise.all([fetch('/api/proof/'+encodeURIComponent(id)),fetch('/api/receipt/'+encodeURIComponent(id))]);j=await r.json();receipt=rr.ok?await rr.json():null;if(!r.ok)throw Error(j.error)}catch(e){$('prBody').innerHTML=`<div class="pv-bad">✗ Not found</div><p>${esc(e.message||'This receipt link is not valid.')}</p>`;return}
  const p=j.proof,sym=esc(String(p.m||'').split(':').pop()),day=p.kind==='day';
  const seal=!day&&p.seal?await sealCheck({m:p.m,side:p.side,lev:p.lev,entry:p.entry,t:p.opened,salt:p.salt,seal:p.seal}):null;
  const g=day?[['PnL',sgnUsd(p.pnl)],['Return',pct(p.roi)],['Trades',p.trades],['Win rate',p.trades?Math.round(p.wins/p.trades*100)+'%':'—']]
    :[['Return',pct(p.roe)],['PnL',sgnUsd(p.pnl)],['Entry',fmtP(p.entry)],['Exit',fmtP(p.exit)]];
  const anchorStatus=receipt?.verified?`<span class="pv-ok">✓ Included in confirmed Ink batch</span>`:receipt?.batch?`<span class="pv-bad">Batch found · awaiting on-chain confirmation</span>`:`<span class="pv-bad">Awaiting hourly receipt batch</span>`;
  const tx=receipt?.transaction&&receipt.explorer?`<a href="${receipt.explorer}/tx/${esc(receipt.transaction)}" target="_blank" rel="noopener">View anchor transaction</a>`:'';
  $('prBody').innerHTML=`<p class="mute" style="margin:0">Public trading receipt · ${esc(j.id)}</p>
    <div class="${j.verified?'pv-ok':'pv-bad'}">${j.verified?'✓ Verified':'✗ Not valid'}</div>
    <p style="margin:0;font-size:17px">${j.verified?'':'<b>The numbers in this proof were changed, so the signature no longer matches.</b> '}<b>${esc(p.who)}</b> ${day?(p.rank?`finished the day ranked <b>#${p.rank}</b> of ${p.players} players`:'traded')+` on ${esc(p.day)} (ET).`:`closed a <b>${lx(p.lev)} ${esc(p.side)}</b> on <b>${sym}</b>.`}</p>
    <div class="pvgrid">${g.map(([l,v])=>`<div><span>${l}</span><b class="num">${esc(String(v))}</b></div>`).join('')}</div>
    ${seal!=null?`<p style="margin:0 0 4px">${seal?'✓ <b>Sealed trade:</b> it was hidden while open, and its revealed details match the receipt.':'✗ The sealed receipt does not match.'}</p><div class="seal">${esc(p.seal)}</div>`:''}
    <p class="mute" style="font-size:12px;margin:12px 0">Issued ${new Date(p.issued).toLocaleString()}. Paper trading, no real money.</p>
    <div class="anchorbox"><b>Receipt hash</b><div class="seal">${esc(receipt?.receiptHash||'Unavailable')}</div><p>Network · ${esc(receipt?.network||'Pending')} · Batch · ${receipt?.batch??'Pending'}</p>${anchorStatus}<p>${tx}</p><small>A batch root commits to receipt hashes. It does not prove a trade was executed.</small></div>
    <div class="anchorbox" id="anchorBox" hidden></div><div class="anchorbox" id="anchorBox2" hidden></div>
    <button class="go" id="prGo" style="margin-top:14px">Trade on Ink Liquid</button>`;
  sha256hex(JSON.stringify(p)).then(hx=>anchorBox($('anchorBox'),'proof|'+hx,p.issued,'This proof'));
  if(!day&&p.seal)anchorBox($('anchorBox2'),p.seal,p.opened,'The sealed receipt');
  $('prGo').onclick=()=>{closeModal('mProof');if(heroOn())hideHero(false)}}
const _pq=new URLSearchParams(location.search).get('proof');
if(_pq){history.replaceState(null,'',location.pathname+location.hash);setTimeout(()=>openProof(_pq.replace(/[^a-z0-9]/gi,'')),700)}
setTimeout(paintShadow,0);



/* ---------- Ink anchors ---------- */
const LINKICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>';
let anchorInfoP=null;
const netLabel=net=>net==='ink-mainnet'?'Ink mainnet':'Ink Sepolia testnet';
const contractUrl=(info,a)=>info.explorer+'/address/'+esc(a);
const anchorInfo=()=>anchorInfoP||(anchorInfoP=fetch('/api/anchor/info').then(r=>r.ok?r.json():null).catch(()=>null));
const batchLabel=b=>new Date(Date.UTC(Math.floor(b/1e6),Math.floor(b/1e4)%100-1,Math.floor(b/100)%100,b%100)).toLocaleString('en-GB',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})+' UTC';
async function shaBytes(buf){return new Uint8Array(await crypto.subtle.digest('SHA-256',buf))}
const hex2b=h=>new Uint8Array(h.match(/../g).map(x=>parseInt(x,16))),b2hex=b=>[...b].map(x=>x.toString(16).padStart(2,'0')).join('');
async function merkleRootFrom(leaf,path){let h=await shaBytes(new TextEncoder().encode('sl-leaf|'+leaf));
  for(const st of path){const sib=hex2b(st.h),cat=new Uint8Array(64);if(st.r){cat.set(h);cat.set(sib,32)}else{cat.set(sib);cat.set(h,32)}h=await shaBytes(cat)}return b2hex(h)}
async function readAnchorLive(info,batch){if(!info?.rpc||!info.contract)return null;
  try{const r=await fetch(info.rpc,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'eth_call',params:[{to:info.contract,data:info.selector+batch.toString(16).padStart(64,'0')},'latest']})});
    const v=(await r.json()).result;return v?.length>=66?v.slice(0,66):null}catch(e){return null}}
const txLink=(info,tx,label)=>!tx?'':info?.explorer?`<a href="${info.explorer}/tx/${esc(tx)}" target="_blank" rel="noopener">${label||esc(tx.slice(0,10)+'…'+tx.slice(-6))}</a>`:`<code>${esc(tx.slice(0,10)+'…'+tx.slice(-6))}</code>`;
async function anchorBox(el,leaf,ts,what){if(!el)return;const info=await anchorInfo();if(!info?.enabled){el.hidden=true;return}
  el.hidden=false;el.innerHTML=`<span class="inkNet">${LINKICON} Ink</span><p class="mute">Checking…</p>`;
  let d;try{const r=await fetch(`/api/anchor/proof?leaf=${encodeURIComponent(leaf)}&ts=${ts||Date.now()}`);d=await r.json();if(!r.ok)throw Error(d.error)}
  catch(e){el.innerHTML=`<span class="inkNet">${LINKICON} Ink</span><p class="wait">Could not confirm batch inclusion for this record. Try again later.</p>`;return}
  if(!d.anchored){el.innerHTML=`<span class="inkNet">${LINKICON} Ink</span><p class="wait">In the ${esc(batchLabel(d.batch))} batch with ${d.count-1} other receipt${d.count===2?'':'s'}. On-chain confirmation is pending.</p>`;return}
  const receiptInfo={...info,rpc:d.rpc||info.rpc,selector:d.selector||info.selector,explorer:d.explorer||info.explorer,network:d.network||info.network,contract:d.anchored.contract||info.contract};
  const local=await merkleRootFrom(leaf,d.path),pathOk=local===d.root&&('0x'+local.slice(0,62))===d.anchored.felt;
  const live=await readAnchorLive(receiptInfo,d.batch),liveOk=live!=null&&BigInt(live)===BigInt(d.anchored.felt);
  const verdict=!pathOk?'Receipt path mismatch':live==null?'Receipt path matches. Live network check unavailable.':liveOk?'Verified inclusion on Ink':'Network root mismatch';
  el.innerHTML=`<span class="inkNet">${LINKICON} Ink</span>
    <p><b class="${!pathOk?'dn':live==null?'wait':liveOk?'ok':'dn'}">${verdict}</b></p>
    <p>Batch · ${esc(batchLabel(d.batch))} · ${d.count} records</p>
    <small>${d.anchored.tx?'Transaction '+txLink(receiptInfo,d.anchored.tx)+' · ':''}${receiptInfo.explorer&&receiptInfo.contract?`<a href="${contractUrl(receiptInfo,receiptInfo.contract)}" target="_blank" rel="noopener">contract</a> · `:''}your browser rebuilt the root from the ${d.path.length}-step Merkle proof.</small>`}
async function openAnchors(){openModal('mAnchors');$('anTbl').innerHTML='<p class="empty">Loading…</p>';
  const info=await anchorInfo();let j;try{const r=await fetch('/api/anchor/batches');j=await r.json();if(!r.ok||!Array.isArray(j.batches))throw Error()}catch(e){$('anTbl').innerHTML='<p class="empty">Could not load anchors.</p>';return}
  const total=j.batches.reduce((s3,b)=>s3+b.count,0);
  $('anHead').innerHTML=j.contract?`<span class="inkNet">${LINKICON} ${esc(netLabel(j.network))}</span> · contract ${info?.explorer?`<a href="${contractUrl(info,j.contract)}" target="_blank" rel="noopener">${esc(j.contract.slice(0,10)+'…'+j.contract.slice(-6))}</a>`:esc(j.contract)} · ${j.total} batch${j.total===1?'':'es'}`:'<span class="mute">No anchor contract configured.</span>';
  $('anTbl').innerHTML=j.batches.length?`<table><tr><th style="text-align:left">Hour (UTC)</th><th>Receipts</th><th style="text-align:left">Root</th><th>Transaction</th></tr>${j.batches.map(b=>`<tr><td style="text-align:left">${esc(batchLabel(b.batch))}</td><td class="num">${b.count}</td><td style="text-align:left"><code>${esc(b.felt.slice(0,12))}…</code></td><td>${b.tx?txLink({...info,explorer:b.explorer||info?.explorer},b.tx):'—'}</td></tr>`).join('')}</table>`:'<p class="empty">No published batches yet.</p>'}
$('pvAnchors').onclick=()=>{closeModal('mPrivacy');openAnchors()};
setTimeout(()=>anchorInfo().then(info=>{if(!info?.enabled)return;$('pvAnchors').hidden=false;const h=$('hAnchor');h.hidden=false;h.innerHTML=`${LINKICON} View receipt batches`;h.onclick=openAnchors}),4000);

/* ---------- first-visit walkthrough ---------- */
const TOUR=[
  {sel:'#shBtn',t:'Your leaderboard name',d:'When Shadow mode is on, the leaderboard shows a daily codename. Use the mask to change your privacy settings.'},
  {sel:'#mk',v:'markets',t:'Explore live markets',d:'Crypto, stocks and commodities with live Hyperliquid prices. Search, filter, or star your favourites.'},
  {sel:'#tr',v:'trade',t:'Pick a side and size',d:'Set a side, collateral and normal leverage up to 100x. An optional high risk paper challenge unlocks higher settings after a liquidation warning.'},
  {sel:'#tabs',v:'pos',t:'Sealed trades',d:'While a trade is open, others see only a receipt. When you close it, the details are revealed and anyone can verify them. Share any trade as a proof link.'},
  {sel:'nav [data-go=tm]',msel:'#bnav [data-v=lb]',t:'Compete',d:'Balances reset to $10,000 at 00:00 ET. Climb the codenamed leaderboard or join free private trading challenges.'},
];
let tourI=0;
function tourShow(i){tourI=i;const st=TOUR[i],mob=innerWidth<=760;if(mob&&st.v&&typeof setView==='function')setView(st.v);
  requestAnimationFrame(()=>{const el=document.querySelector(mob&&st.msel?st.msel:st.sel),hole=$('tHole'),card=$('tCard');
    const r=el&&el.offsetParent!==null?el.getBoundingClientRect():null,vis=r&&r.width>0&&r.height>0;
    if(vis){const pad=6,H=Math.min(r.height,innerHeight*.6);Object.assign(hole.style,{left:r.left-pad+'px',top:r.top-pad+'px',width:r.width+pad*2+'px',height:H+pad*2+'px'});hole.classList.remove('none')}else hole.classList.add('none');
    card.innerHTML=`<small>${i+1} of ${TOUR.length}</small><h3>${st.t}</h3><p>${st.d}</p><div class="tnav"><div class="tdots">${TOUR.map((_,k)=>`<i class="${k===i?'on':''}"></i>`).join('')}</div><span class="sp"></span>${i?'<button class="btn" id="tBack">Back</button>':'<button class="btn" id="tSkip">Skip</button>'}<button class="go" id="tNext">${i===TOUR.length-1?'Start trading':'Next'}</button></div>`;
    const cw=card.offsetWidth,ch=card.offsetHeight;let x,y;
    if(!vis){x=(innerWidth-cw)/2;y=(innerHeight-ch)/2}
    else{const below=r.top+Math.min(r.height,innerHeight*.6)+18,above=r.top-ch-18;
      y=below+ch<innerHeight-8?below:above>8?above:Math.max(8,innerHeight-ch-8);
      x=Math.min(Math.max(8,r.left+r.width/2-cw/2),innerWidth-cw-8)}
    card.style.left=x+'px';card.style.top=y+'px';
    $('tNext').onclick=()=>i<TOUR.length-1?tourShow(i+1):tourEnd();const b=$('tBack');if(b)b.onclick=()=>tourShow(i-1);const sk=$('tSkip');if(sk)sk.onclick=tourEnd;$('tNext').focus()})}
function tourStart(){qa('.modal.open').forEach(m=>m.classList.remove('open'));$('menu').classList.remove('open');$('tour').hidden=false;tourShow(0)}
function tourEnd(){$('tour').hidden=true;try{localStorage.setItem('sl_tour','1')}catch(e){}if(innerWidth<=760&&typeof setView==='function')setView(marketView())}
addEventListener('resize',()=>{if(!$('tour').hidden)tourShow(tourI)});
document.addEventListener('keydown',e=>{if($('tour').hidden)return;if(e.key==='Escape')tourEnd();else if(e.key==='ArrowRight')tourI<TOUR.length-1?tourShow(tourI+1):tourEnd();else if(e.key==='ArrowLeft'&&tourI)tourShow(tourI-1)});
$('mTour').onclick=tourStart;
function maybeTour(){try{if(localStorage.getItem('sl_tour'))return}catch(e){return}
  if(mainAcct()?.type!=='privy'||heroOn()||document.querySelector('.modal.open'))return;tourStart()}
window.addEventListener('privy:state',()=>setTimeout(maybeTour,1600));

/* ---------- premium effects ---------- */
// Animate displayed changes only. Keep one short pulse per visible price.
const quoteState=new WeakMap();
function updateQuote(el,label,m){
 const prev=quoteState.get(el);
 if(el.textContent===label&&prev?.market===m.name)return;
 const old=prev?.market===m.name?prev.value:null;
 const same=prev?.market===m.name;
 if(!same)prev?.effect?.cancel();
 const state=same?prev:{market:m.name,effect:null};
 state.value=m.px;quoteState.set(el,state);el.textContent=label;
 if(old==null||old===m.px||!el.animate||document.hidden||osMotion.matches||rootUI.matches('.still,.lite'))return;
 if(heroOn()!==!!el.closest('#hero')||traderSheet.open)return;
 if(innerWidth<=760&&((el.id==='trPx'&&document.body.dataset.v!=='trade')||(el.id==='px'&&document.body.dataset.v!=='chart')))return;
 if(state.effect?.playState==='running')return;
 const up=m.px>old;
 state.effect=el.animate([{color:up?'#82ffd5':'#ff96ac',translate:up?'0 3px':'0 -3px',opacity:.78},{translate:'0 0',opacity:1}],{duration:245,easing:'cubic-bezier(.2,.75,.25,1)'});
}
function liqFx(list=[]){sfx?.play('crack');liquidationMoment(list);document.body.classList.remove('liq');void document.body.offsetWidth;document.body.classList.add('liq');setTimeout(()=>document.body.classList.remove('liq'),950)}
function confetti(n=80){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||!document.body.animate)return;
  const old=$('tradeCelebration');if(old)old.remove();
  const layer=document.createElement('div');layer.id='tradeCelebration';layer.setAttribute('aria-hidden','true');
  const colors=['#c5baff','#9ee9ef','#ffb9d8','#f7d5a1','#73e6b7'];
  document.body.append(layer);
  const count=Math.min(n,innerWidth<=760?35:80);
  for(let i=0;i<count;i++){
    const piece=document.createElement('i');piece.style.background=colors[i%colors.length];
    piece.style.left=(35+Math.random()*30)+'%';piece.style.top='58%';layer.append(piece);
    const dx=(Math.random()-.5)*innerWidth*.9,dy=-(70+Math.random()*innerHeight*.45);
    piece.animate([{transform:'translate(0,0) rotate(0)',opacity:1},
      {transform:'translate('+dx*.6+'px,'+dy+'px) rotate(180deg)',opacity:1,offset:.45},
      {transform:'translate('+dx+'px,'+(innerHeight*.45)+'px) rotate(420deg)',opacity:0}],
      {duration:1500+Math.random()*650,easing:'ease-out'});
  }
  setTimeout(()=>layer.remove(),2300);
}

/* ---------- landing for logged-out visitors ---------- */
const HERO_TICK=['BTC','ETH','xyz:GOLD','SOL','xyz:NVDA'];
function heroOn(){return !$('hero').hidden}
function showHero(){
  
  const h=$('hero');h.hidden=false;const lg=document.querySelector('.logo img')?.src;if(lg){$('hLogo').src=lg}
  if(A()){$('hStart').textContent='Open terminal';$('hStart2').textContent='Open terminal'}
  heroPaint();heroBoard();
}
function hideHero(remember){ensureChart();startTerminal();const entering=heroOn();$('hero').hidden=true;if(entering)glideIn(document.querySelector('header'));if(entering)tick();if(remember)try{sessionStorage.setItem('sl_hero_off','1')}catch(e){};requestAnimationFrame(()=>{setAll()})}
function heroPaint(){
  if(!heroOn())return;const n=Object.keys(M).length;if(n){$('hsM').textContent=n}
  $('hsR').textContent=untilReset();
  const starred=(store.fav||[]).filter(k=>M[k]);
  const L=[...new Set([...starred,...HERO_TICK])].map(k=>M[k]).filter(Boolean).slice(0,3);
  $('watchTitle').textContent=starred.length?'Market watch · favourites first':'Market watch';
  if($('hTick').contains(document.activeElement))return; $('hTick').innerHTML=L.map(m=>{const c=chg(m);return `<div class="htk" role="button" tabindex="0" data-ticker="${esc(m.name)}">${badgeHTML(m)}<div><b>${esc(m.short)}</b><small>${CATL[m.cat]}</small></div><div class="v"><span class="num" data-px="${esc(m.name)}">${fmtP(m.px)}</span><small class="num ${c>=0?'up':'dn'}" data-ch="${esc(m.name)}">${pct(c)}</small></div></div>`}).join('');
  hydrateBadges($('hTick'));
}
async function heroBoard(){
  let rows=[];try{const r=await fetch('/api/leaderboard');if(r.ok)rows=(await r.json()).rows||[]}catch(e){}
  const top=rows.slice(0,3);
  $('hPod').innerHTML=top.length?top.map(r=>`<div class="pd"><span class="md">${r.rank}</span><div><b>${esc(r.name)}</b><small>${r.trades} trade${r.trades===1?'':'s'} today</small></div><span class="v num ${r.pnl>=0?'up':'dn'}">${sgnUsd(r.pnl)}</span></div>`).join('')
    :`<p class="boardEmpty">No ranked results yet today. Close a trade in ranked mode to appear here.</p>`;
}
$('hStart').onclick=$('hStart2').onclick=()=>A()?hideHero(true):openModal('mLogin');
$('hLogin').onclick=$('hStart').onclick;
$('hExplore').onclick=()=>{hideHero(true);if(innerWidth<=760)setView('markets')};
$('hTick').onclick=e=>{const t=e.target.closest('[data-ticker]');if(t){hideHero(true);select(t.dataset.ticker);setView(marketView())}};
$('hTick').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.target.click()}};
window.addEventListener('privy:state',()=>{if(A()&&heroOn())hideHero(false)});
setInterval(()=>{if(heroOn())heroPaint()},15000);


/* ---------- Research tools ---------- */
let activeLab='markets',labTimer=null;
function labMarkets(){
 const query=$('labSearch').value.trim().toLowerCase();
 const rows=byVol().filter(m=>m.name.toLowerCase().includes(query)).slice(0,query?60:36);
 $('labMap').innerHTML=rows.map((m,i)=>`<button class="labNode ${chg(m)>=0?'rise':'fall'}" data-market="${esc(m.name)}" style="--node:${Math.max(5,14-i/3)}px"><b>${esc(m.short)}</b><span>${pct(chg(m))}</span></button>`).join('');
 $('labMarketStatus').textContent=rows.length?rows.length+' markets · node size reflects volume rank':'No matching markets. Try another symbol.';
}
function labRisk(){
 const m=M[$('labCoin').value],lev=+$('labLev').value,move=+$('labMove').value,side=+$('labSide').value,col=+$('labCol').value;
 $('labLevText').textContent=lev+'x';$('labMoveText').textContent=(move>=0?'+':'')+move+'%';
 if(!m||!(col>=1)){ $('labResult').textContent='Choose a market and enter at least $1 of collateral.';return}
 const price=m.px*(1+move/100),liq=liqOf(m.px,lev,side),hit=side>0?price<=liq:price>=liq;
 const pnl=col*lev*move/100*side;
 $('labResult').innerHTML=`<div><small>Mark at calculation</small><b>${fmtP(m.px)}</b></div><div><small>Scenario price</small><b>${fmtP(price)}</b></div><div><small>Liquidation level</small><b>${fmtP(liq)}</b></div><div><small>Scenario PnL</small><b class="${hit||pnl<0?'dn':'up'}">${hit?'Liquidation reached':sgnUsd(Math.min(pnl,col*MAXWIN))}</b></div>`;
}
function fillLabCoins(){
 const sel=$('labCoin'),old=sel.value||cur;
 sel.innerHTML=byVol().map(m=>`<option value="${esc(m.name)}">${esc(m.name)}</option>`).join('');
 if(M[old])sel.value=old;
 labRisk();
}
async function labBatches(){
 const el=$('labBatch');el.textContent='Loading Ink batches…';
 try{
  const r=await fetch('/api/anchor/batches');if(!r.ok)throw 0;
  const j=await r.json(),b=j.batches?.[0],info=await anchorInfo();
  el.innerHTML=b?`<p><b>Latest batch</b> · ${esc(batchLabel(b.batch))}</p><p>${b.count} receipts · ${esc(netLabel(b.network))}</p><code>${esc(b.felt)}</code><p>${b.tx?txLink({...info,explorer:b.explorer||info?.explorer},b.tx):'Transaction pending'}</p>`:'<p class="mute">No anchored batches available yet.</p>';
 }catch{el.textContent='Batch service is unavailable. Try again later.'}
}
function openLab(tab){
 activeLab=tab;openModal('mLab');
 for(const name of ['markets','risk','proof']){
  $('labInk'[0].toUpperCase()+name.slice(1)).hidden=name!==tab;
  document.querySelector('[data-lab-tab="Ink'+'"]').setAttribute('aria-pressed',String(name===tab));
 }
 $('labTitle').textContent=tab==='markets'?'Market Observatory':tab==='risk'?'Quantum Trade Lab':'Ink Proof Observatory';
 clearInterval(labTimer);
 if(tab==='markets'){labMarkets();labTimer=setInterval(()=>{if(!$('mLab').classList.contains('open'))return clearInterval(labTimer);labMarkets()},5000)}
 if(tab==='risk')fillLabCoins();
 if(tab==='proof')labBatches();
}
document.querySelectorAll('[data-lab],[data-lab-tab]').forEach(b=>b.onclick=()=>openLab(b.dataset.lab||b.dataset.labTab));
$('labSearch').oninput=labMarkets;
$('labMap').onclick=e=>{const b=e.target.closest('[data-market]');if(!b||!M[b.dataset.market])return;closeModal('mLab');hideHero(true);select(b.dataset.market);setView(marketView())};
['labCoin','labSide','labCol','labLev','labMove'].forEach(id=>$(id).oninput=labRisk);
$('labToChart').onclick=()=>{const n=$('labCoin').value;if(!M[n])return;closeModal('mLab');hideHero(true);select(n);setView(marketView())};
$('labAllBatches').onclick=()=>{closeModal('mLab');openAnchors()};
$('labVerify').onclick=async()=>{
 const id=$('labProofId').value.trim(),out=$('labProofResult');
 if(!/^[a-zA-Z0-9_-]{4,160}$/.test(id)){out.textContent='Enter a valid proof ID.';return}
 out.textContent='Checking proof…';
 try{
  const r=await fetch('/api/proof/'+encodeURIComponent(id));if(!r.ok)throw 0;
  const j=await r.json();out.textContent=j.verified?'Signature verified. Checking batch inclusion…':'Signature does not match.';
  if(!j.verified)return;
  const hx=await sha256hex(JSON.stringify(j.proof));
  const box=document.createElement('div');out.appendChild(box);await anchorBox(box,'proof|'+hx,j.proof.issued,'This proof');out.firstChild.textContent=box.hidden?'Signature verified. Batch verification unavailable.':'Signature verified.';
 }catch{out.textContent='Proof not found or verification service unavailable.'}
};

// Interaction and motion settings
const liteMode=navigator.connection?.saveData||navigator.hardwareConcurrency<=4||navigator.deviceMemory<=4;
rootUI.classList.toggle('lite',!!liteMode);
const motionAllowed=()=>!document.hidden&&!osMotion.matches&&!rootUI.classList.contains('still')&&!liteMode;
const terminalHeader=document.querySelector('header');
new ResizeObserver(()=>document.body.style.setProperty('--order-top',Math.ceil(terminalHeader.getBoundingClientRect().height+6)+'px')).observe(terminalHeader);
const lens=document.createElement('i');lens.className='navLens';lens.ariaHidden='true';$('bnav').prepend(lens);
function alignLens(){
 const el=$('bnav').querySelector('button.on');
 if(el){lens.style.width=el.offsetWidth+'px';lens.style.transform='translateX('+el.offsetLeft+'px)'}
}
new ResizeObserver(alignLens).observe($('bnav'));
new MutationObserver(alignLens).observe($('bnav'),{attributes:true,subtree:true,attributeFilter:['class']});
alignLens();
$('orderFold').onclick=()=>{
 const full=document.body.classList.toggle('fullOrder');
 if(full){const bar=document.querySelector('header');$('tr').style.setProperty('--sheet-top',Math.max(0,Math.round(bar?.getBoundingClientRect().bottom||0))+'px');$('tr').scrollTop=0}
 $('orderFold').innerHTML=full?'<span aria-hidden="true">↓</span> Back to chart':'Expand order ticket <span>↑</span>';
 $('orderFold').setAttribute('aria-label',full?'Back to chart':'Expand order ticket for more settings');
 $('orderFold').setAttribute('aria-expanded',full)
};
let chartSwipeStart=null;
const tradeSwipeStart=e=>{if(innerWidth>760||document.body.dataset.v!=='trade'||e.touches?.length!==1)return;const t=e.touches[0];chartSwipeStart={x:t.clientX,y:t.clientY};};
const tradeSwipeEnd=e=>{if(!chartSwipeStart||innerWidth>760||document.body.dataset.v!=='trade')return;const t=e.changedTouches?.[0],start=chartSwipeStart;chartSwipeStart=null;if(!t)return;const dx=t.clientX-start.x,dy=t.clientY-start.y;if(Math.abs(dx)>45||Math.abs(dy)<55)return;if(dy>0&&document.body.classList.contains('fullOrder'))$('orderFold').click()};
$('center').addEventListener('touchstart',tradeSwipeStart,{capture:true,passive:true});
$('center').addEventListener('touchend',tradeSwipeEnd,{capture:true,passive:true});
$('vibeLabel').hidden=!navigator.vibrate;
$('vibe').checked=!!store.haptics;
$('vibe').onchange=()=>{store.haptics=$('vibe').checked;save();if(store.haptics)navigator.vibrate?.(15)};
function confirmFill(p){
 const masked=document.body.classList.contains('stealth');
 toast(masked?'Paper order filled':'Filled · '+(p.s>0?'Long ':'Short ')+(M[p.m]?.short||p.m)+' '+lx(p.lev)+' at '+fmtP(p.entry));
 $('toast').classList.add('fill');
 if(store.haptics&&!document.hidden)navigator.vibrate?.(18);
}
let swipe=null;
document.addEventListener('touchstart',e=>{
 swipe=null;
 if(innerWidth>760||heroOn()||e.touches.length!==1||document.querySelector('.modal.open,dialog[open],#menu.open,body.zoomPlot')||!e.target.closest('main')||e.target.closest('input,button,a,select,#chart,.tbl,#tabs,#rail,.chips,[contenteditable]'))return;
 const t=e.touches[0];if(t.clientX>24&&t.clientX<innerWidth-24)swipe=[t.clientX,t.clientY,performance.now()]
},{passive:true});
document.addEventListener('touchcancel',()=>swipe=null);
document.addEventListener('touchend',e=>{
 if(!swipe)return;
 const [x,y,time]=swipe;swipe=null;
 const t=e.changedTouches[0],dx=t.clientX-x;
 if(performance.now()-time>600||Math.abs(dx)<75||Math.abs(dx)<Math.abs(t.clientY-y)*2)return;
 const pages=['markets','chart','trade','pos'],next=pages[pages.indexOf(document.body.dataset.v)-Math.sign(dx)];
 if(next)setView(next);
},{passive:true});
let pointerFrame=0,lastHover;
function clearHover(){
 if(lastHover){lastHover.style.removeProperty('translate');lastHover.classList.remove('tilting');lastHover=null}
}
document.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||!motionAllowed()||pointerFrame)return;
 pointerFrame=requestAnimationFrame(()=>{
  pointerFrame=0;
  const target=e.target.closest('#guestHero,#hStart,.exploreTools button,#hTick .htk,.labNode');
  if(target!==lastHover)clearHover();
  if(!target)return;
  lastHover=target;const r=target.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
  if(target.matches('#guestHero,#hStart'))target.style.translate=x*8+'px '+y*6+'px';
  else{target.classList.add('tilting');target.style.setProperty('--rx',-y*10+'deg');target.style.setProperty('--ry',x*12+'deg');target.style.setProperty('--shine',(x+.5)*100+'%')}
 })
});
document.documentElement.addEventListener('pointerleave',clearHover);
$('still').addEventListener('change',clearHover);
/* ---------- boot ---------- */
let marketReady=null,terminalStarted=false;
async function startTerminal(){
 if(terminalStarted)return;terminalStarted=true;
 await marketReady;
 if(!Object.keys(M).length){
  terminalStarted=false;marketReady=loadAll();
  $('list').innerHTML='<p class="empty">Markets are unavailable. Reopen the terminal to retry.</p>';return
 }
 if(!M[cur])cur=byVol()[0].name;
 renderList();select(cur,false);connect();setInterval(refreshCtx,30000);
 void loadVenues().then(()=>{if(ws?.readyState===1){DEXES.filter(Boolean).forEach(d=>send({method:'subscribe',subscription:{type:'allMids',dex:d}}))}});
 setTimeout(checkLiveDuel,1500)
}
async function init(){
 holoCard();galaxyInit();commandInit();
 paintAcct();refreshAll();
 marketReady=loadAll();hideHero(false);
 const query=new URLSearchParams(location.search),action=query.get('open'),wanted=query.get('symbol');
 if(action==='login'&&!A())openModal('mLogin');
 if(innerWidth<=760)setView('trade');
 await marketReady;
 if(wanted){const n=Object.keys(M).find(k=>M[k].short+'-USD'===wanted);if(n)select(n)}
 // A sentence written on the home page. It only fills in the order card; nothing opens until the trader confirms.
 const said=query.get('say');if(said){history.replaceState(null,'',location.pathname);openCommand();$('cmdText').value=said.slice(0,160);runCommand($('cmdText').value)}
 const face=query.get('mask');if(face){history.replaceState(null,'',location.pathname);openVoice(face)}
 if(action==='social')openBoard();
 if(action==='duels')openDuels();
 if(action==='proof')openLab('proof');
 if(action==='risk')openLab('risk');
 if(action==='learn')openModal('mLearn');
 if(action==='passport'){
  if(A())$('traderCardBtn').click();else openModal('mLogin')
 }
}
(()=>{
 const el=id=>document.getElementById(id);
 let mode='';
 async function call(action,body){
  const r=await fetch('/api/shadow/'+action,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
  const j=await r.json();if(!r.ok)throw Error(j.error||'Unable to sign in');return j
 }
 async function finish(j){
  if(j.shadowId&&j.accessKey){
   device={id:j.shadowId,key:j.accessKey};
   localStorage.setItem('sl_shadow_identity',JSON.stringify(device));
   el('shadowInstant').textContent='Continue on this device';
   el('forgetShadow').hidden=false;
  }
  sessionStorage.setItem('sl_shadow_token','sl_'+j.token);localStorage.setItem('sl_shadow_device','sl_'+j.token);
  const id=j.id;store.cur=id;store.accts[id]={type:'privy',name:j.name,bal:START,pos:[],ord:[],hist:[],eq:[{t:Date.now(),v:START}],refills:0};save();
  closeModal('mLogin');if(heroOn())hideHero(false);
  await srv('me',{name:j.name});paintAcct();refreshAll();
  if(j.recovery){showCodes(j.shadowId?[['Shadow ID',j.shadowId],['Access key',j.accessKey],['Recovery code',j.recovery]]:[['Recovery code',j.recovery]])}
 }
 async function run(fn){el('lgErr').textContent='';try{await fn()}catch(e){el('lgErr').textContent=e.message||'Unable to sign in'}}
 function fields(m){el('shadowKey').hidden=true;el('shadowKey').value='';mode=m;el('shadowFieldLabel').textContent=m==='recover'?'Recovery code':'Access key';el('shadowFields').hidden=false;el('shadowInput').value='';el('shadowInput').placeholder=m==='create'?'Choose a Shadow name':m==='key'?'Paste your secret access key':'Paste your private recovery code';el('shadowInput').type=m==='create'?'text':'password';el('shadowInput').focus()}
 el('shadowKeyLogin').onclick=()=>{fields('key');el('shadowInput').type='password';el('shadowInput').placeholder='Paste your secret access key'};
 let device=null;try{device=JSON.parse(localStorage.getItem('sl_shadow_identity')||'null')}catch{}
 const saved=localStorage.getItem('sl_shadow_device');
 if(saved&&!sessionStorage.getItem('sl_shadow_token'))sessionStorage.setItem('sl_shadow_token',saved);
 el('forgetShadow').onclick=()=>{localStorage.removeItem('sl_shadow_identity');localStorage.removeItem('sl_shadow_device');sessionStorage.removeItem('sl_shadow_token');location.reload()};
 if(device){el('forgetShadow').hidden=false;el('shadowInstant').textContent='Continue on this device';
 }
 el('shadowInstant').onclick=()=>run(async()=>{
  if(saved&&store.cur?.startsWith('s:')){closeModal('mLogin');if(heroOn())hideHero(true);await srv('me',{});return}
  if(device){await finish(await call('key-login',{id:device.id,key:device.key}));return}
  el('shadowInstant').disabled=true;
  try{await finish(await call('instant',{}))}finally{el('shadowInstant').disabled=false}
 });
 el('shadowCreate').onclick=()=>fields('create');
 el('shadowRecover').onclick=()=>fields('recover');
 el('shadowContinue').onclick=()=>run(async()=>{
  let value=el('shadowInput').value.trim();
  if(mode==='key'||mode==='recover'){
   const label=mode==='key'?'Access key':'Recovery code';
   const escaped=label==='Access key'?/Access key\s*:\s*([A-Za-z0-9_-]{43})/i:/Recovery code\s*:\s*([A-Za-z0-9_-]{43})/i;
   const match=value.match(escaped);
   if(match)value=match[1];else value=value.replace(/\s/g,'');
   if(!/^[A-Za-z0-9_-]{43}$/.test(value))throw Error('Paste your '+label.toLowerCase()+' or the saved credentials block.');
  }
  if(mode==='create'){
   const a=await call('register-options',{name:value});
   await loadScript('/vendor/webauthn.js');
   const response=await SimpleWebAuthnBrowser.startRegistration({optionsJSON:a.options});
   await finish(await call('register',{ticket:a.ticket,response}))
  }else if(mode==='key'){try{await finish(await call('key-login',{key:value}));el('shadowKey').value=''}catch(e){if(e.message.includes('Unable to verify access'))throw Error('Access key not recognized. Check that you are on the original site, or use your recovery code.');throw e}}else if(mode==='recover'){await finish(await call('recover',{code:value}))}
 });
 // The codes are shown once, so this screen cannot be dismissed by Escape or a tap outside.
 function showCodes(rows){
  const box=el('mRecovery');el('shadowCode').textContent=rows.map(r=>r[0]+': '+r[1]).join('\n');
  el('recoveryRows').replaceChildren(...rows.map(([name,code])=>{const d=document.createElement('div'),b=document.createElement('b'),c=document.createElement('code');b.textContent=name;c.textContent=code;d.append(b,c);return d}));
  el('recoverySaved').checked=false;el('recoveryDone').disabled=true;el('recoveryNote').textContent='Never share these with anyone.';if(!box.open)box.showModal();
 }
 el('mRecovery').addEventListener('cancel',e=>e.preventDefault());el('mRecovery').addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation()}});
 el('recoverySaved').onchange=()=>el('recoveryDone').disabled=!el('recoverySaved').checked;
 el('recoveryDone').onclick=()=>{el('mRecovery').close();el('shadowCode').textContent='';el('recoveryRows').replaceChildren()};
 el('recoveryCopy').onclick=()=>navigator.clipboard.writeText(el('shadowCode').textContent).then(()=>el('recoveryNote').textContent='Copied. Now paste them somewhere safe, such as a password manager.').catch(()=>el('recoveryNote').textContent='Copying is blocked here. Press and hold a code to copy it, or download the file.');
 el('recoveryFile').onclick=()=>{const u=URL.createObjectURL(new Blob(['Ink Liquid login codes\nKeep this file private.\n\n'+el('shadowCode').textContent+'\n'],{type:'text/plain'})),l=document.createElement('a');l.href=u;l.download='ink-liquid-login-codes.txt';document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);el('recoveryNote').textContent='Check that the file is in your downloads, and keep it private.'};
 el('shadowUnlock').onclick=()=>run(async()=>{
  const a=await call('login-options',{});
  await loadScript('/vendor/webauthn.js');
  const response=await SimpleWebAuthnBrowser.startAuthentication({optionsJSON:a.options});
  await finish(await call('login',{ticket:a.ticket,response}))
 });
})();

init().catch(e=>console.error('Startup failed',e));
}
