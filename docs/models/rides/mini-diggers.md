<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Mini Diggers

Trundle round a muddy building site on your own digger, with its arm scooping away.

![Mini Diggers](../../../public/pictures/ride-mini-diggers.webp)

## In the game

|                    |                                |
| ------------------ | ------------------------------ |
| Kind               | Ride with the `driving` engine |
| Size               | 7 by 6 tiles, 11 m high        |
| Room for           | 8 riders                       |
| One ride takes     | 72 seconds                     |
| Excitement         | 3.4 out of 10                  |
| Intensity          | 1.4 out of 10                  |
| Nausea             | 0.6 out of 10                  |
| Costs to build     | £3,600                         |
| First ticket price | £4.80                          |
| Research           | £350, after Tractor Trail      |
| Light after dark   | Reaches 12 m                   |

## Model

| File                                                      | What it is     | Size    | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------- |
| [`mini-diggers`](../../../public/models/mini-diggers.glb) | The whole Ride | 1183 KB | 109,740, 34,010, 6,034      | [Code](../../../scripts/models/sources/mini-diggers.ts) |

Its parts, which the game can move or show one at a time:

- `mini-diggers`: `static`, `jib`, `mixer`, `boom`, `dipper`, `sprocket`, `steering-wheel`, `car-0`, `car-1`, `car-2`, `car-3`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=mini-diggers>.

The numbers come from [its definition](../../../src/simulation/content/rides/mini-diggers.json).

## More pictures

![Mini Diggers in a park](../../../docs/screenshots/mini-diggers.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
