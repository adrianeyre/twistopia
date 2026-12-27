<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Iron Gale

A storm of riveted iron: one steep plunge, a loop, a barrel roll and a spiral round the giant weather vane.

![Iron Gale](../../../public/pictures/blueprint-iron-gale.webp)

## In the game

|                    |                            |
| ------------------ | -------------------------- |
| Kind               | Steel Coaster              |
| Room for           | 20 riders in a train       |
| Pieces of track    | 49                         |
| Excitement         | 9.2 out of 10              |
| Intensity          | 8.3 out of 10              |
| Nausea             | 6 out of 10                |
| Costs to build     | £38,548                    |
| First ticket price | £16                        |
| Research           | £2,200, after Silver Comet |

## Models

| File                                                                | What it is           | Size    | Triangles, from near to far | Made by                                                      |
| ------------------------------------------------------------------- | -------------------- | ------- | --------------------------- | ------------------------------------------------------------ |
| [`iron-gale-car`](../../../public/models/iron-gale-car.glb)         | One car of the train | 611 KB  | 56,828, 16,888, 1,496       | [Code](../../../scripts/models/sources/iron-gale-car.ts)     |
| [`iron-gale-station`](../../../public/models/iron-gale-station.glb) | The station          | 1128 KB | 70,240, 28,840, 9,540       | [Code](../../../scripts/models/sources/iron-gale-station.ts) |
| [`iron-gale-vane`](../../../public/models/iron-gale-vane.glb)       | Scenery on the track | 601 KB  | 48,568, 12,228, 2,668       | [Code](../../../scripts/models/sources/iron-gale-vane.ts)    |

Its parts, which the game can move or show one at a time:

- `iron-gale-car`: `car`, `nose`, `tail`
- `iron-gale-station`: `static`
- `iron-gale-vane`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=iron-gale-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/iron-gale.json).

## More pictures

![Iron Gale in a park](../../../docs/screenshots/iron-gale.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
