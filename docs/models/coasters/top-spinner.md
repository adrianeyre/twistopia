<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Top Spinner

Wind up a painted top and send it humming round the toy shop, through the blocks and off the shelf.

![Top Spinner](../../../public/pictures/blueprint-top-spinner.webp)

## In the game

|                    |                                             |
| ------------------ | ------------------------------------------- |
| Kind               | Spinning Coaster                            |
| Room for           | 16 riders in a train                        |
| Pieces of track    | 42                                          |
| Excitement         | 7.2 out of 10                               |
| Intensity          | 5.3 out of 10                               |
| Nausea             | 6.8 out of 10                               |
| Costs to build     | £13,149                                     |
| First ticket price | £11.50                                      |
| Research           | £1,600, after Dizzy Mouse and Pip's Express |

## Models

| File                                                                    | What it is           | Size    | Triangles, from near to far | Made by                                                        |
| ----------------------------------------------------------------------- | -------------------- | ------- | --------------------------- | -------------------------------------------------------------- |
| [`top-spinner-car`](../../../public/models/top-spinner-car.glb)         | One car of the train | 424 KB  | 31,924, 10,988, 1,934       | [Code](../../../scripts/models/sources/top-spinner-car.ts)     |
| [`top-spinner-station`](../../../public/models/top-spinner-station.glb) | The station          | 1339 KB | 114,560, 31,568, 7,654      | [Code](../../../scripts/models/sources/top-spinner-station.ts) |
| [`top-spinner-blocks`](../../../public/models/top-spinner-blocks.glb)   | Scenery on the track | 897 KB  | 62,924, 18,204, 2,742       | [Code](../../../scripts/models/sources/top-spinner-blocks.ts)  |

Its parts, which the game can move or show one at a time:

- `top-spinner-car`: `car`, `cab`, `nose`, `tail`
- `top-spinner-station`: `static`
- `top-spinner-blocks`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=top-spinner-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/top-spinner.json).

## More pictures

![Top Spinner in a park](../../../docs/screenshots/top-spinner.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
