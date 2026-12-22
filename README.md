# Ink Liquid

Private paper trading on 370+ live markets. No real money, no deposits. Every trade is sealed when it opens, and once an hour one code for all new receipts is recorded on Ink's test network.

Site: https://inkliquid.pages.dev

## How it works

- `public/` is the site: home, terminal, about, stats and receipt pages.
- `src/` is the terminal's code. `npm run build:terminal` joins it into `public/assets`.
- `server/` is the API: accounts, trades, prices, receipts and the hourly Ink job. `npm run build:server` bundles it.
- `contracts/ReceiptAnchor.sol` stores one root per hour. A recorded hour can never be changed.
- `cloudflare/` holds the Worker, the database layer and the small Pages file that serves `inkliquid.pages.dev`.

Prices come from Hyperliquid's public feed. Trades are simulated on the server and never go on-chain.

## Work on it

Node 24 or newer: `npm ci`, then `npm run dev` for http://localhost:5311 and `npm test` for all tests. Local records disappear on restart and nothing is sent to Ink.

## The Ink wallet

On the test network the site makes its own wallet and keeps it in its database. It holds only test ETH, which has no value. Never send real money to it. For Ink mainnet, set `INK_NETWORK=mainnet`, `INK_ANCHOR_CONTRACT` and the secret `INK_PRIVATE_KEY`; the site refuses to make its own wallet there.

Independent project, not affiliated with Ink or Kraken. Paper trading only. Not financial advice.
