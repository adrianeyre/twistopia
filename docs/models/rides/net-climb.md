<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Net Climb

Climb the web of an enormous friendly spider, round and round, then slide home between her legs.

![Net Climb](../../../public/pictures/ride-net-climb.webp)

## In the game

|                    |                              |
| ------------------ | ---------------------------- |
| Kind               | Ride with the `route` engine |
| Size               | 5 by 5 tiles, 16.5 m high    |
| Room for           | 17 riders                    |
| One ride takes     | 50.7 seconds                 |
| Excitement         | 4.4 out of 10                |
| Intensity          | 2.6 out of 10                |
| Nausea             | 1.2 out of 10                |
| Costs to build     | £3,800                       |
| First ticket price | £4.60                        |
| Research           | £500, after Rope Bridges     |
| Light after dark   | Reaches 11 m                 |

## Model

| File                                                | What it is     | Size    | Triangles, from near to far | Made by                                              |
| --------------------------------------------------- | -------------- | ------- | --------------------------- | ---------------------------------------------------- |
| [`net-climb`](../../../public/models/net-climb.glb) | The whole Ride | 1620 KB | 115,684, 35,546, 6,538      | [Code](../../../scripts/models/sources/net-climb.ts) |

Its parts, which the game can move or show one at a time:

- `net-climb`: `static`, `spider`, `eyes`, `baby`, `baby-two`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=net-climb>.

The numbers come from [its definition](../../../src/simulation/content/rides/net-climb.json).

## More pictures

![Net Climb in a park](../../../docs/screenshots/net-climb.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
