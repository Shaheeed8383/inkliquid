import {contract,network,mintDate,priceText,NETS} from './masks-config.js?v=29fd5d9080';
import {read,call,word,eth,connect,send,why} from './masks-chain.js?v=d9c246e9ff';
const $=s=>document.querySelector(s),still=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* The mask at the top turns to follow the pointer. It is a sheet of drawn frames. */
{
 const cv=$('#turn'),g=cv.getContext('2d'),COLS=7,FRAMES=21,img=new Image();let at=(FRAMES-1)/2,to=at,shown=-1,busy=0,seen=true,touched=0;
 const draw=()=>{const f=Math.round(at);if(f===shown||!img.naturalWidth)return;shown=f;const s=img.naturalWidth/COLS;g.clearRect(0,0,cv.width,cv.height);g.drawImage(img,f%COLS*s,Math.floor(f/COLS)*s,s,s,0,0,cv.width,cv.height)};
 const tick=t=>{busy=0;if(!seen||document.hidden)return;if(!still&&t-touched>2600)to=(FRAMES-1)/2+Math.sin(t/2600)*(FRAMES-1)/2.4;at+=(to-at)*.09;draw();if(!still||Math.abs(to-at)>.2)busy=requestAnimationFrame(tick)};
 const wake=()=>{if(!busy)busy=requestAnimationFrame(tick)};
 img.onload=()=>{cv.classList.add('on');draw();if(!still)wake()};img.src=cv.dataset.src;
 addEventListener('pointermove',e=>{if(still)return;const r=cv.getBoundingClientRect(),x=(e.clientX-(r.left+r.width/2))/(innerWidth*.5);touched=performance.now();to=Math.max(0,Math.min(FRAMES-1,(FRAMES-1)/2*(1+x)));wake()},{passive:true});
 new IntersectionObserver(e=>{seen=e[0].isIntersecting;if(seen&&!still)wake()}).observe(cv);document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!still)wake()});
}

/* Early access list */
const early=$('#early'),note=$('#earlySay');
early.onsubmit=async e=>{
 e.preventDefault();const b=early.querySelector('button'),tell=(m,c)=>{note.textContent=m;note.className=c};b.disabled=true;tell('Adding you…','');
 try{const r=await fetch('/api/masks/early',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({wallet:$('#earlyWallet').value})}),j=await r.json();
  if(!r.ok)throw Error(j.error);early.reset();tell(j.already?'You’re already on the list.':'You’re on the list. Follow @INKliquidxyz on X for the date.','good')}
 catch(x){tell(x instanceof TypeError||!x.message?'That didn’t go through. Please try again.':x.message,'bad')}finally{b.disabled=false}
};

/* Mint box */
const box=$('#mint'),say=$('#mintSay'),net=NETS[network];
if(mintDate)$('#when').textContent=mintDate;if(priceText)$('#cost').textContent=priceText;
if(contract&&net){
 const num=async(n,...a)=>BigInt(await read(net.rpc,contract,n,...a)),go=$('#buy'),count=$('#count');let price=0n,most=5;
 const total=()=>{const c=+count.value;go.textContent=`Buy ${c} for ${eth(price*BigInt(c))} ETH`};
 const load=async()=>{
  try{
   const [open,ended,p,sold,max,first]=await Promise.all(['mintOpen','mintEnded','price','totalSupply','maxPerWallet','earlyOpen'].map(n=>num(n)));
   price=p;if(p)$('#cost').textContent=eth(p)+' ETH';$('#left').textContent=ended?`${sold} made, no more to come`:`${777n-sold} of 777 left`;
   const live=(open||first)&&!ended&&sold<777n;box.hidden=!live;early.hidden=!!live||!!ended;if(ended||sold>=777n)$('#when').textContent='Ended';else if(live)$('#when').textContent=open?'Open now':'Early access open';
   if(Number(max)!==most||!count.options.length){most=Math.min(20,Number(max));count.innerHTML=Array.from({length:most},(_,i)=>`<option>${i+1}</option>`).join('')}total();
  }catch{$('#left').textContent='777 in total'}
 };
 count.onchange=total;load();setInterval(()=>{if(!document.hidden)load()},30000);
 const a=$('#contract');a.hidden=false;a.querySelector('a').href=net.explorer+'/address/'+contract;a.querySelector('a').textContent=contract;
 go.onclick=async()=>{
  if(!window.ethereum){say.innerHTML='No wallet found here. On a phone, open <b>inkliquid.xyz/masks</b> in your wallet app’s own browser. On a computer, add a wallet to your browser first.';return}
  go.disabled=true;say.textContent='Check your wallet…';
  try{
   const from=await connect(net),c=BigInt(count.value);await load();
   const tx=await send(net,{from,to:contract,value:'0x'+(price*c).toString(16),data:call('mint',word(c))});
   say.textContent='Sent. Waiting for Ink…';await tx.done;say.innerHTML=`Yours. <a href="${net.explorer}/tx/${tx.hash}" target="_blank" rel="noopener">See it on the explorer</a>. The art appears after the mint ends.`;load();
  }catch(e){say.textContent=why(e)}finally{go.disabled=false}
 };
}

/* Look closer at a mask */
const dlg=$('#look');
for(const b of document.querySelectorAll('.maskPic'))b.onclick=()=>{const i=b.querySelector('img');dlg.querySelector('img').src=i.src;dlg.querySelector('img').alt=i.alt;dlg.querySelector('strong').textContent=b.dataset.name;dlg.querySelector('span').textContent=b.dataset.about;dlg.showModal()};
dlg.onclick=e=>{if(e.target===dlg||e.target.closest('button'))dlg.close()};
