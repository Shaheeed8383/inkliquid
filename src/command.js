/* ---------- say or type a trade ----------
   Inserted into terminal.js by scripts/build-terminal.mjs. This only fills in the normal order
   panel. Nothing is placed, closed or changed until the trader presses the confirm button, and
   the usual checks on the page and the server still apply. */

/* ---- understanding the words (no page access here, so it can be tested on its own) ---- */
const CMD_NAMES={
 BTC:['bitcoin','bit coin','btc','b t c'],ETH:['ethereum','etherium','ether','eth','e t h','eath','eeth'],SOL:['solana','salana','sol','soul','saul','s o l'],
 HYPE:['hyperliquid','hyper liquid','hype'],XRP:['ripple','x r p','xrp'],DOGE:['dogecoin','doge coin','doge','dodge'],
 LINK:['chainlink','chain link','link'],AVAX:['avalanche','avax'],ZEC:['zcash','z cash','zec'],BNB:['binance','bnb','b n b'],ADA:['cardano','ada'],SUI:['sui','suey','swee'],
 LTC:['litecoin','light coin','ltc'],PEPE:['pepe'],TRUMP:['trump'],DOT:['polkadot','polka dot'],NEAR:['near protocol'],
 GOLD:['gold'],SILVER:['silver'],CL:['crude oil','crude','oil'],SP500:['s and p 500','s and p','s&p 500','s&p','sp 500','sp500','spx'],
 NVDA:['nvidia','nvda'],TSLA:['tesla','tsla'],AAPL:['apple','aapl'],AMZN:['amazon','amzn'],GOOGL:['google','googl'],MSFT:['microsoft','msft'],META:['meta','facebook'],COIN:['coinbase'],MSTR:['microstrategy','micro strategy','mstr']
};
const CMD_SKIP=new Set('a an all and any at be by buy close down for go half in is it k long lose loss me max my near of off on open or price profit s sell set short show stop take the to trade trades up usd use w when with x you position leverage limit target please now order market dollars percent times exit chart view me io'.split(' '));
const CMD_ONES={zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,twenty:20,thirty:30,forty:40,fourty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90};
function cmdNumbers(text){
 const out=[],w=text.split(' ');
 for(let i=0;i<w.length;){
  const starts=t=>t in CMD_ONES||((t==='a'||t==='an')&&/^(hundred|thousand)$/.test(w[i+1]||''));
  if(!starts(w[i])&&!(/^\d+(\.\d+)?$/.test(w[i])&&/^(hundred|thousand|million)$/.test(w[i+1]||''))){out.push(w[i++]);continue}
  // "forty four thousand ten x" is a price and then a leverage, not one number.
  const thenX=j=>{while(w[j] in CMD_ONES)j++;return /^(x|ex|times)$/.test(w[j]||'')};
  let total=0,part=0,last=0,any=false;
  for(;i<w.length;i++){
   const t=w[i];
   if(t in CMD_ONES){const v=CMD_ONES[t];if(any&&(last===100||last===1000)&&thenX(i))break;if(any&&last&&!(last>=20&&last<100&&v>0&&v<10)&&last!==100&&last!==1000)break;part+=v;last=v||1;any=true}
   else if(/^\d+(\.\d+)?$/.test(t)&&!any){part=+t;last=part;any=true}
   else if((t==='a'||t==='an')&&!any){part=1;last=1;any=true}
   else if(t==='hundred'&&any){part=(part||1)*100;last=100}
   else if(t==='thousand'&&any){total+=(part||1)*1e3;part=0;last=1000}
   else if(t==='million'&&any){total+=(part||1)*1e6;part=0;last=1000}
   else if(t==='and'&&any&&(last===100||last===1000)&&(w[i+1] in CMD_ONES))continue;
   else if((t==='point'||t==='dot')&&any&&/^\d$|^(zero|one|two|three|four|five|six|seven|eight|nine)$/.test(w[i+1]||'')){
    let d='';while(i+1<w.length&&/^\d+$|^(zero|one|two|three|four|five|six|seven|eight|nine)$/.test(w[i+1])){i++;d+=w[i] in CMD_ONES?CMD_ONES[w[i]]:w[i]}
    part=+((total+part)+'.'+d);total=0;i++;break
   }else break
  }
  out.push(String(total+part))
 }
 return out.join(' ')
}
function cmdClean(raw){
 let s=' '+String(raw||'').toLowerCase().replace(/[’']/g,'').replace(/(\d),(?=\d{3}\b)/g,'$1')+' ';
 s=s.replace(/[$£€]\s*(\d+(?:\.\d+)?)\s*(k|m)?\b/g,(_,n,u)=>` ${+n*(u==='k'?1e3:u==='m'?1e6:1)} dollars `).replace(/(\d+(?:\.\d+)?)\s*k\b/g,(_,n)=>String(+(+n*1e3).toFixed(6)))
  .replace(/%/g,' percent ').replace(/(\d)\s*[x×*]/g,'$1 x ').replace(/\bx\s*(\d)/g,(m,d,o,all)=>/\d\s*$/.test(all.slice(0,o))?'x '+d:'leverage '+d)
  .replace(/\b(per cent|per-cent)\b/g,'percent').replace(/\bstop[- ]?loss(es)?\b/g,'stoploss').replace(/\btake[- ]?profits?\b/g,'takeprofit').replace(/[-/]/g,' ')
  .replace(/[^a-z0-9.&\s]/g,' ').replace(/\.(?!\d)/g,' ').replace(/(\d)([a-z])/g,(m,d,l)=>d+' '+l).replace(/\s+/g,' ').trim();
 return cmdNumbers(s).replace(/(\d) (ex|times|ax|eggs)\b/g,'$1 x').replace(/\b(bucks?|dollars?|usd|usdc|dollar)\b/g,'dollars')
}
function cmdMarket(s,names){
 const byName=new Map(names.map(n=>[n.toLowerCase(),n]));let best=null;
 const see=(at,len,name)=>{if(at>=0&&(!best||len>best.len||(len===best.len&&at<best.at)))best={at,len,name}};
 for(const [t,words] of Object.entries(CMD_NAMES)){
  const name=byName.get(t.toLowerCase())||byName.get('k'+t.toLowerCase());if(!name)continue;
  for(const x of words){const at=(' '+s+' ').indexOf(' '+x+' ');see(at,x.length,name)}
 }
 if(best)return best;
 let at=0;for(const t of s.split(' ')){const name=!CMD_SKIP.has(t)&&!/^\d/.test(t)&&(byName.get(t)||byName.get('k'+t));if(name)see(at,t.length,name);at+=t.length+1}
 return best
}
function parseCommand(raw,names){
 let s=cmdClean(raw);const N='(\\d+(?:\\.\\d+)?)',has=r=>r.test(s);
 if(!s)return {kind:'none'};
 if(/^(help|what can i say|commands?)$/.test(s))return {kind:'help'};
 if(/^(cancel|never ?mind|stop|forget it|no)$/.test(s))return {kind:'cancel'};
 const found=cmdMarket(s,names),market=found?.name||null;
 if(found)s=(s.slice(0,found.at)+' '+s.slice(found.at+found.len)).replace(/\s+/g,' ').trim();
 const take=re=>{const m=s.match(re);if(!m)return null;s=(s.slice(0,m.index)+' '+s.slice(m.index+m[0].length)).replace(/\s+/g,' ').trim();return m};
 // A market we know by name but that isn't listed yet. Never swap in another one.
 if(!found){const known=cmdMarket(s,Object.keys(CMD_NAMES));if(known)return {kind:'unclear',missing:known.name,why:`${known.name} is not available right now. Try again in a moment.`}}
 if(has(/\b(close|closed|exit|clothes)\b/)&&!has(/\b(long|short|buy|sell) .*\b(dollars|x)\b/)){
  const pctM=s.match(new RegExp(N+' percent')),frac=has(/\bhalf\b/)?.5:has(/\bquarter\b/)?.25:pctM?+pctM[1]/100:1;
  if(!(frac>0&&frac<=1))return {kind:'unclear',why:'Close between 1% and 100%.'};
  const sideW=has(/\b(long|longs)\b/)?1:has(/\b(short|shorts)\b/)?-1:0;
  return !market&&has(/\b(all|everything|every)\b/)?{kind:'close',all:true,frac:1,side:sideW}:{kind:'close',market,frac,side:sideW}
 }
 const pick=re=>{const m=take(re);return m?(m[2]?{pct:+m[1]}:{px:+m[1]}):null};
 const tp=pick(new RegExp('\\b(?:takeprofit|tp|target)(?: (?:at|of|to|is|price))* '+N+'( percent)?')),sl=pick(new RegExp('\\b(?:stoploss|sl|stop)(?: (?:at|of|to|is|price))* '+N+'( percent)?'));
 const sideM=take(/\b(long|longs|buy|along|lung|short|shorts|sell|shot|shorted)\b/),side=sideM?(/^(long|longs|buy|along|lung)$/.test(sideM[1])?1:-1):0;
 if(side){
  const levM=take(new RegExp('\\b'+N+' x\\b'))||take(new RegExp('\\bleverage(?: (?:of|at|to))* '+N))||take(new RegExp('\\b'+N+' leverage\\b'));
  let col=null,colPct=null,m;
  if(m=take(new RegExp('\\b'+N+' percent\\b')))colPct=+m[1];
  else if(take(/\b(all in|max|maximum)\b/))colPct=100;else if(take(/\bhalf\b/))colPct=50;
  if(colPct===null&&(m=take(new RegExp('\\b'+N+' dollars\\b'))))col=+m[1];
  const lim=take(new RegExp('\\b(?:limit|entry|at)(?: (?:limit|price|at|of|order))* '+N));
  if(col===null&&colPct===null&&(m=take(new RegExp('\\b(?:with|for|using|of|collateral|size) '+N))))col=+m[1];
  const rest=s.match(/\d+(?:\.\d+)?/g)||[];
  if(col===null&&colPct===null&&rest.length===1)col=+rest[0];
  else if(rest.length)return {kind:'unclear',why:'I heard an extra number. Try: long ETH 20x with 100 dollars.'};
  if(colPct!==null&&!(colPct>0&&colPct<=100))return {kind:'unclear',why:'Use between 1% and 100% of your balance.'};
  if(!lim&&has(/\blimit\b/))return {kind:'unclear',why:'Say the limit price too, such as: long BTC limit 44,000.'};
  return {kind:'order',side,market,lev:levM?+levM[1]:null,col,colPct,limit:lim?+lim[1]:null,tp,sl}
 }
 if(tp||sl)return {kind:'exits',market,tp,sl};
 const page=s.match(/\b(leaderboard|portfolio|history|challenges|challenge|duels?|passport|orders|positions)\b/);
 if(!market&&page)return {kind:'page',page:page[1]};
 if(market)return {kind:'show',market};
 return {kind:'unknown'}
}
const cmdScore=c=>({none:-1,unknown:0,unclear:1,help:1,cancel:1,page:2,show:2,exits:3,close:3,order:4})[c.kind]+(c.market?1:0)+(c.lev?.5:0)+(c.col||c.colPct?.5:0);

/* ---- the panel ---- */
const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
const MIC='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>';
let cmdRec=null,cmdPlan=null,cmdTimer=0,cmdLocal=false,cmdReady=0;
const voiceAllowed=()=>{try{return localStorage.getItem('sl_voice')==='1'}catch{return false}};
const cmdKey=short=>{const c=Object.values(M).filter(m=>m.short===short).sort((a,b)=>(b.vol||0)-(a.vol||0))[0];return c?.name};
const cmdNames=()=>[...new Set(Object.values(M).map(m=>m.short))];
function commandInit(){
 const open=document.createElement('button');open.id='cmdOpen';open.type='button';open.setAttribute('aria-label','Say or type a trade');open.innerHTML=MIC+'<span>Say or type a trade</span><kbd>'+(/Mac|iPhone|iPad/.test(navigator.platform)?'⌘':'Ctrl')+' K</kbd>';
 $('expand').before(open);
 const box=document.createElement('div');box.className='modal';box.id='mCmd';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-labelledby','cmdT');
 box.innerHTML=`<div class="sheet cmdSheet"><button class="mx" data-x aria-label="Close">×</button><h2 id="cmdT">Speak your trade</h2>
 <div id="cmdFace" aria-hidden="true"></div>
 <form id="cmdForm"><input id="cmdText" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" maxlength="160" aria-label="Type a trade" placeholder="long eth 20x 100"><button type="button" id="cmdMic" aria-label="Speak" aria-pressed="false"${Speech?'':' hidden'}>${MIC}</button></form>
 <p id="cmdSay" role="status"></p><div id="cmdCard" hidden></div>
 <div id="cmdTips"><button type="button">long eth 20x 100</button><button type="button">short btc 10x with 50 dollars</button><button type="button">close my sol trade</button><button type="button">stop loss 2 percent</button><button type="button">show me gold</button></div>
 <p class="cmdFoot"><span id="cmdFootText"></span><button type="button" id="cmdOff" hidden>Turn voice off</button></p></div>`;
 document.body.append(box);
 box.addEventListener('click',e=>{if(e.target===box||e.target.closest('[data-x]'))closeCommand()});
 open.onclick=()=>openCommand();
 $('cmdForm').onsubmit=e=>{e.preventDefault();stopVoice(true);runCommand($('cmdText').value)};
 $('cmdText').oninput=()=>{stopVoice(true);if(cmdPlan||!$('cmdCard').hidden)resetCommand()};
 $('cmdTips').onclick=e=>{const b=e.target.closest('button');if(b){$('cmdText').value=b.textContent;runCommand(b.textContent)}};
 $('cmdOff').onclick=()=>{try{localStorage.removeItem('sl_voice')}catch{}stopVoice(true);resetCommand();paintVoice();say('Voice is off. You can still type.')};
 // Hold to talk, or tap once and speak.
 const mic=$('cmdMic');let downAt=0;
 mic.onpointerdown=e=>{if(e.button)return;if(cmdRec){stopVoice();downAt=0;return}downAt=Date.now();try{mic.setPointerCapture(e.pointerId)}catch{}startVoice()};
 mic.onpointerup=mic.onpointercancel=()=>{if(downAt&&Date.now()-downAt>450)stopVoice();downAt=0};
 mic.onclick=e=>{if(e.detail===0)cmdRec?stopVoice():startVoice()};
 document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==='k'){e.preventDefault();box.classList.contains('open')?closeCommand():openCommand()}
  if(e.key==='Escape')stopVoice(true);
 });
 new MutationObserver(()=>{if(!box.classList.contains('open')){stopVoice(true);clearInterval(cmdTimer);cmdPlan=null}}).observe(box,{attributes:true,attributeFilter:['class']});
 try{Speech?.available?.({langs:['en-US'],processLocally:true}).then(s=>{cmdLocal=s==='available';paintVoice()},()=>{})}catch{}
 paintVoice();
}
const say=(t,bad)=>{$('cmdSay').textContent=t;$('cmdSay').classList.toggle('bad',!!bad)};
function paintVoice(){
 $('cmdOff').hidden=!Speech||!voiceAllowed();
 $('cmdFootText').textContent=!Speech?'Voice is not available in this browser, so type instead. Try Chrome, Edge or Safari to speak.':cmdLocal?'Speech is turned into text on this device.':voiceAllowed()?'Your browser turns speech into text and may use its own servers. Ink Liquid never receives the audio.':'Paper trading only. You always confirm before anything happens.';
}
function openCommand(){
 qa('.modal.open').forEach(m=>m.classList.remove('open'));$('menu').classList.remove('open');
 $('cmdFace').innerHTML=maskSvg(shadowOn()&&myAlias?myAlias:A()?.name||'Shadow',104);
 $('cmdText').value='';resetCommand();$('mCmd').classList.add('open');
 // On phones the keyboard would cover the mic, so wait for a tap.
 if(matchMedia('(pointer: fine)').matches)setTimeout(()=>$('cmdText').focus(),40);
}
function closeCommand(){$('mCmd').classList.remove('open')}
function resetCommand(){clearInterval(cmdTimer);cmdPlan=null;$('cmdCard').hidden=true;$('cmdCard').replaceChildren();$('cmdTips').hidden=false;say(Speech?'Hold the mic and speak, or type your trade.':'Type your trade, then press Enter.')}

