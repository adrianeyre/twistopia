<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Frog Hopper

A cheerful frog carries small riders up its reeds, then hops all the way down.

![Frog Hopper](../../../public/pictures/ride-frog-hopper.webp)

## In the game

|                    |                                   |
| ------------------ | --------------------------------- |
| Kind               | Ride with the `drop-tower` engine |
| Size               | 3 by 3 tiles, 11 m high           |
| Room for           | 6 riders                          |
| One ride takes     | 36.4 seconds                      |
| Excitement         | 4 out of 10                       |
| Intensity          | 2.8 out of 10                     |
| Nausea             | 2.2 out of 10                     |
| Costs to build     | £2,600                            |
| First ticket price | £4.80                             |
| Research           | £350, after Helter Skelter        |
| Light after dark   | Reaches 8 m                       |

## Model

| File                                                    | What it is     | Size    | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------ |
| [`frog-hopper`](../../../public/models/frog-hopper.glb) | The whole Ride | 1245 KB | 100,914, 36,538, 6,716      | [Code](../../../scripts/models/sources/frog-hopper.ts) |

Its parts, which the game can move or show one at a time:

- `frog-hopper`: `static`, `carriage`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=frog-hopper>.

The numbers come from [its definition](../../../src/simulation/content/rides/frog-hopper.json).

## More pictures

![Frog Hopper in a park](../../../docs/screenshots/frog-hopper.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
