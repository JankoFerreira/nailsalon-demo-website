# Aurelia Beauty House — salon demo website

A polished demo site for a fictional South African lash, brow & nail studio, built by [Ferion](https://ferion.co.za) with React, TypeScript and Vite. Deployed to GitHub Pages on every push to `main`.

## Run locally

```bash
npm install
npm run dev
```

## Re-skinning it for a new prospect

1. **Content** – edit `src/data/site.ts`: business name, studios, phone/WhatsApp, Fresha links, services & prices, reviews, FAQ.
2. **Colours & fonts** – edit the variables at the top of `src/styles/app.css`.
3. **Photos** – replace the WebP files in `public/assets/` (keep the same names, or update `site.ts`).
4. **SEO** – update the title, description, Open Graph tags and JSON-LD in `index.html`.
   Remove the `noindex` meta tag when launching for a real client.

## Features

- Responsive from 320px phones to wide desktops, with a full-screen mobile menu
- Tabbed service & price menu (nails, lashes, brows, add-ons)
- Booking picker (studio + treatment) that hands off to Fresha or WhatsApp
- WhatsApp-style chat popup that continues in WhatsApp
- Swipeable gallery with lightbox, review carousel, FAQ accordion
- Desktop-only custom cursor; respects reduced-motion preferences
- Self-hosted fonts and compressed WebP images (~0.8 MB of photos total)

## Structure

```
src/
  data/site.ts        all salon content
  components/         one file per section
  hooks/ lib/         small helpers
  styles/app.css      all styles
```
