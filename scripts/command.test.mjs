import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=readFileSync('src/command.js','utf8').split('/* ---- the panel ---- */')[0];
const {parseCommand}=new Function(src+';return {parseCommand}')();
const NAMES=['BTC','ETH','SOL','HYPE','XRP','DOGE','LINK','AVAX','ZEC','kPEPE','GOLD','SP500','NVDA','TSLA','AAPL','AAVE','ARB','OP','ME','S'];
const p=t=>parseCommand(t,NAMES),order=(t,want)=>{const c=p(t);assert.equal(c.kind,'order',t+' -> '+JSON.stringify(c));for(const k in want)assert.deepEqual(c[k],want[k],`${t} [${k}] ${JSON.stringify(c)}`)};
test('Orders are read from typed and spoken phrases',()=>{
 order('long eth 20x 100',{side:1,market:'ETH',lev:20,col:100,limit:null});
 order('Long ETH, 20x, 100 dollars',{side:1,market:'ETH',lev:20,col:100});
 order('Short Bitcoin 10x with 50 dollars.',{side:-1,market:'BTC',lev:10,col:50});
 order('long ethereum twenty x one hundred dollars',{market:'ETH',lev:20,col:100});
 order('buy soul five times two hundred and fifty bucks',{side:1,market:'SOL',lev:5,col:250});
 order('go long on solana with $1,500 at 15x',{market:'SOL',lev:15,col:1500,limit:null});
 order('short doge 25 x $1.5k',{side:-1,market:'DOGE',lev:25,col:1500});
 order('long btc 10x 100 limit 44,000',{market:'BTC',lev:10,col:100,limit:44000});
 order('long bitcoin at forty four thousand ten x with a hundred dollars',{market:'BTC',lev:10,col:100,limit:44000});
 order('short eth 20x 100 take profit 1400 stop loss 1500',{market:'ETH',side:-1,lev:20,col:100,tp:{px:1400},sl:{px:1500}});
 order('long btc 10x 100 stop loss 2 percent',{market:'BTC',lev:10,col:100,sl:{pct:2},tp:null});
 order('long hype 10x 25%',{market:'HYPE',lev:10,colPct:25,col:null});
 order('long x r p leverage 20 with 40',{market:'XRP',lev:20,col:40});
 order('sell pepe 3x 20 dollars',{side:-1,market:'kPEPE',lev:3,col:20});
 order('long aave 5x 60',{market:'AAVE',lev:5,col:60});
 order('short the s&p 10x 100',{market:'SP500',side:-1,lev:10,col:100});
 order('long 20x 100',{market:null,lev:20,col:100});
 order('long eth',{market:'ETH',lev:null,col:null,colPct:null});
 order('long eth one hundred twenty x',{col:100,lev:20});
 order('long eth one hundred and twenty dollars ten x',{col:120,lev:10});
 order('short sol twenty five x fifteen hundred dollars',{lev:25,col:1500});
 order('long btc fifty x one thousand two hundred dollars',{lev:50,col:1200});
 order('long eth 2.5k 10x',{col:2500,lev:10});
 order('long avax ten x half',{market:'AVAX',lev:10,colPct:50});
});
test('Closing, exits and pages',()=>{
 assert.deepEqual(p('close my sol trade'),{kind:'close',market:'SOL',frac:1,side:0});
 assert.deepEqual(p('Close everything.'),{kind:'close',all:true,frac:1,side:0});
 assert.deepEqual(p('close half of bitcoin'),{kind:'close',market:'BTC',frac:.5,side:0});
 assert.deepEqual(p('close 25% of my eth long'),{kind:'close',market:'ETH',frac:.25,side:1});
 assert.deepEqual(p('stop loss at 44,000'),{kind:'exits',market:null,tp:null,sl:{px:44000}});
 assert.deepEqual(p('eth take profit 1600'),{kind:'exits',market:'ETH',tp:{px:1600},sl:null});
 assert.deepEqual(p('show me gold'),{kind:'show',market:'GOLD'});
 assert.deepEqual(p('open the leaderboard'),{kind:'page',page:'leaderboard'});
});
test('Unclear phrases never become an order',()=>{
 for(const t of ['','hello there','what is the weather','twenty dollars','100','long eth 20x 100 300','long btc limit','close 500 percent of btc'])assert.notEqual(p(t).kind,'order',t);
 assert.equal(p('show me the money').kind,'unknown');
});

test('Mask ranks reward steady days and never count more than five trades a day',()=>{
 const rules=readFileSync('src/mask-rank.js','utf8').split('/* ---- end of rules ---- */')[0];
 const rankOf=new Function(rules+';return rankOf')();
 assert.deepEqual(rankOf(null),{points:0,level:0,name:'Shade',next:[10,'Silver']});
 assert.equal(rankOf({trades:400,realized:-5,days:[]}).points,5);
 assert.equal(rankOf({trades:1,realized:9,days:[]}).points,6);
 assert.equal(rankOf({trades:0,realized:50,days:[{trades:9,pnl:1},{trades:2,pnl:-1},{trades:0,pnl:4}]}).points,12);
 const best=rankOf({trades:5,realized:1,days:Array.from({length:60},()=>({trades:8,pnl:1}))});assert.equal(best.name,'Crowned');assert.equal(best.next,null);
});
test('Pulled levels stay where they can work',()=>{
 const src=readFileSync('src/chart-lines.js','utf8'),at=src.indexOf('function pullClamp'),clamp=new Function(src.slice(at,src.indexOf('\nfunction pullSync'))+';return pullClamp')();
 const long={mark:100,liq:95,s:1},short={mark:100,liq:105,s:-1};
 assert.ok(clamp({...long,kind:'tp'},80)>100);assert.equal(clamp({...long,kind:'tp'},120),120);
 assert.ok(clamp({...long,kind:'sl'},10)>95);assert.ok(clamp({...long,kind:'sl'},130)<100);
 assert.ok(clamp({...short,kind:'tp'},130)<100);assert.ok(clamp({...short,kind:'sl'},200)<105);assert.ok(clamp({...short,kind:'sl'},50)>100);
});
test('Other traders never see a rank, so it cannot link daily codenames',()=>{
 const app=readFileSync('src/terminal.js','utf8');
 assert.match(app,/maskSvg\(r\.name,26,me&&me\.key===r\.key\?myRank\(\)\.level:0\)/);
 assert.doesNotMatch(readFileSync('src/mask-rank.js','utf8'),/fetch\(|api\(|srv\(/);
});

test('A named market that has not loaded is never swapped for another one',()=>{
 for(const t of ['long gold 5x with $200','short tesla 10x 50','close my nvidia trade']){const c=parseCommand(t,['BTC','ETH','SOL']);assert.equal(c.kind,'unclear',t);assert.ok(c.missing,t)}
 assert.equal(parseCommand('long 20x 100',['BTC']).kind,'order');
});
