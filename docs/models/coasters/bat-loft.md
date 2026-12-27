<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Bat Loft

Swing out from the hay loft with a family of sleepy bats. A gentle first go at hanging under the rails.

![Bat Loft](../../../public/pictures/blueprint-bat-loft.webp)

## In the game

|                    |                        |
| ------------------ | ---------------------- |
| Kind               | Inverted Coaster       |
| Room for           | 14 riders in a train   |
| Pieces of track    | 33                     |
| Excitement         | 5.3 out of 10          |
| Intensity          | 4.4 out of 10          |
| Nausea             | 3.1 out of 10          |
| Costs to build     | £18,967                |
| First ticket price | £9                     |
| Research           | £1,400, after inverted |

## Models

| File                                                              | What it is           | Size    | Triangles, from near to far | Made by                                                     |
| ----------------------------------------------------------------- | -------------------- | ------- | --------------------------- | ----------------------------------------------------------- |
| [`bat-loft-car`](../../../public/models/bat-loft-car.glb)         | One car of the train | 384 KB  | 29,448, 8,480, 1,428        | [Code](../../../scripts/models/sources/bat-loft-car.ts)     |
| [`bat-loft-station`](../../../public/models/bat-loft-station.glb) | The station          | 1508 KB | 90,376, 41,820, 5,400       | [Code](../../../scripts/models/sources/bat-loft-station.ts) |
| [`bat-loft-barn`](../../../public/models/bat-loft-barn.glb)       | Scenery on the track | 1885 KB | 120,372, 32,634, 6,748      | [Code](../../../scripts/models/sources/bat-loft-barn.ts)    |

Its parts, which the game can move or show one at a time:

- `bat-loft-car`: `car`, `nose`, `tail`
- `bat-loft-station`: `static`
- `bat-loft-barn`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=bat-loft-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/bat-loft.json).

## More pictures

![Bat Loft in a park](../../../docs/screenshots/bat-loft.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
