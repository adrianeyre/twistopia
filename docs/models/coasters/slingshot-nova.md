<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Slingshot Nova

A colossal slingshot fires you straight up at the stars, then down through a loop and a slow, floating roll.

![Slingshot Nova](../../../public/pictures/blueprint-slingshot-nova.webp)

## In the game

|                    |                         |
| ------------------ | ----------------------- |
| Kind               | Launched Coaster        |
| Room for           | 16 riders in a train    |
| Pieces of track    | 40                      |
| Excitement         | 9 out of 10             |
| Intensity          | 8.9 out of 10           |
| Nausea             | 5.9 out of 10           |
| Costs to build     | £35,179                 |
| First ticket price | £17                     |
| Research           | £2,400, after Ion Burst |

## Models

| File                                                                          | What it is           | Size   | Triangles, from near to far | Made by                                                           |
| ----------------------------------------------------------------------------- | -------------------- | ------ | --------------------------- | ----------------------------------------------------------------- |
| [`slingshot-nova-car`](../../../public/models/slingshot-nova-car.glb)         | One car of the train | 443 KB | 38,104, 9,428, 1,212        | [Code](../../../scripts/models/sources/slingshot-nova-car.ts)     |
| [`slingshot-nova-station`](../../../public/models/slingshot-nova-station.glb) | The station          | 936 KB | 59,840, 27,700, 6,436       | [Code](../../../scripts/models/sources/slingshot-nova-station.ts) |
| [`slingshot-nova-frame`](../../../public/models/slingshot-nova-frame.glb)     | Scenery on the track | 743 KB | 68,012, 16,810, 1,404       | [Code](../../../scripts/models/sources/slingshot-nova-frame.ts)   |

Its parts, which the game can move or show one at a time:

- `slingshot-nova-car`: `car`, `nose`, `tail`
- `slingshot-nova-station`: `static`
- `slingshot-nova-frame`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=slingshot-nova-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/slingshot-nova.json).

## More pictures

![Slingshot Nova in a park](../../../docs/screenshots/slingshot-nova.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
