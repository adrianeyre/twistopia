<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Lava Drop

Rumble awake inside a volcano, burst out over the rim, then plunge back into the crater.

![Lava Drop](../../../public/pictures/ride-lava-drop.webp)

## In the game

|                    |                                   |
| ------------------ | --------------------------------- |
| Kind               | Ride with the `drop-tower` engine |
| Size               | 5 by 5 tiles, 25 m high           |
| Room for           | 14 riders                         |
| One ride takes     | 47.4 seconds                      |
| Excitement         | 6.7 out of 10                     |
| Intensity          | 6.4 out of 10                     |
| Nausea             | 4.5 out of 10                     |
| Costs to build     | £9,600                            |
| First ticket price | £9.80                             |
| Research           | £1,100, after Beanstalk           |
| Light after dark   | Reaches 13 m                      |

## Model

| File                                                | What it is     | Size    | Triangles, from near to far | Made by                                              |
| --------------------------------------------------- | -------------- | ------- | --------------------------- | ---------------------------------------------------- |
| [`lava-drop`](../../../public/models/lava-drop.glb) | The whole Ride | 1386 KB | 105,946, 35,370, 7,418      | [Code](../../../scripts/models/sources/lava-drop.ts) |

Its parts, which the game can move or show one at a time:

- `lava-drop`: `static`, `carriage`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=lava-drop>.

The numbers come from [its definition](../../../src/simulation/content/rides/lava-drop.json).

## More pictures

![Lava Drop in a park](../../../docs/screenshots/lava-drop.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
