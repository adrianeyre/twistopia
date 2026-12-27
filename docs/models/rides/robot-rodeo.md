<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Robot Rodeo

Clockwork broncos and bulls that buck in the shade of a robot's enormous hat.

![Robot Rodeo](../../../public/pictures/ride-robot-rodeo.webp)

## In the game

|                    |                                 |
| ------------------ | ------------------------------- |
| Kind               | Ride with the `carousel` engine |
| Size               | 5 by 5 tiles, 9.2 m high        |
| Room for           | 16 riders                       |
| One ride takes     | 70 seconds                      |
| Excitement         | 5.4 out of 10                   |
| Intensity          | 4.4 out of 10                   |
| Nausea             | 3.8 out of 10                   |
| Costs to build     | £6,200                          |
| First ticket price | £7.50                           |
| Research           | £800, after Penny Farthings     |
| Light after dark   | Reaches 11 m                    |

## Model

| File                                                    | What it is     | Size    | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------ |
| [`robot-rodeo`](../../../public/models/robot-rodeo.glb) | The whole Ride | 1678 KB | 166,144, 63,532, 8,580      | [Code](../../../scripts/models/sources/robot-rodeo.ts) |

Its parts, which the game can move or show one at a time:

- `robot-rodeo`: `static`, `deck`, `mount-0`, `mount-1`, `mount-2`, `mount-3`, `mount-4`, `pole`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=robot-rodeo>.

The numbers come from [its definition](../../../src/simulation/content/rides/robot-rodeo.json).

## More pictures

![Robot Rodeo in a park](../../../docs/screenshots/robot-rodeo.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
