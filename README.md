# starless-cartographer

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/19556523308ding-ship-it/starless-cartographer/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/19556523308ding-ship-it/starless-cartographer/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Starless Cartographer is a space exploration game about route decisions: thrust and drift across a seeded galaxy of planets, derelict hulks and signal anomalies, survey twelve sites while fuel, hull and sols run down, sell samples at waystations, take commissions and refits, then thread the Meridian Gate before it drifts shut. Every discovery is written into the ship's log; ember worlds and gas giants refuel you, verdant seas pay in samples, and anomalies pay best and bite hardest. Same seed, same sky — add `?seed=` to chart a different galaxy.

Controls: WASD / arrows thrust, Shift boost, Space brake, E survey or dock, click plots a course with a fuel estimate, wheel zooms, M opens the star chart, 1/2/3 choose a refit.

## Run it

```sh
node serve.ts
# then open http://localhost:8080/
```

The game is plain static files under `game/` with no build step and no network requests; any static HTTP server can serve it. `main.ts` is the make.fun hand-in program: it copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored library in `vendor/`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=r5k9102r&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
