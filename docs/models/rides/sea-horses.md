<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Sea Horses

Sea horses and dolphins that follow each other over a rolling swell.

![Sea Horses](../../../public/pictures/ride-sea-horses.webp)

## In the game

|                    |                                 |
| ------------------ | ------------------------------- |
| Kind               | Ride with the `carousel` engine |
| Size               | 5 by 5 tiles, 9.2 m high        |
| Room for           | 20 riders                       |
| One ride takes     | 80 seconds                      |
| Excitement         | 4 out of 10                     |
| Intensity          | 1.9 out of 10                   |
| Nausea             | 1.8 out of 10                   |
| Costs to build     | £5,200                          |
| First ticket price | £6.50                           |
| Research           | £500, after Gallopers           |
| Light after dark   | Reaches 11 m                    |

## Model

| File                                                  | What it is     | Size    | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ------- | --------------------------- | ----------------------------------------------------- |
| [`sea-horses`](../../../public/models/sea-horses.glb) | The whole Ride | 2558 KB | 230,470, 89,620, 7,366      | [Code](../../../scripts/models/sources/sea-horses.ts) |

Its parts, which the game can move or show one at a time:

- `sea-horses`: `static`, `deck`, `mount-0`, `mount-1`, `mount-2`, `mount-3`, `mount-4`, `pole`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=sea-horses>.

The numbers come from [its definition](../../../src/simulation/content/rides/sea-horses.json).

## More pictures

![Sea Horses in a park](../../../docs/screenshots/sea-horses.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
