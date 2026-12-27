<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Enchanted Wood

Climb on a snail for a slow trip past gnomes, fairies and a very old tree with a lot to say.

![Enchanted Wood](../../../public/pictures/ride-enchanted-wood.webp)

## In the game

|                    |                                  |
| ------------------ | -------------------------------- |
| Kind               | Ride with the `dark-ride` engine |
| Size               | 8 by 6 tiles, 18.5 m high        |
| Room for           | 16 riders                        |
| One ride takes     | 61 seconds                       |
| Excitement         | 4.6 out of 10                    |
| Intensity          | 1.4 out of 10                    |
| Nausea             | 1 out of 10                      |
| Costs to build     | £8,200                           |
| First ticket price | £7                               |
| Research           | £950, after Toy Attic            |
| Light after dark   | Reaches 14 m                     |

## Model

| File                                                          | What it is     | Size    | Triangles, from near to far | Made by                                                   |
| ------------------------------------------------------------- | -------------- | ------- | --------------------------- | --------------------------------------------------------- |
| [`enchanted-wood`](../../../public/models/enchanted-wood.glb) | The whole Ride | 4749 KB | 226,500, 92,990, 14,866     | [Code](../../../scripts/models/sources/enchanted-wood.ts) |

Its parts, which the game can move or show one at a time:

- `enchanted-wood`: `static`, `inside`, `car`, `door-left`, `door-right`, `inside-gnome`, `inside-wave`, `inside-gnome-blue`, `inside-spoon`, `inside-gnome-red`, `inside-jaw`, `inside-brow`, `inside-branch`, `inside-squirrel`, `inside-fairy`, `inside-fairy-wing`, `inside-sparkle`, `inside-owl`, `inside-owl-small`, `inside-owl-wing`, `inside-unicorn`, `inside-neck`, `inside-foal`, `inside-butterfly`, `inside-flutter`, `inside-troll`, `inside-goat`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=enchanted-wood>.

The numbers come from [its definition](../../../src/simulation/content/rides/enchanted-wood.json).

## More pictures

![Enchanted Wood in a park](../../../docs/screenshots/enchanted-wood.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
