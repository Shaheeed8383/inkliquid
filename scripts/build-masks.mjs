// Compiles nft/InkLiquidMasks.sol for the launch page.
// Needs once, in any folder: npm i solc@0.8.28 @openzeppelin/contracts@5. Set SOLC_FROM to a file in it.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const need = createRequire(process.env.SOLC_FROM || import.meta.url), solc = need('solc');
const input = { language: 'Solidity', sources: { 'InkLiquidMasks.sol': { content: readFileSync('nft/InkLiquidMasks.sol', 'utf8') } }, settings: { evmVersion: 'cancun', optimizer: { enabled: true, runs: 200 }, outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object', 'evm.methodIdentifiers'] } } } };
const out = JSON.parse(solc.compile(JSON.stringify(input), { import: f => { const contents = readFileSync(need.resolve(f), 'utf8'); input.sources[f] = { content: contents }; return { contents }; } }));
const bad = (out.errors || []).filter(e => e.severity === 'error' || !e.sourceLocation?.file.startsWith('@'));
if (bad.length) throw new Error(bad.map(e => e.formattedMessage).join('\n'));
const c = out.contracts['InkLiquidMasks.sol'].InkLiquidMasks;
const id = c.evm.methodIdentifiers, fn = Object.fromEntries(Object.entries(id).filter(([k]) => /^(mint|price|totalSupply|mintOpen|mintEnded|maxPerWallet|minted|gifted|drawn|revealed|frozen|revealBlock|provenance|owner|setPrice|setMaxPerWallet|setMintOpen|early|earlyOpen|setEarly|setEarlyOpen|gift|endMint|draw|reveal|setBase|freeze|withdraw|setContractURI)\(/.test(k)).map(([k, v]) => [k.split('(')[0], '0x' + v]));
const { keccak256, toHex } = await import('viem');
const SAY = { NotOpen: 'The mint is closed right now.', NotOnList: 'Only early access wallets can buy right now, and this one isn’t on the list.', SoldOut: 'Not enough masks left for that.', WrongPayment: 'The price just changed. Reload the page and try again.', NoPrice: 'Set the price first.', TooMany: 'That’s over the limit.', WrongStep: 'It’s not time for that step yet, or it’s already done.', IsFrozen: 'The art is locked and can’t change.', SendFailed: 'The payment out failed.', 'OwnableUnauthorizedAccount(address)': 'Only the owner’s wallet can do that.' };
const errors = Object.fromEntries(Object.entries(SAY).map(([k, v]) => [keccak256(toHex(k.includes('(') ? k : k + '()')).slice(0, 10), v]));
writeFileSync('public/assets/masks-calls.js', `// Made from nft/InkLiquidMasks.sol by scripts/build-masks.mjs. Change it there.\nexport const fn=${JSON.stringify(fn)};\nexport const errors=${JSON.stringify(errors)};\n`);
writeFileSync('public/assets/masks-contract.js', `// Made from nft/InkLiquidMasks.sol by scripts/build-masks.mjs. Change it there.\nexport const bytecode='0x${c.evm.bytecode.object}';\n`);
writeFileSync('nft/abi.json', JSON.stringify(c.abi));
writeFileSync('nft/verify-input.json', JSON.stringify(input)); // what a block explorer needs to verify the code
console.log('Built mask contract', c.evm.bytecode.object.length / 2, 'bytes', solc.version());
