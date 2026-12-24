# Ultraviolet landing page

The one-screen landing page for Ultraviolet, the Ink-native store of value.
Plain HTML, one stylesheet and one script. There is no build step and nothing to install.

## Files

```
public/
  index.html        the page
  css/site.css      all styles; the sizes hang off a few variables at the top
  js/well.js        the moving picture in the hero, drawn on a canvas
  assets/           our logo, the social card, the Ink and X logos
  fonts/            Newsreader and Hanken Grotesk, with their licences
  favicon.svg, favicon-32.png, apple-touch-icon.png, robots.txt
```

## Run it locally

```
python3 -m http.server 8000 -d public
```

Then open http://localhost:8000. The page uses paths from the site root, so open it through a
server, not as a file.

## Deploy

It runs on Render as a static site: publish directory `public`, nothing to build.
Live at https://ultraviolet-site.onrender.com.

Render reads this repository as a public one, without its GitHub app, so a push does not deploy
by itself: start a deploy from the service's page in Render (Manual Deploy). To have every push
to `main` deploy, give the Render GitHub app access to this repository and turn Auto-Deploy on.

## Still to fill in

- `Start mining`, `Read the docs`, `Docs` and the X icon have `href="#"` and go nowhere yet.
  Put the real addresses in `public/index.html`.
- The "Built on Ink" badge is not a link.
- The social tags in `index.html` (`canonical`, `og:url`, `og:image`, `twitter:image`) carry the
  Render address. Change them when the site moves to its own domain.

## Notes

- **Motion.** `well.js` draws on a canvas over a still version of the same picture. Visitors
  who ask their system to reduce motion, or who have scripts switched off, get the still picture.
- **Fonts.** Both are cut down to the Latin set and to what the page uses: Newsreader regular
  and italic, Hanken Grotesk 400 to 500. They are under the SIL Open Font License; the licence
  texts sit next to the files.
- **Other logos.** The Ink and X logos belong to their owners and are used unchanged from their
  brand kits.
- **Content-Security-Policy.** A meta tag in `index.html` lets the page load from this site
  only. Add to it before loading anything from elsewhere (analytics, a wallet library, fonts).
