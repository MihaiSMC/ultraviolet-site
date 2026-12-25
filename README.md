# Ultraviolet site

The landing page for Ultraviolet, the Ink-native store of value, and a demo of the app: Mine, Overview,
Stake, Reserve and Trade.
Static files only: there is no build step and nothing to install.

## Files

```
public/
  index.html            the landing page
  css/site.css          its styles; the sizes hang off a few variables at the top
  js/well.js            the moving picture in the hero, drawn on a canvas

  app/index.html        the app (a demo, see below): Mine
  app/overview/, app/stake/, app/reserve/, app/trade/
                        the other four screens, each an index.html that loads the same app
  css/app.css           fonts, hover and press states, animations, and the phone layouts' sizes
  js/app.js             the five screens: their markup, and the simulation behind them
  js/vendor/            Preact, the small library app.js draws with, and its licence

  assets/               our logo, the social card, the Ink, X and ETH marks
  fonts/                Newsreader and Hanken Grotesk, with their licences
  favicon.svg, favicon-32.png, apple-touch-icon.png, robots.txt
```

## Run it locally

```
python3 -m http.server 8000 -d public
```

Then open http://localhost:8000 (the app is at http://localhost:8000/app/). The pages use paths
from the site root, so open them through a server, not as files.

## Deploy

It runs on Render as a static site: publish directory `public`, nothing to build.
Live at https://ultraviolet-site.onrender.com, the app at https://ultraviolet-site.onrender.com/app/.
The app's other screens are real folders, so their addresses work without any rewrite rule.

Render reads this repository as a public one, without its GitHub app, so a push does not deploy
by itself: start a deploy from the service's page in Render (Manual Deploy). To have every push
to `main` deploy, give the Render GitHub app access to this repository and turn Auto-Deploy on.

## The app is a demo

`/app/` is the five designed screens, working, with nothing behind them yet:

- **Everything is simulated.** The rounds, the other miners, the price and the trades, the
  protocol's buys, the balances, the wallet and every action (deploy, auto-miner, withdraw, claim,
  stake, unstake, swap) happen in the page only. Nothing touches a wallet or the chain. Each screen
  says so: a "Demo" mark sits in the top bar (at the top of the screen on a phone), the page titles
  end in "(demo)", and search engines are asked not to list the pages.
- **The figures are made up, but they agree with each other.** Supply, burned UV, protocol ETH,
  bids and staking rewards follow the fee rules of the spec from one simulated history. Four of
  them stand in for things the spec leaves open: the size and timing of the protocol's buys, how
  bids split across the four bands, supply (shown as mined minus burned) and the pool's depth.
- **Connecting a wallet is simulated as well.** The four wallets in the picker stand for the four
  things that can happen: Kraken Wallet connects on Ink, MetaMask connects on another network and
  is asked to switch, Rabby is not installed, WalletConnect shows where a QR code goes. The letter
  tiles are placeholders: in the real app each wallet supplies its own icon. The account menu's
  address is made up, and "View on the explorer" goes nowhere yet. A "Request declined" step and a
  "Cannot reach Ink" notice are built but nothing in the demo leads to them.
- **Take the mark off only when it is real.** When the pages talk to a wallet and the contracts,
  remove the "Demo" mark and the `noindex` tag in each `index.html` under `app/`. Not before.
- **Five addresses, one app.** `/app/` is Mine; `/app/overview/`, `/app/stake/`, `/app/reserve/`
  and `/app/trade/` are the others. Each address loads the same `app.js`, which draws the screen
  for the address. Links between the screens change the address without loading the page again,
  so the simulation carries on; loading a page afresh starts it over.
- **Two layouts.** Up to 739px wide the app draws the phone layouts, which fill one screen: Mine
  gives the grid whatever height the browser leaves, and the other screens scroll in the middle
  with the actions and the tabs fixed under the thumb. Wider than that, the page layouts.
  The sizes for the phone layouts are at the end of `css/app.css`.
- **`js/app.js` is generated** from the design source, the same markup and logic as the design
  boards. Do not edit it by hand: change the design source and build again. The part worth
  reading is the class `Sim` near the end: the model of the round, the pool, the protocol's ETH
  and one wallet, and what each control does. That is the part real wallet and contract calls
  will replace.
- "How the draw is verified" on Mine and "View on the explorer" in the account menu are shown
  but go nowhere yet.

## Still to fill in

- `Read the docs`, `Docs` and the X icon on the landing page have `href="#"` and go nowhere yet.
  Put the real addresses in `public/index.html`. (`Start mining` opens the app.)
- The "Built on Ink" badge is not a link.
- The social tags in `index.html` (`canonical`, `og:url`, `og:image`, `twitter:image`) and the
  `canonical` in each `index.html` under `app/` carry the Render address. Change them when the
  site moves to its own domain.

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
- **Content-Security-Policy.** A meta tag in each page lets it load from this site only. Add to
  it before loading anything from elsewhere (analytics, a wallet library, fonts).
