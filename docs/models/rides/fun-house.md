<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Fun House

In through the clown’s mouth, over the wobbly boards, through the barrel and down the slide.

![Fun House](../../../public/pictures/ride-fun-house.webp)

## In the game

|                    |                                     |
| ------------------ | ----------------------------------- |
| Kind               | Ride with the `walk-through` engine |
| Size               | 5 by 6 tiles, 10 m high             |
| Room for           | 14 riders                           |
| One ride takes     | 95 seconds                          |
| Excitement         | 3.9 out of 10                       |
| Intensity          | 2.2 out of 10                       |
| Nausea             | 1.8 out of 10                       |
| Costs to build     | £3,400                              |
| First ticket price | £5                                  |
| Research           | £400, after Helter Skelter          |
| Light after dark   | Reaches 12 m                        |

## Model

| File                                                | What it is     | Size    | Triangles, from near to far | Made by                                              |
| --------------------------------------------------- | -------------- | ------- | --------------------------- | ---------------------------------------------------- |
| [`fun-house`](../../../public/models/fun-house.glb) | The whole Ride | 1911 KB | 132,170, 51,390, 13,866     | [Code](../../../scripts/models/sources/fun-house.ts) |

Its parts, which the game can move or show one at a time:

- `fun-house`: `static`, `inside`, `pinwheel`, `inside-board`, `inside-barrel`, `inside-turntable`, `inside-jack`, `inside-jack-lid`, `inside-clock-hand`, `inside-bag-red`, `inside-bag-blue`, `inside-glove`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=fun-house>.

The numbers come from [its definition](../../../src/simulation/content/rides/fun-house.json).

## More pictures

![Fun House in a park](../../../docs/screenshots/fun-house.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
