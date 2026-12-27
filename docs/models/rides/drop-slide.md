<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Drop Slide

Climb round the tallest giraffe in the park, sit down under its chin and drop straight down its neck.

![Drop Slide](../../../public/pictures/ride-drop-slide.webp)

## In the game

|                    |                              |
| ------------------ | ---------------------------- |
| Kind               | Ride with the `route` engine |
| Size               | 4 by 7 tiles, 16.2 m high    |
| Room for           | 13 riders                    |
| One ride takes     | 44.5 seconds                 |
| Excitement         | 5.6 out of 10                |
| Intensity          | 5.2 out of 10                |
| Nausea             | 1.8 out of 10                |
| Costs to build     | £4,600                       |
| First ticket price | £5.60                        |
| Research           | £650, after Helter Skelter   |
| Light after dark   | Reaches 10 m                 |

## Model

| File                                                  | What it is     | Size    | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ------- | --------------------------- | ----------------------------------------------------- |
| [`drop-slide`](../../../public/models/drop-slide.glb) | The whole Ride | 1797 KB | 118,744, 37,780, 6,058      | [Code](../../../scripts/models/sources/drop-slide.ts) |

Its parts, which the game can move or show one at a time:

- `drop-slide`: `static`, `head`, `ear-left`, `ear-right`, `tail`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=drop-slide>.

The numbers come from [its definition](../../../src/simulation/content/rides/drop-slide.json).

## More pictures

![Drop Slide in a park](../../../docs/screenshots/drop-slide.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
