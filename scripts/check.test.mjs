import {createHash} from 'node:crypto';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {getStore} from './memory.mjs';
function readApp(){
 const html=readFileSync('public/terminal.html','utf8');
 const src=html.match(/src="\/assets\/(terminal-[a-f0-9]+\.js)"/)?.[1];
 return html+(src?readFileSync('src/terminal.js','utf8'):'')
}
test('Application and bundled assets are present',()=>{
 const app=readApp();
 for(const name of ['slInstall','clipBtn','sma50','mLogin','dataFav','traderSheet'])assert.ok(app.includes(name));
 for(const asset of ['sw.js',...JSON.parse(readFileSync('public/manifest.webmanifest')).icons.map(i=>i.src.slice(1))])assert.ok(existsSync('public/'+asset));
});
test('Local preview respects conditional writes',async()=>{
 const st=getStore('test');
 await st.setJSON('a',1);
 assert.equal((await st.setJSON('a',2,{onlyIfNew:true})).modified,false);
 assert.equal(await st.get('a'),1);
});
test('Chart library is local and ships with its license',()=>{
 const app=readApp();
 assert.ok(app.includes("/vendor/charts-4.1.3.js"));
 for(const file of ['charts-4.1.3.js','charts-LICENSE.txt','charts-NOTICE.txt'])assert.ok(existsSync('public/vendor/'+file));
});
test('Separate handles share the same named preview store',async()=>{
 const st=getStore({name:'preview'});
 await st.setJSON('user',{id:42});
 assert.equal((await getStore({name:'preview'}).get('user')).id,42);
});
test('PnL shares follow the current deployment',()=>{
 const html=readApp();
 assert.ok(html.includes('SITE=location.host'));
 assert.ok(html.includes("location.origin+'/receipt/'+id"));
 assert.ok(html.includes('encodeURIComponent(d.proof?proofUrl(d.proof):location.origin)'));
});

test('Liquid is fixed and motion controls stay accessible',()=>{
 const app=readApp()
 assert.match(app,/<html[^>]+data-skin="Liquid"/)
 assert.doesNotMatch(app,/id="skins"|class="skinBtn"|sl_theme/)
 assert.match(app,/id="still"> Reduce motion/)
 assert.match(app,/prefers-reduced-motion: reduce/)
})

test('Homepage is a small independent shell and terminal opens directly',()=>{
 const home=readFileSync('public/index.html','utf8')
 const app=readApp()
 assert.ok(Buffer.byteLength(home)<40000)
 assert.doesNotMatch(home,/<script[^>]+src=|terminal-[a-f0-9]+\.js/)
 assert.match(home,/href="\/terminal"/)
 for(const action of ['markets','duels','proof','login']) assert.ok(home.includes('/terminal?open='+action))
 assert.match(app,/<div id="hero" hidden>/)
 assert.ok(app.includes('marketReady=loadAll();hideHero(false);'))
})

