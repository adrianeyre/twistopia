<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Zephyr

Float along on the breath of the west wind, over soft clouds and past his puffed-out cheeks.

![Zephyr](../../../public/pictures/blueprint-zephyr.webp)

## In the game

|                    |                      |
| ------------------ | -------------------- |
| Kind               | Flying Coaster       |
| Room for           | 12 riders in a train |
| Pieces of track    | 48                   |
| Excitement         | 6.3 out of 10        |
| Intensity          | 4.1 out of 10        |
| Nausea             | 3.1 out of 10        |
| Costs to build     | £29,813              |
| First ticket price | £11                  |
| Research           | £1,700, after flying |

## Models

| File                                                          | What it is           | Size    | Triangles, from near to far | Made by                                                   |
| ------------------------------------------------------------- | -------------------- | ------- | --------------------------- | --------------------------------------------------------- |
| [`zephyr-car`](../../../public/models/zephyr-car.glb)         | One car of the train | 786 KB  | 60,392, 18,904, 3,798       | [Code](../../../scripts/models/sources/zephyr-car.ts)     |
| [`zephyr-station`](../../../public/models/zephyr-station.glb) | The station          | 1797 KB | 134,204, 58,904, 10,842     | [Code](../../../scripts/models/sources/zephyr-station.ts) |
| [`zephyr-wind`](../../../public/models/zephyr-wind.glb)       | Scenery on the track | 709 KB  | 51,832, 18,746, 4,224       | [Code](../../../scripts/models/sources/zephyr-wind.ts)    |
| [`zephyr-clouds`](../../../public/models/zephyr-clouds.glb)   | Scenery on the track | 560 KB  | 39,844, 12,924, 3,462       | [Code](../../../scripts/models/sources/zephyr-clouds.ts)  |

Its parts, which the game can move or show one at a time:

- `zephyr-car`: `car`, `nose`, `tail`
- `zephyr-station`: `static`
- `zephyr-wind`: `static`
- `zephyr-clouds`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=zephyr-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/zephyr.json).

## More pictures

![Zephyr in a park](../../../docs/screenshots/zephyr.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
