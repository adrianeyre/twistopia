<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Puffin Flyer

A flock of puffins swoops round the lighthouse and home again. Small hills, big views.

![Puffin Flyer](../../../public/pictures/blueprint-puffin-flyer.webp)

## In the game

|                    |                                |
| ------------------ | ------------------------------ |
| Kind               | Junior Coaster                 |
| Room for           | 12 riders in a train           |
| Pieces of track    | 24                             |
| Excitement         | 4.3 out of 10                  |
| Intensity          | 2.6 out of 10                  |
| Nausea             | 2.1 out of 10                  |
| Costs to build     | £6,276                         |
| First ticket price | £5.50                          |
| Research           | £400, after Caterpillar Capers |

## Models

| File                                                                            | What it is           | Size    | Triangles, from near to far | Made by                                                            |
| ------------------------------------------------------------------------------- | -------------------- | ------- | --------------------------- | ------------------------------------------------------------------ |
| [`puffin-flyer-car`](../../../public/models/puffin-flyer-car.glb)               | One car of the train | 311 KB  | 28,020, 7,632, 1,086        | [Code](../../../scripts/models/sources/puffin-flyer-car.ts)        |
| [`puffin-flyer-station`](../../../public/models/puffin-flyer-station.glb)       | The station          | 1102 KB | 91,420, 31,264, 4,996       | [Code](../../../scripts/models/sources/puffin-flyer-station.ts)    |
| [`puffin-flyer-lighthouse`](../../../public/models/puffin-flyer-lighthouse.glb) | Scenery on the track | 737 KB  | 43,008, 15,940, 3,652       | [Code](../../../scripts/models/sources/puffin-flyer-lighthouse.ts) |

Its parts, which the game can move or show one at a time:

- `puffin-flyer-car`: `car`, `nose`, `tail`
- `puffin-flyer-station`: `static`
- `puffin-flyer-lighthouse`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=puffin-flyer-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/puffin-flyer.json).

## More pictures

![Puffin Flyer in a park](../../../docs/screenshots/puffin-flyer.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
