# Turkey Run — Escape Thanksgiving

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/mokoooo/makefun-turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/mokoooo/makefun-turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![license](https://img.shields.io/badge/license-MIT-green)](LICENSE)

A complete, original turkey escape game for the [make.fun turkey-run-game-01 bounty](https://make.fun/c/turkey-run-game-01). It runs offline in a desktop browser from static files — no network requests, no libraries, plain canvas 2D + ES modules.

## The story

Thanksgiving is coming — and you are the dinner. Run, turkey, run: flee the farmyard, through the barn, past the kitchen, and reach the woods **1000 metres** away. The farmer is right behind you, carving knives rain from above, and the ovens glow hot on the floor.

## How to play

- **← → or A / D** — steer left and right (keep moving right to pull away from the farmer)
- **↑ / W / Space** — jump (jump the hot ovens)
- **P or Esc** — pause · **M** — mute
- Click / Space also starts and restarts.

Eat corn (+10 points, pushes the farmer back), dodge knives (+1 point each, a hit costs a life and lets the farmer close in), jump or steer around hot ovens (touching one costs a life). Three lives. If the farmer's gap hits zero, or your lives run out, you are **caught for dinner**. Reach 1000 m and you **escape**.

The HUD shows score, distance, stage (Farmyard → Barn → Kitchen), lives, and a farmer-closeness bar. Synthesised WebAudio sounds (gobble, pickup, hit, escape/caught jingles) — no audio files.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored `vendor/makefun-game.ts`.

## License

MIT — see [LICENSE](LICENSE).
