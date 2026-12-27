<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Root Ripper

Dive under the roots of a giant old tree, down into the earth and out through the trenches.

![Root Ripper](../../../public/pictures/blueprint-root-ripper.webp)

## In the game

|                    |                             |
| ------------------ | --------------------------- |
| Kind               | Inverted Coaster            |
| Room for           | 14 riders in a train        |
| Pieces of track    | 48                          |
| Excitement         | 9.4 out of 10               |
| Intensity          | 9.1 out of 10               |
| Nausea             | 6.8 out of 10               |
| Costs to build     | £41,360                     |
| First ticket price | £17                         |
| Research           | £2,800, after Hanging Hydra |

## Models

| File                                                                    | What it is           | Size    | Triangles, from near to far | Made by                                                        |
| ----------------------------------------------------------------------- | -------------------- | ------- | --------------------------- | -------------------------------------------------------------- |
| [`root-ripper-car`](../../../public/models/root-ripper-car.glb)         | One car of the train | 550 KB  | 42,848, 13,176, 2,734       | [Code](../../../scripts/models/sources/root-ripper-car.ts)     |
| [`root-ripper-station`](../../../public/models/root-ripper-station.glb) | The station          | 1237 KB | 83,264, 32,396, 4,826       | [Code](../../../scripts/models/sources/root-ripper-station.ts) |
| [`root-ripper-tree`](../../../public/models/root-ripper-tree.glb)       | Scenery on the track | 1315 KB | 89,904, 33,118, 5,362       | [Code](../../../scripts/models/sources/root-ripper-tree.ts)    |

Its parts, which the game can move or show one at a time:

- `root-ripper-car`: `car`, `nose`, `tail`
- `root-ripper-station`: `static`
- `root-ripper-tree`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=root-ripper-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/root-ripper.json).

## More pictures

![Root Ripper in a park](../../../docs/screenshots/root-ripper.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
