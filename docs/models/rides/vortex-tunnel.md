<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Vortex Tunnel

Cross a steady bridge while a tunnel of stars rolls slowly round you. Is it moving, or are you?

![Vortex Tunnel](../../../public/pictures/ride-vortex-tunnel.webp)

## In the game

|                    |                                     |
| ------------------ | ----------------------------------- |
| Kind               | Ride with the `walk-through` engine |
| Size               | 5 by 8 tiles, 13 m high             |
| Room for           | 11 riders                           |
| One ride takes     | 75.5 seconds                        |
| Excitement         | 4.3 out of 10                       |
| Intensity          | 2 out of 10                         |
| Nausea             | 1.4 out of 10                       |
| Costs to build     | £5,200                              |
| First ticket price | £5.60                               |
| Research           | £850, after Mirror Maze             |
| Light after dark   | Reaches 13 m                        |

## Model

| File                                                        | What it is     | Size    | Triangles, from near to far | Made by                                                  |
| ----------------------------------------------------------- | -------------- | ------- | --------------------------- | -------------------------------------------------------- |
| [`vortex-tunnel`](../../../public/models/vortex-tunnel.glb) | The whole Ride | 2246 KB | 192,428, 75,136, 9,038      | [Code](../../../scripts/models/sources/vortex-tunnel.ts) |

Its parts, which the game can move or show one at a time:

- `vortex-tunnel`: `static`, `swirl`, `ring`, `inside`, `inside-drum`, `inside-spiral`, `inside-planet`, `inside-moon`, `inside-alien`, `inside-comet`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=vortex-tunnel>.

The numbers come from [its definition](../../../src/simulation/content/rides/vortex-tunnel.json).

## More pictures

![Vortex Tunnel in a park](../../../docs/screenshots/vortex-tunnel.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
