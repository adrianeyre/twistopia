<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Honey Pots

Sticky pots waddle round a honeycomb, while a giant dipper drips over the biggest pot of all.

![Honey Pots](../../../public/pictures/ride-honey-pots.webp)

## In the game

|                    |                                |
| ------------------ | ------------------------------ |
| Kind               | Ride with the `spinner` engine |
| Size               | 4 by 4 tiles, 7.4 m high       |
| Room for           | 24 riders                      |
| One ride takes     | 60 seconds                     |
| Excitement         | 3.9 out of 10                  |
| Intensity          | 2.2 out of 10                  |
| Nausea             | 3.4 out of 10                  |
| Costs to build     | £3,400                         |
| First ticket price | £5.40                          |
| Research           | £280, after Gallopers          |
| Light after dark   | Reaches 9 m                    |

## Model

| File                                                  | What it is     | Size   | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ------ | --------------------------- | ----------------------------------------------------- |
| [`honey-pots`](../../../public/models/honey-pots.glb) | The whole Ride | 969 KB | 84,708, 34,410, 7,326       | [Code](../../../scripts/models/sources/honey-pots.ts) |

Its parts, which the game can move or show one at a time:

- `honey-pots`: `static`, `deck`, `comb`, `pot-0`, `pot-1`, `pot-2`, `pot-3`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=honey-pots>.

The numbers come from [its definition](../../../src/simulation/content/rides/honey-pots.json).

## More pictures

![Honey Pots in a park](../../../docs/screenshots/honey-pots.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
