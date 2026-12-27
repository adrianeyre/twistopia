<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Banana Boat

A giant banana that rocks from side to side while everyone faces the crowd.

![Banana Boat](../../../public/pictures/ride-banana-boat.webp)

## In the game

|                    |                                 |
| ------------------ | ------------------------------- |
| Kind               | Ride with the `pendulum` engine |
| Size               | 6 by 4 tiles, 10.2 m high       |
| Room for           | 16 riders                       |
| One ride takes     | 60 seconds                      |
| Excitement         | 4.8 out of 10                   |
| Intensity          | 4.2 out of 10                   |
| Nausea             | 4.6 out of 10                   |
| Costs to build     | £5,600                          |
| First ticket price | £7.50                           |
| Research           | £650, after Helter Skelter      |
| Light after dark   | Reaches 11 m                    |

## Model

| File                                                    | What it is     | Size    | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------ |
| [`banana-boat`](../../../public/models/banana-boat.glb) | The whole Ride | 1854 KB | 141,902, 48,886, 6,786      | [Code](../../../scripts/models/sources/banana-boat.ts) |

Its parts, which the game can move or show one at a time:

- `banana-boat`: `static`, `swing`, `cradle`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=banana-boat>.

The numbers come from [its definition](../../../src/simulation/content/rides/banana-boat.json).

## More pictures

![Banana Boat in a park](../../../docs/screenshots/banana-boat.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
