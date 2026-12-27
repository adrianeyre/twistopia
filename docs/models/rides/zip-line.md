<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Zip Line

Hang on to a parrot and fly over the treetops to the far lookout, then race all the way back.

![Zip Line](../../../public/pictures/ride-zip-line.webp)

## In the game

|                    |                              |
| ------------------ | ---------------------------- |
| Kind               | Ride with the `route` engine |
| Size               | 4 by 12 tiles, 15.5 m high   |
| Room for           | 14 riders                    |
| One ride takes     | 54 seconds                   |
| Excitement         | 6.2 out of 10                |
| Intensity          | 4.4 out of 10                |
| Nausea             | 1.6 out of 10                |
| Costs to build     | £6,200                       |
| First ticket price | £7.60                        |
| Research           | £800, after Net Climb        |
| Light after dark   | Reaches 15 m                 |

## Model

| File                                              | What it is     | Size    | Triangles, from near to far | Made by                                             |
| ------------------------------------------------- | -------------- | ------- | --------------------------- | --------------------------------------------------- |
| [`zip-line`](../../../public/models/zip-line.glb) | The whole Ride | 1999 KB | 115,206, 38,158, 7,134      | [Code](../../../scripts/models/sources/zip-line.ts) |

Its parts, which the game can move or show one at a time:

- `zip-line`: `static`, `mat`, `toucan`, `beak`, `vane`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=zip-line>.

The numbers come from [its definition](../../../src/simulation/content/rides/zip-line.json).

## More pictures

![Zip Line in a park](../../../docs/screenshots/zip-line.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
