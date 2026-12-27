<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Swan Circle

Glide round a lily pond in a stately swan for two, or bob along behind on a cygnet.

![Swan Circle](../../../public/pictures/ride-swan-circle.webp)

## In the game

|                    |                                 |
| ------------------ | ------------------------------- |
| Kind               | Ride with the `carousel` engine |
| Size               | 5 by 5 tiles, 9.6 m high        |
| Room for           | 24 riders                       |
| One ride takes     | 100 seconds                     |
| Excitement         | 3.4 out of 10                   |
| Intensity          | 0.9 out of 10                   |
| Nausea             | 0.8 out of 10                   |
| Costs to build     | £5,000                          |
| First ticket price | £6                              |
| Research           | £400, after Gallopers           |
| Light after dark   | Reaches 11 m                    |

## Model

| File                                                    | What it is     | Size    | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------ |
| [`swan-circle`](../../../public/models/swan-circle.glb) | The whole Ride | 1939 KB | 154,392, 72,038, 8,750      | [Code](../../../scripts/models/sources/swan-circle.ts) |

Its parts, which the game can move or show one at a time:

- `swan-circle`: `static`, `deck`, `mount-0`, `mount-1`, `mount-2`, `mount-3`, `mount-4`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=swan-circle>.

The numbers come from [its definition](../../../src/simulation/content/rides/swan-circle.json).

## More pictures

![Swan Circle in a park](../../../docs/screenshots/swan-circle.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
