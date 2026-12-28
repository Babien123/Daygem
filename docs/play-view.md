# The play view

How a game looks while you play it, and how to give a new game the same look.

## The idea

**A game looks like its own cover once you are in it.** The cover's background is the *room*: the fog behind the game, its panels and its board. The cover's subject is the *hero*: the one thing the player looks at or presses, made big, thick and bright. The two hues of every game are in `src/components/play/palette.ts`, and `PlayShell` turns them into CSS variables. A game never picks a colour for its own walls. It asks for "a panel", "a well" or "a hero tile".

The fog (`Fog.tsx`) answers what happens through the ordinary `sfx` calls: light for a right answer, red along the edges for a miss, warmth from below as a streak grows. A new game takes part without doing anything.

On New Year's Eve the same calls send up fireworks behind the board (`fireworks.ts`, `new-year.ts`): two for a right answer, more in a streak, a salvo for a solved puzzle. To see them on another day, set the clock of the device to 31 December. Games in Sound & Rhythm get them without the bangs. At midnight Home greets the new year with the same shells (`components/app/NewYear.tsx`).

## Building one

1. Give the game its two hues in `palette.ts`.
2. Put the board and its answers in the shared pieces from `src/games/kit/Stage.module.css`. The top of that file explains them all. The most used are `.stage` (the board), `.duo` (board and answers: under each other on a phone, side by side on a computer), `.fit` (the biggest size that fits), `.option`, `.tile`, `.slot` and `.next`.
3. Use the ready-made parts before writing new ones: `GameHud`, `Scene` (a horizon in the room's colours), `Slab` (any outline as a thick piece), `Duel` and `DuelPieces`, `MapBoard`, `ArcadeField` with `arcade.ts` for canvas games.

Good ones to read, by kind: Outline (quiz with a picture), Echo (pads), Swarm (slider), Sum Up (number tiles), Four Up (against the computer), Crack (letters), Bounce (canvas), Pop (fast targets), Codebreak (logic board).

## Colour

- Nothing black, grey or see-through dark. The deepest colours are `--room-lo` and `--well`.
- Phones that force dark pages turn light paint black, half see-through white too. Backgrounds, borders and shadows therefore stay under a brightness of 205 (0.299 r + 0.587 g + 0.114 b). Letters and flat fills in drawings may be white. `var(--white)` and `var(--film)` are pictures, and stay white. `node scripts/check-play-colors.mjs <id>` lists what breaks this.
- The same phones take an SVG that fits in 64 x 64 px for an icon and turn its dark parts light. Unseen room beside it makes it a picture: `box-sizing: content-box; padding-inline: 33px; margin-inline: -33px`.
- Never fade a coloured piece over another colour: halfway it is grey, brown or olive. Shrink it, or lay its own deep shade over it. Light mixes the same way, so gold over blue goes by coral and rose.
- So what comes in is solid from the start and only its movement goes on: `@keyframes rise { from { transform: translateY(16px) scale(0.9); opacity: 0; } 12% { opacity: 1; } }`. What leaves shrinks or flies off, and is gone in the last few per cent.
- Chosen is lifted with a gold ring. Right is green with a gold ring, wrong is red, close is amber. Against the computer you are gold and it is pink.

## Motion and speed

- Animate `transform` and `opacity` only. No blur, no `backdrop-filter`, no `shadowBlur` on a canvas.
- What comes in ends the way it looks anyway: give its keyframes a `from` and nothing at 100%. The build (`scripts/let-go.mjs`) then lets the piece go once it has landed. With `100% { transform: none }` it is held for good: it keeps a layer of its own on the graphics card, and hovering or choosing it moves nothing.
- Put an SVG animation on the `<svg>`, not on a `<g>` or `<path>` inside it: those repaint the whole drawing every frame.
- The slowest visitor has a computer without a graphics chip, where every pixel is worked out by the processor. Two things cost the most there. One is a shape with thousands of points: the browser goes through all of it again for every part of the picture, so cut it up (`coastOf` in MapBoard). The other is all that lies on top of each other inside the box round everything that moved since the last frame. One small thing that never stops in a corner and one in the opposite corner is the whole screen, sixty times a second. So what always moves and is slow or soft takes twelve steps a second, all in the same frames where it can: the fog has a clock of its own (`Fog.tsx`), the marker of the round and the hills in `Scene` use `steps()`.
- One-off effects follow `prefers-reduced-motion`. Decoration that loops by itself also stops with `:global(html[data-still])`.
- `sfx.tick()` is for a clock running out, and lights the edges red. A press is `sfx.tap()`.

## Layout

- Nothing scrolls. Look at 360x640, 360x705, 390x844, 820x1180, 1280x585, 1536x700 and 2560x1080: phones, a tablet, two low laptop windows and an ultra-wide screen.
- The board uses the space it gets. On a computer that means beside its answers, never as a small box in the middle.
- An element with `container-type: size` in a flex column needs `flex: 1 1 0` and a `min-height`, or everything measured in `cqh` becomes 0.
- The boxes between the page and the board hand the height down: `flex: 1 1 var(--basis); min-height: 0`, never `flex: 1 1 auto`. With `auto` the browser measures the content first, and a board that sizes its pieces in `cqh` is laid out twice for every tap. Lower than 640 px on a phone and 585 px on a computer the page grows and scrolls instead (`.floor` in `PlayShell.module.css`), so look at 800x360 too: a phone held sideways. In windows between those `PlayFloor` notices when something does not fit.

## Safari

- A height that comes from `aspect-ratio` is no height to what lies inside: with `height: 100%` in there the board grows past its place. Say the `height` too. `.fit` and `.boardWrap` do it for their child.
- `height: calc(100% - 44px)` becomes `auto` in a parent that got its own height from a flex row. Let the element stretch, with a margin.
- A `clip-path` on an `<svg>` cuts at the box of the svg. Put `overflow: clip` on a `<div>` round it instead.
- `d: path(...)` in CSS and a negative `stroke-dashoffset` do nothing.
- `scrollHeight` counts a button that is on its way in from below, from the very first layout. To ask whether a game fits, use `missingHeight` (`components/play/floor.ts`).

## Two traps

- What puts a new round back to its question belongs in `useLayoutEffect`. In a `useEffect` the new round shows its right answer for a moment.
- The build joins the style files in another order than `next dev`. `scripts/kit-weight.mjs` makes every shared class weigh less than a game's own, so a game's class wins in both. Write kit files as usual, and look at a build before calling a game done.

## The next place on the leaderboard

`GoalLine` in the top bar says "120 to pass Oskar" (or "120 to 3rd place", when they have no name of their own or it is too long for the bar) when the next place is within reach, and turns gold when it is taken. The rules are in `src/platform/live-goal.ts`. It lies over the bar and takes no height. A game takes part by itself, as long as `GameHud` gets a `score` that grows during play. If that score can also fall with the state of the board, add the game to `UPS_AND_DOWNS`.
