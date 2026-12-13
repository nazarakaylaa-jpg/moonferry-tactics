# Moonferry Tactics — Lanterns of the Drowned Court

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/nazarakaylaa-jpg/moonferry-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/nazarakaylaa-jpg/moonferry-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

Built for make.fun's [Make the best turn-based tactics game](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600) bounty.

A complete, original turn-based tactics game that runs offline in a desktop
browser from static files. No build step, no network requests, no external
assets: every tile, tree, ruin and unit is drawn from code, and every sound
is synthesized with WebAudio.

The Drowned Court has stolen the river of the dead. Command six
lantern-bearers — a warden, a longbow, a pyre mage, a tidecaller, a
lantern-thief and an engineer — across three crossings, then face the
Ferryman King himself.

## Play

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
python3 -m http.server --directory game 8000
# then visit http://localhost:8000
```

## What's inside

- **3 campaign missions** with different objectives — rout the Court, run a
  lantern to the Moonferry Dock, and defeat the Ferryman King — plus a
  **seeded random skirmish** mode. Stars (finish / finish within par / keep
  five heroes standing) persist in `localStorage`.
- **6 hero classes**, each with distinct silhouette, stats and a signature
  ability on cooldown: Aegis of Embers, Longshot, Cinder Nova, Mending Tide,
  Shadowstep, and a deployable Lantern Turret you command.
- **5 enemy kinds + a boss** with different AI: husks chase, wraiths and
  hexers snipe from range, skitters flank your weakest hero, brutes soak
  damage, and the Ferryman King's toll-bell drains heroes who crowd him.
- **Terrain that changes plans**: pinewood (+20 evasion), drowned ruins
  (+15 evasion, +2 DEF), lantern hills (+1 range, +10 hit), a river only the
  Tidecaller can swim, plank bridges that become chokepoints, and soul
  shrines that mend whoever ends a move on them.
- **Combat forecasts before you commit**: damage, hit chance, crit, counter-
  attack and exactly which terrain is helping whom. When a strike misses,
  the battle log says why.
- **Turn-order ribbon**, objective panel, terrain inspector, battle log,
  floating combat text and particles — the whole battle state is readable
  at a glance.
- **Deterministic seeds**: battles roll from a seeded RNG, and
  `?shot=cover|forecast|boss|victory` stages reproducible scenes from real
  game state (used for the screenshots in `screenshots/`).

## Controls

| Input | Action |
|---|---|
| Click hero | Select (blue = movement, red = attack range) |
| Click blue tile | Move (dotted path previews the route; Undo is free) |
| Hover / click red enemy | Combat forecast, then **Strike!** |
| Arrows / WASD | Move the cursor |
| Enter / Space | Confirm tile or strike |
| Tab | Next ready hero |
| 1 | Signature ability |
| 2 | Wait |
| E | End turn |
| ? / H | Help |
| Esc | Cancel forecast / ability |

## Layout

```
main.ts                  entry builder: copies game/ + screenshots/, writes dossier.json
vendor/makefun-game.ts   make.fun kit library (copied unchanged)
game/index.html          page shell
game/styles.css          night-river brass-and-indigo interface
game/src/data.js         terrain, classes, missions, skirmish inputs
game/src/engine.js       rules: movement, forecasts, abilities, enemy AI, win/lose
game/src/render.js       canvas renderer (all art drawn from code)
game/src/input.js        mouse + keyboard
game/src/audio.js        synthesized WebAudio sound
game/src/main.js         panels, menus, progress, screenshot staging
screenshots/             real renders of the game (see ?shot= above)
```

## Build the entry

```sh
MAKEFUN_OUTPUT_DIR=/tmp/moonferry-out node main.ts
```

This refreshes the output directory's contents (never the directory itself)
and writes `dossier.json` via `buildDossier` from `vendor/makefun-game.ts`.

## License

MIT — see [LICENSE](LICENSE).
