<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Lost Shaft

Nobody has worked this mine for years. Drop into the dark, feel your way round and ride the old lift back up.

![Lost Shaft](../../../public/pictures/blueprint-lost-shaft.webp)

## In the game

|                    |                           |
| ------------------ | ------------------------- |
| Kind               | Mine Train                |
| Room for           | 20 riders in a train      |
| Pieces of track    | 52                        |
| Excitement         | 7.1 out of 10             |
| Intensity          | 5.5 out of 10             |
| Nausea             | 3.9 out of 10             |
| Costs to build     | £19,826                   |
| First ticket price | £10.50                    |
| Research           | £1,600, after Runaway Ore |

## Models

| File                                                                      | What it is           | Size    | Triangles, from near to far | Made by                                                         |
| ------------------------------------------------------------------------- | -------------------- | ------- | --------------------------- | --------------------------------------------------------------- |
| [`lost-shaft-car`](../../../public/models/lost-shaft-car.glb)             | One car of the train | 475 KB  | 45,074, 8,808, 740          | [Code](../../../scripts/models/sources/lost-shaft-car.ts)       |
| [`lost-shaft-station`](../../../public/models/lost-shaft-station.glb)     | The station          | 1160 KB | 87,484, 25,084, 5,102       | [Code](../../../scripts/models/sources/lost-shaft-station.ts)   |
| [`lost-shaft-headframe`](../../../public/models/lost-shaft-headframe.glb) | Scenery on the track | 581 KB  | 39,782, 12,412, 3,292       | [Code](../../../scripts/models/sources/lost-shaft-headframe.ts) |

Its parts, which the game can move or show one at a time:

- `lost-shaft-car`: `car`, `nose`, `tail`
- `lost-shaft-station`: `static`
- `lost-shaft-headframe`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=lost-shaft-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/lost-shaft.json).

## More pictures

![Lost Shaft in a park](../../../docs/screenshots/lost-shaft.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
