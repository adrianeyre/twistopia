<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Pirate Hideout

Creep past the sleeping crew, cross the rope bridge and find where the treasure is kept.

![Pirate Hideout](../../../public/pictures/ride-pirate-hideout.webp)

## In the game

|                    |                                     |
| ------------------ | ----------------------------------- |
| Kind               | Ride with the `walk-through` engine |
| Size               | 6 by 6 tiles, 11 m high             |
| Room for           | 13 riders                           |
| One ride takes     | 85 seconds                          |
| Excitement         | 4.2 out of 10                       |
| Intensity          | 1.9 out of 10                       |
| Nausea             | 0.7 out of 10                       |
| Costs to build     | £4,200                              |
| First ticket price | £5.50                               |
| Research           | £600, after Pirate Galleon          |
| Light after dark   | Reaches 13 m                        |

## Model

| File                                                          | What it is     | Size    | Triangles, from near to far | Made by                                                   |
| ------------------------------------------------------------- | -------------- | ------- | --------------------------- | --------------------------------------------------------- |
| [`pirate-hideout`](../../../public/models/pirate-hideout.glb) | The whole Ride | 3875 KB | 199,890, 76,576, 18,440     | [Code](../../../scripts/models/sources/pirate-hideout.ts) |

Its parts, which the game can move or show one at a time:

- `pirate-hideout`: `static`, `inside`, `flag`, `inside-lantern`, `inside-board`, `inside-parrot`, `inside-hammock`, `inside-rat`, `inside-crocodile`, `inside-crocodile-jaw`, `inside-tentacle`, `inside-chest-lid`, `inside-captain`, `inside-gunner`, `inside-gambler`, `inside-mate`, `inside-wheel`, `inside-ship`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=pirate-hideout>.

The numbers come from [its definition](../../../src/simulation/content/rides/pirate-hideout.json).

## More pictures

![Pirate Hideout in a park](../../../docs/screenshots/pirate-hideout.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
