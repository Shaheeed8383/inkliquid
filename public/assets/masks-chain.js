// Small helpers for reading and calling the mask contract. No library, no keys.
import {fn,errors} from './masks-calls.js?v=a68a9a631e';
export const word=v=>BigInt(v).toString(16).padStart(64,'0');
export const text=s=>{const b=[...new TextEncoder().encode(s)].map(x=>x.toString(16).padStart(2,'0')).join('');return word(b.length/2)+b.padEnd(Math.ceil(b.length/64)*64,'0')};
// Each argument is a 64-digit word, or {tail} for text and lists.
export const args=list=>{let head='',tail='';const size=list.length*32;for(const a of list){if(typeof a==='string')head+=a;else{head+=word(size+tail.length/2);tail+=a.tail}}return head+tail};
export const call=(name,...list)=>fn[name]+args(list);
let n=0;
export async function rpc(url,method,params){
 const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:++n,method,params})}),j=await r.json();
 if(j.error)throw Object.assign(Error(j.error.message),{data:j.error.data});return j.result;
}
export const read=async(url,to,name,...list)=>rpc(url,'eth_call',[{to,data:call(name,...list)},'latest']);
export function eth(wei,digits=6){const s=BigInt(wei).toString().padStart(19,'0'),i=s.slice(0,-18),d=s.slice(-18).replace(/0+$/,'');return d?i+'.'+(digits&&d.length>digits&&i==='0'&&/^0*$/.test(d.slice(0,digits))?d:d.slice(0,digits)).replace(/0+$/,''):i}
export function wei(v){const m=String(v).trim().match(/^(\d{0,9})(?:\.(\d{0,18}))?$/);if(!m||!(m[1]||m[2]))return null;return BigInt((m[1]||'0')+(m[2]||'').padEnd(18,'0'))}
export async function connect(net){
 const w=window.ethereum;if(!w)throw Error('No wallet found');
 const [from]=await w.request({method:'eth_requestAccounts'}),chainId='0x'+net.id.toString(16);
 if((await w.request({method:'eth_chainId'})).toLowerCase()!==chainId){
  try{await w.request({method:'wallet_switchEthereumChain',params:[{chainId}]})}
  catch(e){if(e.code===4001)throw e;await w.request({method:'wallet_addEthereumChain',params:[{chainId,chainName:net.name,rpcUrls:[net.rpc],blockExplorerUrls:[net.explorer],nativeCurrency:{name:'Ether',symbol:'ETH',decimals:18}}]})}
  if((await w.request({method:'eth_chainId'})).toLowerCase()!==chainId)throw Error('Switch your wallet to '+net.name+' first');
 }
 return from;
}
export async function send(net,tx){
 const hash=await window.ethereum.request({method:'eth_sendTransaction',params:[tx]});
 return {hash,done:(async()=>{for(let i=0;i<90;i++){await new Promise(r=>setTimeout(r,2000));const r=await rpc(net.rpc,'eth_getTransactionReceipt',[hash]).catch(()=>null);if(r){if(r.status!=='0x1')throw Error('The transaction failed. Nothing changed except the network fee.');return r}}throw Error('Still waiting. Check the transaction in the explorer.')})()};
}
// Wallets wrap a contract's own error in different ways, so look for its code anywhere in the reply.
export function why(e){
 if(e?.code===4001)return 'You cancelled it in your wallet.';
 let all='';try{all=JSON.stringify([e?.message,e?.data,e?.error,e?.cause])}catch{all=String(e?.message)}
 for(const k in errors)if(all.includes(k))return errors[k];
 return /insufficient funds|doesn't have enough funds/i.test(all)?'Not enough ETH on this network.':String(e?.message||'Something went wrong').slice(0,180);
}
