<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Dragon Keep

Creep past the guards and the royal feast to a hoard of gold, where something large is waking up.

![Dragon Keep](../../../public/pictures/ride-dragon-keep.webp)

## In the game

|                    |                                  |
| ------------------ | -------------------------------- |
| Kind               | Ride with the `dark-ride` engine |
| Size               | 8 by 7 tiles, 16.5 m high        |
| Room for           | 36 riders                        |
| One ride takes     | 85.5 seconds                     |
| Excitement         | 6.3 out of 10                    |
| Intensity          | 3.6 out of 10                    |
| Nausea             | 1.8 out of 10                    |
| Costs to build     | £13,500                          |
| First ticket price | £9.50                            |
| Research           | £1,500, after Ghost Manor        |
| Light after dark   | Reaches 15 m                     |

## Model

| File                                                    | What it is     | Size    | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------ |
| [`dragon-keep`](../../../public/models/dragon-keep.glb) | The whole Ride | 3531 KB | 201,492, 73,867, 16,526     | [Code](../../../scripts/models/sources/dragon-keep.ts) |

Its parts, which the game can move or show one at a time:

- `dragon-keep`: `static`, `inside`, `car`, `door-left`, `door-right`, `inside-armour`, `inside-halberd`, `inside-mouse`, `inside-eggtop`, `inside-hatchling`, `inside-thief`, `inside-tail`, `inside-neck`, `inside-jaw`, `inside-flame`, `inside-wing`, `inside-wing-left`, `inside-king`, `inside-goblet`, `inside-queen`, `inside-jester`, `inside-juggle`, `inside-roast`, `inside-smith`, `inside-hammer`, `inside-sparks`, `inside-whelp`, `inside-squire`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=dragon-keep>.

The numbers come from [its definition](../../../src/simulation/content/rides/dragon-keep.json).

## More pictures

![Dragon Keep in a park](../../../docs/screenshots/dragon-keep.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
