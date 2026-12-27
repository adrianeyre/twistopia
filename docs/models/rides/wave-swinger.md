<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Wave Swinger

Its painted crown rises and leans, so your chair sails up and down as it flies round.

![Wave Swinger](../../../public/pictures/ride-wave-swinger.webp)

## In the game

|                    |                              |
| ------------------ | ---------------------------- |
| Kind               | Ride with the `swing` engine |
| Size               | 7 by 7 tiles, 14 m high      |
| Room for           | 36 riders                    |
| One ride takes     | 92 seconds                   |
| Excitement         | 5.3 out of 10                |
| Intensity          | 4.5 out of 10                |
| Nausea             | 4.2 out of 10                |
| Costs to build     | £7,800                       |
| First ticket price | £8                           |
| Research           | £850, after Chair-o-Planes   |
| Light after dark   | Reaches 14 m                 |

## Model

| File                                                      | What it is     | Size    | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------- |
| [`wave-swinger`](../../../public/models/wave-swinger.glb) | The whole Ride | 2878 KB | 255,684, 97,548, 7,032      | [Code](../../../scripts/models/sources/wave-swinger.ts) |

Its parts, which the game can move or show one at a time:

- `wave-swinger`: `static`, `ring`, `lift`, `chair-0`, `chair-1`, `chair-2`, `chair-3`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=wave-swinger>.

The numbers come from [its definition](../../../src/simulation/content/rides/wave-swinger.json).

## More pictures

![Wave Swinger in a park](../../../docs/screenshots/wave-swinger.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
