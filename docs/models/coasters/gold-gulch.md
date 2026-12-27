<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Gold Gulch

A little steam engine hauls its ore carts through the old mine and round the gulch.

![Gold Gulch](../../../public/pictures/blueprint-gold-gulch.webp)

## In the game

|                    |                      |
| ------------------ | -------------------- |
| Kind               | Mine Train           |
| Room for           | 20 riders in a train |
| Pieces of track    | 45                   |
| Excitement         | 5.5 out of 10        |
| Intensity          | 3.7 out of 10        |
| Nausea             | 3.1 out of 10        |
| Costs to build     | £14,718              |
| First ticket price | £8.50                |
| Research           | £900, after mine     |

## Models

| File                                                                  | What it is           | Size   | Triangles, from near to far | Made by                                                       |
| --------------------------------------------------------------------- | -------------------- | ------ | --------------------------- | ------------------------------------------------------------- |
| [`gold-gulch-car`](../../../public/models/gold-gulch-car.glb)         | One car of the train | 321 KB | 25,244, 7,662, 1,020        | [Code](../../../scripts/models/sources/gold-gulch-car.ts)     |
| [`gold-gulch-station`](../../../public/models/gold-gulch-station.glb) | The station          | 689 KB | 39,720, 17,700, 4,796       | [Code](../../../scripts/models/sources/gold-gulch-station.ts) |

Its parts, which the game can move or show one at a time:

- `gold-gulch-car`: `car`, `nose`
- `gold-gulch-station`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=gold-gulch-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/gold-gulch.json).

## More pictures

![Gold Gulch in a park](../../../docs/screenshots/gold-gulch.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
