# lanternfin-bay

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/a1918182809/lanternfin-bay/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/a1918182809/lanternfin-bay/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Lanternfin Bay** is an original 2D fishing game for desktop browsers. It runs offline from plain static files and is played with keyboard and mouse.

![The fight: a Copperback Bream on the line, tension meter in the sweet spot](screenshots/1-fight.jpg)

Row the skiff *Wren* out past the striped lighthouse, cast toward the mouse, and let your lure sink through four living layers of sea:
**Sunlit Shallows**, the **Kelp Forest**, the **Twilight Drop** and the glowing **Lantern Abyss**.
Strike when a fish bites, then fight it on a tension meter. Reel while the line is easy and let go when it surges, or the line snaps.
Land the fish and sell it, upgrade your rod, reel, line and lure in the tackle shop, and fill the Journal with all twelve species.
The legendary Tidewarden is one of them.

| | |
|---|---|
| ![Deep-sea bite](screenshots/2-abyss.jpg) | ![New species card](screenshots/3-catch.jpg) |
| ![Catch log with the day's earnings](screenshots/4-log.jpg) | |

## Controls

| Input | Action |
|---|---|
| Hold click / `Space`, release | Charge and cast toward the mouse |
| Hold click / `Space` | Reel in (keep the tension needle in the green) |
| Click / `Space` on a bite | Strike |
| `A` `D` / `←` `→` | Row the boat |
| `W` `S` / `↑` `↓` | Lift / sink the lure |
| `J` `L` `B` | Journal · Log · Shop |
| `M` | Sound on/off |

Each day runs from 06:00 to 20:00 (five real minutes). At dusk the Log totals up what the day was worth.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Hand-in (what the make.fun grader runs): `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`

## How it's built

There are no libraries and no assets. Everything is drawn with Canvas 2D, and every sound is synthesised with WebAudio.

| File | Job |
|---|---|
| `game/js/main.js` | Frame loop, input, camera, draw order |
| `game/js/fishing.js` | Cast → sink → bite → strike → tension fight → landing |
| `game/js/school.js` | Fish population AI: wander, notice the lure, nibble, bite |
| `game/js/species.js` | The 12 species, depth zones, shop upgrade tracks |
| `game/js/drawfish.js` | Procedural fish painter (7 body shapes, patterns, bioluminescence) |
| `game/js/scenery.js` · `water.js` · `seabed.js` | Sky and lighthouse · waves, glints, light shafts · reef, kelp, vents |
| `game/js/boat.js` | Skiff, angler, bending rod, line and lure |
| `game/js/hud.js` · `panels.js` | HUD and tension meter · Journal, Log, Shop, Day's End, catch card |
| `game/js/progress.js` · `audio.js` · `effects.js` · `shots.js` | Save data · synth sound · splashes · screenshot scenes |

MIT licensed.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
