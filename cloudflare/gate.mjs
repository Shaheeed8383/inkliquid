// Lock screen before opening. Active only while GATE_CODE is set and OPEN_AT is in the future,
// so it lifts by itself at opening time. The code lives in Cloudflare, never in this repository.
const hex=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');
const safe=p=>typeof p==='string'&&/^\/(?![/\\])[^\\\r\n]*$/.test(p)&&!p.startsWith('/api/')?p:'/';
const text=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export async function gate(req,env,now=Date.now()){
 const url=new URL(req.url),opens=Date.parse(env.OPEN_AT||''),locked=!!env.GATE_CODE&&now<opens,entry=url.pathname==='/api/gate';
 if(!locked)return entry?new Response(null,{status:303,headers:{location:'/','cache-control':'no-store'}}):null;
 if(!url.pathname.startsWith('/api/')&&/\.(?!html$)[a-z0-9]{1,11}$/i.test(url.pathname))return null;
 const pass=await hex(`ink-gate|${env.OPEN_AT}|${env.GATE_CODE}`);
 if(entry&&req.method==='POST'){
  let form;try{form=await req.formData()}catch{form=new FormData()}
  const to=safe(form.get('to')),ok=await hex(`ink-gate|${env.OPEN_AT}|${String(form.get('code')||'').trim().slice(0,64)}`)===pass;
  if(!ok)await new Promise(r=>setTimeout(r,600));
  const headers={'cache-control':'no-store',location:ok?to:'/?wrong=1'};
  if(ok)headers['set-cookie']=`ink_gate=${pass}; Path=/; Max-Age=${Math.max(60,Math.ceil((opens-now)/1000))}; HttpOnly; Secure; SameSite=Lax`;
  return new Response(null,{status:303,headers});
 }
 if((req.headers.get('cookie')||'').split(/;\s*/).includes('ink_gate='+pass))return null;
 if(url.pathname.startsWith('/api/'))return Response.json({error:'Ink Liquid is not open yet.',opensAt:env.OPEN_AT},{status:423,headers:{'cache-control':'no-store'}});
 if(!['GET','HEAD'].includes(req.method))return new Response(null,{status:405});
 return new Response(req.method==='HEAD'?null:page(opens,url.searchParams.has('wrong'),safe(url.searchParams.has('wrong')?'/':url.pathname+url.search),now),{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-robots-tag':'noindex'}});
}
function page(opens,wrong,to,now){
 const fmt=(zone,o)=>new Intl.DateTimeFormat('en-US',{timeZone:zone,...o}).format(opens).replace(/\u202f/g,' ');
 const ist=fmt('Asia/Kolkata',{hour:'numeric',minute:'2-digit'}).replace(':00',''),utc=fmt('UTC',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'}),day=fmt('Asia/Kolkata',{day:'numeric',month:'long'});
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Ink Liquid opens at ${ist} IST</title>
<meta name="description" content="Paper trade live markets behind a mask. Opens ${day}, ${ist} IST."><meta name="theme-color" content="#070609"><link rel="icon" href="/favicon.png">
<meta property="og:type" content="website"><meta property="og:site_name" content="Ink Liquid"><meta property="og:url" content="https://inkliquid.xyz/"><meta property="og:title" content="Ink Liquid opens at ${ist} IST"><meta property="og:description" content="Paper trade live markets behind a mask. No real money."><meta property="og:image" content="https://inkliquid.xyz/og-ink.jpg"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:site" content="@INKliquidxyz">
<style>@font-face{font-family:Manrope;src:url(/vendor/manrope.woff2) format("woff2");font-weight:200 800;font-display:swap}@font-face{font-family:JBMono;src:url(/vendor/jetbrains-mono.woff2) format("woff2");font-weight:100 800;font-display:swap}
*{box-sizing:border-box;margin:0}html{background:#070609;color-scheme:dark}body{min-height:100svh;font:400 17px/1.5 Manrope,system-ui,sans-serif;color:#f2ecff;background:radial-gradient(circle at 74% 40%,#4a1fae 0,#150e27 32%,#070609 62%);position:relative;overflow-x:clip;display:flex;flex-direction:column}
.art{position:absolute;inset:0;overflow:hidden;pointer-events:none}.hood{position:absolute;height:auto;right:max(-190px,calc(50vw - 940px));bottom:0;width:min(1240px,80vw);pointer-events:none;filter:brightness(1.18)}.fade{position:absolute;inset:0;background:linear-gradient(90deg,#070609 22%,#07060900 60%);pointer-events:none}
header,main,footer{position:relative;width:100%;max-width:1240px;margin:0 auto;padding-inline:max(24px,env(safe-area-inset-left))}header{padding-top:28px;display:flex;align-items:center;gap:12px;letter-spacing:.28em;font-size:14px;font-weight:500}header img{width:30px;height:30px}
main{flex:1;display:flex;flex-direction:column;justify-content:center;padding-block:36px}h1{font-size:clamp(40px,6.4vw,88px);line-height:1;letter-spacing:-.05em;font-weight:600}h1 em{font-style:normal;color:#a47bff;white-space:nowrap}.when{margin-top:18px;color:#cfc7de;font-size:19px}
.count{display:flex;gap:clamp(18px,3vw,38px);margin:34px 0 38px;font-family:JBMono,monospace;font-variant-numeric:tabular-nums}.count b{display:block;font-weight:500;font-size:clamp(44px,6vw,74px);line-height:1;letter-spacing:-.05em}.count span{display:block;margin-top:8px;font:400 14px Manrope,sans-serif;color:#a69db8}
form{max-width:430px}label{display:block;margin-bottom:9px;color:#cfc7de;font-size:15px}.row{display:flex;gap:10px}input{flex:1;min-width:0;height:52px;padding:0 18px;border-radius:14px;border:1px solid #a47bff66;background:#0d0a15e6;color:#fff;font:500 18px Manrope,sans-serif}button{height:52px;padding:0 24px;border:0;border-radius:14px;background:#a47bff;color:#120825;font:700 16px Manrope,sans-serif;cursor:pointer}button:hover{background:#b695ff}:focus-visible{outline:2px solid #fff;outline-offset:3px}.bad{margin-top:10px;color:#ff9c9c;font-size:15px}
.x{display:inline-flex;align-items:center;gap:10px;margin-top:28px;min-height:44px;color:#f2ecff;font-weight:600;text-decoration:underline;text-decoration-color:#a47bff;text-underline-offset:5px;align-self:flex-start}.x svg{width:18px;height:18px}footer{padding-block:0 24px;color:#a69db8;font-size:14px}
@media(max-width:760px){body{background:radial-gradient(circle at 50% 24%,#4a1fae 0,#150e27 30%,#070609 56%)}.hood{right:auto;left:50%;top:56px;bottom:auto;width:600px;max-width:none;transform:translateX(-50%)}.fade{background:linear-gradient(180deg,#07060900 190px,#070609 390px)}main{justify-content:flex-end;padding-top:290px;padding-bottom:26px}.count{margin:26px 0 28px}.when{font-size:17px;margin-top:14px}}
@media(prefers-reduced-motion:no-preference){.hood{animation:b 5s ease-in-out infinite alternate}@keyframes b{to{filter:brightness(1.42)}}}</style></head>
<body><div class="art"><img class="hood" src="/assets/shadow-mask.webp" alt="" width="1536" height="1024"><div class="fade"></div></div><header><img src="/favicon.png" alt="">INK LIQUID</header>
<main><h1>The shadow opens<br>at <em>${ist} IST</em></h1><p class="when">${day}. That’s ${utc} UTC<span id="local"></span>.</p>
<div class="count" role="timer" aria-label="Time until opening"><div><b id="h">--</b><span>hours</span></div><div><b id="m">--</b><span>minutes</span></div><div><b id="s">--</b><span>seconds</span></div></div>
<form method="post" action="/api/gate"><label for="code">Have the password?</label><div class="row"><input id="code" name="code" type="password" required maxlength="64" autocomplete="off" autocapitalize="none"${wrong?' aria-invalid="true" aria-describedby="bad"':''}><input type="hidden" name="to" value="${text(to)}"><button>Enter</button></div>${wrong?'<p class="bad" id="bad" role="alert">That’s not it. Try again.</p>':''}</form>
<a class="x" href="https://x.com/INKliquidxyz" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.9 2h3.4l-7.4 8.5L23.6 22h-6.8l-5.3-7-6.1 7H2l7.9-9.1L1.6 2h7l4.8 6.4L18.9 2Zm-1.2 18h1.9L7.6 3.9h-2L17.7 20Z"/></svg>Follow @INKliquidxyz</a></main>
<footer>Paper trading only. No real money. Independent project, not affiliated with Ink or Kraken.</footer>
<script>(()=>{const end=${opens},skew=${now}-Date.now(),$=i=>document.getElementById(i),two=n=>String(n).padStart(2,'0');let gone=0;const f=z=>new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit',timeZone:z}).format(end);
const mine=f(),off=Math.abs(skew)>12e4?skew:0;if(mine!==f('Asia/Kolkata')&&mine!==f('UTC'))$('local').textContent=', or '+mine+' for you';
const tick=()=>{const left=Math.max(0,Math.ceil((end-Date.now()-off)/1000));$('h').textContent=two(Math.floor(left/3600));$('m').textContent=two(Math.floor(left/60)%60);$('s').textContent=two(left%60);if(!left&&!gone){gone=1;setTimeout(()=>location.replace('/'),1500+Math.random()*4000)}};tick();setInterval(tick,1000)})()</script></body></html>`;
}
