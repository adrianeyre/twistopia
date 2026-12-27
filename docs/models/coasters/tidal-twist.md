<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Tidal Twist

Swirl from side to side in a scallop shell, down to the rock pool where a very big crab lives.

![Tidal Twist](../../../public/pictures/blueprint-tidal-twist.webp)

## In the game

|                    |                              |
| ------------------ | ---------------------------- |
| Kind               | Water Coaster                |
| Room for           | 12 riders in a train         |
| Pieces of track    | 28                           |
| Excitement         | 5.7 out of 10                |
| Intensity          | 4.2 out of 10                |
| Nausea             | 4 out of 10                  |
| Costs to build     | £18,323                      |
| First ticket price | £11                          |
| Research           | £1,400, after Pelican Plunge |

## Models

| File                                                                    | What it is           | Size    | Triangles, from near to far | Made by                                                        |
| ----------------------------------------------------------------------- | -------------------- | ------- | --------------------------- | -------------------------------------------------------------- |
| [`tidal-twist-car`](../../../public/models/tidal-twist-car.glb)         | One car of the train | 495 KB  | 44,176, 11,452, 1,380       | [Code](../../../scripts/models/sources/tidal-twist-car.ts)     |
| [`tidal-twist-station`](../../../public/models/tidal-twist-station.glb) | The station          | 1416 KB | 116,280, 41,554, 5,056      | [Code](../../../scripts/models/sources/tidal-twist-station.ts) |
| [`tidal-twist-crab`](../../../public/models/tidal-twist-crab.glb)       | Scenery on the track | 987 KB  | 67,128, 22,330, 4,526       | [Code](../../../scripts/models/sources/tidal-twist-crab.ts)    |

Its parts, which the game can move or show one at a time:

- `tidal-twist-car`: `car`, `nose`, `tail`
- `tidal-twist-station`: `static`
- `tidal-twist-crab`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=tidal-twist-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/tidal-twist.json).

## More pictures

![Tidal Twist in a park](../../../docs/screenshots/tidal-twist.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
