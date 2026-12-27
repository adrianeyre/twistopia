<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Cog Wheel

Brass cogs click round behind a giant clock and carry copper cabins through the steam.

![Cog Wheel](../../../public/pictures/ride-cog-wheel.webp)

## In the game

|                    |                                  |
| ------------------ | -------------------------------- |
| Kind               | Ride with the `big-wheel` engine |
| Size               | 8 by 4 tiles, 20.2 m high        |
| Room for           | 32 riders                        |
| One ride takes     | 74 seconds                       |
| Excitement         | 4.6 out of 10                    |
| Intensity          | 2.3 out of 10                    |
| Nausea             | 1.5 out of 10                    |
| Costs to build     | £7,200                           |
| First ticket price | £7.50                            |
| Research           | £800, after Balloon Wheel        |
| Light after dark   | Reaches 13 m                     |

## Model

| File                                                | What it is     | Size    | Triangles, from near to far | Made by                                              |
| --------------------------------------------------- | -------------- | ------- | --------------------------- | ---------------------------------------------------- |
| [`cog-wheel`](../../../public/models/cog-wheel.glb) | The whole Ride | 2071 KB | 171,966, 72,698, 10,704     | [Code](../../../scripts/models/sources/cog-wheel.ts) |

Its parts, which the game can move or show one at a time:

- `cog-wheel`: `static`, `wheel`, `cabin-0`, `cabin-1`, `cabin-2`, `cabin-3`, `gear-0`, `gear-1`, `gear-2`, `gear-3`, `gear-4`, `gear-5`, `gear-6`, `gear-7`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=cog-wheel>.

The numbers come from [its definition](../../../src/simulation/content/rides/cog-wheel.json).

## More pictures

![Cog Wheel in a park](../../../docs/screenshots/cog-wheel.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
