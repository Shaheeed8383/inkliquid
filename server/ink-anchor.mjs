// Talks to the ReceiptAnchor contract on Ink.
import { createPublicClient, createWalletClient, defineChain, http, BaseError, TransactionReceiptNotFoundError } from 'viem';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { abi, bytecode } from './lib/anchor-ink.mjs';

export const addressOf = key => privateKeyToAccount(key).address;
export const newWallet = () => { const key = generatePrivateKey(); return { key, address: addressOf(key) }; };
export function inkClient(cfg) {
  const chain = defineChain({ id: cfg.chainId, name: cfg.network, nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 }, rpcUrls: { default: { http: [cfg.rpc] } } });
  const transport = http(cfg.rpc, { timeout: 8000, retryCount: 2 }), account = privateKeyToAccount(cfg.key);
  const pub = createPublicClient({ chain, transport }), wallet = createWalletClient({ chain, transport, account });
  return {
    address: account.address,
    // Refuse to send anything if the RPC belongs to another network, such as mainnet instead of the test network.
    async check() { const id = await pub.getChainId(); if (id !== cfg.chainId) throw new Error(`Ink RPC is on chain ${id}, expected ${cfg.chainId}`); },
    balance: () => pub.getBalance({ address: account.address }),
    async owner(address) {
      if (!(await pub.getCode({ address }))) return null;
      return pub.readContract({ address, abi, functionName: 'owner' });
    },
    async root(address, batch) { return (await pub.readContract({ address, abi, functionName: 'getAnchor', args: [batch] }))[0]; },
    deploy: () => wallet.deployContract({ abi, bytecode }),
    anchor: (address, batch, felt, count) => wallet.writeContract({ address, abi, functionName: 'anchor', args: [batch, BigInt(felt), count] }),
    // true: confirmed · false: failed · null: still waiting
    async result(hash, ms) {
      try { const r = await pub.waitForTransactionReceipt({ hash, timeout: Math.max(500, ms), pollingInterval: 1000 }); return { ok: r.status === 'success', contract: r.contractAddress }; }
      catch { return { ok: null }; }
    },
    async known(hash) { try { await pub.getTransactionReceipt({ hash }); return true; } catch (e) { if (e instanceof TransactionReceiptNotFoundError) { try { await pub.getTransaction({ hash }); return true; } catch (x) { if (x?.name === 'TransactionNotFoundError') return false; throw x; } } throw e; } }
  };
}
// Never let an RPC error print request details into logs.
export const inkError = e => e instanceof BaseError ? e.shortMessage : String(e?.message || e);
