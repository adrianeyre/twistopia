<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Candy Works

Cupcake cars twirl through a factory of toffee, lollipops and one very tempting chocolate lake.

![Candy Works](../../../public/pictures/ride-candy-works.webp)

## In the game

|                    |                                  |
| ------------------ | -------------------------------- |
| Kind               | Ride with the `dark-ride` engine |
| Size               | 7 by 6 tiles, 11 m high          |
| Room for           | 24 riders                        |
| One ride takes     | 60 seconds                       |
| Excitement         | 4.6 out of 10                    |
| Intensity          | 2.4 out of 10                    |
| Nausea             | 2.6 out of 10                    |
| Costs to build     | £7,600                           |
| First ticket price | £7.50                            |
| Research           | £800, after Ghost Manor          |
| Light after dark   | Reaches 13 m                     |

## Model

| File                                                    | What it is     | Size    | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------ |
| [`candy-works`](../../../public/models/candy-works.glb) | The whole Ride | 3506 KB | 231,704, 102,710, 19,646    | [Code](../../../scripts/models/sources/candy-works.ts) |

Its parts, which the game can move or show one at a time:

- `candy-works`: `static`, `inside`, `car`, `door-left`, `door-right`, `inside-paddle`, `inside-toffee-bubble`, `inside-boiler-bear`, `inside-gauge`, `inside-belt-pops`, `inside-stamp`, `inside-cog`, `inside-packer`, `inside-boat`, `inside-diver`, `inside-swimmer`, `inside-choc-drop`, `inside-handle`, `inside-tumble`, `inside-gumball`, `inside-floss`, `inside-floss-cloud`, `inside-gingerbread`, `inside-shutter`, `inside-baker`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=candy-works>.

The numbers come from [its definition](../../../src/simulation/content/rides/candy-works.json).

## More pictures

![Candy Works in a park](../../../docs/screenshots/candy-works.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
