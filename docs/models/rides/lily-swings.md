<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Lily Swings

Three friends share each water lily, and glide out over a pond of singing frogs.

![Lily Swings](../../../public/pictures/ride-lily-swings.webp)

## In the game

|                    |                              |
| ------------------ | ---------------------------- |
| Kind               | Ride with the `swing` engine |
| Size               | 6 by 6 tiles, 8.9 m high     |
| Room for           | 24 riders                    |
| One ride takes     | 80 seconds                   |
| Excitement         | 4.2 out of 10                |
| Intensity          | 2.9 out of 10                |
| Nausea             | 2.8 out of 10                |
| Costs to build     | £5,400                       |
| First ticket price | £6.50                        |
| Research           | £550, after Chair-o-Planes   |
| Light after dark   | Reaches 12 m                 |

## Model

| File                                                    | What it is     | Size    | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------ |
| [`lily-swings`](../../../public/models/lily-swings.glb) | The whole Ride | 1887 KB | 139,588, 51,280, 7,854      | [Code](../../../scripts/models/sources/lily-swings.ts) |

Its parts, which the game can move or show one at a time:

- `lily-swings`: `static`, `ring`, `lift`, `chair-0`, `chair-1`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=lily-swings>.

The numbers come from [its definition](../../../src/simulation/content/rides/lily-swings.json).

## More pictures

![Lily Swings in a park](../../../docs/screenshots/lily-swings.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