test('Landing and terminal share the graphite and chrome system',()=>{
 const app=readApp()
 const manifest=JSON.parse(readFileSync('public/manifest.webmanifest','utf8'))
 assert.match(app,/<style id="theme-unity">/)
 assert.match(app,/body #tr \.go:not\(\.s\)/)
 assert.match(app,/--lpFoil:linear-gradient\(116deg/)
 assert.match(app,/--lpGlow:linear-gradient\(105deg/)
 assert.match(app,/radial-gradient\(ellipse 70% 54% at 92% -8%/)
 assert.equal(manifest.theme_color,'#080b21')
 assert.equal(manifest.background_color,'#080b21')
})

test('Homepage Shadow mask is local, touch interactive and motion accessible',()=>{
 const app=readApp()
 assert.match(app,/function drawFace\(R\)/);assert.doesNotMatch(app,/maskMode|shadow-mask\.webp|switchMask/)
 assert.match(app,/id="shadowMask"[^>]+aria-label="Illuminate the Redacted mask"/)
 assert.match(app,/pointermove/)
 assert.match(app,/\.shadowMask\.is-awake/)
 assert.match(app,/@media\(max-width:760px\)\{\.shadowStage/)
 assert.match(app,/@media\(prefers-reduced-motion:reduce\)\{\.shadowMask/)
 assert.doesNotMatch(app,/TOUCH TO TILT/)
 assert.doesNotMatch(app,/id="lp-profit"|id="lp-edit"|id="lp-seal"/)
})

test('Mobile trade controls are thumb sized with a persistent order action',()=>{
 const app=readApp()
 assert.match(app,/body\[data-v=trade\] #tr \.go\{position:fixed/)
 assert.match(app,/body\[data-v=trade\] #tr \.side button[^}]*min-height:48px/)
 assert.match(app,/body\[data-v=trade\] #tr \.sum\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/)
 assert.match(app,/env\(safe-area-inset-bottom\)/)
})

test('Homepage v3 presents the desk, a demo trade and the testnet receipt',()=>{
 const home=readFileSync('public/index.html','utf8')
 assert.doesNotMatch(home,/Proof Observatory|id="mBtc"/)
 assert.match(home,/\/assets\/home-v3\.css/)
 assert.match(home,/\/terminal\?open=markets&amp;symbol=ETH-USD/)
 assert.match(home,/Ink Sepolia/)
 assert.match(home,/No real money/)
 assert.match(readApp(),/query\.get\('symbol'\)|get\(['"]symbol['"]\)/)
})

test('Homepage demo uses the terminal maths, stays on the page and never contacts our server',async()=>{
 const src=readFileSync('public/assets/home-demo.js','utf8'),{liqOf,pnlOf,isLiq}=await import('../public/assets/home-demo.js')
 assert.equal(liqOf(1000,20,1),950);assert.equal(liqOf(1000,20,-1),1050)
 const p={col:1000,lev:20,side:1,entry:1000,liq:950}
 assert.ok(Math.abs(pnlOf(p,1010)-200)<1e-9);assert.equal(pnlOf(p,900),-1000);assert.equal(pnlOf(p,9000),25000)
 assert.equal(isLiq(p,950),true);assert.equal(isLiq(p,951),false)
 assert.deepEqual([...src.matchAll(/(?:fetch|WebSocket)\('([^']+)'/g)].map(x=>new URL(x[1]).host),['api.hyperliquid.xyz','api.hyperliquid.xyz'])
 assert.doesNotMatch(src,/localStorage|sessionStorage|\/api\//)
 assert.match(readFileSync('public/index.html','utf8'),/id="demo"/)
})

test('Homepage glass uses honest maths and the trader count stays off the page',async()=>{
 const {lossAt,bigHours}=await import('../public/assets/home-break.js'),home=readFileSync('public/index.html','utf8')
 assert.equal(lossAt(100,1),1000);assert.equal(lossAt(20,1),200);assert.equal(lossAt(5,1),50);assert.equal(lossAt(100,3),1000)
 assert.equal(bigHours([{h:'101',l:'100'},{h:'100.5',l:'100'},{h:'5',l:'0'}],1),1)
 assert.match(home,/Example move, not a live trade/);assert.doesNotMatch(home,/totalTraders|Total traders/)
})

test('Sound is off until the visitor turns it on, on both pages',async()=>{
 const src=readFileSync('public/assets/sound.js','utf8'),home=readFileSync('public/index.html','utf8')
 assert.match(src,/live = localStorage\.getItem\(KEY\) === '1'/);assert.match(src,/if \(!live \|\| document\.hidden/)
 assert.doesNotMatch(src,/fetch\(|getUserMedia|\.mp3|\.ogg/)
 assert.match(home,/id="soundBtn"/);assert.match(readFileSync('public/terminal.html','utf8'),/id="soundBtn"/)
 assert.doesNotMatch(readFileSync('src/terminal.js','utf8'),/store\.snd/)
})

test('The step into the terminal only moves, scales and fades, and opens the page when it ends',()=>{
 const src=readFileSync('public/assets/home-fx.js','utf8'),part=src.slice(src.indexOf('function enter(href)'),src.indexOf('function enterLinks'))
 assert.match(part,/\.finished;\s*\}\)\.then\(\(\) => \{ if \(entering === box\) location\.assign\(href\) \}\)/)
 assert.doesNotMatch(part,/requestAnimationFrame/)
 assert.doesNotMatch(readFileSync('public/assets/pro-desk.css','utf8'),/--iris/)
})

test('The home page name stays on the page and makes the same mask as the terminal',async()=>{
 const src=readFileSync('public/assets/home-shadow.js','utf8'),fx=readFileSync('src/fx.js','utf8')
 assert.doesNotMatch(src,/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|sessionStorage|\/api\//)
 assert.doesNotMatch(readFileSync('public/index.html','utf8').match(/<form class="who"[\s\S]*?<\/form>/)[0],/\sname=/)
 const {maskSvg}=await import('../public/assets/mask.js'),own=new Function(fx.slice(fx.indexOf('// Personal masks.'),fx.indexOf('const fxStill='))+';return maskSvg')()
 for(const n of ['Nova','Lunar Echo','<b>'])assert.equal(maskSvg(n,40).replace(/mk\d+/g,''),own(n,40).replace(/mk\d+/g,''))
 assert.doesNotMatch(maskSvg('<script>x',40),/script/);assert.match(src,/Demo trade, practice money/)
})

test('Public pages have no placeholders and the stats list matches the count',()=>{
 for(const f of ['about','stats','receipt','index']){const s=readFileSync(`public/${f}.html`,'utf8');assert.doesNotMatch(s,/YOUR_|\[YOUR|\[ADD|replace YOUR/)}
 assert.match(readFileSync('public/stats.html','utf8'),/s\.latestAnchors/)
 for(const f of ['server/api.mjs','cloudflare/api-bundle.mjs'])assert.match(readFileSync(f,'utf8'),/latestAnchors: ?\w+\.sort/)
})

test('Phones: taps reach Exit, swipes scroll, and the order sheet can always be closed',()=>{
 const app=readFileSync('src/terminal.js','utf8'),css=readFileSync('public/assets/pro-desk.css','utf8')
 assert.match(app,/handleScroll:\{vertTouchDrag:false\}/);assert.match(app,/Back to chart/)
 assert.doesNotMatch(app,/dy<0&&!document\.body\.classList\.contains\('fullOrder'\)/)
 assert.match(css,/#pullLines,#priceGlow[^{]*\{pointer-events:none!important\}/);assert.match(css,/--sheet-top/)
 assert.match(readFileSync('src/chart-lines.js','utf8'),/e\.pointerType==='touch'&&!e\.held/)
})

test('The home page sentence box reads trades like the terminal and never places one',async()=>{
 const src=readFileSync('public/assets/home-more.js','utf8'),{readTrade}=await import('../public/assets/home-more.js')
 const r=readTrade('long eth 20x with $100');assert.equal(r.ok,true);assert.equal(r.side,1);assert.deepEqual(r.rows.find(x=>x[0]==='Position size'),['Position size','$2,000']);assert.match(r.risk,/5% move/)
 assert.equal(readTrade('short bitcoin 10x with 50 dollars').side,-1);assert.equal(readTrade('hello').ok,false);assert.equal(readTrade('long btc 5000x with 10 dollars').ok,false)
 assert.ok(readTrade('buy gold 5x, stop loss 2 percent').rows.some(x=>x[0]==='Stop loss'))
 assert.deepEqual([...src.matchAll(/fetch\('([^']+)'/g)].map(x=>x[1]),['/api/leaderboard','/assets/film.mp4'])
 assert.match(readFileSync('src/terminal.js','utf8'),/const said=query\.get\('say'\)/)
})

test('Public pages load their fonts from this site',()=>{for(const f of ['index','about','stats','feedback','receipt'])assert.doesNotMatch(readFileSync(`public/${f}.html`,'utf8'),/googleapis|gstatic/)})
