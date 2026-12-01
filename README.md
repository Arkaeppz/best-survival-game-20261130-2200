[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/Arkaeppz/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/Arkaeppz/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

# Tidekeeper

An entry for the make.fun bounty
[Make the best survival game](https://make.fun/bounty/best-survival-game-20261130-2200).

You are the keeper of a lighthouse on a small tidal island, stranded when the
boat stops coming. Gather driftwood, stone and berries by day, chop palms and
catch fish in the tide pools. Craft a stone axe, a campfire, an ember lamp,
fences and a shelter — and cook the fish you catch, because a lit campfire is
the only kitchen you have. When night falls the Hollow crawl out of the fog
and hunt you, and only firelight holds them back: the campfire's circle, the
lamp in your hand, the lighthouse beam. Rain squalls douse open fires and
raise the tide until the berry shore floods. How many days can you keep the
light alive?

## Play

```sh
node serve.ts          # serves game/ on http://localhost:8080
```

Open the page in a desktop browser. No build step, no network: every file the
game loads lives under `game/`, all art is drawn in code and every sound is
synthesized with WebAudio.

## Controls

- Move: `WASD` / arrow keys
- Swing the axe, gather, fight: mouse click (hold to keep swinging)
- Interact — gather, feed or relight the campfire: `E`
- Crafting menu: `C`, then click a recipe or press its number
- Place a building: click, once the ghost is out
- Eat berries: `1` or click the berry slot · Eat cooked fish: `2`
- Ember lamp on/off: `6` or click the lamp slot
- Pause: `P` / `Esc` · Restart after the fog takes you: `R` or click

## Layout

- `game/index.html` — the page; `game/style.css` — the frame around it
- `game/src/main.js` — boot, the fixed-step loop, screens, clicks
- `game/src/config.js` — every tuning number and colour
- `game/src/world.js` — the island, the keeper, the stock of things on it
- `game/src/daynight.js` — the day-night rhythm and the dark
- `game/src/weather.js` — rain squalls and the rising tide
- `game/src/gathering.js` — palms, rocks, bushes, driftwood, tide pools
- `game/src/crafting.js` — the six recipes on the workbench
- `game/src/building.js` — placing buildings, fire fuel, fences, shelter
- `game/src/creatures.js` — the Hollow: their hunt and their fear of light
- `game/src/combat.js` — the axe swing, hits, knockback, damage numbers
- `game/src/inventory.js` — the keeper's pack and its food
- `game/src/hud.js` — health, hunger, the day dial, hotbar, crafting menu
- `game/src/audio.js` — synthesized sound effects and ambient music
- `game/src/render.js` — drawing the island, the dark and the weather
- `game/src/shots.js` — the four staged screenshot scenes

## Build notes — v2 (2026-12-01)

Round 1 graded Tidekeeper #673 of 5,597 at a 62.87% judge win rate: the game read complete
but small and empty at contact-sheet size. V2 answers that grade directly — the keeper and
the Hollow are drawn larger with glowing, haloed eyes, the island ground gained shade
patches, grass cover and scattered detail so no frame is bare, the night is a shade lighter
with a wider firelight, and every screenshot scene is framed tighter (the cover now also
shows a raised fence). Same systems, same seed — only the read changed.

## Build notes — v2.1 (2026-12-01)

Field check before the round-3 cutoff: the strongest visible rivals state their goal on
screen and stage later-night stakes. V2.1 answers: the HUD now carries the run's objective
("Survive the Hollow · Keep the Light Lit") under the day dial, the night and storm scenes
are staged on Day 3 with Hollow already slain on the counter and a third Hollow at the
firelight's edge, the storm keeper is hurt enough to pulse the screen edges, and the island
grows denser (19 palms, 13 rocks, 9 driftwood) so no frame is bare.

## Build notes — v2.2 (2026-12-01)

Per-element crop-check (pre-flight): the palm crowns read as stiff stars — the fronds were
wide flat blades in one green. Rebuilt: thin tapered fronds that arc and droop, a dark
under-layer under the lit one, ring bands on the trunk, nuts tucked under the crown.
Shot determinism re-verified (two captures byte-identical).
