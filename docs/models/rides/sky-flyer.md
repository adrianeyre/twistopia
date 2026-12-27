<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Sky Flyer

Put on your wings and climb higher than any other swing, to where the clouds begin.

![Sky Flyer](../../../public/pictures/ride-sky-flyer.webp)

## In the game

|                    |                              |
| ------------------ | ---------------------------- |
| Kind               | Ride with the `swing` engine |
| Size               | 6 by 6 tiles, 48 m high      |
| Room for           | 16 riders                    |
| One ride takes     | 126 seconds                  |
| Excitement         | 7.6 out of 10                |
| Intensity          | 7.2 out of 10                |
| Nausea             | 5.2 out of 10                |
| Costs to build     | £16,800                      |
| First ticket price | £12.50                       |
| Research           | £2,100, after Tower Swings   |
| Light after dark   | Reaches 13 m                 |

## Model

| File                                                | What it is     | Size    | Triangles, from near to far | Made by                                              |
| --------------------------------------------------- | -------------- | ------- | --------------------------- | ---------------------------------------------------- |
| [`sky-flyer`](../../../public/models/sky-flyer.glb) | The whole Ride | 1503 KB | 116,828, 54,300, 7,574      | [Code](../../../scripts/models/sources/sky-flyer.ts) |

Its parts, which the game can move or show one at a time:

- `sky-flyer`: `static`, `ring`, `lift`, `chair-0`, `chair-1`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=sky-flyer>.

The numbers come from [its definition](../../../src/simulation/content/rides/sky-flyer.json).

## More pictures

![Sky Flyer in a park](../../../docs/screenshots/sky-flyer.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
