<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Albatross

Skim the waves on wide white wings, past the lighthouse and right through the hold of a tall ship.

![Albatross](../../../public/pictures/blueprint-albatross.webp)

## In the game

|                    |                         |
| ------------------ | ----------------------- |
| Kind               | Flying Coaster          |
| Room for           | 12 riders in a train    |
| Pieces of track    | 46                      |
| Excitement         | 9.1 out of 10           |
| Intensity          | 8.7 out of 10           |
| Nausea             | 5.8 out of 10           |
| Costs to build     | £41,207                 |
| First ticket price | £17                     |
| Research           | £2,800, after Sky Manta |

## Models

| File                                                                      | What it is           | Size    | Triangles, from near to far | Made by                                                         |
| ------------------------------------------------------------------------- | -------------------- | ------- | --------------------------- | --------------------------------------------------------------- |
| [`albatross-car`](../../../public/models/albatross-car.glb)               | One car of the train | 619 KB  | 50,136, 12,956, 1,538       | [Code](../../../scripts/models/sources/albatross-car.ts)        |
| [`albatross-station`](../../../public/models/albatross-station.glb)       | The station          | 1154 KB | 82,594, 33,514, 5,002       | [Code](../../../scripts/models/sources/albatross-station.ts)    |
| [`albatross-ship`](../../../public/models/albatross-ship.glb)             | Scenery on the track | 1334 KB | 65,642, 33,014, 7,698       | [Code](../../../scripts/models/sources/albatross-ship.ts)       |
| [`albatross-lighthouse`](../../../public/models/albatross-lighthouse.glb) | Scenery on the track | 765 KB  | 50,636, 16,762, 5,916       | [Code](../../../scripts/models/sources/albatross-lighthouse.ts) |

Its parts, which the game can move or show one at a time:

- `albatross-car`: `car`, `nose`, `tail`
- `albatross-station`: `static`
- `albatross-ship`: `static`
- `albatross-lighthouse`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=albatross-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/albatross.json).

## More pictures

![Albatross in a park](../../../docs/screenshots/albatross.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
