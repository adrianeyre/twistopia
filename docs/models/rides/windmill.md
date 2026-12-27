<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Windmill

Fly round on the sails of a grand old windmill, high over the tulips, until your seat goes head over heels.

![Windmill](../../../public/pictures/ride-windmill.webp)

## In the game

|                    |                               |
| ------------------ | ----------------------------- |
| Kind               | Ride with the `thrill` engine |
| Size               | 7 by 5 tiles, 18 m high       |
| Room for           | 16 riders                     |
| One ride takes     | 68 seconds                    |
| Excitement         | 6.9 out of 10                 |
| Intensity          | 6.3 out of 10                 |
| Nausea             | 6.4 out of 10                 |
| Costs to build     | £10,200                       |
| First ticket price | £10.80                        |
| Research           | £1,400, after Catapult        |
| Light after dark   | Reaches 14 m                  |

## Model

| File                                              | What it is     | Size    | Triangles, from near to far | Made by                                             |
| ------------------------------------------------- | -------------- | ------- | --------------------------- | --------------------------------------------------- |
| [`windmill`](../../../public/models/windmill.glb) | The whole Ride | 2288 KB | 160,500, 52,376, 10,818     | [Code](../../../scripts/models/sources/windmill.ts) |

Its parts, which the game can move or show one at a time:

- `windmill`: `static`, `sails`, `car`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=windmill>.

The numbers come from [its definition](../../../src/simulation/content/rides/windmill.json).

## More pictures

![Windmill in a park](../../../docs/screenshots/windmill.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
