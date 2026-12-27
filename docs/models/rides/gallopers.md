<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Gallopers

A steam-fair carousel of painted horses.

![Gallopers](../../../public/pictures/ride-gallopers.webp)

## In the game

|                    |                                 |
| ------------------ | ------------------------------- |
| Kind               | Ride with the `carousel` engine |
| Size               | 5 by 5 tiles, 8.6 m high        |
| Room for           | 24 riders                       |
| One ride takes     | 75 seconds                      |
| Excitement         | 3.6 out of 10                   |
| Intensity          | 1.8 out of 10                   |
| Nausea             | 1.6 out of 10                   |
| Costs to build     | £4,500                          |
| First ticket price | £6                              |
| Research           | Unlocked from the start         |
| Light after dark   | Reaches 11 m                    |

## Model

| File                                                | What it is     | Size    | Triangles, from near to far | Made by                                              |
| --------------------------------------------------- | -------------- | ------- | --------------------------- | ---------------------------------------------------- |
| [`gallopers`](../../../public/models/gallopers.glb) | The whole Ride | 2265 KB | 252,768, 73,572, 5,406      | [Code](../../../scripts/models/sources/gallopers.ts) |

Its parts, which the game can move or show one at a time:

- `gallopers`: `static`, `deck`, `mount-0`, `mount-1`, `mount-2`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=gallopers>.

The numbers come from [its definition](../../../src/simulation/content/rides/gallopers.json).

## More pictures

![Gallopers in a park](../../../docs/screenshots/gallopers-close-up.jpg)

![Gallopers in a park](../../../docs/screenshots/gallopers-distant.jpg)

![Gallopers in a park](../../../docs/screenshots/gallopers-night.jpg)

![Gallopers in a park](../../../docs/screenshots/gallopers-on-ride.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
