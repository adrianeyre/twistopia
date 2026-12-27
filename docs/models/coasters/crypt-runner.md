<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Crypt Runner

Hold on as a runaway cart rattles through an ancient crypt, past lanterns, traps and stone guardians.

![Crypt Runner](../../../public/pictures/blueprint-crypt-runner.webp)

## In the game

|                    |                            |
| ------------------ | -------------------------- |
| Kind               | Indoor Coaster             |
| Room for           | 20 riders in a train       |
| Pieces of track    | 49                         |
| Excitement         | 7 out of 10                |
| Intensity          | 4.8 out of 10              |
| Nausea             | 4.8 out of 10              |
| Costs to build     | £19,406                    |
| First ticket price | £12                        |
| Research           | £1,200, after Phantom Line |

## Models

| File                                                                      | What it is              | Size    | Triangles, from near to far | Made by                                                         |
| ------------------------------------------------------------------------- | ----------------------- | ------- | --------------------------- | --------------------------------------------------------------- |
| [`crypt-runner-car`](../../../public/models/crypt-runner-car.glb)         | One car of the train    | 475 KB  | 39,848, 11,804, 1,478       | [Code](../../../scripts/models/sources/crypt-runner-car.ts)     |
| [`crypt-runner-station`](../../../public/models/crypt-runner-station.glb) | The station             | 1724 KB | 145,394, 51,022, 6,624      | [Code](../../../scripts/models/sources/crypt-runner-station.ts) |
| [`crypt-runner-crown`](../../../public/models/crypt-runner-crown.glb)     | What stands on the roof | 717 KB  | 67,186, 17,164, 2,894       | [Code](../../../scripts/models/sources/crypt-runner-crown.ts)   |
| [`crypt-runner-hall`](../../../public/models/crypt-runner-hall.glb)       | Scenery on the track    | 1548 KB | 143,156, 36,824, 5,960      | [Code](../../../scripts/models/sources/crypt-runner-hall.ts)    |

Its parts, which the game can move or show one at a time:

- `crypt-runner-car`: `car`, `nose`, `tail`
- `crypt-runner-station`: `static`
- `crypt-runner-crown`: `static`
- `crypt-runner-hall`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=crypt-runner-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/crypt-runner.json).

## More pictures

![Crypt Runner in a park](../../../docs/screenshots/crypt-runner.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
