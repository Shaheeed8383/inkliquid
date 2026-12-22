const NETS={
  sepolia:{network:'ink-sepolia',chainId:763373,rpc:'https://rpc-gel-sepolia.inkonchain.com',explorer:'https://explorer-sepolia.inkonchain.com'},
  mainnet:{network:'ink-mainnet',chainId:57073,rpc:'https://rpc-gel.inkonchain.com',explorer:'https://explorer.inkonchain.com'}
};
export const INK_NETS=Object.fromEntries(Object.values(NETS).map(n=>[n.network,n]));

export function inkConfig(env=process.env){
  // Anything other than "mainnet" stays on the test network, where nothing costs real money.
  const net=NETS[String(env.INK_NETWORK||'').trim().toLowerCase()==='mainnet'?'mainnet':'sepolia'];
  const raw=String(env.INK_PRIVATE_KEY||'').trim(),key=/^(0x)?[0-9a-f]{64}$/i.test(raw)?(raw.startsWith('0x')?raw:'0x'+raw):'';
  return {...net,rpc:env.INK_RPC||net.rpc,publicRpc:env.INK_PUBLIC_RPC||net.rpc,key,contract:/^0x[0-9a-f]{40}$/i.test(env.INK_ANCHOR_CONTRACT||'')?env.INK_ANCHOR_CONTRACT:''};
}
