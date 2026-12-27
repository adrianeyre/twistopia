<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Beanstalk

Ride a ring of leaves up a giant beanstalk to the castle in the clouds, and tumble back down.

![Beanstalk](../../../public/pictures/ride-beanstalk.webp)

## In the game

|                    |                                   |
| ------------------ | --------------------------------- |
| Kind               | Ride with the `drop-tower` engine |
| Size               | 4 by 4 tiles, 25 m high           |
| Room for           | 12 riders                         |
| One ride takes     | 53.3 seconds                      |
| Excitement         | 5.6 out of 10                     |
| Intensity          | 4.6 out of 10                     |
| Nausea             | 3.4 out of 10                     |
| Costs to build     | £6,200                            |
| First ticket price | £8.20                             |
| Research           | £700, after Frog Hopper           |
| Light after dark   | Reaches 10 m                      |

## Model

| File                                                | What it is     | Size    | Triangles, from near to far | Made by                                              |
| --------------------------------------------------- | -------------- | ------- | --------------------------- | ---------------------------------------------------- |
| [`beanstalk`](../../../public/models/beanstalk.glb) | The whole Ride | 1560 KB | 129,904, 44,636, 7,040      | [Code](../../../scripts/models/sources/beanstalk.ts) |

Its parts, which the game can move or show one at a time:

- `beanstalk`: `static`, `carriage`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=beanstalk>.

The numbers come from [its definition](../../../src/simulation/content/rides/beanstalk.json).

## More pictures

![Beanstalk in a park](../../../docs/screenshots/beanstalk.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
