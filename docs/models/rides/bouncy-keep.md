<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Bouncy Keep

Boing! Hop round the squashiest castle there is, climb the wobbly stairs and slide out over the moat.

![Bouncy Keep](../../../public/pictures/ride-bouncy-keep.webp)

## In the game

|                    |                              |
| ------------------ | ---------------------------- |
| Kind               | Ride with the `route` engine |
| Size               | 5 by 4 tiles, 10 m high      |
| Room for           | 11 riders                    |
| One ride takes     | 25.4 seconds                 |
| Excitement         | 3.1 out of 10                |
| Intensity          | 1.8 out of 10                |
| Nausea             | 1.9 out of 10                |
| Costs to build     | £2,100                       |
| First ticket price | £3                           |
| Research           | £280, after Gallopers        |
| Light after dark   | Reaches 9 m                  |

## Model

| File                                                    | What it is     | Size    | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------ |
| [`bouncy-keep`](../../../public/models/bouncy-keep.glb) | The whole Ride | 1305 KB | 107,144, 34,928, 6,993      | [Code](../../../scripts/models/sources/bouncy-keep.ts) |

Its parts, which the game can move or show one at a time:

- `bouncy-keep`: `static`, `tower`, `tower-front`, `king`, `ball`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=bouncy-keep>.

The numbers come from [its definition](../../../src/simulation/content/rides/bouncy-keep.json).

## More pictures

![Bouncy Keep in a park](../../../docs/screenshots/bouncy-keep.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
