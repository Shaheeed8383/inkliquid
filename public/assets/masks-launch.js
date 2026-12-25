// The owner's launch page. Every action goes through the owner's own wallet.
import {bytecode} from './masks-contract.js?v=1040a8bc23';
import {NETS} from './masks-config.js?v=29fd5d9080';
import {PROVENANCE} from './masks-provenance.js?v=7daca1e1c0';
import {read,call,word,text,args,eth,wei,rpc,connect,send,why} from './masks-chain.js?v=d9c246e9ff';
const $=i=>document.getElementById(i),log=(m,link)=>{const l=$('log');l.textContent=m+' ';if(link){const a=document.createElement('a');a.href=link;a.target='_blank';a.rel='noopener';a.textContent='See it';l.append(a)}};
const net=()=>NETS[$('net').value],isAddr=v=>/^0x[0-9a-fA-F]{40}$/.test(v),at=()=>{const v=$('addr').value.trim();if(!isAddr(v))throw Error('Put the contract live first, or paste its address.');return v};
const SITE='https://inkliquid.xyz/masks-art/';
const remember=()=>{try{localStorage.setItem('mask-launch-'+$('net').value,$('addr').value.trim())}catch{}};
const recall=()=>{try{$('addr').value=localStorage.getItem('mask-launch-'+$('net').value)||''}catch{}$('info').textContent='';if($('addr').value)info().catch(e=>log(why(e)))};
async function info(){
 const n=net(),c=at(),code=await rpc(n.rpc,'eth_getCode',[c,'latest']);if(code==='0x')throw Error('There is no contract at that address on '+n.name+'.');
 const k=['price','totalSupply','gifted','earlyOpen','mintOpen','mintEnded','drawn','revealed','frozen'],v=Object.fromEntries(await Promise.all(k.map(async x=>[x,BigInt(await read(n.rpc,c,x))]))),money=BigInt(await rpc(n.rpc,'eth_getBalance',[c,'latest'])),yes=b=>b?'Yes':'No';
 const rows=[['Price',v.price?eth(v.price)+' ETH':'Not set'],['Masks made',`${v.totalSupply} of 777, ${v.gifted} gifts`],['Mint',v.mintEnded?'Ended for good':v.mintOpen?'Open to everyone':v.earlyOpen?'Early access only':'Closed'],['Money to collect',eth(money)+' ETH'],['Shuffle drawn',yes(v.drawn)],['Art shown',yes(v.revealed)],['Art locked',yes(v.frozen)]];
 $('info').replaceChildren(...rows.flatMap(([a,b])=>{const t=document.createElement('dt'),d=document.createElement('dd');t.textContent=a;d.textContent=b;return[t,d]}));remember();
}
let busy=false;
async function run(job){if(busy)return;busy=true;document.querySelectorAll('button').forEach(b=>b.disabled=true);try{await job()}catch(e){log(why(e))}finally{busy=false;document.querySelectorAll('button').forEach(b=>b.disabled=false)}}
const act=async(data)=>{const n=net(),to=at();log('Check your wallet…');const from=await connect(n),tx=await send(n,{from,to,data});log('Sent. Waiting…',n.explorer+'/tx/'+tx.hash);await tx.done;log('Done.',n.explorer+'/tx/'+tx.hash);await info()};
$('net').onchange=recall;$('load').onclick=()=>run(async()=>{await info();log('Loaded.')});
$('deploy').onclick=()=>run(async()=>{
 const n=net();if(n.id===57073&&!confirm('This puts the contract on the real Ink network and costs real ETH. Continue?'))return;
 log('Check your wallet…');const from=await connect(n),data=bytecode+args([PROVENANCE.slice(2),{tail:text(SITE+'hidden.json')},{tail:text(SITE+'collection.json')}]);
 const [gas,price,have]=await Promise.all([rpc(n.rpc,'eth_estimateGas',[{from,data}]),rpc(n.rpc,'eth_gasPrice',[]),rpc(n.rpc,'eth_getBalance',[from,'latest'])]);
 log(`About ${eth(BigInt(gas)*BigInt(price),9)} ETH, plus a small Ethereum data fee. You have ${eth(have)} ETH. Check your wallet…`);
 const tx=await send(n,{from,data});log('Sent. Waiting…',n.explorer+'/tx/'+tx.hash);const r=await tx.done;$('addr').value=r.contractAddress;remember();await info();log('Live at '+r.contractAddress+'.',n.explorer+'/address/'+r.contractAddress);
});
const base=()=>{const b=$('base').value.trim();if(!/^(https|ipfs):\/\/.+\/$/.test(b))throw Error('The address must start with https:// or ipfs:// and end with a slash.');return {tail:text(b)}};
const jobs={
 setPrice(){const p=wei($('price').value);if(!p)throw Error('Enter a price in ETH, for example 0.002');if(!confirm(`One mask will cost ${eth(p)} ETH. Right?`))return;return act(call('setPrice',word(p)))},
 open:()=>act(call('setMintOpen',word(1))),pause:()=>act(call('setMintOpen',word(0))),withdraw:()=>act(call('withdraw')),
 addEarly(){const l=[...new Set($('list').value.split(/[\s,]+/).filter(Boolean).map(a=>a.toLowerCase()))];if(!l.length||!l.every(isAddr))throw Error('Check the wallet addresses, one per line.');if(l.length>200)throw Error('Add up to 200 at a time.');return act(call('setEarly',{tail:word(l.length)+l.map(a=>word(a)).join('')},word(1)))},
 openEarly:()=>act(call('setEarlyOpen',word(1))),closeEarly:()=>act(call('setEarlyOpen',word(0))),
 gift(){const l=$('to').value.split(/[\s,]+/).filter(Boolean);if(!l.length||!l.every(isAddr))throw Error('Check the wallet addresses, one per line.');if(!confirm(`Send ${l.length} mask${l.length>1?'s':''}?`))return;return act(call('gift',{tail:word(l.length)+l.map(a=>word(a)).join('')}))},
 endMint(){if(confirm('End the mint forever? No more masks can ever be made.'))return act(call('endMint'))},draw:()=>act(call('draw')),
 reveal:()=>act(call('reveal',base())),setBase:()=>act(call('setBase',base())),
 freeze(){if(confirm('Lock the art address forever?'))return act(call('freeze'))},
};
for(const b of document.querySelectorAll('[data-go]'))b.onclick=()=>run(async()=>jobs[b.dataset.go]());
recall();
