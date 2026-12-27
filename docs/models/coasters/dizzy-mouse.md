<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Dizzy Mouse

Tight corners, sudden drops and a hole in the cheese. This mouse never looks where it is going.

![Dizzy Mouse](../../../public/pictures/blueprint-dizzy-mouse.webp)

## In the game

|                    |                        |
| ------------------ | ---------------------- |
| Kind               | Spinning Coaster       |
| Room for           | 16 riders in a train   |
| Pieces of track    | 47                     |
| Excitement         | 6.3 out of 10          |
| Intensity          | 3.5 out of 10          |
| Nausea             | 5 out of 10            |
| Costs to build     | £13,466                |
| First ticket price | £9.50                  |
| Research           | £1,200, after spinning |

## Models

| File                                                                    | What it is           | Size    | Triangles, from near to far | Made by                                                        |
| ----------------------------------------------------------------------- | -------------------- | ------- | --------------------------- | -------------------------------------------------------------- |
| [`dizzy-mouse-car`](../../../public/models/dizzy-mouse-car.glb)         | One car of the train | 381 KB  | 33,492, 8,832, 1,596        | [Code](../../../scripts/models/sources/dizzy-mouse-car.ts)     |
| [`dizzy-mouse-station`](../../../public/models/dizzy-mouse-station.glb) | The station          | 1282 KB | 130,528, 19,504, 4,660      | [Code](../../../scripts/models/sources/dizzy-mouse-station.ts) |
| [`dizzy-mouse-cheese`](../../../public/models/dizzy-mouse-cheese.glb)   | Scenery on the track | 1021 KB | 118,022, 18,596, 4,378      | [Code](../../../scripts/models/sources/dizzy-mouse-cheese.ts)  |

Its parts, which the game can move or show one at a time:

- `dizzy-mouse-car`: `car`, `cab`, `nose`
- `dizzy-mouse-station`: `static`
- `dizzy-mouse-cheese`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=dizzy-mouse-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/dizzy-mouse.json).

## More pictures

![Dizzy Mouse in a park](../../../docs/screenshots/dizzy-mouse.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
