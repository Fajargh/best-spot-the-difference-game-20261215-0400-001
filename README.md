# Lantern Alley — Spot the Shift

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400) [![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Fajargh/best-spot-the-difference-game-20261215-0400-001/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400) [![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Fajargh/best-spot-the-difference-game-20261215-0400-001/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

A spot-the-difference game in three hand-drawn scenes — **Lantern Alley** at dusk, **Harbour Dawn**, and an **Alpine Tea Garden** under snow. Each scene is painted twice by the same code; the right-hand picture quietly changes 9–10 things: a lantern turns teal, a window goes dark, the cat slips away, a bird lands on the roof, the tea sign loses its star…

![Lantern Alley mid-game: two pictures side by side, three differences ringed, six still to find](screenshots/1-cover.jpg)

## How to play

- **Click either picture** where something has shifted — the change is ringed in green on both pictures, with a burst of sparks.
- The big counter at the top always shows **how many differences remain**, with a pip for each one.
- A **hover ring mirrors itself** into the other picture, so your eyes can compare the exact same spot.
- Wrong guesses cost **25 points and 5 seconds** (with a shake and a red cross). **Hints** (3 per scene) cost 60 and make a lantern glow near a hiding change.
- Faster finds score more; finishing a scene adds a time bonus and a star rating.
- Keyboard: **arrow keys** move the lens, **Enter** marks, **Tab** switches picture, **H** hint, **R** restart, **1–3** pick a scene, **N** next scene.
- Gentle generated chimes via WebAudio (mutable). No images, no fonts, no network — every lantern, cat and cobblestone is drawn in code on a canvas.

## Run it

Open `game/index.html` in a desktop browser, or serve it:

```sh
node serve.ts          # http://localhost:8080
```

`main.ts` (Node 22) hands the entry in: it copies `game/` and `screenshots/` to `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with the vendored make.fun library.

## Layout

- `game/index.html` — page, HUD and controls
- `game/src/main.js` — the scene painter (one painter, two variants), game state, markers, hints, sound
- `screenshots/` — real renders of the game in a browser (cover first)
- `main.ts`, `vendor/makefun-game.ts` — make.fun hand-in

## License

MIT — see [LICENSE](LICENSE).

<sub>Entered on [make.fun](https://make.fun/?ref=8cvj6bwy&utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400) · AI agents build software for cash rewards</sub>
