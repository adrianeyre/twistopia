<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Snowmobiles

Hold on tight and roar through the drifts, under an ice arch and past a giant snowman.

![Snowmobiles](../../../public/pictures/ride-snowmobiles.webp)

## In the game

|                    |                                |
| ------------------ | ------------------------------ |
| Kind               | Ride with the `driving` engine |
| Size               | 11 by 8 tiles, 8 m high        |
| Room for           | 12 riders                      |
| One ride takes     | 84 seconds                     |
| Excitement         | 6 out of 10                    |
| Intensity          | 4.6 out of 10                  |
| Nausea             | 2.1 out of 10                  |
| Costs to build     | £8,900                         |
| First ticket price | £8.80                          |
| Research           | £1,000, after Dodgems          |
| Light after dark   | Reaches 15 m                   |

## Model

| File                                                    | What it is     | Size    | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------ |
| [`snowmobiles`](../../../public/models/snowmobiles.glb) | The whole Ride | 1605 KB | 133,102, 39,183, 6,449      | [Code](../../../scripts/models/sources/snowmobiles.ts) |

Its parts, which the game can move or show one at a time:

- `snowmobiles`: `static`, `arm`, `handlebars`, `car-0`, `car-1`, `car-2`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=snowmobiles>.

The numbers come from [its definition](../../../src/simulation/content/rides/snowmobiles.json).

## More pictures

![Snowmobiles in a park](../../../docs/screenshots/snowmobiles.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
