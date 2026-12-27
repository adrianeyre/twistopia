<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Sky Jump

Lace up a giant pair of winged boots, and bounce higher and higher until you leap past the rainbow.

![Sky Jump](../../../public/pictures/ride-sky-jump.webp)

## In the game

|                    |                                   |
| ------------------ | --------------------------------- |
| Kind               | Ride with the `drop-tower` engine |
| Size               | 4 by 5 tiles, 20 m high           |
| Room for           | 12 riders                         |
| One ride takes     | 39.74 seconds                     |
| Excitement         | 5.3 out of 10                     |
| Intensity          | 4.7 out of 10                     |
| Nausea             | 3.8 out of 10                     |
| Costs to build     | £5,200                            |
| First ticket price | £7.20                             |
| Research           | £620, after Frog Hopper           |
| Light after dark   | Reaches 11 m                      |

## Model

| File                                              | What it is     | Size    | Triangles, from near to far | Made by                                             |
| ------------------------------------------------- | -------------- | ------- | --------------------------- | --------------------------------------------------- |
| [`sky-jump`](../../../public/models/sky-jump.glb) | The whole Ride | 1509 KB | 116,532, 37,154, 6,036      | [Code](../../../scripts/models/sources/sky-jump.ts) |

Its parts, which the game can move or show one at a time:

- `sky-jump`: `static`, `carriage`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=sky-jump>.

The numbers come from [its definition](../../../src/simulation/content/rides/sky-jump.json).

## More pictures

![Sky Jump in a park](../../../docs/screenshots/sky-jump.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
