<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Submarine Sim

Take a seat at your own porthole and dive past the reef, down to where the giant squid lives.

![Submarine Sim](../../../public/pictures/ride-submarine-sim.webp)

## In the game

|                    |                             |
| ------------------ | --------------------------- |
| Kind               | Ride with the `show` engine |
| Size               | 7 by 4 tiles, 7.6 m high    |
| Room for           | 12 riders                   |
| One ride takes     | 69 seconds                  |
| Excitement         | 5.1 out of 10               |
| Intensity          | 2.6 out of 10               |
| Nausea             | 2.7 out of 10               |
| Costs to build     | £5,600                      |
| First ticket price | £7                          |
| Research           | £900, after 4D Cinema       |
| Light after dark   | Reaches 13 m                |

## Model

| File                                                        | What it is     | Size    | Triangles, from near to far | Made by                                                  |
| ----------------------------------------------------------- | -------------- | ------- | --------------------------- | -------------------------------------------------------- |
| [`submarine-sim`](../../../public/models/submarine-sim.glb) | The whole Ride | 2711 KB | 176,032, 69,756, 18,358     | [Code](../../../scripts/models/sources/submarine-sim.ts) |

Its parts, which the game can move or show one at a time:

- `submarine-sim`: `static`, `submarine`, `propeller`, `periscope`, `inside`, `inside-cabin`, `inside-reef`, `inside-deep`, `inside-vents`, `inside-bubbles`, `inside-dolphin`, `inside-dolphin-tail`, `inside-shoal`, `inside-diver`, `inside-diver-arm`, `inside-angler`, `inside-angler-tail`, `inside-jelly`, `inside-squid`, `inside-tentacle`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=submarine-sim>.

The numbers come from [its definition](../../../src/simulation/content/rides/submarine-sim.json).

## More pictures

![Submarine Sim in a park](../../../docs/screenshots/submarine-sim.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
