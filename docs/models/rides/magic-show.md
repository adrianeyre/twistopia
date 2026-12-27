<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Magic Show

Doves fly from a hat, somebody floats on air, and the magician is not who you think he is.

![Magic Show](../../../public/pictures/ride-magic-show.webp)

## In the game

|                    |                             |
| ------------------ | --------------------------- |
| Kind               | Ride with the `show` engine |
| Size               | 6 by 6 tiles, 13.6 m high   |
| Room for           | 16 riders                   |
| One ride takes     | 92 seconds                  |
| Excitement         | 3.9 out of 10               |
| Intensity          | 0.4 out of 10               |
| Nausea             | 0.1 out of 10               |
| Costs to build     | £3,400                      |
| First ticket price | £4.50                       |
| Research           | £500, after Puppet Theatre  |
| Light after dark   | Reaches 13 m                |

## Model

| File                                                  | What it is     | Size    | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ------- | --------------------------- | ----------------------------------------------------- |
| [`magic-show`](../../../public/models/magic-show.glb) | The whole Ride | 2636 KB | 162,816, 83,978, 13,520     | [Code](../../../scripts/models/sources/magic-show.ts) |

Its parts, which the game can move or show one at a time:

- `magic-show`: `static`, `hat-rabbit`, `inside`, `inside-curtain-left`, `inside-curtain-right`, `inside-magician`, `inside-wand`, `inside-table`, `inside-rabbit`, `inside-dove`, `inside-dove-left`, `inside-dove-right`, `inside-couch`, `inside-assistant`, `inside-hoop`, `inside-box-head`, `inside-box-feet`, `inside-foot`, `inside-saw`, `inside-drape`, `inside-bunny`, `inside-moon`, `inside-card-red`, `inside-card-black`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=magic-show>.

The numbers come from [its definition](../../../src/simulation/content/rides/magic-show.json).

## More pictures

![Magic Show in a park](../../../docs/screenshots/magic-show.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
