# Ink Liquid project guidance

- This is its own project on Ink. Do not add names, code or links from other projects or chains; `scripts/clean.test.mjs` checks this.
- Paper trading only. Keep pricing, results and authentication checks on the server. Keep daily resets at midnight US Eastern. Private open positions stay private until they close.
- Do not describe trading as on-chain and do not promise complete anonymity. Only hourly receipt roots go to Ink.
- Do not move to Ink mainnet or send transactions by hand without the owner's explicit yes.
- Never ask for secret keys in chat or store secrets in Git.
- No wallet login, copy trading, predictions or reset button unless the owner asks.
- Ink's logo is not used, and the pages say the project is independent. Keep it that way.
- Run `npm test` and check phone and computer sizes before publishing.
- Masks talk with lines written in advance in `src/mask-voice.js`: they tease the trade, never the person, and never push anyone to trade more. Trades reach a mask's public story only after the trader joins it, only once closed, and can always be removed.
- Weekly prizes: four prizes of $10 in ETH on Ink, picked by hand for quality, never by luck, trading results or mask ownership. The owner pays from their own wallet; nothing here sends money. Entries are in the `weekly` bucket and stay private. Winners go in `weekly-winners` as `{round,kind,name,line,link}`.
- Mask owners (`server/owners.mjs`, `/own`): the owner asked for a wallet check here. It only signs a message; never add a transaction or approval. It is off until `CONTRACT` is set. Fill the `mask-set` bucket only after the reveal, and never put unrevealed art or files in this public repo. Owner lines and names stay private until `ok` is set true in `mask-own` after reading them.
- The 777 masks are a separate, paid NFT collection the owner sells on OpenSea, on Ink. They never affect paper trading, ranks or rewards. Do not call them an investment or promise value. Never publish the token order or the full set before the reveal. The site only links to OpenSea and keeps the early access list; its only wallet button is the signature on `/own`.
