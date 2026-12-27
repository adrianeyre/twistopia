<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Neon Maze

Blast off into an arcade game made of light, and dodge left and right before the next level begins.

![Neon Maze](../../../public/pictures/blueprint-neon-maze.webp)

## In the game

|                    |                           |
| ------------------ | ------------------------- |
| Kind               | Indoor Coaster            |
| Room for           | 20 riders in a train      |
| Pieces of track    | 36                        |
| Excitement         | 7.1 out of 10             |
| Intensity          | 6.3 out of 10             |
| Nausea             | 5.5 out of 10             |
| Costs to build     | £21,074                   |
| First ticket price | £14                       |
| Research           | £1,300, after Black Comet |

## Models

| File                                                                | What it is              | Size    | Triangles, from near to far | Made by                                                      |
| ------------------------------------------------------------------- | ----------------------- | ------- | --------------------------- | ------------------------------------------------------------ |
| [`neon-maze-car`](../../../public/models/neon-maze-car.glb)         | One car of the train    | 429 KB  | 40,784, 8,344, 1,192        | [Code](../../../scripts/models/sources/neon-maze-car.ts)     |
| [`neon-maze-station`](../../../public/models/neon-maze-station.glb) | The station             | 1459 KB | 150,472, 21,000, 3,620      | [Code](../../../scripts/models/sources/neon-maze-station.ts) |
| [`neon-maze-crown`](../../../public/models/neon-maze-crown.glb)     | What stands on the roof | 955 KB  | 90,388, 11,852, 2,744       | [Code](../../../scripts/models/sources/neon-maze-crown.ts)   |
| [`neon-maze-gate`](../../../public/models/neon-maze-gate.glb)       | Scenery on the track    | 895 KB  | 70,632, 33,552, 1,968       | [Code](../../../scripts/models/sources/neon-maze-gate.ts)    |

Its parts, which the game can move or show one at a time:

- `neon-maze-car`: `car`, `nose`, `tail`
- `neon-maze-station`: `static`
- `neon-maze-crown`: `static`
- `neon-maze-gate`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=neon-maze-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/neon-maze.json).

## More pictures

![Neon Maze in a park](../../../docs/screenshots/neon-maze.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
