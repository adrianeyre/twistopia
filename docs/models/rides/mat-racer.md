<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Mat Racer

Six lanes, six mats and one winner. Climb up, line up and race to the bottom.

![Mat Racer](../../../public/pictures/ride-mat-racer.webp)

## In the game

|                    |                              |
| ------------------ | ---------------------------- |
| Kind               | Ride with the `route` engine |
| Size               | 5 by 10 tiles, 13.1 m high   |
| Room for           | 30 riders                    |
| One ride takes     | 47.5 seconds                 |
| Excitement         | 4.9 out of 10                |
| Intensity          | 3.4 out of 10                |
| Nausea             | 1.4 out of 10                |
| Costs to build     | £4,300                       |
| First ticket price | £5.50                        |
| Research           | £600, after Helter Skelter   |
| Light after dark   | Reaches 13 m                 |

## Model

| File                                                | What it is     | Size    | Triangles, from near to far | Made by                                              |
| --------------------------------------------------- | -------------- | ------- | --------------------------- | ---------------------------------------------------- |
| [`mat-racer`](../../../public/models/mat-racer.glb) | The whole Ride | 2092 KB | 169,104, 50,428, 9,624      | [Code](../../../scripts/models/sources/mat-racer.ts) |

Its parts, which the game can move or show one at a time:

- `mat-racer`: `static`, `mat`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=mat-racer>.

The numbers come from [its definition](../../../src/simulation/content/rides/mat-racer.json).

## More pictures

![Mat Racer in a park](../../../docs/screenshots/mat-racer.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
