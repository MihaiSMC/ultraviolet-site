# Ultraviolet site

The landing page for Ultraviolet, the Ink-native store of value, a preview of the app (Mine, Overview,
Stake, Reserve and Trade) and the docs. In the app the protocol is simulated and the wallet connection is real.
Static files only: there is no build step and nothing to install.

## Files

```
public/
  index.html            the landing page
  css/site.css          its styles, and the not-found page's; the sizes hang off a few variables at the top
  js/well.js            the moving picture in the hero, drawn on a canvas

  app/index.html        the app (a preview, see below): Mine
  app/overview/, app/stake/, app/reserve/, app/trade/
                        the other four screens, each an index.html that loads the same app
  docs/index.html       the docs: eleven short pages, drawn by the same app
  404.html              the page Render serves for an address that is not there
  css/app.css           fonts, hover and press states, animations, and the phone layouts' sizes
  js/app.js             the five screens: their markup, the simulation behind them, the wallet connection
  js/vendor/            Preact, the small library app.js draws with, and its licence

  assets/               our logo, the social card, the Ink, X and ETH marks
  fonts/                Newsreader and Hanken Grotesk, with their licences
  favicon.svg, favicon-32.png, apple-touch-icon.png, robots.txt
```

## Run it locally

```
python3 -m http.server 8000 -d public
```

Then open http://localhost:8000 (the app is at http://localhost:8000/app/, the docs at
http://localhost:8000/docs/). The pages use paths from the site root, so open them through a server,
not as files. This little server has its own plain page for a missing address; Render shows `404.html`.

## Deploy

It runs on Render as a static site: publish directory `public`, nothing to build.
Live at https://ultraviolet-site.onrender.com, the app at https://ultraviolet-site.onrender.com/app/,
the docs at https://ultraviolet-site.onrender.com/docs/.
The app's other screens and the docs are real folders, so their addresses work without any rewrite
rule. For any other address Render serves `public/404.html`.

Render reads this repository as a public one, without its GitHub app, so a push does not deploy
by itself: start a deploy from the service's page in Render (Manual Deploy). To have every push
to `main` deploy, give the Render GitHub app access to this repository and turn Auto-Deploy on.

## The app: a simulated protocol, a real wallet connection

`/app/` is the five designed screens, working. The contracts are not on Ink yet, so:

- **The protocol is simulated.** The rounds, the other miners, the price and the trades, the
  protocol's buys and every figure on the screens happen in the page only. Each screen says so:
  a "Demo" mark sits in the top bar (at the top of the screen on a phone), the page titles end in
  "(demo)", and search engines are asked not to list the pages.
- **The figures are made up, but they agree with each other.** Supply, burned UV, protocol ETH,
  bids and staking rewards follow the fee rules of the spec from one simulated history. Four of
  them stand in for things the spec leaves open: the size and timing of the protocol's buys, how
  bids split across the four bands, supply (shown as mined minus burned) and the pool's depth.
- **Connecting a wallet is real.** "Connect wallet" lists the wallets the browser has: every
  wallet that announces itself (EIP-6963), with its own name and icon, or the one behind
  `window.ethereum` in older browsers. Choosing one asks it for its accounts. The app then reads
  the address, the network and the ETH balance on Ink through the wallet, follows the wallet when
  its account or network changes, and asks it to switch to Ink (chain ID 57073) when it is
  elsewhere, offering Ink first to a wallet that does not know it (RPC
  `https://rpc-gel.inkonchain.com`, explorer `https://explorer.inkonchain.com`). "View on the
  explorer" opens the address there. "Disconnect" forgets the wallet and asks the wallet to
  forget the site.
- **It reads and never sends.** The only requests in the code are `eth_requestAccounts`,
  `eth_accounts`, `eth_chainId`, `eth_getBalance`, `wallet_switchEthereumChain`,
  `wallet_addEthereumChain` and `wallet_revokePermissions`. There is no code that asks for a
  signature or a transaction, and nothing is sent to any server: the balance is read through the
  wallet itself. The one thing kept is which wallet was connected last, in the browser's own
  storage (`uv.wallet`), so a returning visitor is connected again without a request if the wallet
  still lists the site.
- **A real wallet can look, not act.** With no contracts there is nothing to send to, so a real
  wallet sees its ETH balance and zeros for everything in Ultraviolet, and the main button of
  each screen reads "Try it with the demo wallet", with the reason under it.
- **The demo wallet plays.** The last entry in the picker is a demo wallet with practice funds.
  With it every action works (deploy, auto-miner, withdraw, claim, stake, unstake, swap), in the
  page only. Its button says "Demo wallet" in place of an address, and its account has no address
  to copy and no explorer link.
- **Phone wallets.** In an ordinary phone browser no wallet is found; the picker says so and
  offers the page's link to open inside a wallet app's own browser, where connecting works as
  above. Connecting to a wallet app from an ordinary browser (WalletConnect) is not built: it
  needs a project ID from Reown, which is yours to create.
