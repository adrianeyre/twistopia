<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Puppet Theatre

A dragon steals the crown, a brave knight gives chase, and it all ends happily with a bow.

![Puppet Theatre](../../../public/pictures/ride-puppet-theatre.webp)

## In the game

|                    |                             |
| ------------------ | --------------------------- |
| Kind               | Ride with the `show` engine |
| Size               | 6 by 6 tiles, 9.5 m high    |
| Room for           | 16 riders                   |
| One ride takes     | 92 seconds                  |
| Excitement         | 2.6 out of 10               |
| Intensity          | 0.4 out of 10               |
| Nausea             | 0.1 out of 10               |
| Costs to build     | £2,300                      |
| First ticket price | £3.50                       |
| Research           | £350, after Gallopers       |
| Light after dark   | Reaches 12 m                |

## Model

| File                                                          | What it is     | Size    | Triangles, from near to far | Made by                                                   |
| ------------------------------------------------------------- | -------------- | ------- | --------------------------- | --------------------------------------------------------- |
| [`puppet-theatre`](../../../public/models/puppet-theatre.glb) | The whole Ride | 2631 KB | 192,188, 68,562, 21,624     | [Code](../../../scripts/models/sources/puppet-theatre.ts) |

Its parts, which the game can move or show one at a time:

- `puppet-theatre`: `static`, `inside`, `inside-curtain-left`, `inside-curtain-right`, `inside-princess`, `inside-princess-arm`, `inside-knight`, `inside-knight-arm`, `inside-dragon`, `inside-dragon-jaw`, `inside-dragon-wing-left`, `inside-dragon-wing-right`, `inside-crown`, `inside-sun`, `inside-moon`, `inside-cloud`, `inside-bird`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=puppet-theatre>.

The numbers come from [its definition](../../../src/simulation/content/rides/puppet-theatre.json).

## More pictures

![Puppet Theatre in a park](../../../docs/screenshots/puppet-theatre.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
