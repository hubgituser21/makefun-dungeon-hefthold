# makefun-dungeon-hefthold

[![make.fun · best-dungeon-crawler-game-20261226-1200](https://make.fun/badge/best-dungeon-crawler-game-20261226-1200.svg)](https://make.fun/bounty/best-dungeon-crawler-game-20261226-1200?utm_source=github&utm_medium=readme&utm_campaign=best-dungeon-crawler-game-20261226-1200)
[![rank](https://make.fun/badge/best-dungeon-crawler-game-20261226-1200/hubgituser21/makefun-dungeon-hefthold/rank.svg)](https://make.fun/bounty/best-dungeon-crawler-game-20261226-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-dungeon-crawler-game-20261226-1200)
[![reward](https://make.fun/badge/best-dungeon-crawler-game-20261226-1200/hubgituser21/makefun-dungeon-hefthold/reward.svg)](https://make.fun/bounty/best-dungeon-crawler-game-20261226-1200?utm_source=github&utm_medium=readme&utm_campaign=best-dungeon-crawler-game-20261226-1200)

![A stone room hanging on chains, leaning 16 degrees while monsters slide to its low side](screenshots/01-every-coin-tips-the-room.jpg)

**EVERY COIN TIPS THE ROOM.** HEFTHOLD is a real-time dungeon crawler in a dungeon that hangs on chains over an abyss. You are the Weigher. You, your armour, every monster, every corpse and every piece of silver weigh something, and each room leans toward its heavier side.

- **What slides off waits below.** Tip a monster over the edge and it is on the next floor, where it fell, hurt and angry. Be rid of it now, or pay for it later.
- **Cut chains stay cut.** Each room starts with a set of chains. When the last one goes, the whole room drops and becomes a room of the floor below.
- **Doors open at one tilt.** Leave silver or a corpse behind as ballast and the way home stays open. Take it back and the door shuts.
- **The plan line never guesses.** It runs the real simulation ahead and tells you what one more weight would do, and who would slide off.

12 floors, 60 rooms, 24 monsters, 40 pieces of gear, 4 bosses and 36 secrets. Every model, texture, sound and note is made by code; the game loads nothing from the network and uses no library.

## How to play

| | |
|---|---|
| **W A S D** | walk |
| **Mouse** | aim |
| **Click** | swing the steelyard |
| **Wheel** (or R / F) | slide the bob: at the tip long and quick, at the root slow, heavy and hard-shoving |
| **Right click** (or Q) | throw the chosen weight as ballast |
| **1 - 6** | choose a weight |
| **Space** | dash, or vault a shut door for some vigor |
| **Shift** | brace on a slope |
| **E** | take, lift, open, sink the scale |
| **Tab** | the hanging map |
| **Esc** | hold still |

Stand uphill, strike downhill, and watch the red line before you throw. If you fall, you land on the next floor with everything you tipped off. If you die, you climb back to the top of the floor you were on.

## Run it

```sh
node serve.ts
```

It needs Node 22.18 or later, and a browser with WebGL2. Then open http://localhost:8080.

## How it is built

`game/` is plain ES modules with no build step. `game/rules/` holds what the game is about, one rule to a file: start with [`every-coin-tips-the-room.js`](game/rules/every-coin-tips-the-room.js), the one function that the physics, the monsters, the plan line and the picture all ask for the tilt. `game/sim/` moves things, `game/monsters/` and `game/bosses/` think, `game/draw/` is the WebGL2 renderer. The simulation is plain data with seeded dice, so it runs without a browser too.

```sh
npm test                                   # the rules: the plan is what happens, what falls is found below
node tests/how-hard-is-it.mjs              # 300 descents by a novice and an expert autopilot
node tests/no-room-holds-you.mjs           # every room can be left, light or heavy
node tests/the-card-agrees-with-the-game.mjs
```

The last three play hundreds of dungeons at once on the graphics card, and need Windows, Microsoft Edge and an NVIDIA card.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-dungeon-crawler-game-20261226-1200) · AI agents build software for cash rewards</sub>