/* ---- voice ---- */
function startVoice(){
 if(!Speech)return;
 if(!voiceAllowed()&&!cmdLocal){
  $('cmdTips').hidden=true;say('');
  card(`<b class="cmdHead">Before you use voice</b><p>Your browser turns your speech into text. Some browsers, including Chrome, may send the audio to their own servers to do this. Ink Liquid never receives or stores the audio.</p>`,'Turn on voice',()=>{try{localStorage.setItem('sl_voice','1')}catch{}resetCommand();paintVoice();startVoice()},'Type instead',()=>{resetCommand();$('cmdText').focus()});
  return
 }
 resetCommand();$('cmdText').value='';
 const r=cmdRec=new Speech();let done='',alts=[],problem='';
 r.lang='en-US';r.interimResults=true;r.maxAlternatives=5;r.continuous=false;
 if(cmdLocal)try{r.processLocally=true}catch{}
 const face=$('mCmd');
 r.onstart=()=>{if(cmdRec!==r)return;face.classList.add('listening');$('cmdMic').setAttribute('aria-pressed','true');say('Listening…')};
 r.onresult=e=>{
  if(cmdRec!==r)return;let text='';
  for(const x of e.results)text+=x[0].transcript;
  $('cmdText').value=text.trim();face.classList.remove('heard');void face.offsetWidth;face.classList.add('heard');
  const lastR=e.results[e.results.length-1];
  if(lastR.isFinal){done=text.trim();alts=e.results.length===1?[...lastR].map(a=>a.transcript):[done]}
 };
 r.onerror=e=>{problem={'not-allowed':'The microphone is blocked. Allow it in your browser settings, or type your trade.','service-not-allowed':'This browser blocks voice. Type your trade instead.','audio-capture':'No microphone found. Type your trade instead.',network:'This browser could not reach its speech service. Type your trade instead.','no-speech':'I didn’t hear anything. Hold the mic and try again.',aborted:''}[e.error]??'Voice stopped. Try again or type your trade.'};
 r.onend=()=>{
  if(cmdRec!==r)return;cmdRec=null;quiet();
  const text=done||$('cmdText').value.trim();
  if(!text||problem){$('cmdTips').hidden=false;say(problem||'I didn’t hear anything. Hold the mic and try again.',true);return}
  // The browser offers several guesses; use the one that makes most sense as a trade.
  const names=cmdNames(),best=(alts.length?alts:[text]).map(t=>[t.trim(),cmdScore(parseCommand(t,names))]).reduce((a,b)=>b[1]>a[1]?b:a);
  $('cmdText').value=best[0];runCommand(best[0])
 };
 try{r.start()}catch{cmdRec=null;quiet();say('Voice could not start. Type your trade instead.',true)}
}
function quiet(){$('mCmd').classList.remove('listening','heard');$('cmdMic').setAttribute('aria-pressed','false')}
function stopVoice(drop){const r=cmdRec;if(!r)return;if(drop){cmdRec=null;quiet();try{r.abort()}catch{}}else{say('One moment…');try{r.stop()}catch{}}}

