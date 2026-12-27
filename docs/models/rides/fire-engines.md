<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Fire Engines

All aboard! Four little firefighters to an engine, off through town to a house on fire.

![Fire Engines](../../../public/pictures/ride-fire-engines.webp)

## In the game

|                    |                                |
| ------------------ | ------------------------------ |
| Kind               | Ride with the `driving` engine |
| Size               | 8 by 8 tiles, 11 m high        |
| Room for           | 20 riders                      |
| One ride takes     | 84 seconds                     |
| Excitement         | 3.6 out of 10                  |
| Intensity          | 1.2 out of 10                  |
| Nausea             | 0.5 out of 10                  |
| Costs to build     | £4,300                         |
| First ticket price | £4.20                          |
| Research           | £400, after Mini Diggers       |
| Light after dark   | Reaches 13 m                   |

## Model

| File                                                      | What it is     | Size    | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------- |
| [`fire-engines`](../../../public/models/fire-engines.glb) | The whole Ride | 1707 KB | 113,074, 37,372, 7,808      | [Code](../../../scripts/models/sources/fire-engines.ts) |

Its parts, which the game can move or show one at a time:

- `fire-engines`: `static`, `car-0`, `tyre`, `steering-wheel`, `beacon`, `bell`, `ladder`, `flame`, `blaze`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=fire-engines>.

The numbers come from [its definition](../../../src/simulation/content/rides/fire-engines.json).

## More pictures

![Fire Engines in a park](../../../docs/screenshots/fire-engines.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
