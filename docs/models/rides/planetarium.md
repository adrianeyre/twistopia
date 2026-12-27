<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Planetarium

Lie back under the dome while the sun goes down, the stars come out and the planets sail overhead.

![Planetarium](../../../public/pictures/ride-planetarium.webp)

## In the game

|                    |                             |
| ------------------ | --------------------------- |
| Kind               | Ride with the `show` engine |
| Size               | 6 by 6 tiles, 10.6 m high   |
| Room for           | 16 riders                   |
| One ride takes     | 80 seconds                  |
| Excitement         | 3.6 out of 10               |
| Intensity          | 0.6 out of 10               |
| Nausea             | 0.5 out of 10               |
| Costs to build     | £4,200                      |
| First ticket price | £5                          |
| Research           | £600, after Puppet Theatre  |
| Light after dark   | Reaches 13 m                |

## Model

| File                                                    | What it is     | Size    | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------ |
| [`planetarium`](../../../public/models/planetarium.glb) | The whole Ride | 2424 KB | 129,562, 52,575, 15,468     | [Code](../../../scripts/models/sources/planetarium.ts) |

Its parts, which the game can move or show one at a time:

- `planetarium`: `static`, `observatory`, `inside`, `inside-projector`, `inside-projector-head`, `inside-stars`, `inside-sunset`, `inside-sun-low`, `inside-picture-0`, `inside-picture-1`, `inside-picture-2`, `inside-picture-3`, `inside-sun`, `inside-planet-0`, `inside-planet-1`, `inside-planet-2`, `inside-planet-3`, `inside-planet-4`, `inside-comet`, `inside-rocket`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=planetarium>.

The numbers come from [its definition](../../../src/simulation/content/rides/planetarium.json).

## More pictures

![Planetarium in a park](../../../docs/screenshots/planetarium.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
