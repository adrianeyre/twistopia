<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Top Scan

Six rockets tumble round a spinning star, on a great arm that sweeps across the sky.

![Top Scan](../../../public/pictures/ride-top-scan.webp)

## In the game

|                    |                                      |
| ------------------ | ------------------------------------ |
| Kind               | Ride with the `thrill` engine        |
| Size               | 8 by 7 tiles, 17 m high              |
| Room for           | 24 riders                            |
| One ride takes     | 64 seconds                           |
| Excitement         | 8.2 out of 10                        |
| Intensity          | 8.4 out of 10                        |
| Nausea             | 8 out of 10                          |
| Costs to build     | £13,800                              |
| First ticket price | £13.50                               |
| Research           | £2,200, after Octopus and Loop Swing |
| Light after dark   | Reaches 15 m                         |

## Model

| File                                              | What it is     | Size    | Triangles, from near to far | Made by                                             |
| ------------------------------------------------- | -------------- | ------- | --------------------------- | --------------------------------------------------- |
| [`top-scan`](../../../public/models/top-scan.glb) | The whole Ride | 1641 KB | 128,048, 41,350, 9,542      | [Code](../../../scripts/models/sources/top-scan.ts) |

Its parts, which the game can move or show one at a time:

- `top-scan`: `static`, `boom`, `star`, `rocket`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=top-scan>.

The numbers come from [its definition](../../../src/simulation/content/rides/top-scan.json).

## More pictures

![Top Scan in a park](../../../docs/screenshots/top-scan.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
