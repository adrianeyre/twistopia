<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Chairlift

Swing your feet over the park on a gentle ride along a cable that goes where you want.

![Chairlift](../../../public/pictures/ride-chairlift.webp)

## In the game

|                    |                                  |
| ------------------ | -------------------------------- |
| Kind               | Ride with the `transport` engine |
| Size               | 5 by 3 tiles, 6.8 m high         |
| Room for           | 20 riders                        |
| One ride takes     | 57 seconds                       |
| Excitement         | 3.2 out of 10                    |
| Intensity          | 1.4 out of 10                    |
| Nausea             | 0.9 out of 10                    |
| Costs to build     | £6,400                           |
| First ticket price | £4                               |
| Research           | £600, after Park Railway         |
| Light after dark   | Reaches 9 m                      |

## Model

| File                                                | What it is     | Size    | Triangles, from near to far | Made by                                              |
| --------------------------------------------------- | -------------- | ------- | --------------------------- | ---------------------------------------------------- |
| [`chairlift`](../../../public/models/chairlift.glb) | The whole Ride | 1232 KB | 82,460, 20,356, 5,078       | [Code](../../../scripts/models/sources/chairlift.ts) |

Its parts, which the game can move or show one at a time:

- `chairlift`: `static`, `chair`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=chairlift>.

The numbers come from [its definition](../../../src/simulation/content/rides/chairlift.json).

## More pictures

![Chairlift in a park](../../../docs/screenshots/chairlift.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
