<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Deep Sea Dive

Little submarines bob down past a wreck, a shy giant octopus and the lights of the deep.

![Deep Sea Dive](../../../public/pictures/ride-deep-sea-dive.webp)

## In the game

|                    |                                  |
| ------------------ | -------------------------------- |
| Kind               | Ride with the `dark-ride` engine |
| Size               | 8 by 6 tiles, 13.5 m high        |
| Room for           | 28 riders                        |
| One ride takes     | 71.5 seconds                     |
| Excitement         | 5.3 out of 10                    |
| Intensity          | 2.6 out of 10                    |
| Nausea             | 1.5 out of 10                    |
| Costs to build     | £9,400                           |
| First ticket price | £8.50                            |
| Research           | £1,050, after Ghost Manor        |
| Light after dark   | Reaches 14 m                     |

## Model

| File                                                        | What it is     | Size    | Triangles, from near to far | Made by                                                  |
| ----------------------------------------------------------- | -------------- | ------- | --------------------------- | -------------------------------------------------------- |
| [`deep-sea-dive`](../../../public/models/deep-sea-dive.glb) | The whole Ride | 2955 KB | 191,722, 66,634, 13,786     | [Code](../../../scripts/models/sources/deep-sea-dive.ts) |

Its parts, which the game can move or show one at a time:

- `deep-sea-dive`: `static`, `inside`, `car`, `door-left`, `door-right`, `inside-shoal`, `inside-turtle`, `inside-flipper`, `inside-lid`, `inside-eel`, `inside-whale`, `inside-fluke`, `inside-octopus`, `inside-tentacle`, `inside-bubble`, `inside-jellyfish`, `inside-angler`, `inside-jaw`, `inside-eyes`, `inside-shell`, `inside-pearl`, `inside-seahorse`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=deep-sea-dive>.

The numbers come from [its definition](../../../src/simulation/content/rides/deep-sea-dive.json).

## More pictures

![Deep Sea Dive in a park](../../../docs/screenshots/deep-sea-dive.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
