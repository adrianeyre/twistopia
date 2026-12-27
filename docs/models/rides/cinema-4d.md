<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# 4D Cinema

A film about the deep sea, where the seats rock with the waves and the fish swim off the screen.

![4D Cinema](../../../public/pictures/ride-cinema-4d.webp)

## In the game

|                    |                             |
| ------------------ | --------------------------- |
| Kind               | Ride with the `show` engine |
| Size               | 6 by 6 tiles, 11.5 m high   |
| Room for           | 16 riders                   |
| One ride takes     | 80 seconds                  |
| Excitement         | 3.8 out of 10               |
| Intensity          | 1.6 out of 10               |
| Nausea             | 1.2 out of 10               |
| Costs to build     | £3,900                      |
| First ticket price | £5.50                       |
| Research           | £700, after Puppet Theatre  |
| Light after dark   | Reaches 13 m                |

## Model

| File                                                | What it is     | Size    | Triangles, from near to far | Made by                                              |
| --------------------------------------------------- | -------------- | ------- | --------------------------- | ---------------------------------------------------- |
| [`cinema-4d`](../../../public/models/cinema-4d.glb) | The whole Ride | 3058 KB | 219,178, 85,724, 16,938     | [Code](../../../scripts/models/sources/cinema-4d.ts) |

Its parts, which the game can move or show one at a time:

- `cinema-4d`: `static`, `inside`, `inside-platform`, `inside-platform-wide`, `inside-shoal-gold`, `inside-shoal-blue`, `inside-jellyfish`, `inside-turtle`, `inside-turtle-flipper-left`, `inside-turtle-flipper-right`, `inside-shark`, `inside-shark-tail`, `inside-shark-jaw`, `inside-ray`, `inside-ray-wing-left`, `inside-ray-wing-right`, `inside-whale`, `inside-whale-tail`, `inside-whale-flipper`, `inside-octopus`, `inside-clam`, `inside-bubbles`, `inside-kelp`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=cinema-4d>.

The numbers come from [its definition](../../../src/simulation/content/rides/cinema-4d.json).

## More pictures

![4D Cinema in a park](../../../docs/screenshots/cinema-4d.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
