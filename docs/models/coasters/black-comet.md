<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Black Comet

Chase a comet through deep space in the dark, past glowing planets, and roll through its tail.

![Black Comet](../../../public/pictures/blueprint-black-comet.webp)

## In the game

|                    |                      |
| ------------------ | -------------------- |
| Kind               | Indoor Coaster       |
| Room for           | 20 riders in a train |
| Pieces of track    | 38                   |
| Excitement         | 7.5 out of 10        |
| Intensity          | 6.6 out of 10        |
| Nausea             | 5.1 out of 10        |
| Costs to build     | £23,239              |
| First ticket price | £13.50               |
| Research           | £1,100, after indoor |

## Models

| File                                                                    | What it is              | Size   | Triangles, from near to far | Made by                                                        |
| ----------------------------------------------------------------------- | ----------------------- | ------ | --------------------------- | -------------------------------------------------------------- |
| [`black-comet-car`](../../../public/models/black-comet-car.glb)         | One car of the train    | 345 KB | 25,976, 7,334, 788          | [Code](../../../scripts/models/sources/black-comet-car.ts)     |
| [`black-comet-station`](../../../public/models/black-comet-station.glb) | The station             | 871 KB | 66,080, 29,440, 3,262       | [Code](../../../scripts/models/sources/black-comet-station.ts) |
| [`black-comet-crown`](../../../public/models/black-comet-crown.glb)     | What stands on the roof | 490 KB | 32,904, 10,508, 2,536       | [Code](../../../scripts/models/sources/black-comet-crown.ts)   |
| [`black-comet-core`](../../../public/models/black-comet-core.glb)       | Scenery on the track    | 466 KB | 17,540, 7,516, 2,544        | [Code](../../../scripts/models/sources/black-comet-core.ts)    |
| [`black-comet-planet`](../../../public/models/black-comet-planet.glb)   | Scenery on the track    | 355 KB | 26,444, 8,416, 1,388        | [Code](../../../scripts/models/sources/black-comet-planet.ts)  |

Its parts, which the game can move or show one at a time:

- `black-comet-car`: `car`, `nose`, `tail`
- `black-comet-station`: `static`
- `black-comet-crown`: `static`
- `black-comet-core`: `static`
- `black-comet-planet`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=black-comet-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/black-comet.json).

## More pictures

![Black Comet in a park](../../../docs/screenshots/black-comet.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
