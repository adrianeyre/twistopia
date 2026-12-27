<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Tram

Ring the bell and ride on top of an old open-topped tram, down a street that you lay.

![Tram](../../../public/pictures/ride-tram.webp)

## In the game

|                    |                                  |
| ------------------ | -------------------------------- |
| Kind               | Ride with the `transport` engine |
| Size               | 7 by 4 tiles, 8.4 m high         |
| Room for           | 40 riders                        |
| One ride takes     | 39 seconds                       |
| Excitement         | 3.3 out of 10                    |
| Intensity          | 0.9 out of 10                    |
| Nausea             | 0.5 out of 10                    |
| Costs to build     | £8,800                           |
| First ticket price | £4.50                            |
| Research           | £950, after Park Railway         |
| Light after dark   | Reaches 11 m                     |

## Model

| File                                      | What it is     | Size    | Triangles, from near to far | Made by                                         |
| ----------------------------------------- | -------------- | ------- | --------------------------- | ----------------------------------------------- |
| [`tram`](../../../public/models/tram.glb) | The whole Ride | 1617 KB | 101,350, 37,313, 7,998      | [Code](../../../scripts/models/sources/tram.ts) |

Its parts, which the game can move or show one at a time:

- `tram`: `static`, `tram`, `wheel`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=tram>.

The numbers come from [its definition](../../../src/simulation/content/rides/tram.json).

## More pictures

![Tram in a park](../../../docs/screenshots/tram.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
