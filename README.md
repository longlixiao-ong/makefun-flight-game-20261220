# Paper Post — Rooftop Courier

[![make.fun](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/c/best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/longlixiao-ong/makefun-flight-game-20261220/rank.svg)](https://make.fun/c/best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/longlixiao-ong/makefun-flight-game-20261220/reward.svg)](https://make.fun/c/best-flight-game-20261220-1200)

An entry for the [make.fun](https://make.fun) best flight game bounty by cole-ray.

You are the city's paper-plane courier. Glide rooftop to rooftop at dawn,
noon, golden hour and night, drop each parcel onto the glowing delivery pad,
and bullseye the gold ring to chain combo points. Ride rising thermals for
free height, read the wind before you release, and do not argue with the
pigeon flocks — three hull hits end the shift.

## How to play

- **W/S or ↑/↓** — pitch the plane (climbing bleeds speed, diving gains it)
- **A/D or ←/→** — brake / boost
- **Mouse hold / touch drag** — steer toward the pointer
- **SPACE or click** — drop the parcel (a parachute slows the last stretch)
- **P** — pause · **M** — mute · **1/2/3** — Breeze / Trade Wind / Storm Post

Each delivery adds 4 seconds to the shift clock. Accuracy rings pay
100 / 180 / 300, multiplied by your combo and the difficulty.

## Run it

Static files, no build step, no network: serve `game/` with any static HTTP
server and open `index.html`, or just open the file in a desktop browser.

```
python3 -m http.server -d game 8080
```

Hand-in (make.fun): `MAKEFUN_OUTPUT_DIR=out node main.ts` writes the dossier.

## Layout

- `game/index.html` — page shell
- `game/src/main.js` — flight physics, drops, scoring, input
- `game/src/world.js` — seeded rooftop city, difficulties, day phases
- `game/src/render.js` — sky, city, plane, HUD, menu and settlement screens
- `game/src/audio.js` — WebAudio synth sound effects (no audio files)
- `main.ts` — copies `game/` + `screenshots/` out and builds the dossier
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

MIT licensed. All art is drawn in code; all sound is synthesized.
