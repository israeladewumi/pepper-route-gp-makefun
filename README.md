# PEPPER ROUTE GP: drift the pepper line, tighter drift hotter boost, one peel ends it - 12 circuits, 8 racers, 12 items, 96 medals, 6 modes, 3 laps

![make.fun competition](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)
![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/israeladewumi/pepper-route-gp-makefun/rank.svg)
![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/israeladewumi/pepper-route-gp-makefun/reward.svg)

An original browser kart racer entered in
[make.fun's best kart racer game bounty](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
(competition `best-kart-racer-game-20261222-1600`).

**The one rule: drift the pepper line — tighter drift, hotter
boost, one peel ends it.** Market-day kart racing across Lagos:
an orange pepper line is painted through every bend, hugging the
inside. Steer hard at speed to drift; the closer your kart sits
to the pepper line, the faster the charge builds (1.6x on the
line), through WARM, HOT and PEPPER tiers. Release the steer and
the boost fires. But the line is also where the plantain peels
land, and one peel spins you exactly once.

- **12 circuits** — Mile 12 Market, Lagoon Bridge, Harmattan
  Dunes, Rainy Gutter Run, Danfo Depot Dash, Palm Grove Loop,
  Night Market Neon, Red Clay Ridge, Harbour Crane Yard,
  Festival Drum Circle, Mangrove Boardwalk and the Pepper Route
  Final. Each seed grows a distinct closed spline with its own
  grip, hazard and scenery (stalls, palms, drums, lanterns,
  containers, pepper piles)
- **8 racers** with faces and stats — Adaeze, Tunde, Ngozi,
  Segun, Funmi, Ibrahim, Yetunde and Chidi (speed / accel / grip
  / nerve feed the engine; pick yours with TAB)
- **12 items** — Pepper Boost, Plantain Peel, Zobo Shield, Suya
  Smoke, Akara Bomb, Ginger Surge, Palm Oil Slick, Kola Focus,
  Harmattan Gust, Lagoon Splash, Market Magnet and the rare
  Golden Pepper. Draws are comeback-weighted: further back,
  hotter items. Pick them up from the ? pads, fire with SPACE
- **96 medals** — 12 circuits x 8 measured conditions (Market
  Winner, Podium Trader, Pepper Drifter, Clean Kart, Comeback
  Cart, Item Ace, Swift Trader, Million Naira) on the medal wall
- **6 modes** — Grand Prix, Time Trial, Item Chaos (double
  pickups), Mirror Market (flipped circuits), Endurance Cup
  (3 races) and Championship (all 12 circuits, points
  25/18/15/12/10/8/6/4)
- **3 laps** a race, 8 karts on a grid, lap counter, live
  standings with gaps, minimap, item slot, speedometer and a
  drift-charge meter with tier ticks
- Score in the millions with the arithmetic printed exactly as
  paid: `48,000 x (1 + DRIFT 3 + COMBO 3 + POS 2) = +432,000`
- AI rivals race the spline with per-racer lines, braking for
  curvature, mild rubber-banding and item use; collisions,
  off-road slowdown, shield blocks, spin-outs and a finish you
  can cross first

## Play

```sh
node serve.ts   # then open http://localhost:8080/
```

Or open `game/index.html` in desktop Chrome. No build step, no
network: every file the game loads lives under `game/`.

Controls: arrows / WASD drive (steer hard at speed to drift,
release for boost), SPACE use item, ENTER next race, C catalog,
M medal wall, G mode, TAB racer, 1-9/0/-/= circuit, R restart.
Mouse: hold left/right of the track to steer, centre to
accelerate, double-click uses the item.

## Layout

- `game/` — the static game (one job per file under `game/src/`:
  config, circuits, racers, items, medals, track, engine,
  canvas-kit, render-track, render-karts, render-hud,
  render-catalog, render-medals, input, audio, shots, selftest,
  main)
- `screenshots/` — four 1280x720 renders of the game itself
  (final-lap drift battle, item chaos, catalog, medal wall)
- `main.ts` — hands the entry in (copies `game/` + `screenshots/`,
  writes `dossier.json` via the kit's `vendor/makefun-game.ts`)
- `tools/smoke.mjs`, `tools/shots.mjs` — selftest + screenshot
  capture I ran before entering (`?selftest=1` in the browser too)

Repository: `israeladewumi/pepper-route-gp-makefun`.
GitHub About: homepage
`https://make.fun/bounty/best-kart-racer-game-20261222-1600`,
topic `makefun`.

MIT licensed; see `LICENSE`.
