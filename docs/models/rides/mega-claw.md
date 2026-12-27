<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Mega Claw

You are inside the arcade machine! Dangle from a giant claw as it swoops, grabs and drops its prize.

![Mega Claw](../../../public/pictures/ride-mega-claw.webp)

## In the game

|                    |                               |
| ------------------ | ----------------------------- |
| Kind               | Ride with the `thrill` engine |
| Size               | 7 by 6 tiles, 16 m high       |
| Room for           | 10 riders                     |
| One ride takes     | 64 seconds                    |
| Excitement         | 7.1 out of 10                 |
| Intensity          | 6.4 out of 10                 |
| Nausea             | 6 out of 10                   |
| Costs to build     | £11,200                       |
| First ticket price | £11.80                        |
| Research           | £1,650, after Frisbee Frenzy  |
| Light after dark   | Reaches 15 m                  |

## Model

| File                                                | What it is     | Size    | Triangles, from near to far | Made by                                              |
| --------------------------------------------------- | -------------- | ------- | --------------------------- | ---------------------------------------------------- |
| [`mega-claw`](../../../public/models/mega-claw.glb) | The whole Ride | 2593 KB | 200,802, 73,536, 13,600     | [Code](../../../scripts/models/sources/mega-claw.ts) |

Its parts, which the game can move or show one at a time:

- `mega-claw`: `static`, `bridge`, `trolley`, `hub`, `finger`, `prize`, `cable`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=mega-claw>.

The numbers come from [its definition](../../../src/simulation/content/rides/mega-claw.json).

## More pictures

![Mega Claw in a park](../../../docs/screenshots/mega-claw.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
