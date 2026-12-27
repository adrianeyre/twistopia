<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Tumbler

A roly-poly penguin rocks, tips and whirls right over, but it always bobs back up with a smile.

![Tumbler](../../../public/pictures/ride-tumbler.webp)

## In the game

|                    |                               |
| ------------------ | ----------------------------- |
| Kind               | Ride with the `thrill` engine |
| Size               | 5 by 5 tiles, 11 m high       |
| Room for           | 14 riders                     |
| One ride takes     | 62 seconds                    |
| Excitement         | 5.9 out of 10                 |
| Intensity          | 5.4 out of 10                 |
| Nausea             | 6.2 out of 10                 |
| Costs to build     | £6,400                        |
| First ticket price | £8.60                         |
| Research           | £760, after Octopus           |
| Light after dark   | Reaches 12 m                  |

## Model

| File                                            | What it is     | Size    | Triangles, from near to far | Made by                                            |
| ----------------------------------------------- | -------------- | ------- | --------------------------- | -------------------------------------------------- |
| [`tumbler`](../../../public/models/tumbler.glb) | The whole Ride | 1901 KB | 153,360, 49,574, 10,389     | [Code](../../../scripts/models/sources/tumbler.ts) |

Its parts, which the game can move or show one at a time:

- `tumbler`: `static`, `ram`, `doll`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=tumbler>.

The numbers come from [its definition](../../../src/simulation/content/rides/tumbler.json).

## More pictures

![Tumbler in a park](../../../docs/screenshots/tumbler.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
