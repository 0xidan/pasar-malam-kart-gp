# Pasar Malam Kart GP

[![make.fun bounty](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/0xidan/pasar-malam-kart-gp/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/0xidan/pasar-malam-kart-gp/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

A sunset kart racer around an Indonesian night market: 8 karts on the grid,
3 laps past food stalls, palms, string lights and a ferris wheel. Drift the
hairpin to charge a boost, grab item boxes for a chili boost, umbrella
shield, banana peel or firecracker rocket, and cross the finish first.

## Play

Static files, no build step, no network:

```sh
node serve.ts   # http://localhost:8080
```

Or open `game/index.html` in desktop Chrome.

- **↑ / W** gas · **↓ / S** brake · **← → / A D** steer
- **SHIFT** drift (release for boost) · **SPACE** use item
- **R** restart · **P** pause · **M** mute
- Touch: on-screen ◀ ▶ / ITEM / REM / GAS buttons; mouse hold steers.

## What's inside

- Pseudo-3D circuit with curves, hills, a drift-or-die hairpin and an
  inside-verge shortcut, boost pads and item rows.
- 7 AI rivals with racing lines, rubber-banding and their own items.
- Comeback-weighted item roulette, lap/position/timer HUD, progress
  minimap, countdown lights, finish standings, synthesized engine + SFX.

Hand-in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` writes the
dossier with the kit's `vendor/makefun-game.ts`.

MIT licensed. Built for the make.fun bounty
[Make the best kart racer game](https://make.fun/bounty/best-kart-racer-game-20261222-1600).
