<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Ion Burst

One enormous push hurls the train through the charging rings and straight into a loop.

![Ion Burst](../../../public/pictures/blueprint-ion-burst.webp)

## In the game

|                    |                        |
| ------------------ | ---------------------- |
| Kind               | Launched Coaster       |
| Room for           | 16 riders in a train   |
| Pieces of track    | 39                     |
| Excitement         | 9.3 out of 10          |
| Intensity          | 9.1 out of 10          |
| Nausea             | 7.1 out of 10          |
| Costs to build     | £37,847                |
| First ticket price | £16.50                 |
| Research           | £2,000, after launched |

## Models

| File                                                                | What it is           | Size   | Triangles, from near to far | Made by                                                      |
| ------------------------------------------------------------------- | -------------------- | ------ | --------------------------- | ------------------------------------------------------------ |
| [`ion-burst-car`](../../../public/models/ion-burst-car.glb)         | One car of the train | 456 KB | 43,416, 10,864, 1,180       | [Code](../../../scripts/models/sources/ion-burst-car.ts)     |
| [`ion-burst-station`](../../../public/models/ion-burst-station.glb) | The station          | 895 KB | 76,920, 24,164, 4,820       | [Code](../../../scripts/models/sources/ion-burst-station.ts) |

Its parts, which the game can move or show one at a time:

- `ion-burst-car`: `car`, `nose`
- `ion-burst-station`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=ion-burst-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/ion-burst.json).

## More pictures

![Ion Burst in a park](../../../docs/screenshots/ion-burst.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
