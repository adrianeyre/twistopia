<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Hedge Maze

Tall green hedges, blind alleys and a bandstand in the middle. Look for the gnomes, who know the way but will not tell.

![Hedge Maze](../../../public/pictures/ride-hedge-maze.webp)

## In the game

|                    |                                     |
| ------------------ | ----------------------------------- |
| Kind               | Ride with the `walk-through` engine |
| Size               | 7 by 7 tiles, 8 m high              |
| Room for           | 20 riders                           |
| One ride takes     | 137.8 seconds                       |
| Excitement         | 3.2 out of 10                       |
| Intensity          | 0.7 out of 10                       |
| Nausea             | 0.2 out of 10                       |
| Costs to build     | £3,100                              |
| First ticket price | £3.80                               |
| Research           | £600, after Mirror Maze             |
| Light after dark   | Reaches 14 m                        |

## Model

| File                                                  | What it is     | Size    | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ------- | --------------------------- | ----------------------------------------------------- |
| [`hedge-maze`](../../../public/models/hedge-maze.glb) | The whole Ride | 2777 KB | 167,674, 64,436, 8,373      | [Code](../../../scripts/models/sources/hedge-maze.ts) |

Its parts, which the game can move or show one at a time:

- `hedge-maze`: `static`, `vane`, `bird`, `butterfly`, `gnome`, `gnome-waving`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=hedge-maze>.

The numbers come from [its definition](../../../src/simulation/content/rides/hedge-maze.json).

## More pictures

![Hedge Maze in a park](../../../docs/screenshots/hedge-maze.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
