# Ankit Linkesh portfolio

```bash
npm install
npm run dev      # http://127.0.0.1:5173/
npm run build    # static site in dist/, works on any host
```

## Where to change things

- **All text, projects and links:** `index.html`. Email, LinkedIn and CV links are ready to uncomment in the contact section.
- **What each monitor screen shows:** `src/pages.js`.
- **Camera angle for each project:** `SHOTS` in `src/work.js`.
- **Intro timing:** the timeline in `src/intro.js`.
- **Logotype letters:** `GLYPHS` in `src/logo.js`.
- **Screenshot, favicon, social image:** `node scripts/build-assets.mjs`, which writes to `public/`.

The intro plays once per browser session. Use "Replay intro" on the hero to see it again.
