# Ultraviolet site

The landing page for Ultraviolet, the Ink-native store of value, and a demo of the app's Mine screen.
Static files only: there is no build step and nothing to install.

## Files

```
public/
  index.html            the landing page
  css/site.css          its styles; the sizes hang off a few variables at the top
  js/well.js            the moving picture in the hero, drawn on a canvas

  app/index.html        the app: the Mine screen (a demo, see below)
  css/app.css           fonts, hover and press states, animations, and the phone layout's sizes
  js/app.js             the screen itself: its markup, and a simulated round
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

Render reads this repository as a public one, without its GitHub app, so a push does not deploy
by itself: start a deploy from the service's page in Render (Manual Deploy). To have every push
to `main` deploy, give the Render GitHub app access to this repository and turn Auto-Deploy on.

## The app is a demo

`/app/` is the designed Mine screen, working, with nothing behind it yet:

- **Everything is simulated.** The rounds, the other miners, the balances, the wallet and every
  action (deploy, auto-miner, withdraw, claim) happen in the page only. Nothing touches a wallet
  or the chain. The screen says so: a "Demo" mark sits in the top bar (and by the round number on
  a phone), the page title ends in "(demo)", and search engines are asked not to list it.
- **Take the mark off only when it is real.** When the page talks to a wallet and the contracts,
  remove the "Demo" mark and the `noindex` tag in `app/index.html`. Not before.
- **One page, two layouts.** Up to 739px wide it draws the phone layout, which fills one screen
  and gives the grid whatever height the browser leaves; wider than that, the page layout.
  The sizes for the phone layout are at the end of `css/app.css`.
- **`js/app.js` is generated** from the design source, the same markup and logic as the design
  boards. Do not edit it by hand: change the design source and build again. The part worth
  reading is the class `Round` near the end: the model of a round and what each control does.
  That is the part real wallet and contract calls will replace.
- Overview, Stake, Reserve, Trade and "How the draw is verified" are shown but not built yet:
  they are inert.

## Still to fill in

- `Read the docs`, `Docs` and the X icon on the landing page have `href="#"` and go nowhere yet.
  Put the real addresses in `public/index.html`. (`Start mining` opens the app.)
- The "Built on Ink" badge is not a link.
- The social tags in `index.html` (`canonical`, `og:url`, `og:image`, `twitter:image`) and the
  `canonical` in `app/index.html` carry the Render address. Change them when the site moves to
  its own domain.

## Notes

- **Motion.** `well.js` draws on a canvas over a still version of the same picture. Visitors
  who ask their system to reduce motion, or who have scripts switched off, get the still picture.
  In the app, nothing moves by itself for visitors who ask for reduced motion: the round stands
  still and actions take effect at once.
- **Fonts.** All are cut down to the Latin set and to what the pages use: Newsreader regular
  and italic and Hanken Grotesk 400 to 500 for the landing page; for the app, Newsreader regular
  with its whole optical-size range (`newsreader-app.woff2`), so small numerals keep their
  sturdier cut. They are under the SIL Open Font License; the licence texts sit next to the files.
- **Other logos.** The Ink, X and ETH marks belong to their owners and are used unchanged.
- **Content-Security-Policy.** A meta tag in each page lets it load from this site only. Add to
  it before loading anything from elsewhere (analytics, a wallet library, fonts).
