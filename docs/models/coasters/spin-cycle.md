<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Spin Cycle

Climb into the drum for a cool wash, a hot rinse and a very fast spin. Socks may go missing.

![Spin Cycle](../../../public/pictures/blueprint-spin-cycle.webp)

## In the game

|                    |                           |
| ------------------ | ------------------------- |
| Kind               | Spinning Coaster          |
| Room for           | 16 riders in a train      |
| Pieces of track    | 44                        |
| Excitement         | 7.2 out of 10             |
| Intensity          | 6 out of 10               |
| Nausea             | 5.9 out of 10             |
| Costs to build     | £15,293                   |
| First ticket price | £12.50                    |
| Research           | £1,800, after Dizzy Mouse |

## Models

| File                                                                  | What it is           | Size    | Triangles, from near to far | Made by                                                       |
| --------------------------------------------------------------------- | -------------------- | ------- | --------------------------- | ------------------------------------------------------------- |
| [`spin-cycle-car`](../../../public/models/spin-cycle-car.glb)         | One car of the train | 549 KB  | 40,800, 13,016, 2,144       | [Code](../../../scripts/models/sources/spin-cycle-car.ts)     |
| [`spin-cycle-station`](../../../public/models/spin-cycle-station.glb) | The station          | 1071 KB | 87,288, 27,012, 4,772       | [Code](../../../scripts/models/sources/spin-cycle-station.ts) |
| [`spin-cycle-washer`](../../../public/models/spin-cycle-washer.glb)   | Scenery on the track | 1172 KB | 101,840, 27,192, 4,226      | [Code](../../../scripts/models/sources/spin-cycle-washer.ts)  |

Its parts, which the game can move or show one at a time:

- `spin-cycle-car`: `car`, `cab`, `nose`
- `spin-cycle-station`: `static`
- `spin-cycle-washer`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=spin-cycle-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/spin-cycle.json).

## More pictures

![Spin Cycle in a park](../../../docs/screenshots/spin-cycle.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
