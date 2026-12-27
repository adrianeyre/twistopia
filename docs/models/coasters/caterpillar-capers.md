<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Caterpillar Capers

A gentle ride on a smiling caterpillar, over the leaves and right through a juicy apple.

![Caterpillar Capers](../../../public/pictures/blueprint-caterpillar-capers.webp)

## In the game

|                    |                      |
| ------------------ | -------------------- |
| Kind               | Junior Coaster       |
| Room for           | 12 riders in a train |
| Pieces of track    | 26                   |
| Excitement         | 3.7 out of 10        |
| Intensity          | 2.1 out of 10        |
| Nausea             | 1.8 out of 10        |
| Costs to build     | £5,713               |
| First ticket price | £5                   |
| Research           | £300, after junior   |

## Models

| File                                                                                  | What it is           | Size    | Triangles, from near to far | Made by                                                               |
| ------------------------------------------------------------------------------------- | -------------------- | ------- | --------------------------- | --------------------------------------------------------------------- |
| [`caterpillar-capers-car`](../../../public/models/caterpillar-capers-car.glb)         | One car of the train | 410 KB  | 36,352, 10,336, 2,036       | [Code](../../../scripts/models/sources/caterpillar-capers-car.ts)     |
| [`caterpillar-capers-station`](../../../public/models/caterpillar-capers-station.glb) | The station          | 1554 KB | 121,080, 54,796, 8,214      | [Code](../../../scripts/models/sources/caterpillar-capers-station.ts) |
| [`caterpillar-capers-apple`](../../../public/models/caterpillar-capers-apple.glb)     | Scenery on the track | 537 KB  | 52,656, 18,366, 2,462       | [Code](../../../scripts/models/sources/caterpillar-capers-apple.ts)   |

Its parts, which the game can move or show one at a time:

- `caterpillar-capers-car`: `car`, `nose`, `tail`
- `caterpillar-capers-station`: `static`
- `caterpillar-capers-apple`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=caterpillar-capers-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/caterpillar-capers.json).

## More pictures

![Caterpillar Capers in a park](../../../docs/screenshots/caterpillar-capers.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
