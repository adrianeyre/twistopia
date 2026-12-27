<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Pulse

Your heart sets the beat. Neon peaks rise and fall like a heartbeat, with a loop and a corkscrew between them.

![Pulse](../../../public/pictures/blueprint-pulse.webp)

## In the game

|                    |                            |
| ------------------ | -------------------------- |
| Kind               | Steel Coaster              |
| Room for           | 20 riders in a train       |
| Pieces of track    | 39                         |
| Excitement         | 8.8 out of 10              |
| Intensity          | 8.5 out of 10              |
| Nausea             | 6 out of 10                |
| Costs to build     | £31,815                    |
| First ticket price | £15.50                     |
| Research           | £2,000, after Silver Comet |

## Models

| File                                                        | What it is           | Size   | Triangles, from near to far | Made by                                                  |
| ----------------------------------------------------------- | -------------------- | ------ | --------------------------- | -------------------------------------------------------- |
| [`pulse-car`](../../../public/models/pulse-car.glb)         | One car of the train | 579 KB | 50,864, 12,056, 1,844       | [Code](../../../scripts/models/sources/pulse-car.ts)     |
| [`pulse-station`](../../../public/models/pulse-station.glb) | The station          | 800 KB | 56,536, 18,612, 4,292       | [Code](../../../scripts/models/sources/pulse-station.ts) |
| [`pulse-heart`](../../../public/models/pulse-heart.glb)     | Scenery on the track | 562 KB | 36,612, 10,452, 2,592       | [Code](../../../scripts/models/sources/pulse-heart.ts)   |

Its parts, which the game can move or show one at a time:

- `pulse-car`: `car`, `nose`, `tail`
- `pulse-station`: `static`
- `pulse-heart`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=pulse-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/pulse.json).

## More pictures

![Pulse in a park](../../../docs/screenshots/pulse.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
