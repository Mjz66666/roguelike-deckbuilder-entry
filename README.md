# Whiteout Dispatch

The summit relay has stopped answering. Carry the mail along a branching alpine railway, salvage equipment from wayward machines, and bring down the White Relay at the seventh stop.

## Play

Run `node serve.ts` and open the address printed by the server in desktop Chrome. The game is served directly from `game/` and needs no build step or internet connection. Add `?seed=1` for a repeatable dispatch.

Each turn you draw five cards and replenish energy. Read the intent badges, then decide which hits to block and which enemies to take down before they act. Exposed amplifies attack damage, Frost ticks before enemies act, and Retain lets you save a card for a later turn. After a fight, take one of three cards or skip the reward. Spend scrip at depots or stop at a shelter to heal or tune a card.

| Control | Action |
| --- | --- |
| Click or **1–9** | Select cards, reachable stops, rewards, or upgrades |
| Click enemy, or **← / →** then **Enter** | Aim and play the selected card |
| **Escape** | Cancel targeting or close an open panel |
| **Space** or **End turn** | Resolve enemy intents and draw the next hand |
| **Enter** | Start, confirm a target, or take the screen’s default action |
| **M** | Open the route chart during combat |
| **Tab** | Move between controls, including deck, piles, and help |

## Build and capture

Run `node scripts/check-game.mjs` for the deterministic gameplay checks. Pass `--browser` to also drive the combat controls in Chromium.

`node main.ts` copies the game and screenshots and builds the dossier under `/output`. Set `MAKEFUN_OUTPUT_DIR` to use a different directory.

`node scripts/screenshot.mjs` regenerates the four JPEGs using Playwright and its cached Chromium. With Playwright installed elsewhere, set `PLAYWRIGHT_MODULE` to its package entry file.

[![make.fun competition](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)
[![Competition rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Mjz66666/roguelike-deckbuilder-entry/rank.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)
[![Competition reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Mjz66666/roguelike-deckbuilder-entry/reward.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)
