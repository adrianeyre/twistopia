<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Catapult

Climb aboard a siege engine that takes aim, lets fly and flips you over the castle walls.

![Catapult](../../../public/pictures/ride-catapult.webp)

## In the game

|                    |                               |
| ------------------ | ----------------------------- |
| Kind               | Ride with the `thrill` engine |
| Size               | 5 by 5 tiles, 14.4 m high     |
| Room for           | 12 riders                     |
| One ride takes     | 44 seconds                    |
| Excitement         | 7.6 out of 10                 |
| Intensity          | 7.8 out of 10                 |
| Nausea             | 6.6 out of 10                 |
| Costs to build     | £11,500                       |
| First ticket price | £12                           |
| Research           | £1,600, after Pirate Galleon  |
| Light after dark   | Reaches 12 m                  |

## Model

| File                                              | What it is     | Size    | Triangles, from near to far | Made by                                             |
| ------------------------------------------------- | -------------- | ------- | --------------------------- | --------------------------------------------------- |
| [`catapult`](../../../public/models/catapult.glb) | The whole Ride | 1433 KB | 110,800, 31,108, 6,428      | [Code](../../../scripts/models/sources/catapult.ts) |

Its parts, which the game can move or show one at a time:

- `catapult`: `static`, `turntable`, `beam`, `weight`, `basket`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=catapult>.

The numbers come from [its definition](../../../src/simulation/content/rides/catapult.json).

## More pictures

![Catapult in a park](../../../docs/screenshots/catapult.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
