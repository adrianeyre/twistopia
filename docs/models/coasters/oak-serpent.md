<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Oak Serpent

A carved serpent dives through the heart of a hollow oak, then slithers from side to side all the way home.

![Oak Serpent](../../../public/pictures/blueprint-oak-serpent.webp)

## In the game

|                    |                           |
| ------------------ | ------------------------- |
| Kind               | Wooden Coaster            |
| Room for           | 20 riders in a train      |
| Pieces of track    | 42                        |
| Excitement         | 6.8 out of 10             |
| Intensity          | 6.1 out of 10             |
| Nausea             | 4.1 out of 10             |
| Costs to build     | £15,172                   |
| First ticket price | £10.50                    |
| Research           | £1,500, after Timber Fang |

## Models

| File                                                                    | What it is           | Size   | Triangles, from near to far | Made by                                                        |
| ----------------------------------------------------------------------- | -------------------- | ------ | --------------------------- | -------------------------------------------------------------- |
| [`oak-serpent-car`](../../../public/models/oak-serpent-car.glb)         | One car of the train | 474 KB | 44,556, 11,648, 1,230       | [Code](../../../scripts/models/sources/oak-serpent-car.ts)     |
| [`oak-serpent-station`](../../../public/models/oak-serpent-station.glb) | The station          | 956 KB | 67,202, 21,650, 4,078       | [Code](../../../scripts/models/sources/oak-serpent-station.ts) |
| [`oak-serpent-tree`](../../../public/models/oak-serpent-tree.glb)       | Scenery on the track | 781 KB | 65,562, 19,126, 2,008       | [Code](../../../scripts/models/sources/oak-serpent-tree.ts)    |

Its parts, which the game can move or show one at a time:

- `oak-serpent-car`: `car`, `nose`, `tail`
- `oak-serpent-station`: `static`
- `oak-serpent-tree`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=oak-serpent-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/oak-serpent.json).

## More pictures

![Oak Serpent in a park](../../../docs/screenshots/oak-serpent.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
