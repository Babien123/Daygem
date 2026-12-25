# Poster art, one file per game

A poster is the tall (3:4) art of a game in the Console design. `scripts/build-covers.mjs` writes one
static SVG per game to `public/posters/<game id>.svg` (not committed), and the site shows it through
`src/components/console/Poster.tsx` as a plain `<img>`.

To give a game hand-drawn art, add `scripts/posters/art/<game id>.mjs`:

```js
/** Outline: Italy lit from inside, on a deep sea. */
export default ({ palette, rnd, repeat, shapes, fitPath }) => `
<defs>…</defs>
<rect width="300" height="400" fill="…"/>
…`;
```

Rules:

- Return the INNER markup of an SVG with `viewBox="0 0 300 400"`. The builder adds the `<svg>` root
  and a vignette on top. Draw edge to edge: start with a full background (`<rect width="300" height="400">`).
- Everything is one flat file shown in an `<img>`: no scripts, no external files or fonts, no
  `currentColor`, no CSS variables. Text must be paths or a generic family (`sans-serif`), and sparing.
- Prefix every `id` with the game id (`outline-bg`), so posters can also be inlined together.
- Keep the subject in the upper 70% (y 30 to 290). The bottom of a tile carries the game's name on a dark
  fade, and small tiles are 57x76 px: one bold subject that still reads at that size.
- Light: a deep, saturated background in the game's own colours (the category palette in `poster.mjs`
  is a starting point, not a rule), a glow behind the subject, a lit top-left edge. No flat line art.
- No animation inside the file: the page moves the poster (tilt, sheen, zoom on focus), and two
  hundred animated images on one page would be heavy on phones.
- At most two blur filters per poster and under about 12 KB, so a wall of 200 stays quick.
- Helpers: `rnd()` is a seeded 0..1 random (same art every build), `repeat(n, i => string)` joins n
  pieces, `shapes` holds real country outlines (`src/games/data/cover-shapes.json`), and
  `fitPath(d, [x0, y0, x1, y1])` fits such an outline into a box.

The 17 first posters are in `../hand-art.mjs` (same rules); a file here with the same id replaces one.
Games without art get the generic stage in `../poster.mjs`: their old cover floating in category light.
