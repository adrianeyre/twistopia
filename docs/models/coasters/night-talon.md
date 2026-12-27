<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Night Talon

Hang beneath a great black bird of prey as it hunts round a moonlit tower, five times upside down.

![Night Talon](../../../public/pictures/blueprint-night-talon.webp)

## In the game

|                    |                        |
| ------------------ | ---------------------- |
| Kind               | Inverted Coaster       |
| Room for           | 14 riders in a train   |
| Pieces of track    | 42                     |
| Excitement         | 9.4 out of 10          |
| Intensity          | 9.1 out of 10          |
| Nausea             | 7.5 out of 10          |
| Costs to build     | £45,605                |
| First ticket price | £17                    |
| Research           | £2,600, after inverted |

## Models

| File                                                                    | What it is           | Size    | Triangles, from near to far | Made by                                                        |
| ----------------------------------------------------------------------- | -------------------- | ------- | --------------------------- | -------------------------------------------------------------- |
| [`night-talon-car`](../../../public/models/night-talon-car.glb)         | One car of the train | 604 KB  | 49,108, 12,260, 1,526       | [Code](../../../scripts/models/sources/night-talon-car.ts)     |
| [`night-talon-station`](../../../public/models/night-talon-station.glb) | The station          | 943 KB  | 54,600, 17,524, 4,276       | [Code](../../../scripts/models/sources/night-talon-station.ts) |
| [`night-talon-tower`](../../../public/models/night-talon-tower.glb)     | Scenery on the track | 1252 KB | 110,240, 14,308, 2,530      | [Code](../../../scripts/models/sources/night-talon-tower.ts)   |

Its parts, which the game can move or show one at a time:

- `night-talon-car`: `car`, `nose`, `tail`
- `night-talon-station`: `static`
- `night-talon-tower`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=night-talon-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/night-talon.json).

## More pictures

![Night Talon in a park](../../../docs/screenshots/night-talon.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
