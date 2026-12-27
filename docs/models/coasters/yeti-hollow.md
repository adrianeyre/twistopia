<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Yeti Hollow

Race through caves of glowing ice, and spiral down round a yeti who did not want to be woken.

![Yeti Hollow](../../../public/pictures/blueprint-yeti-hollow.webp)

## In the game

|                    |                           |
| ------------------ | ------------------------- |
| Kind               | Indoor Coaster            |
| Room for           | 20 riders in a train      |
| Pieces of track    | 38                        |
| Excitement         | 7.1 out of 10             |
| Intensity          | 5.7 out of 10             |
| Nausea             | 4.2 out of 10             |
| Costs to build     | £24,395                   |
| First ticket price | £14.50                    |
| Research           | £1,300, after Black Comet |

## Models

| File                                                                    | What it is              | Size   | Triangles, from near to far | Made by                                                        |
| ----------------------------------------------------------------------- | ----------------------- | ------ | --------------------------- | -------------------------------------------------------------- |
| [`yeti-hollow-car`](../../../public/models/yeti-hollow-car.glb)         | One car of the train    | 462 KB | 35,332, 11,700, 920         | [Code](../../../scripts/models/sources/yeti-hollow-car.ts)     |
| [`yeti-hollow-station`](../../../public/models/yeti-hollow-station.glb) | The station             | 984 KB | 69,616, 33,840, 3,172       | [Code](../../../scripts/models/sources/yeti-hollow-station.ts) |
| [`yeti-hollow-crown`](../../../public/models/yeti-hollow-crown.glb)     | What stands on the roof | 768 KB | 59,164, 17,834, 3,974       | [Code](../../../scripts/models/sources/yeti-hollow-crown.ts)   |
| [`yeti-hollow-yeti`](../../../public/models/yeti-hollow-yeti.glb)       | Scenery on the track    | 852 KB | 50,366, 20,060, 4,326       | [Code](../../../scripts/models/sources/yeti-hollow-yeti.ts)    |

Its parts, which the game can move or show one at a time:

- `yeti-hollow-car`: `car`, `nose`, `tail`
- `yeti-hollow-station`: `static`
- `yeti-hollow-crown`: `static`
- `yeti-hollow-yeti`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=yeti-hollow-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/yeti-hollow.json).

## More pictures

![Yeti Hollow in a park](../../../docs/screenshots/yeti-hollow.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
