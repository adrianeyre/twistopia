<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Kraken Splash

Sail a longboat over the hills, then plunge between the arms of the Kraken and into its pool.

![Kraken Splash](../../../public/pictures/blueprint-kraken-splash.webp)

## In the game

|                    |                      |
| ------------------ | -------------------- |
| Kind               | Water Coaster        |
| Room for           | 12 riders in a train |
| Pieces of track    | 40                   |
| Excitement         | 7 out of 10          |
| Intensity          | 5.8 out of 10        |
| Nausea             | 3.2 out of 10        |
| Costs to build     | £20,516              |
| First ticket price | £13                  |
| Research           | £1,800, after water  |

## Models

| File                                                                        | What it is           | Size    | Triangles, from near to far | Made by                                                          |
| --------------------------------------------------------------------------- | -------------------- | ------- | --------------------------- | ---------------------------------------------------------------- |
| [`kraken-splash-car`](../../../public/models/kraken-splash-car.glb)         | One car of the train | 491 KB  | 41,884, 12,150, 1,588       | [Code](../../../scripts/models/sources/kraken-splash-car.ts)     |
| [`kraken-splash-station`](../../../public/models/kraken-splash-station.glb) | The station          | 1157 KB | 83,744, 33,980, 6,276       | [Code](../../../scripts/models/sources/kraken-splash-station.ts) |
| [`kraken-splash-kraken`](../../../public/models/kraken-splash-kraken.glb)   | Scenery on the track | 1187 KB | 75,248, 24,882, 2,840       | [Code](../../../scripts/models/sources/kraken-splash-kraken.ts)  |

Its parts, which the game can move or show one at a time:

- `kraken-splash-car`: `car`, `nose`, `tail`
- `kraken-splash-station`: `static`
- `kraken-splash-kraken`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=kraken-splash-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/kraken-splash.json).

## More pictures

![Kraken Splash in a park](../../../docs/screenshots/kraken-splash.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
