// The only file to change on launch day. Until a contract is set here, the page says "coming soon"
// and nothing on it can ask for a payment.
export const contract=null;          // the address from the launch page, in quotes
export const network='mainnet';      // 'mainnet' or 'sepolia' (test network, no real money)
export const mintDate='';            // for example '10 January, 6 pm IST'
export const priceText='';           // shown before the mint opens, for example '0.002 ETH'
export const NETS={
 mainnet:{id:57073,name:'Ink',rpc:'https://rpc-gel.inkonchain.com',explorer:'https://explorer.inkonchain.com'},
 sepolia:{id:763373,name:'Ink Sepolia',rpc:'https://rpc-gel-sepolia.inkonchain.com',explorer:'https://explorer-sepolia.inkonchain.com'}
};