- **When the contracts exist.** The class `Sim` in `js/app.js` is the stand-in for them: the
  round, the pool, the protocol's ETH and the demo wallet's balances, and what each control does.
  Contract reads and transactions replace it; the class `Wired` after it (the wallet connection)
  stays. Remove the "Demo" mark and the `noindex` tag in each `index.html` under `app/` then, not
  before.
- **Six addresses, one app.** `/app/` is Mine; `/app/overview/`, `/app/stake/`, `/app/reserve/`
  and `/app/trade/` are the other screens; `/docs/` is the docs. Each address loads the same
  `app.js`, which draws the screen for the address. Links between them change the address without
  loading the page again, so the simulation carries on; loading a page afresh starts it over.
- **Two layouts.** Up to 739px wide the app draws the phone layouts, which fill one screen: Mine
  gives the grid whatever height the browser leaves, and the other screens scroll in the middle
  with the actions and the tabs fixed under the thumb. Wider than that, the page layouts.
  The sizes for the phone layouts are at the end of `css/app.css`.
- **`js/app.js` is generated** from the design source, the same markup and logic as the design
  boards. Do not edit it by hand: change the design source and build again.

## The docs

`/docs/` is eleven short pages inside the app: Overview, A round, Rewards, Jackpot, The draw, Fees,
Reserve, Staking, Supply, Trading, Fixed rules. One page shows at a time; the list on the left (a
row to swipe on a phone) and the buttons at the foot of each page move between them.

- **Each page has an address**: `/docs/#fees`, `/docs/#draw` and so on (`/docs/` is the first).
  Turning a page adds to the browser's history, so Back works and a page can be linked to. "How
  the draw is verified" on Mine opens `/docs/#draw`.
- **The words come from the protocol spec** and say nothing it does not. Nothing in them says how
  the token launches: that is not written anywhere on this site.
- **What is not final is marked.** The first page says the protocol is not live. Notes in Reserve
  and Trading name what is not set yet, and the table under "Every number" in Fixed rules marks
  three rows "Not final": the team fee, the size and timing of the protocol's buys, and how the fee
  falls in the launch window. When one is decided, change its row and its note.
- **"Contracts" at the end of Fixed rules** says there are none yet. List their addresses there
  when they are on Ink.
- Like the app's pages, the docs ask search engines not to list them (`noindex` in
  `docs/index.html`). Remove that line when you want them found.

## The jackpot

On Mine, a round has a 1-in-500 chance of paying the jackpot to the winning tile, as the spec says,
and the simulation plays it at those odds. When it hits, the winning tile opens into a plate over
the grid: a frame of ticks turns into place, the drop falls into the well, the pot rolls up in
numerals, and a line says who it went to and what your share is. It closes by itself, or with its
Close button. Visitors who ask for reduced motion get the plate with nothing moving.

- **Seeing one.** At 1 in 500 almost nobody would, so the Jackpot page of the docs has a button,
  "See one in the demo". It opens Mine with the round on screen set to hit, cut to its last twelve
  seconds; the line under the grid says so ("Demo: this round is set to hit the jackpot"). That
  button belongs to the demo: remove it, and `armJackpot` in `js/app.js`, with the simulation.
- An empty winning tile has nobody to pay: its UV joins the pot and the jackpot does not hit.

## Still to fill in

- The X icon on the landing page has `href="#"` and goes nowhere yet. Put the real address in
  `public/index.html`. (`Start mining` opens the app; `Read the docs` and `Docs` open the docs.)
- The "Built on Ink" badge is not a link.
- The social tags in `index.html` (`canonical`, `og:url`, `og:image`, `twitter:image`) and the
  `canonical` in each `index.html` under `app/` and in `docs/index.html` carry the Render address.
  Change them when the site moves to its own domain.

## Notes

- **Motion.** `well.js` draws on a canvas over a still version of the same picture. Visitors
  who ask their system to reduce motion, or who have scripts switched off, get the still picture.
  In the app, nothing moves by itself for visitors who ask for reduced motion: the round, the
  price and the protocol's clock stand still and actions take effect at once.
- **Fonts.** All are cut down to the Latin set and to what the pages use: Newsreader regular
  and italic and Hanken Grotesk 400 to 500 for the landing page; for the app, Newsreader regular
  with its whole optical-size range (`newsreader-app.woff2`), so small numerals keep their
  sturdier cut. They are under the SIL Open Font License; the licence texts sit next to the files.
- **Other logos.** The Ink, X and ETH marks belong to their owners and are used unchanged.
- **Content-Security-Policy.** A meta tag in each page lets it load from this site only. The app's
  pages also allow pictures carried in the page itself (`data:`), which is how a wallet hands over
  its icon; the app shows such an icon only as a picture. Add to the policy before loading
  anything from elsewhere (analytics, a wallet library, fonts).
