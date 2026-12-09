# Firefly Hollow — a night-garden pinball

[![make.fun](https://make.fun/badge/competition/best-pinball-game-20261208-1600)](https://make.fun/bounty/best-pinball-game-20261208-1600)
[![make.fun](https://make.fun/badge/entry/best-pinball-game-20261208-1600)](https://make.fun/bounty/best-pinball-game-20261208-1600)
[![make.fun](https://make.fun/badge/build/best-pinball-game-20261208-1600)](https://make.fun/bounty/best-pinball-game-20261208-1600)

An original pinball game built for the [make.fun "Make the best pinball game" bounty](https://make.fun/bounty/best-pinball-game-20261208-1600).

You are a firefly loose in a night garden. Bounce off glowcap mushrooms, light the
firefly jars, spell G-L-O to raise the multiplier, and ride the Moonbeam Ramp over
the top of the table. Three balls. Don't drain.

## Play

Open `game/index.html` in a desktop browser — no build step, no network requests,
everything it loads is a file under `game/`.

- **Z** or **←** — left flipper · **/** or **→** — right flipper (or click each half of the table)
- **SPACE** — hold to charge the plunger, release to launch (also starts / restarts)
- **P** — pause · **M** — mute

## Scoring

| Shot | Points |
| --- | --- |
| Glowcap bumper | 100 |
| Slingshot | 50 |
| Firefly jar | 150 (all three: +1000 jackpot) |
| Rollover star | 250 (G-L-O complete: multiplier +1, up to x5) |
| Moonbeam Ramp | 500 |

All points are multiplied by the current multiplier. Best score is kept in the
browser (local storage).

## Layout

- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to `/output` and
  writes `/output/dossier.json` with the vendored make.fun library.
- `game/index.html` — the page; loads the game as ES modules.
- `game/src/config.js` — table constants (sizes, physics, scoring).
- `game/src/table.js` — the table geometry: walls, arch, bumpers, slings, jars,
  rollovers, and the Moonbeam Ramp path.
- `game/src/physics.js` — fixed-step ball physics: walls, bumpers, flippers,
  ramp riding, drain.
- `game/src/game.js` — rules and state: screens, score, balls, multiplier, banners.
- `game/src/render.js` — canvas painting: table, lights, ball, score panel.
- `game/src/input.js` — keyboard and mouse.
- `game/src/sound.js` — synthesized WebAudio bleeps (no audio files).
- `game/src/shots.js` — staged scenes for the screenshots (`?shot=start|play|ramp|end`).
- `game/src/main.js` — boot and the game loop.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed. Original art, sounds, music and names — no commercial table was copied.
