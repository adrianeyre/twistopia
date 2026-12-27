<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Pirate Galleon

A swinging ship that climbs higher with every pass.

![Pirate Galleon](../../../public/pictures/ride-pirate-galleon.webp)

## In the game

|                    |                                 |
| ------------------ | ------------------------------- |
| Kind               | Ride with the `pendulum` engine |
| Size               | 7 by 4 tiles, 14.5 m high       |
| Room for           | 32 riders                       |
| One ride takes     | 72 seconds                      |
| Excitement         | 5.4 out of 10                   |
| Intensity          | 5.1 out of 10                   |
| Nausea             | 4.8 out of 10                   |
| Costs to build     | £7,200                          |
| First ticket price | £8.50                           |
| Research           | £800, after Helter Skelter      |
| Light after dark   | Reaches 11 m                    |

## Model

| File                                                          | What it is     | Size    | Triangles, from near to far | Made by                                                   |
| ------------------------------------------------------------- | -------------- | ------- | --------------------------- | --------------------------------------------------------- |
| [`pirate-galleon`](../../../public/models/pirate-galleon.glb) | The whole Ride | 1576 KB | 137,384, 35,300, 5,780      | [Code](../../../scripts/models/sources/pirate-galleon.ts) |

Its parts, which the game can move or show one at a time:

- `pirate-galleon`: `static`, `swing`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=pirate-galleon>.

The numbers come from [its definition](../../../src/simulation/content/rides/pirate-galleon.json).

## More pictures

![Pirate Galleon in a park](../../../docs/screenshots/pirate-galleon-close-up.jpg)

![Pirate Galleon in a park](../../../docs/screenshots/pirate-galleon-distant.jpg)

![Pirate Galleon in a park](../../../docs/screenshots/pirate-galleon-night.jpg)

![Pirate Galleon in a park](../../../docs/screenshots/pirate-galleon-on-ride.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
