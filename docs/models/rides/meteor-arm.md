<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Meteor Arm

Sit round a red-hot meteor that spins as it swings high over its own crater.

![Meteor Arm](../../../public/pictures/ride-meteor-arm.webp)

## In the game

|                    |                                 |
| ------------------ | ------------------------------- |
| Kind               | Ride with the `pendulum` engine |
| Size               | 7 by 5 tiles, 17 m high         |
| Room for           | 16 riders                       |
| One ride takes     | 84 seconds                      |
| Excitement         | 7.9 out of 10                   |
| Intensity          | 8.1 out of 10                   |
| Nausea             | 7.9 out of 10                   |
| Costs to build     | £14,200                         |
| First ticket price | £11.50                          |
| Research           | £1,950, after Frisbee Frenzy    |
| Light after dark   | Reaches 14 m                    |

## Model

| File                                                  | What it is     | Size    | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ------- | --------------------------- | ----------------------------------------------------- |
| [`meteor-arm`](../../../public/models/meteor-arm.glb) | The whole Ride | 2020 KB | 133,250, 53,144, 8,082      | [Code](../../../scripts/models/sources/meteor-arm.ts) |

Its parts, which the game can move or show one at a time:

- `meteor-arm`: `static`, `swing`, `disc`, `floor`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=meteor-arm>.

The numbers come from [its definition](../../../src/simulation/content/rides/meteor-arm.json).

## More pictures

![Meteor Arm in a park](../../../docs/screenshots/meteor-arm.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
