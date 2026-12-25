import {opensea,price,opens} from './masks-config.js?v=ed042662a3';
import './masks-early.js?v=1ecba95acb';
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

/* Launch details */
if(price)$('#cost').textContent=price;if(opens)$('#when').textContent=opens;
if(/^https:\/\/opensea\.io\//.test(opensea||''))for(const a of document.querySelectorAll('[data-opensea]')){a.href=opensea;a.hidden=false}

/* Look closer at a mask */
const dlg=$('#look');
for(const b of document.querySelectorAll('.maskPic'))b.onclick=()=>{const i=b.querySelector('img');dlg.querySelector('img').src=i.src;dlg.querySelector('img').alt=i.alt;dlg.querySelector('strong').textContent=b.dataset.name;dlg.querySelector('span').textContent=b.dataset.about;dlg.showModal()};
dlg.onclick=e=>{if(e.target===dlg||e.target.closest('button'))dlg.close()};
