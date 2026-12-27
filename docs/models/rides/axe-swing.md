<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Axe Swing

Ride a giant's axe as it chops the air above a split log. Mind the splinters!

![Axe Swing](../../../public/pictures/ride-axe-swing.webp)

## In the game

|                    |                                 |
| ------------------ | ------------------------------- |
| Kind               | Ride with the `pendulum` engine |
| Size               | 7 by 4 tiles, 14.5 m high       |
| Room for           | 14 riders                       |
| One ride takes     | 74 seconds                      |
| Excitement         | 7.2 out of 10                   |
| Intensity          | 7.7 out of 10                   |
| Nausea             | 6.3 out of 10                   |
| Costs to build     | £11,200                         |
| First ticket price | £10.50                          |
| Research           | £1,350, after Viking Longboat   |
| Light after dark   | Reaches 11 m                    |

## Model

| File                                                | What it is     | Size    | Triangles, from near to far | Made by                                              |
| --------------------------------------------------- | -------------- | ------- | --------------------------- | ---------------------------------------------------- |
| [`axe-swing`](../../../public/models/axe-swing.glb) | The whole Ride | 1880 KB | 114,380, 51,900, 7,624      | [Code](../../../scripts/models/sources/axe-swing.ts) |

Its parts, which the game can move or show one at a time:

- `axe-swing`: `static`, `swing`, `cradle`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=axe-swing>.

The numbers come from [its definition](../../../src/simulation/content/rides/axe-swing.json).

## More pictures

![Axe Swing in a park](../../../docs/screenshots/axe-swing.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
