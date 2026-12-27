<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Cosmic Whirl

Tumble through space in a spinning satellite, once round the ringed planet and home again.

![Cosmic Whirl](../../../public/pictures/blueprint-cosmic-whirl.webp)

## In the game

|                    |                              |
| ------------------ | ---------------------------- |
| Kind               | Spinning Coaster             |
| Room for           | 16 riders in a train         |
| Pieces of track    | 32                           |
| Excitement         | 6.5 out of 10                |
| Intensity          | 4.7 out of 10                |
| Nausea             | 5.9 out of 10                |
| Costs to build     | £13,277                      |
| First ticket price | £12                          |
| Research           | £1,700, after Teacup Tornado |

## Models

| File                                                                      | What it is           | Size    | Triangles, from near to far | Made by                                                         |
| ------------------------------------------------------------------------- | -------------------- | ------- | --------------------------- | --------------------------------------------------------------- |
| [`cosmic-whirl-car`](../../../public/models/cosmic-whirl-car.glb)         | One car of the train | 481 KB  | 38,836, 10,180, 1,736       | [Code](../../../scripts/models/sources/cosmic-whirl-car.ts)     |
| [`cosmic-whirl-station`](../../../public/models/cosmic-whirl-station.glb) | The station          | 1042 KB | 85,152, 28,328, 6,658       | [Code](../../../scripts/models/sources/cosmic-whirl-station.ts) |
| [`cosmic-whirl-planet`](../../../public/models/cosmic-whirl-planet.glb)   | Scenery on the track | 453 KB  | 33,132, 10,732, 2,812       | [Code](../../../scripts/models/sources/cosmic-whirl-planet.ts)  |

Its parts, which the game can move or show one at a time:

- `cosmic-whirl-car`: `car`, `cab`, `nose`
- `cosmic-whirl-station`: `static`
- `cosmic-whirl-planet`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=cosmic-whirl-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/cosmic-whirl.json).

## More pictures

![Cosmic Whirl in a park](../../../docs/screenshots/cosmic-whirl.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
