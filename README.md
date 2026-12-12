# cinderline-deckbuilder-2

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Frrostless/cinderline-deckbuilder-2/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Frrostless/cinderline-deckbuilder-2/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

# BOILERGAUGE — every card stokes the furnace

A complete roguelike deckbuilder for desktop Chrome, in brass and ink.
Drive a furnace-train across three acts of ash and glass: **every card you
play feeds the fire, attacks hit harder the hotter you burn, and at 8+ heat
your hot-form cards flip into stronger forms — but end a turn above 7 heat
and the furnace burns you.** Ride the red line, or vent.

## The governing rule, in numbers

- **Heat 0–12**, always on the gauge. Attacks gain **+1 damage per 3 heat**
  (pressure); **38 cards have a hot form** that flips on at **8+ heat**
  (Rivet Gun deals 5, its hot form deals 9; Vent Mend heals 1 per heat
  vented, its hot form heals 2 and blocks); ending a turn **above 7 heat
  burns you for the excess**, then the furnace cools by 2. The threshold is
  the dilemma: the strongest forms live exactly where the furnace bites.
  Three more ways to spend the gauge: **melt** a card from your hand for
  permanent Strength, **pipe your heat** onto a foe as Scorch, and collect
  **band rewards** — green blocks, amber blocks and draws, red draws and
  refunds energy.
- **184 cards (368 upgrade forms)** — attacks, skills, powers, status
  curses, every one upgradable at rest stops; build around scorch, venting,
  melting, band-riding, strength, thorns, plating, hand-size,
  block-scaling or raw heat.
- **48 foes with readable intents** — attacks, multi-hits, blocks, buffs,
  debuffs, curses, stoking your heat, heals and telegraphed charges —
  across **3 acts** (the Ashen Yard, the Glass Flats, the Terminus That
  Isn't), each hiding **two bosses** and the seed picks which one waits:
  the Mother of Furnaces or the Ashen Yardking, the Glass Leviathan or the
  Kiln Queen, the Station at the End of Heat or the Last Conductor —
  **6 bosses** in all.
- **27 floors** of branching stops (9 per act): battles, elites, events,
  shops, rest stops, treasure, then the boss. The road ahead is always
  visible.
- **36 relics, 30 events, 12 potions**, card rewards, shop removal,
  rest-site healing/upgrading, seeded runs (custom or daily seed), saved
  run in localStorage, meta record of runs/wins/best score.
- Keyboard + mouse: click cards and foes, or **1–9** to play, **←/→** to
  target, **E** to end the turn, **D** for the deck, **M** to mute.
- Sound is synthesized WebAudio — effects plus a furnace drone whose pitch
  climbs with your heat, so danger is audible. No assets, no network.

## How to play

Open `game/index.html` in desktop Chrome (or `node serve.ts`, then
http://localhost:8080). Pick a stop on the map, fight with your hand, watch
enemy intents, and mind the gauge: stoke for pressure and hot forms, vent
before overpressure, and kill each act's boss.

## Build / hand-in

- `main.ts` (Node 22, standard library only) copies `game/` and
  `screenshots/` to the output directory and writes `dossier.json` with the
  vendored `vendor/makefun-game.ts`. Local check:
  `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
- `node test/engine.test.mjs` — headless self-test: data integrity
  (184 cards / 48 foes / 36 relics / 30 events / 12 potions), map guarantees
  across 40 seeds × 3 acts, heat/pressure/overpressure, hot-form, melt,
  heat-transfer and band-reward rules, both bosses per act across seeds,
  save round-trip, and 60 full bot-played runs to victory or death.
- Source is split by job: `game/src/data.js` (cards/foes/relics/events),
  `game/src/engine.js` (pure run & combat logic), `game/src/ui.js`
  (rendering, input, screenshot staging), `game/src/audio.js` (synth sound).
- Screenshots in `screenshots/` are real renders staged through the game's
  own rules (`?shot=combat|map|title|boss&seed=boilergauge`).

MIT licensed. All names, text and art are original.

<sub>Entered on [make.fun](https://make.fun/?ref=zdvp762r&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
