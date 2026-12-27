<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Park Railway

A little steam train that puffs all the way round the park on tracks that you lay.

![Park Railway](../../../public/pictures/ride-park-railway.webp)

## In the game

|                    |                                  |
| ------------------ | -------------------------------- |
| Kind               | Ride with the `transport` engine |
| Size               | 6 by 3 tiles, 6.6 m high         |
| Room for           | 36 riders                        |
| One ride takes     | 33 seconds                       |
| Excitement         | 3 out of 10                      |
| Intensity          | 1 out of 10                      |
| Nausea             | 0.6 out of 10                    |
| Costs to build     | £5,200                           |
| First ticket price | £4.50                            |
| Research           | £450, after Gallopers            |
| Light after dark   | Reaches 11 m                     |

## Model

| File                                                      | What it is     | Size    | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------- |
| [`park-railway`](../../../public/models/park-railway.glb) | The whole Ride | 1730 KB | 132,268, 50,066, 8,487      | [Code](../../../scripts/models/sources/park-railway.ts) |

Its parts, which the game can move or show one at a time:

- `park-railway`: `static`, `engine`, `tender`, `carriage-0`, `carriage-1`, `carriage-2`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=park-railway>.

The numbers come from [its definition](../../../src/simulation/content/rides/park-railway.json).

## More pictures

![Park Railway in a park](../../../docs/screenshots/park-railway.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
