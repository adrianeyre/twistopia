<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Turbine

Water power spins you up a spiral, through the blades of a giant turbine and round again, faster each time.

![Turbine](../../../public/pictures/blueprint-turbine.webp)

## In the game

|                    |                        |
| ------------------ | ---------------------- |
| Kind               | Launched Coaster       |
| Room for           | 16 riders in a train   |
| Pieces of track    | 37                     |
| Excitement         | 7.4 out of 10          |
| Intensity          | 7.4 out of 10          |
| Nausea             | 4.6 out of 10          |
| Costs to build     | £29,340                |
| First ticket price | £15                    |
| Research           | £1,900, after launched |

## Models

| File                                                            | What it is           | Size   | Triangles, from near to far | Made by                                                    |
| --------------------------------------------------------------- | -------------------- | ------ | --------------------------- | ---------------------------------------------------------- |
| [`turbine-car`](../../../public/models/turbine-car.glb)         | One car of the train | 458 KB | 41,074, 10,468, 1,176       | [Code](../../../scripts/models/sources/turbine-car.ts)     |
| [`turbine-station`](../../../public/models/turbine-station.glb) | The station          | 758 KB | 52,760, 19,700, 5,286       | [Code](../../../scripts/models/sources/turbine-station.ts) |
| [`turbine-casing`](../../../public/models/turbine-casing.glb)   | Scenery on the track | 424 KB | 33,120, 10,696, 2,408       | [Code](../../../scripts/models/sources/turbine-casing.ts)  |

Its parts, which the game can move or show one at a time:

- `turbine-car`: `car`, `nose`, `tail`
- `turbine-station`: `static`
- `turbine-casing`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=turbine-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/turbine.json).

## More pictures

![Turbine in a park](../../../docs/screenshots/turbine.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
