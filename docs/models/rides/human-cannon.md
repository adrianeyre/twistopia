<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Human Cannon

Roll up, roll up! Light the fuse, cover your ears, and be the star who is fired out over the circus ring.

![Human Cannon](../../../public/pictures/ride-human-cannon.webp)

## In the game

|                    |                               |
| ------------------ | ----------------------------- |
| Kind               | Ride with the `thrill` engine |
| Size               | 6 by 7 tiles, 19 m high       |
| Room for           | 8 riders                      |
| One ride takes     | 58 seconds                    |
| Excitement         | 7.9 out of 10                 |
| Intensity          | 7.7 out of 10                 |
| Nausea             | 6.2 out of 10                 |
| Costs to build     | £11,800                       |
| First ticket price | £13                           |
| Research           | £1,750, after Catapult        |
| Light after dark   | Reaches 14 m                  |

## Model

| File                                                      | What it is     | Size    | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------- |
| [`human-cannon`](../../../public/models/human-cannon.glb) | The whole Ride | 1974 KB | 127,216, 55,868, 9,662      | [Code](../../../scripts/models/sources/human-cannon.ts) |

Its parts, which the game can move or show one at a time:

- `human-cannon`: `static`, `mount`, `barrel`, `shell`, `car`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=human-cannon>.

The numbers come from [its definition](../../../src/simulation/content/rides/human-cannon.json).

## More pictures

![Human Cannon in a park](../../../docs/screenshots/human-cannon.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
