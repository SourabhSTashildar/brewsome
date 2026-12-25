# Brewsome

Website for [@brewsome.coffee](https://instagram.com/brewsome.coffee), a home-brewing diary from Goa.
Built with React, Vite, Tailwind and [Animate UI](https://animate-ui.com), with scroll parallax.

It ships as a plain static folder, so the same build runs in two places:

- **Web3:** on IPFS, linked to an [Unstoppable Domains](https://unstoppabledomains.com) `.u` domain. It opens natively in Brave and other Web3-aware browsers.
- **Web2 fallback:** on Firebase Hosting, which works in every browser.

## Develop

```bash
npm install
npm run dev      # http://localhost:8765
npm run build    # outputs dist/
```

The build uses relative asset paths (`base: './'`) and a flat output with no subfolders. That keeps it working
from an IPFS gateway path (`/ipfs/<cid>/`) and from Unstoppable's file uploader, which takes a flat list of files.

## Update the feed

Save the image into `public/` (named `img-NN.jpg`) and add a line to `FEED` in `src/data.ts` (newest first).
Add `landscape: true` for a wide picture. Rebuild and redeploy to both targets.

## Update recipes and grinders

- `src/classics.ts`: well-known recipes by other people, each with its source link. Keep the published numbers, write the steps in your own words, and set `estimated` when the source gives no click count.
- `src/drippers.ts`: every pour-over dripper. `like` lists the drippers whose recipes also work in it, and `valve` marks the ones that can hold water back. Each needs a look in `src/components/look.ts`.
- `src/pourovers.ts`: recipes for drippers other than the V60, in the same way as `classics.ts`. Set `suggested: 'heat'` when the source gives no temperature.
- `src/people.ts`: the Instagram handle of everyone whose recipe is on the site. Check a handle on the author's own site before adding it.
- `src/recipes.ts`: our own recipes, with its amounts, steps, timings and notes. The page, the guided timer and the drawings all read from it.
- `src/drinks.ts`: what to make with an espresso machine, from ristretto to mocha. These are written recipes with no timer. To add a drink, copy one, give it its own id and list what goes in besides the espresso. The cup drawing, amounts and postcard follow from that.
- `src/own.ts`: recipes visitors write themselves. `build()` turns one into a normal recipe, so the page, timer, log and postcard treat it like any other.
- `src/grinders.ts`: each grinder's scale. To add a hand grinder, give the microns per click. For a dial, give the grind size in microns at its first and last marks. The picker, the translator and the recipes pick it up from there.

- `src/roast.ts`: how the roast changes water temperature and grind. An author's own temperatures go in a recipe's `heats`.
- `src/flavours.ts`: the words on the tasting wheel, which `src/wheel.ts` draws. It is our own wheel. The SCA's is licensed CC BY-NC-ND, so do not copy, alter or watermark that one.

Recipes are shared as postcards, not links. Links sent by older versions (`/?brew=...` and `/?my=...`) still open. Nothing is stored on a server: a visitor's setup, recipes and brew log stay in their own browser (`localStorage`).

## Postcards

A postcard is the only way to share. It is the last step after tasting, or comes from an entry in the log, or from **Share as a postcard** on any recipe, brewed or not.

`src/postcard/` draws a brew with up to four photos and an optional background picture onto a canvas, sized for an Instagram story (1080x1920) or post (1080x1350).
`themes.ts` holds the looks: each is a scene drawn in code plus the colours that go with it. Pass `calm` scenes no fine lines, since words sit straight on them.

The site's own backdrops are lighter versions of the same scenes, in `src/components/Scene.tsx`, drawn with CSS and SVG. They stand still for anyone who asks for reduced motion.
Everything happens on the visitor's device: photos are never uploaded, and finished cards are kept in the browser's IndexedDB.
Sharing uses the system share sheet. A website cannot tag an account by itself, so the card carries the web address, the copied caption mentions the handle, and the page explains how to add the mention or collaborator in Instagram.

## App and offline use

`npm run build` ends with `scripts/finish.mjs`. It writes the first screen into `index.html`, so it shows before any JavaScript loads,
and generates `sw.js` with the list of files to keep offline. The service worker only runs in the built site, not in `npm run dev`.
If the design changes, retake `public/share.png`, `shot-phone.jpg` and `shot-wide.jpg` (the last two appear in the install prompt).

## Deploy: web2 (Firebase Hosting)

1. Create a Firebase project and a Hosting site, then put your IDs in `.firebaserc` and the `site` field of `firebase.json`.
2. Log in and deploy:

```bash
npm run build
npx firebase-tools login
npx firebase-tools deploy --only hosting
```

## Deploy: web3 (IPFS + Unstoppable Domains)

1. `npm run build`
2. In the Unstoppable dashboard go to My Domains, Manage, Website. If a site is already launched, click **Remove** and wait for "Pending Changes" to clear.
3. Choose **Upload Website Files**, select every file in `dist/`, and click **Launch Website** once. A second click while the first is running shows a harmless `CONCURRENT_OPERATION` error.
4. Wait for "Pending Changes" to clear. The dashboard then shows the IPFS hash for the new version.

Browsers without Web3 support can open the same site through an IPFS gateway: `https://ipfs.io/ipfs/<hash>/`

The built-in uploader removes the old site before the new one goes up, so there is a short gap on each update.
For zero-downtime updates, pin `dist/` with a service such as Pinata or Filebase and paste the new CID under
Website, Custom website linking.

On the first visit, Brave loads the site through an in-browser IPFS gateway, which can be slow while peers find
the new files. Tap "Check CID availability" or retry if it shows a download screen.

## Repository layout

- `src/`: React app (`components/` for sections, `data.ts`, `recipes.ts` and `grinders.ts` for editable content)
- `public/`: Instagram feed images, icons and `share.png`, the picture shown when a link is shared
- `legacy-static/`: the earlier plain HTML version, kept for reference
- `firebase.json`, `.firebaserc`: Firebase Hosting config
