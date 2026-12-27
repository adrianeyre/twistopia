<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Tunnel Town

Scurry through the town's twisting tunnels, climb the clock tower and whoosh home over the rooftops.

![Tunnel Town](../../../public/pictures/ride-tunnel-town.webp)

## In the game

|                    |                              |
| ------------------ | ---------------------------- |
| Kind               | Ride with the `route` engine |
| Size               | 6 by 6 tiles, 14.5 m high    |
| Room for           | 17 riders                    |
| One ride takes     | 49.8 seconds                 |
| Excitement         | 4.8 out of 10                |
| Intensity          | 2.4 out of 10                |
| Nausea             | 1.5 out of 10                |
| Costs to build     | £5,200                       |
| First ticket price | £6                           |
| Research           | £600, after Soft Play Barn   |
| Light after dark   | Reaches 12 m                 |

## Model

| File                                                    | What it is     | Size    | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------ |
| [`tunnel-town`](../../../public/models/tunnel-town.glb) | The whole Ride | 2315 KB | 140,842, 46,084, 8,630      | [Code](../../../scripts/models/sources/tunnel-town.ts) |

Its parts, which the game can move or show one at a time:

- `tunnel-town`: `static`, `hands`, `minute`, `hour`, `sails`, `balloon`, `cuckoo`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=tunnel-town>.

The numbers come from [its definition](../../../src/simulation/content/rides/tunnel-town.json).

## More pictures

![Tunnel Town in a park](../../../docs/screenshots/tunnel-town.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
