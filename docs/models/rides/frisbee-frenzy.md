<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Frisbee Frenzy

A giant spinning disc that swings higher and higher. Hold on tight.

![Frisbee Frenzy](../../../public/pictures/ride-frisbee-frenzy.webp)

## In the game

|                    |                                 |
| ------------------ | ------------------------------- |
| Kind               | Ride with the `pendulum` engine |
| Size               | 7 by 5 tiles, 14.2 m high       |
| Room for           | 24 riders                       |
| One ride takes     | 78 seconds                      |
| Excitement         | 7 out of 10                     |
| Intensity          | 7.4 out of 10                   |
| Nausea             | 7.2 out of 10                   |
| Costs to build     | £12,500                         |
| First ticket price | £10.50                          |
| Research           | £1,400, after Pirate Galleon    |
| Light after dark   | Reaches 13 m                    |

## Model

| File                                                          | What it is     | Size    | Triangles, from near to far | Made by                                                   |
| ------------------------------------------------------------- | -------------- | ------- | --------------------------- | --------------------------------------------------------- |
| [`frisbee-frenzy`](../../../public/models/frisbee-frenzy.glb) | The whole Ride | 1841 KB | 132,532, 56,326, 9,466      | [Code](../../../scripts/models/sources/frisbee-frenzy.ts) |

Its parts, which the game can move or show one at a time:

- `frisbee-frenzy`: `static`, `swing`, `disc`, `floor`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=frisbee-frenzy>.

The numbers come from [its definition](../../../src/simulation/content/rides/frisbee-frenzy.json).

## More pictures

![Frisbee Frenzy in a park](../../../docs/screenshots/frisbee-frenzy.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
