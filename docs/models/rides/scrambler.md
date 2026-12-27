<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Scrambler

Hop into an eggshell in a giant frying pan, and let three enormous whisks do the rest.

![Scrambler](../../../public/pictures/ride-scrambler.webp)

## In the game

|                    |                                |
| ------------------ | ------------------------------ |
| Kind               | Ride with the `spinner` engine |
| Size               | 5 by 5 tiles, 9 m high         |
| Room for           | 24 riders                      |
| One ride takes     | 62 seconds                     |
| Excitement         | 4.9 out of 10                  |
| Intensity          | 4.4 out of 10                  |
| Nausea             | 4.8 out of 10                  |
| Costs to build     | £4,400                         |
| First ticket price | £6.50                          |
| Research           | £480, after Teacups            |
| Light after dark   | Reaches 12 m                   |

## Model

| File                                                | What it is     | Size    | Triangles, from near to far | Made by                                              |
| --------------------------------------------------- | -------------- | ------- | --------------------------- | ---------------------------------------------------- |
| [`scrambler`](../../../public/models/scrambler.glb) | The whole Ride | 1231 KB | 105,848, 35,474, 7,705      | [Code](../../../scripts/models/sources/scrambler.ts) |

Its parts, which the game can move or show one at a time:

- `scrambler`: `static`, `hub`, `whisk`, `egg-0`, `egg-1`, `egg-2`, `egg-3`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=scrambler>.

The numbers come from [its definition](../../../src/simulation/content/rides/scrambler.json).

## More pictures

![Scrambler in a park](../../../docs/screenshots/scrambler.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
