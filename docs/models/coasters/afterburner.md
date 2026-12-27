<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Afterburner

Taxi out, light the engines and climb straight up over the tower before a high-speed corkscrew.

![Afterburner](../../../public/pictures/blueprint-afterburner.webp)

## In the game

|                    |                          |
| ------------------ | ------------------------ |
| Kind               | Launched Coaster         |
| Room for           | 16 riders in a train     |
| Pieces of track    | 43                       |
| Excitement         | 9.4 out of 10            |
| Intensity          | 9 out of 10              |
| Nausea             | 5.6 out of 10            |
| Costs to build     | £38,669                  |
| First ticket price | £18                      |
| Research           | £2,800, after Cannon Run |

## Models

| File                                                                    | What it is           | Size    | Triangles, from near to far | Made by                                                        |
| ----------------------------------------------------------------------- | -------------------- | ------- | --------------------------- | -------------------------------------------------------------- |
| [`afterburner-car`](../../../public/models/afterburner-car.glb)         | One car of the train | 397 KB  | 35,944, 8,436, 1,264        | [Code](../../../scripts/models/sources/afterburner-car.ts)     |
| [`afterburner-station`](../../../public/models/afterburner-station.glb) | The station          | 1449 KB | 85,116, 34,416, 11,078      | [Code](../../../scripts/models/sources/afterburner-station.ts) |
| [`afterburner-gantry`](../../../public/models/afterburner-gantry.glb)   | Scenery on the track | 456 KB  | 30,620, 14,476, 2,412       | [Code](../../../scripts/models/sources/afterburner-gantry.ts)  |

Its parts, which the game can move or show one at a time:

- `afterburner-car`: `car`, `nose`, `tail`
- `afterburner-station`: `static`
- `afterburner-gantry`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=afterburner-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/afterburner.json).

## More pictures

![Afterburner in a park](../../../docs/screenshots/afterburner.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
