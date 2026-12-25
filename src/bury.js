/* ---------- bury it ----------
   After a liquidation the trader may put the trade in the public Graveyard. Nothing is
   shared until they press the button, and they can dig it up again from History. */
const lifeText=ms=>{const s=Math.max(1,Math.round(ms/1000));return s<60?`${s} second${s===1?'':'s'}`:s<3600?`${Math.floor(s/60)}m ${s%60}s`:s<86400?`${Math.floor(s/3600)}h ${Math.floor(s%3600/60)}m`:`${Math.floor(s/86400)}d ${Math.floor(s%86400/3600)}h`};
let buryTimer=0;
function offerBury(list){
 if(duelCtx||mainAcct()?.type==='guest')return;const h=list.filter(x=>Date.now()-x.t<90000)[0];if(!h)return;
 clearTimeout(buryTimer);buryTimer=setTimeout(()=>{if(!document.hidden&&!document.querySelector('.modal.open'))askBury(h.id)},fxStill()?900:5300);
}
function askBury(id){
 const a=mainAcct(),h=a?.hist.find(x=>x.id===id);if(!h||h.grave)return;$('buryBox')?.remove();
 const box=document.createElement('div');box.id='buryBox';box.setAttribute('role','dialog');box.setAttribute('aria-labelledby','buryT');
 const sym=esc(M[h.m]?.short||h.m.split(':').pop());
 box.innerHTML=`<div class="buryStone" aria-hidden="true">${maskSvg(myMaskName(),58)}</div><div><b id="buryT">Bury this trade?</b><p>Its stone will be public: your codename from that day, ${sym} ${h.s>0?'long':'short'} ${lx(h.lev)}, how long it lasted (${lifeText(h.t-h.t0)}) and the ${usd(h.col)} of paper money it lost. You can dig it up any time.</p><div class="buryGo"><button type="button" class="go" data-yes>Bury it</button><button type="button" class="btn" data-no>No thanks</button></div></div>`;
 document.body.append(box);
 const end=()=>{box.remove();document.removeEventListener('keydown',key)},key=e=>{if(e.key==='Escape')end()};document.addEventListener('keydown',key);
 box.querySelector('[data-no]').onclick=end;
 const yes=box.querySelector('[data-yes]');yes.onclick=async()=>{
  yes.disabled=true;if(!await srv('bury',{id})){yes.disabled=false;return}
  const g=mainAcct()?.hist.find(x=>x.id===id)?.grave;sfx?.play('seal');
  box.querySelector('#buryT').textContent='Rest in ink.';box.querySelector('p').textContent='Your stone is standing. Say goodbye, or show your friends.';
  const go=box.querySelector('.buryGo');go.innerHTML='<a class="go" href="#">See it</a><button type="button" class="btn">Close</button>';go.firstChild.href='/graveyard#'+encodeURIComponent(g||'');go.lastChild.onclick=end
 };
}
