<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Cyclone Bowl

A great tin bowl tips and whirls round a twister that has already picked up the garden shed.

![Cyclone Bowl](../../../public/pictures/ride-cyclone-bowl.webp)

## In the game

|                    |                                |
| ------------------ | ------------------------------ |
| Kind               | Ride with the `spinner` engine |
| Size               | 5 by 5 tiles, 11.5 m high      |
| Room for           | 24 riders                      |
| One ride takes     | 68 seconds                     |
| Excitement         | 6 out of 10                    |
| Intensity          | 5.9 out of 10                  |
| Nausea             | 6.6 out of 10                  |
| Costs to build     | £6,800                         |
| First ticket price | £8.50                          |
| Research           | £800, after Waltzer            |
| Light after dark   | Reaches 12 m                   |

## Model

| File                                                      | What it is     | Size    | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------- |
| [`cyclone-bowl`](../../../public/models/cyclone-bowl.glb) | The whole Ride | 1238 KB | 101,510, 32,772, 6,728      | [Code](../../../scripts/models/sources/cyclone-bowl.ts) |

Its parts, which the game can move or show one at a time:

- `cyclone-bowl`: `static`, `twister`, `ram`, `bowl`, `seat-0`, `seat-1`, `seat-2`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=cyclone-bowl>.

The numbers come from [its definition](../../../src/simulation/content/rides/cyclone-bowl.json).

## More pictures

![Cyclone Bowl in a park](../../../docs/screenshots/cyclone-bowl.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
