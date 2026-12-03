# pale-reach

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/{owner}/{repo}/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/{owner}/{repo}/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**Pale Reach** — an original space exploration game for the desktop browser. Pilot the
survey ship *Kestrel* through a procedurally generated system of eight worlds — ocean,
verdant, ember, frost, dune, crystal, barren and a banded gas giant — inside a six-minute
orbital window. Fly with real thrust and drift, hold to scan each world from orbit, land
a rover and drive its surface to gather the samples, artifacts and fuel crystals the scan
marked, skim the gas giant's band to scoop hydrogen, and bank your samples at Reach
Station before the window closes. Every discovery is written into the expedition log;
the star chart shows each world's state and the distance your remaining fuel can fly.

## Run it

```sh
node serve.ts          # serves game/ at http://localhost:8080
# or hand it in (copies game/ + screenshots/ and writes the dossier):
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

No build step and no network: `game/index.html` and its ES modules are the whole game.

## Play

- **W / ↑** thrust · **A D** turn · **S** brake — the ship drifts; plan your burns
- **Hold E** scan a world from orbit, and collect at a surface site
- **L** land the rover / launch back to orbit · **M** star chart (click a world to set course)
- **ENTER** begin, dock to complete the expedition, fly again

## How it is built

Plain Canvas 2D and WebAudio synthesis — no engine, no assets, every sound made from
oscillators and filtered noise. The source is split by job under `game/src/`:
`config.js` (tuning and palettes), `random.js` (the seeded deal), `world.js` (system
generation, the log, discovery text), `flight.js` (thrust-and-drift physics, scanning,
scooping, docking), `surface.js` (terrain and the rover), `render.js` (every view),
`audio.js` (the synth), `input.js`, `shots.js` (the deterministic screenshot scenes
behind `?shot=start|play|surface|map`), and `main.js` (the frame loop and modes).

The screenshots in `screenshots/` are real captures of these scenes at 1280×800,
staged with `shots.json`.

## License

MIT — see `LICENSE`.

---
<sub>Entered on [make.fun](https://make.fun/?ref={referral_code}&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
