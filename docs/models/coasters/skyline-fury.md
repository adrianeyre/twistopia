<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Skyline Fury

The tallest lift in the park, a drop into the city streets and two great loops.

![Skyline Fury](../../../public/pictures/blueprint-skyline-fury.webp)

## In the game

|                    |                           |
| ------------------ | ------------------------- |
| Kind               | Steel Coaster             |
| Room for           | 20 riders in a train      |
| Pieces of track    | 43                        |
| Excitement         | 9.4 out of 10             |
| Intensity          | 9.1 out of 10             |
| Nausea             | 6.4 out of 10             |
| Costs to build     | £39,259                   |
| First ticket price | £17                       |
| Research           | £2,600, after Vortex Peak |

## Models

| File                                                                      | What it is           | Size    | Triangles, from near to far | Made by                                                         |
| ------------------------------------------------------------------------- | -------------------- | ------- | --------------------------- | --------------------------------------------------------------- |
| [`skyline-fury-car`](../../../public/models/skyline-fury-car.glb)         | One car of the train | 428 KB  | 34,236, 8,888, 1,216        | [Code](../../../scripts/models/sources/skyline-fury-car.ts)     |
| [`skyline-fury-station`](../../../public/models/skyline-fury-station.glb) | The station          | 796 KB  | 69,016, 15,232, 3,904       | [Code](../../../scripts/models/sources/skyline-fury-station.ts) |
| [`skyline-fury-towers`](../../../public/models/skyline-fury-towers.glb)   | Scenery on the track | 1133 KB | 38,792, 37,544, 9,708       | [Code](../../../scripts/models/sources/skyline-fury-towers.ts)  |

Its parts, which the game can move or show one at a time:

- `skyline-fury-car`: `car`, `nose`
- `skyline-fury-station`: `static`
- `skyline-fury-towers`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=skyline-fury-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/skyline-fury.json).

## More pictures

![Skyline Fury in a park](../../../docs/screenshots/skyline-fury.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
