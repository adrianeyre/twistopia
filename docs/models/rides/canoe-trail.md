<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Canoe Trail

Paddle a birch canoe through the pine woods, under a covered bridge and past the beavers.

![Canoe Trail](../../../public/pictures/ride-canoe-trail.webp)

## In the game

|                    |                              |
| ------------------ | ---------------------------- |
| Kind               | Ride with the `water` engine |
| Size               | 12 by 8 tiles, 9.5 m high    |
| Room for           | 18 riders                    |
| One ride takes     | 71 seconds                   |
| Excitement         | 3.8 out of 10                |
| Intensity          | 1.4 out of 10                |
| Nausea             | 0.7 out of 10                |
| Costs to build     | £6,800                       |
| First ticket price | £5                           |
| Research           | £600, after Swan Boats       |
| Light after dark   | Reaches 16 m                 |

## Model

| File                                                    | What it is     | Size    | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------ |
| [`canoe-trail`](../../../public/models/canoe-trail.glb) | The whole Ride | 2602 KB | 142,108, 56,080, 12,974     | [Code](../../../scripts/models/sources/canoe-trail.ts) |

Its parts, which the game can move or show one at a time:

- `canoe-trail`: `static`, `beaver`, `tail`, `moose-head`, `eagle`, `foam-0`, `foam-1`, `boat-0`, `boat-1`, `boat-2`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=canoe-trail>.

The numbers come from [its definition](../../../src/simulation/content/rides/canoe-trail.json).

## More pictures

![Canoe Trail in a park](../../../docs/screenshots/canoe-trail.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
