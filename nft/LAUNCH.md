# Launching the 777 masks

Do everything on the test network first, then repeat on Ink. Your wallet shows every fee before you agree. Never paste a secret key anywhere.

1. **Publish the website.** The masks page says "coming soon" until step 4.
2. **Get a wallet ready.** Use a new wallet only for this, with about $10 of ETH on Ink. For the test, use free test ETH.
3. **Open inkliquid.xyz/mask-launch.** Put the contract live, then set the price. Keep the contract address.
4. **Connect the page.** Put the address in `public/assets/masks-config.js` with the network, then publish the website again.
5. **Verify the code** on the explorer with `nft/verify-input.json` (compiler 0.8.28, standard JSON input), so buyers can read it.
6. **Early access:** ask Claude for the list, paste it on the launch page and open early access. Later, **open the mint** to everyone. Collect the money there whenever you like.
7. **End the mint.** Wait about 10 seconds, then draw the shuffle within 4 minutes. If you miss it, press Draw twice, about 10 seconds apart.
8. **Show the art.** Put the numbered files in `public/masks-art/`, publish, then press Show the art.
9. **Later:** copy the art to permanent storage (IPFS), press Move it, check it, then lock it.

Before step 6 on Ink: have someone independent read the contract, and ask an accountant how the sales are taxed.

Keep the art pack private until step 8. Anyone who has it can see which mask is which as soon as the shuffle is drawn.
