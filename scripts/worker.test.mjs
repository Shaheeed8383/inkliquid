import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../cloudflare/worker.mjs';

const assets={async fetch(req){
  const path=new URL(req.url).pathname;
  /* like Cloudflare: name.html answers with a redirect to /name */if(/\.html$/.test(path))return new Response(null,{status:307,headers:{location:path.replace(/(index)?\.html$/,'')||'/'}});
  if(['/','/terminal','/admin-metrics','/stats','/about','/feedback'].includes(path))return new Response(`page:${path}`,{headers:{'content-type':'text/html; charset=utf-8'}});
  if(path==='/receipt')return new Response('<title>Receipt __RECEIPT_ID__</title><meta property="og:url" content="__RECEIPT_URL__">');
  return new Response('Not found',{status:404});
}};
const env={ASSETS:assets};
const get=(path,headers={accept:'text/html'})=>worker.fetch(new Request('https://inkliquid.test'+path,{headers,redirect:'manual'}),env);

test('root and terminal route serve their real app documents',async()=>{
  assert.equal((await get('/')).status,200);
  const terminal=await get('/terminal');
  assert.equal(terminal.status,200);
  assert.match(await terminal.text(),/page:\/terminal/);
});

test('direct client routes redirect to the matching terminal view',async()=>{
  for(const [path,view] of [['/leaderboard','social'],['/markets','markets'],['/passport','passport'],['/duels','duels'],['/proof','proof'],['/risk','risk'],['/learn','learn']]){
    const response=await get(path+'?from=bookmark');
    assert.equal(response.status,302,path);
    const target=new URL(response.headers.get('location'));
    assert.equal(target.pathname,'/terminal');
    assert.equal(target.searchParams.get('open'),view);
    assert.equal(target.searchParams.get('from'),'bookmark');
  }
});
test('public receipt links provide a dynamic social preview and receipt page',async()=>{
  const response=await get('/receipt/abcdef123456');
  assert.equal(response.status,200);
  const html=await response.text();
  assert.match(html,/Receipt abcdef123456/);
  assert.match(html,/https:\/\/inkliquid\.test\/receipt\/abcdef123456/);
});
test('admin metrics page is served directly without exposing metrics data',async()=>{
  const response=await get('/admin/metrics');
  assert.equal(response.status,200);
  assert.match(await response.text(),/page:\/admin-metrics/);
});
test('public stats page is served as a read-only standalone page',async()=>{
  const response=await get('/stats');
  assert.equal(response.status,200);
  assert.match(await response.text(),/page:\/stats/);
});
test('about page is served directly with the project information shell',async()=>{
  const response=await get('/about');
  assert.equal(response.status,200);
  assert.match(await response.text(),/page:\/about/);
});

test('unknown extensionless app routes serve the terminal; missing assets stay 404',async()=>{
  const app=await get('/a-new-client-route');
  assert.equal(app.status,200);
  assert.match(await app.text(),/page:\/terminal/);
  assert.equal((await get('/assets/missing.png',{accept:'image/png'})).status,404);
});

test('API paths remain on the API handler and reject unsupported methods',async()=>{
  assert.equal((await worker.fetch(new Request('https://inkliquid.test/api/ping',{method:'PUT'}),env)).status,405);
});
