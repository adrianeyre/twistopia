<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Gyro Disc

Sit round the rim of a giant gyroscope. It rises, leans over and spins like a dropped coin.

![Gyro Disc](../../../public/pictures/ride-gyro-disc.webp)

## In the game

|                    |                                |
| ------------------ | ------------------------------ |
| Kind               | Ride with the `spinner` engine |
| Size               | 5 by 5 tiles, 10.5 m high      |
| Room for           | 20 riders                      |
| One ride takes     | 60 seconds                     |
| Excitement         | 6.6 out of 10                  |
| Intensity          | 6.7 out of 10                  |
| Nausea             | 6.8 out of 10                  |
| Costs to build     | £8,600                         |
| First ticket price | £9.50                          |
| Research           | £1,000, after Scrambler        |
| Light after dark   | Reaches 12 m                   |

## Model

| File                                                | What it is     | Size    | Triangles, from near to far | Made by                                              |
| --------------------------------------------------- | -------------- | ------- | --------------------------- | ---------------------------------------------------- |
| [`gyro-disc`](../../../public/models/gyro-disc.glb) | The whole Ride | 1195 KB | 103,204, 33,558, 7,056      | [Code](../../../scripts/models/sources/gyro-disc.ts) |

Its parts, which the game can move or show one at a time:

- `gyro-disc`: `static`, `mast`, `disc`, `pod-0`, `pod-1`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=gyro-disc>.

The numbers come from [its definition](../../../src/simulation/content/rides/gyro-disc.json).

## More pictures

![Gyro Disc in a park](../../../docs/screenshots/gyro-disc.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
