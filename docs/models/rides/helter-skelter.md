<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Helter Skelter

Climb the striped tower, then slide down round the outside on a mat.

![Helter Skelter](../../../public/pictures/ride-helter-skelter.webp)

## In the game

|                    |                              |
| ------------------ | ---------------------------- |
| Kind               | Ride with the `route` engine |
| Size               | 4 by 4 tiles, 17 m high      |
| Room for           | 12 riders                    |
| One ride takes     | 57 seconds                   |
| Excitement         | 4.1 out of 10                |
| Intensity          | 2.6 out of 10                |
| Nausea             | 1.9 out of 10                |
| Costs to build     | £2,800                       |
| First ticket price | £5                           |
| Research           | £400, after Gallopers        |
| Light after dark   | Reaches 9 m                  |

## Model

| File                                                          | What it is     | Size    | Triangles, from near to far | Made by                                                   |
| ------------------------------------------------------------- | -------------- | ------- | --------------------------- | --------------------------------------------------------- |
| [`helter-skelter`](../../../public/models/helter-skelter.glb) | The whole Ride | 1196 KB | 106,796, 31,724, 3,852      | [Code](../../../scripts/models/sources/helter-skelter.ts) |

Its parts, which the game can move or show one at a time:

- `helter-skelter`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=helter-skelter>.

The numbers come from [its definition](../../../src/simulation/content/rides/helter-skelter.json).

## More pictures

![Helter Skelter in a park](../../../docs/screenshots/helter-skelter-close-up.jpg)

![Helter Skelter in a park](../../../docs/screenshots/helter-skelter-distant.jpg)

![Helter Skelter in a park](../../../docs/screenshots/helter-skelter-night.jpg)

![Helter Skelter in a park](../../../docs/screenshots/helter-skelter-on-ride.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
