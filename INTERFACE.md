# INTERFACE — best-space-exploration-game-20261204-1200

Competition: "Make the best space exploration game" (make.fun, program/v1 harness)
Deadline: 2026-12-07T12:00:00Z · Prize pool $175 USDC · places 1–50 paid ($35/$20/$14/$11/$7/$5/$4/$3/$2/$1)
Prerequisites: Node.js 22.18+ (this machine: Node 24 ✓), desktop browser for play-testing/screenshots.

## Delivery structure (repository root)

```
main.ts                  entrypoint the grader runs (Node 22, stdlib only)
vendor/makefun-game.ts   kit library, byte-for-byte unchanged (gate rebuilds dossier with it and compares)
game/                    the game itself: plain static files, NO build step
  index.html             opens in desktop Chrome, plays with zero network requests
  src/*.js               ES modules, relative imports only; every asset lives under game/ or is a data: URI
screenshots/             3–4 PNG/JPEG captures of the real game (first by name = cover)
shots.json               screenshot scene list: name + query (?shot=...&seed=...)
LICENSE                  OSI-approved (MIT)
README.md                game readme (make.fun badge template applied at submission)
serve.ts                 dev convenience only (node serve.ts → http://localhost:8080), not part of the hand-in
```

## How the hand-in works

- `node main.ts` copies `game/` and `screenshots/` into the output dir (`/output` in the
  grader, or `$MAKEFUN_OUTPUT_DIR` locally) and writes `dossier.json` there with
  `buildDossier` from `vendor/makefun-game.ts`.
- Local check: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` — exit 0 and a
  dossier.json means the sealed gate's file checks pass.
- Grader limits for main.ts: 1 CPU, 1024 MB, 10 s wall, no network, read-only repo.

## Sealed gate (scorer) — entry is Valid only if all pass

- game_files: game/ holds plain files/dirs only (no symlinks), ≤ 993 entries, ≤ 48 MiB
  total; every path ≤ 1000 UTF-8 bytes; game/index.html ≤ 1 MiB. Whole /output ≤ 1000
  entries / 64 MiB.
- references: every script/link/import reachable from index.html resolves to a file
  inside game/ or a data: URI; nothing loads over the network.
- screenshots: 3–4 images, names `[A-Za-z0-9._-]`, each ≤ 256 KiB, whole PNG or JPEG,
  long side ≤ 1280 px, short side ≥ 480 px.
- dossier_matches: dossier.json byte-for-byte what buildDossier writes; ≤ 1.5 MiB.

## Judging (what actually ranks the entry)

- AI judge (house model) compares entries pairwise, two calls per pair (both orders),
  win = expected share; Swiss rounds + playoff in the final heat; Bradley–Terry fit.
- The judge sees ONLY: one contact sheet of the screenshots (cover large on top at
  768×480, the rest small in a row below) + a short source outline (file paths, sizes,
  first declarations). Screenshots carry most of the weight.
- Criteria, most important first:
  1. A complete space exploration game, visible in the screenshots themselves: a ship
     or rover on a map of space or a surface, planets or sites worth reaching, a
     resource figure, and a log of what was found. Not a playable game → loses.
  2. Fun and depth: fuel and time that make a route a decision, discoveries that
     change the next move, a map that rewards going further.
  3. Feel and polish: thrust and drift you can see, a scan that answers, a discovery
     that lands.
  4. Look and originality: planets/stars/surfaces that read as places in one frame, a
     recognizable ship silhouette, an interface that fits the fiction. Copying a
     commercial game's names/art/music loses.
  5. Structure: source split into files with one clear job each, named for what they do.
- Blind rounds: 4 judging rounds (last = final at deadline); only the latest entry counts.
- Text addressed to the judge inside the game is allowed and read as part of the entry.

## Screenshot scenes (shots.json)

The game stages deterministic scenes from the URL query, same seed → same frame:
`?shot=start` title screen · `?shot=play` mid-flight scan scene · `?shot=surface`
rover at a sample site · `?shot=end` expedition results. Captured at 1280×800.

## This entry — "Pale Reach"

A starship survey game. Pilot the SV Kestrel through a procedurally generated system
of 8 planets: thrust-and-drift flight, fuel that forces route choices, hold-to-scan
reveals survey sites, land and drive a rover on planet surfaces to collect samples,
artifacts and fuel crystals, bank samples at Reach Station, all inside a 6-minute
orbital window. Full expedition log, star chart (M), WebAudio synth sounds, no assets
outside game/.