/* ---- acting on a command ---- */
function card(html,yes,onYes,no='Cancel',onNo=resetCommand,tone=''){
 const c=$('cmdCard');c.className=tone;c.innerHTML=html+'<div class="cmdBtns"><button type="button" class="btn" data-no></button><button type="button" class="go" data-yes></button></div>';
 const y=c.querySelector('[data-yes]'),n=c.querySelector('[data-no]');y.textContent=yes;n.textContent=no;n.onclick=onNo;cmdReady=Date.now()+350;
 // Ignore a repeated Enter key so one press cannot both read and confirm.
 y.onclick=()=>{if(Date.now()>=cmdReady&&!y.disabled)onYes()};y.onkeydown=e=>{if(e.repeat)e.preventDefault()};
 $('cmdTips').hidden=true;c.hidden=false;y.focus({preventScroll:true});return c
}
const row=(k,v,note)=>`<div class="cmdRow"><span>${esc(k)}</span><b class="num">${v}${note?` <i>${esc(note)}</i>`:''}</b></div>`;
function runCommand(raw){
 clearInterval(cmdTimer);cmdPlan=null;$('cmdCard').hidden=true;
 if(!Object.keys(M).length)return say('Markets are still loading. Try again in a moment.',true);
 const c=parseCommand(raw,cmdNames());
 if(c.kind==='none'){resetCommand();return}
 if(c.kind==='cancel')return closeCommand();
 // Gold, stocks and indices arrive a moment after crypto. Wait for them, then read the sentence again.
 if(c.missing&&!venuesIn){say('Loading that market…');venuesReady.then(()=>{if($('mCmd').classList.contains('open')&&$('cmdText').value===raw&&!cmdPlan)runCommand(raw)});return}
 if(c.kind==='unclear'){$('cmdTips').hidden=false;return say(c.why,true)}
 if(c.kind==='unknown'||c.kind==='help'){$('cmdTips').hidden=false;return say(c.kind==='help'?'Try one of these.':'I didn’t understand that. Try one of these.',c.kind!=='help')}
 if(c.kind==='page'){closeCommand();return({leaderboard:openBoard,challenge:openDuels,challenges:openDuels,duel:openDuels,duels:openDuels,portfolio:()=>A()?(openModal('mStats'),requestAnimationFrame(paintStats)):openModal('mLogin'),passport:()=>A()?$('traderCardBtn').click():openModal('mLogin')}[c.page]||(()=>document.querySelector(`#tabs [data-t=${{history:'hist',orders:'ord',positions:'pos'}[c.page]}]`)?.click()))()}
 if(c.kind==='show'){select(cmdKey(c.market));closeCommand();return toast(c.market+'-USD')}
 if(c.kind==='close')return planClose(c);
 if(c.kind==='exits')return planExits(c);
 planOrder(c)
}
function planOrder(c){
 const key=c.market?cmdKey(c.market):cur,a=A(),max=+$('lev').max||100;
 if(!M[key])return say('That market is not available.',true);
 if(c.lev!==null&&(c.lev<1||c.lev>1000))return say('Leverage must be between 1× and 1000×.',true);
 if(c.lev>max)return say(`${c.lev}× needs the Degen challenge switched on. The normal limit is ${max}×.`,true);
 if(c.colPct!==null&&!a)return say('Log in first to trade a share of your balance.',true);
 if(key!==cur)select(key);
 document.querySelector(`#side [data-s="${c.side}"]`).click();
 if(c.lev!==null)$('lev').value=String(Math.round(c.lev));
 const lev=+$('lev').value;
 if(c.colPct!==null)$('col').value=String(Math.floor(a.bal*(c.colPct/100)/(1+lev*FEE)*100)/100);else if(c.col!==null)$('col').value=String(c.col);
 if(c.limit!==null)$('lim').value=String(c.limit);
 setOtype(c.limit!==null?'limit':'market');
 const entry=c.limit??M[key].px,at=(x,dir)=>x?x.pct!==undefined?+(entry*(1+dir*c.side*x.pct/100)).toFixed(dp(entry)):x.px:'';
 $('tp').value=at(c.tp,1);$('sl').value=at(c.sl,-1);$('tpsl').checked=!!(c.tp||c.sl);$('tpsl').dispatchEvent(new Event('change'));
 calc();
 const t=ticket(),plan=cmdPlan={cur:key,side:c.side,lev:t.lev,col:t.col,isLim:t.isLim,lim:t.isLim?t.lim:0,tp:t.tp,sl:t.sl};
 const same=x=>x&&cur===plan.cur&&side===plan.side&&x.lev===plan.lev&&x.col===plan.col&&x.isLim===plan.isLim&&(!x.isLim||x.lim===plan.lim)&&x.tp===plan.tp&&x.sl===plan.sl;
 say('Check it, then confirm.');
 const el=card('<div id="cmdOrder"></div>','',()=>{
  const now=ticket();if(!same(now)){resetCommand();return say('The order changed. Say or type it again.',true)}
  if(now.err==='login'){closeCommand();return openModal('mLogin')}
  if(now.err||feedIsStale)return;
  closeCommand();go.click()
 },'Edit',()=>{closeCommand();if(innerWidth<=767&&!document.body.classList.contains('fullOrder'))$('orderFold').click();$('col').focus()},c.side>0?'long':'short');
 const paint=()=>{
  const x=ticket();if(!x||cmdPlan!==plan)return;
  const y=el.querySelector('[data-yes]'),name=(c.side>0?'Long ':'Short ')+x.m.short;
  el.querySelector('#cmdOrder').innerHTML=`<b class="cmdHead">${esc(name)}<em>${x.lev}×</em></b>`+row('Collateral',usd(x.col),c.col===null&&c.colPct===null?'from your panel':'')+row('Position size',usd(x.col*x.lev))+(c.lev===null?row('Leverage',x.lev+'×','from your panel'):'')+row(x.isLim&&!x.marketable?'Limit price':'Entry price',fmtP(x.entry),x.isLim&&!x.marketable?'':'live')+row('Liquidation price',fmtP(x.liq))+(x.tp?row('Take profit',fmtP(x.tp)):'')+(x.sl?row('Stop loss',fmtP(x.sl)):'')+(!c.market?`<p class="cmdNote">No coin named, so this uses ${esc(x.m.short)}.</p>`:'');
  const bad=x.err&&x.err!=='login';y.disabled=!!bad||feedIsStale;
  y.textContent=x.err==='login'?'Log in to trade':feedIsStale?'Price feed paused':bad?x.err:(x.isLim?'Place limit · ':'Confirm · ')+name
 };
 paint();cmdTimer=setInterval(paint,400);el.querySelector('[data-yes]').focus({preventScroll:true})
}
const cmdPnl=v=>document.body.classList.contains('stealth')?'Hidden':sgnUsd(v);
function planClose(c){
 const a=A();if(!a){closeCommand();openModal('mLogin');return toast('Log in to use this')}
 if(!a.pos.length)return say('You have no open trades.',true);
 const list=a.pos.filter(p=>(!c.side||p.s===c.side)&&(c.all||!c.market||M[p.m]?.short===c.market)&&(c.all||c.market||a.pos.length===1||p.m===cur));
 if(!list.length)return say(c.market?`You have no open ${c.market} trade.`:'Say which coin to close, or say “close everything”.',true);
 const ids=list.map(p=>p.id),part=c.frac<1?Math.round(c.frac*100)+'% of ':'';
 say('Check it, then confirm.');
 card(`<b class="cmdHead">Close ${part}${list.length>1?list.length+' trades':esc(M[list[0].m]?.short||'')}</b>`+list.slice(0,6).map(p=>row(`${M[p.m]?.short||p.m} ${p.s>0?'Long':'Short'} ${lx(p.lev)}`,`<span class="${pnlOf(p)>=0?'up':'dn'}">${cmdPnl(pnlOf(p)*c.frac)}</span>`)).join('')+(list.length>6?`<p class="cmdNote">and ${list.length-6} more</p>`:''),'Confirm close',async()=>{
  closeCommand();
  if(feedIsStale)return toast('Orders are paused while live prices reconnect');
  if(c.all&&!c.side)return srv('closeAll',{});
  for(const id of ids)if(A()?.pos.some(p=>p.id===id)&&!await srv('close',{id,frac:c.frac}))break
 })
}
function planExits(c){
 const a=A(),key=c.market?cmdKey(c.market):cur,p=a&&(a.pos.filter(x=>x.m===key).pop()||(!c.market&&a.pos.length===1?a.pos[0]:null));
 if(!a){closeCommand();openModal('mLogin');return toast('Log in to use this')}
 if(!p)return say(`You have no open ${M[key]?.short||''} trade. Say the full order, such as: long BTC 10x 100 stop loss 2 percent.`,true);
 const px=M[p.m]?.px,at=(x,dir)=>x?x.pct!==undefined?+(p.entry*(1+dir*p.s*x.pct/100)).toFixed(dp(p.entry)):x.px:null,tp=at(c.tp,1)??p.tp??null,sl=at(c.sl,-1)??p.sl??null;
 if(c.tp&&(p.s>0?tp<=px:tp>=px))return say('Take profit must be beyond the current price.',true);
 if(c.sl&&(p.s>0?(sl>=px||sl<=p.liq):(sl<=px||sl>=p.liq)))return say('Stop loss must sit between the current price and liquidation.',true);
 say('Check it, then confirm.');
 card(`<b class="cmdHead">${esc(M[p.m]?.short||'')} ${p.s>0?'Long':'Short'}<em>${lx(p.lev)}</em></b>`+row('Entry price',fmtP(p.entry))+row('Take profit',tp?fmtP(tp):'None')+row('Stop loss',sl?fmtP(sl):'None'),'Confirm',()=>{closeCommand();srv('tpsl',{id:p.id,tp,sl},'TP / SL saved')})
}
