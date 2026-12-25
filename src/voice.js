/* ---------- your mask talks ----------
   After a paper trade closes, or a very big one opens, your mask says one line. Any trader can pick
   which mask talks. It changes nothing about trading. Joining a mask's public story is a separate choice. */
const VOICE_KEY='ink-voice',VOICE_PICK='ink-voice-mask';
const voiceStore=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){return null}};
const voiceOn=()=>voiceStore(VOICE_KEY)!=='0';
const voiceReal=()=>SRV()&&!duelCtx;
const voiceId=()=>(mainAcct()?.type==='privy'?mainAcct()?.mask?.id:0)||voiceStore(VOICE_PICK)||null;
/* Without a picked mask, today's own mask talks. Its codename decides the mood. */
function voiceWho(){
 const worn=voiceReal()&&mainAcct()?.wear;if(worn&&VOICES[worn.mood])return {id:'n'+worn.n,name:worn.name,mood:worn.mood,say:worn.say,face:`<img src="${esc(worn.img)}" width="620" height="620" alt="">`};
 const m=voiceMask(voiceId());if(m)return {...m,face:`<img src="${m.img}" width="620" height="620" alt="">`};
 const name=myMaskName();return {id:null,name,mood:VOICE_MOODS[voiceHash(name)%VOICE_MOODS.length],face:maskSvg(name,84,myRank().level)};
}
let voiceTimer=0,voiceGone=0;
function maskSay(moment,wait=900){
 if(!voiceOn()||document.hidden)return;clearTimeout(voiceTimer);
 voiceTimer=setTimeout(()=>{
  if(document.hidden||document.querySelector('.modal.open'))return;
  const who=voiceWho(),v=VOICES[who.mood],own=who.say?.[moment==='big'?'win':moment],line=own&&Math.random()<.7?own:voiceLine(who.mood,moment);$('maskSay')?.remove();clearTimeout(voiceGone);
  const box=document.createElement('div');box.id='maskSay';box.style.setProperty('--tone',v.tone);
  box.innerHTML=`<div class="msFace" aria-hidden="true">${who.face}</div><div class="msTalk"><p role="status"></p><div><span>${esc(who.name)}</span><button type="button" data-pick>Change</button><button type="button" data-mute>Mute</button></div></div><button type="button" class="msX" aria-label="Close">×</button>`;
  document.body.append(box);box.querySelector('p').textContent=line;
  const end=()=>{clearTimeout(voiceGone);if(fxStill()||!box.animate)return box.remove();box.animate([{opacity:1},{opacity:0,transform:'translateY(8px)'}],{duration:180,easing:'ease-in'}).onfinish=()=>box.remove()};
  const later=()=>{clearTimeout(voiceGone);voiceGone=setTimeout(end,7500)};later();
  box.onpointerenter=()=>clearTimeout(voiceGone);box.onpointerleave=later;box.addEventListener('focusin',()=>clearTimeout(voiceGone));box.addEventListener('focusout',later);
  box.querySelector('.msX').onclick=end;box.querySelector('[data-pick]').onclick=()=>{box.remove();openVoice()};
  box.querySelector('[data-mute]').onclick=()=>{setVoice(false);end();toast('Your mask is quiet now. Turn it back on in your menu.')};
 },wait);
}
function setVoice(on){voiceStore(VOICE_KEY,on?'1':'0');$('voiceOn').checked=on;if(!on)clearTimeout(voiceTimer)}
/* Called with what changed in the account. */
function voiceReact(closed,opened,hist){
 const h=closed.find(x=>x.why==='liq')||closed[0];
 if(h){
  if(Date.now()-h.t>90000)return;
  const kind=voiceMoment(h);let run=0;while(hist[run]?.pnl<0)run++;
  return maskSay((kind==='loss'||kind==='liq')&&run>0&&run%3===0?'rest':kind,kind==='liq'?(fxStill()?900:5300):kind==='big'||kind==='win'?1500:900);
 }
 if(opened.some(p=>p.lev>=500))maskSay('crazy',1800);
}
/* ---- the picker ---- */
let voiceSel=null;
function paintMaskPick(){
 const a=mainAcct(),real=voiceReal(),m=voiceMask(voiceSel),v=m&&VOICES[m.mood],mine=real&&a?.mask?.story?a.mask.id:null,parts=real?Object.keys(a?.maskMem||{}).length:0;
 for(const b of $('voiceGrid').children)b.setAttribute('aria-pressed',String((b.dataset.id||null)===voiceSel));
 $('voiceNow').innerHTML=m?`<b>${esc(m.name)}</b><span>${v.name}. ${v.eyes}.</span><p></p>`:'<b>Today’s own mask</b><span>It follows your codename, so its mood changes every day.</span><p></p>';
 $('voiceNow').style.setProperty('--tone',v?.tone||'#c9b4ff');$('voiceNow').querySelector('p').textContent=m?`“${voiceLine(m.mood,'hello')}”`:'';
 $('voiceJoin').hidden=!m;$('voiceJoin').disabled=!!m&&mine===m.id;$('voiceJoin').textContent=m&&mine===m.id?'You’re in its story':'Pick it and join its story';
 $('voiceJust').textContent=m?'Just pick it':'Use today’s mask';$('voiceNote').hidden=!m;$('voiceStory').hidden=!m;if(m)$('voiceStory').href='/story#'+m.id;$('voiceForget').hidden=!parts;
}
function openVoice(id){
 if(duelCtx)return toast('Leave the challenge first, then pick a mask.');
 if(voiceReal()&&mainAcct()?.wear){location.href='/own';return}
 $('menu').classList.remove('open');voiceSel=voiceMask(id)?.id||voiceId();
 const grid=$('voiceGrid');if(!grid.children.length){
  const own=document.createElement('button');own.type='button';own.innerHTML=`<i aria-hidden="true"></i><span>Today’s own</span>`;grid.append(own);
  for(const m of VOICE_MASKS){const b=document.createElement('button');b.type='button';b.dataset.id=m.id;b.innerHTML=`<img src="${m.img}" width="620" height="620" loading="lazy" alt=""><span>${m.name}</span>`;grid.append(b)}
  grid.onclick=e=>{const b=e.target.closest('button');if(!b)return;voiceSel=b.dataset.id||null;paintMaskPick()};
 }
 grid.firstChild.querySelector('i').innerHTML=maskSvg(myMaskName(),84,0);
 openModal('mVoice');paintMaskPick();setTimeout(()=>grid.querySelector('[aria-pressed=true]')?.focus({preventScroll:true}),60);
}
async function pickVoice(story){
 const id=voiceSel;
 if(story&&!voiceReal()){voiceStore(VOICE_PICK,id);closeModal('mVoice');openModal('mLogin');return toast('Log in first. A story only takes trades from an account.')}
 if(voiceReal()&&!await srv('mask',id?{id,story}:{id:null}))return;
 voiceStore(VOICE_PICK,id);setVoice(true);closeModal('mVoice');
 toast(!id?'Today’s own mask will talk to you.':story?`${voiceMask(id).name} remembers from now on.`:`${voiceMask(id).name} will talk to you.`);
 maskSay('hello',700);
}
$('voiceJoin').onclick=()=>pickVoice(true);$('voiceJust').onclick=()=>pickVoice(false);$('mVoiceBtn').onclick=()=>openVoice();
$('voiceForget').onclick=async()=>{if(await srv('mask',{forget:true},'Removed. No story holds your trades now.'))paintMaskPick()};
$('voiceOn').checked=voiceOn();$('voiceOn').onchange=e=>setVoice(e.target.checked);
