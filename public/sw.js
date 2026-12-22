// Ink Liquid homepage refresh v2
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
// Network only. Do not store accounts, API responses or market data.
self.addEventListener('activate', event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.mode!=='navigate'||req.method!=='GET'||url.origin!==self.location.origin||!['/','/index.html'].includes(url.pathname))return;
 event.respondWith(fetch(req,{cache:'no-store'}).catch(()=>new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ink Liquid | Offline</title>
 <style>body{background:radial-gradient(ellipse at top,#271b44,#090a16 68%);color:white;display:grid;place-items:center;min-height:100dvh;margin:0;font:16px system-ui;text-align:center}main{max-width:330px;padding:24px}b{color:#ffb49e;letter-spacing:3px}p{color:#c6c5d8;line-height:1.6}button{background:#ffb49e;color:#190d2c;border:0;padding:14px 30px;font-weight:700;border-radius:12px}</style>
 <main><b>INK LIQUID</b><h1>You're offline</h1><p>Reconnect to see live markets and resume paper trading.</p><button onclick="location.reload()">Try again</button></main><script>async function retry(){try{const r=await fetch('/manifest.webmanifest',{cache:'no-store'});if(r.ok){location.reload();return}}catch{}setTimeout(retry,5000)}setTimeout(retry,1500)</script></html>`,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})));
});

