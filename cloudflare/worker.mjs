import {gate} from './gate.mjs';
export default {
 async fetch(req,env){
   const url=new URL(req.url);
   if(url.protocol==='http:'&&url.hostname.endsWith('.workers.dev')){url.protocol='https:';return Response.redirect(url.href,308)}
   const closed=await gate(req,env);if(closed)return closed;
   if(!url.pathname.startsWith('/api/')){
     const receipt=url.pathname.match(/^\/receipt\/([a-f0-9]{12})$/i);
     if(receipt&&['GET','HEAD'].includes(req.method)){
       const page=await env.ASSETS.fetch(new Request(new URL('/receipt.html',url)));
       if(!page.ok)return page;
       const html=(await page.text()).replaceAll('__RECEIPT_ID__',receipt[1].toLowerCase()).replaceAll('__RECEIPT_URL__',new URL('/receipt/'+receipt[1].toLowerCase(),url).href);
       return new Response(req.method==='HEAD'?null:html,{status:200,headers:{'content-type':'text/html; charset=utf-8','cache-control':'public, max-age=60, s-maxage=300, stale-while-revalidate=300'}})
     }
     if(url.pathname==='/admin/metrics'&&['GET','HEAD'].includes(req.method)){return env.ASSETS.fetch(new Request(new URL('/admin-metrics.html',url),req))}
     if(url.pathname==='/stats'&&['GET','HEAD'].includes(req.method)){return env.ASSETS.fetch(new Request(new URL('/stats.html',url),req))}
     if(url.pathname==='/about'&&['GET','HEAD'].includes(req.method)){return env.ASSETS.fetch(new Request(new URL('/about.html',url),req))}
     if(url.pathname==='/feedback'&&['GET','HEAD'].includes(req.method)){return env.ASSETS.fetch(new Request(new URL('/feedback.html',url),req))}
     const asset=await env.ASSETS.fetch(req);
     if(asset.status!==404||!['GET','HEAD'].includes(req.method)||!req.headers.get('accept')?.includes('text/html')||/\.[a-z0-9]{1,8}$/i.test(url.pathname))return asset;
     const route=url.pathname.replace(/\/+$/,'')||'/';
     const views={'/leaderboard':'social','/social':'social','/markets':'markets','/trade':'markets','/passport':'passport','/duels':'duels','/challenges':'duels','/proof':'proof','/receipts':'proof','/risk':'risk','/learn':'learn'};
     if(views[route]){
       const target=new URL('/terminal',url);
       target.search=url.search;
       target.searchParams.set('open',views[route]);
       return Response.redirect(target.href,302);
     }
     const terminal=new URL(route==='/terminal'?'/terminal.html':'/terminal.html',url);
     terminal.search=url.search;
     return env.ASSETS.fetch(new Request(terminal,req));
   }
   if(!['GET','POST'].includes(req.method))return new Response(null,{status:405});
   globalThis.SL_ENV=env;
   try{
     const {default:api}=await import('./api-bundle.mjs');
     const response=await api(req);
     if(response instanceof Response)return response;
     return Response.json({error:'API returned an invalid response'}, {status:500});
   }catch(error){
     console.error('Ink Liquid API failed',error);
     return Response.json({error:'Account services are temporarily unavailable.'},{status:503,headers:{'cache-control':'no-store'}});
   }
 },
 async scheduled(controller,env,ctx){
   globalThis.SL_ENV=env;
   const {runAnchor}=await import('./api-bundle.mjs');
   ctx.waitUntil(runAnchor());
 }
};
