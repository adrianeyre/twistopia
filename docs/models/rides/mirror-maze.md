<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Mirror Maze

A hall of a hundred mirrors, where the way out looks exactly like the way in.

![Mirror Maze](../../../public/pictures/ride-mirror-maze.webp)

## In the game

|                    |                                     |
| ------------------ | ----------------------------------- |
| Kind               | Ride with the `walk-through` engine |
| Size               | 5 by 6 tiles, 8 m high              |
| Room for           | 19 riders                           |
| One ride takes     | 146 seconds                         |
| Excitement         | 3.4 out of 10                       |
| Intensity          | 1.2 out of 10                       |
| Nausea             | 0.8 out of 10                       |
| Costs to build     | £2,900                              |
| First ticket price | £4.50                               |
| Research           | £300, after Helter Skelter          |
| Light after dark   | Reaches 11 m                        |

## Model

| File                                                    | What it is     | Size    | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------ |
| [`mirror-maze`](../../../public/models/mirror-maze.glb) | The whole Ride | 1574 KB | 71,822, 34,156, 15,476      | [Code](../../../scripts/models/sources/mirror-maze.ts) |

Its parts, which the game can move or show one at a time:

- `mirror-maze`: `static`, `inside`, `inside-crystal`, `inside-crystal-ring`, `inside-star`, `inside-moon`, `inside-jester`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=mirror-maze>.

The numbers come from [its definition](../../../src/simulation/content/rides/mirror-maze.json).

## More pictures

![Mirror Maze in a park](../../../docs/screenshots/mirror-maze.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
