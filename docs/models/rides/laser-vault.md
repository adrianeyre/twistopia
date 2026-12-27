<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Laser Vault

Creep under the laser beams, slip past the sleeping guard and find the biggest diamond of all.

![Laser Vault](../../../public/pictures/ride-laser-vault.webp)

## In the game

|                    |                                     |
| ------------------ | ----------------------------------- |
| Kind               | Ride with the `walk-through` engine |
| Size               | 6 by 7 tiles, 12 m high             |
| Room for           | 13 riders                           |
| One ride takes     | 88 seconds                          |
| Excitement         | 5.1 out of 10                       |
| Intensity          | 2.2 out of 10                       |
| Nausea             | 0.5 out of 10                       |
| Costs to build     | £6,800                              |
| First ticket price | £6.90                               |
| Research           | £950, after Mirror Maze             |
| Light after dark   | Reaches 13 m                        |

## Model

| File                                                    | What it is     | Size    | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------ |
| [`laser-vault`](../../../public/models/laser-vault.glb) | The whole Ride | 2450 KB | 168,786, 71,078, 7,177      | [Code](../../../scripts/models/sources/laser-vault.ts) |

Its parts, which the game can move or show one at a time:

- `laser-vault`: `static`, `inside`, `dial`, `gem`, `inside-beam-left`, `inside-beam-right`, `inside-beam-over`, `inside-diamond`, `inside-ring`, `inside-camera`, `inside-guard`, `inside-robber`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=laser-vault>.

The numbers come from [its definition](../../../src/simulation/content/rides/laser-vault.json).

## More pictures

![Laser Vault in a park](../../../docs/screenshots/laser-vault.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
