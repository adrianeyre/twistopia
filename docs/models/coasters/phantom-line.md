<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Phantom Line

A ghostly conductor calls all aboard for the last train through an underground station that closed long ago.

![Phantom Line](../../../public/pictures/blueprint-phantom-line.webp)

## In the game

|                    |                      |
| ------------------ | -------------------- |
| Kind               | Indoor Coaster       |
| Room for           | 20 riders in a train |
| Pieces of track    | 53                   |
| Excitement         | 7.2 out of 10        |
| Intensity          | 4.4 out of 10        |
| Nausea             | 4.9 out of 10        |
| Costs to build     | £21,197              |
| First ticket price | £11.50               |
| Research           | £1,000, after indoor |

## Models

| File                                                                        | What it is              | Size    | Triangles, from near to far | Made by                                                          |
| --------------------------------------------------------------------------- | ----------------------- | ------- | --------------------------- | ---------------------------------------------------------------- |
| [`phantom-line-car`](../../../public/models/phantom-line-car.glb)           | One car of the train    | 377 KB  | 27,276, 8,222, 1,196        | [Code](../../../scripts/models/sources/phantom-line-car.ts)      |
| [`phantom-line-station`](../../../public/models/phantom-line-station.glb)   | The station             | 1244 KB | 77,552, 29,312, 4,468       | [Code](../../../scripts/models/sources/phantom-line-station.ts)  |
| [`phantom-line-crown`](../../../public/models/phantom-line-crown.glb)       | What stands on the roof | 643 KB  | 58,480, 13,728, 2,788       | [Code](../../../scripts/models/sources/phantom-line-crown.ts)    |
| [`phantom-line-platform`](../../../public/models/phantom-line-platform.glb) | Scenery on the track    | 915 KB  | 85,080, 18,608, 1,272       | [Code](../../../scripts/models/sources/phantom-line-platform.ts) |

Its parts, which the game can move or show one at a time:

- `phantom-line-car`: `car`, `nose`, `tail`
- `phantom-line-station`: `static`
- `phantom-line-crown`: `static`
- `phantom-line-platform`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=phantom-line-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/phantom-line.json).

## More pictures

![Phantom Line in a park](../../../docs/screenshots/phantom-line.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
