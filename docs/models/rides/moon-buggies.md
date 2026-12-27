<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Moon Buggies

Bounce a buggy over the craters of the Moon, round a rocket that is ready to go home.

![Moon Buggies](../../../public/pictures/ride-moon-buggies.webp)

## In the game

|                    |                                |
| ------------------ | ------------------------------ |
| Kind               | Ride with the `driving` engine |
| Size               | 9 by 8 tiles, 11.5 m high      |
| Room for           | 10 riders                      |
| One ride takes     | 96 seconds                     |
| Excitement         | 4.9 out of 10                  |
| Intensity          | 2.7 out of 10                  |
| Nausea             | 1.9 out of 10                  |
| Costs to build     | £6,400                         |
| First ticket price | £6.80                          |
| Research           | £750, after Mini Diggers       |
| Light after dark   | Reaches 14 m                   |

## Model

| File                                                      | What it is     | Size    | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------- |
| [`moon-buggies`](../../../public/models/moon-buggies.glb) | The whole Ride | 1308 KB | 104,178, 40,010, 6,506      | [Code](../../../scripts/models/sources/moon-buggies.ts) |

Its parts, which the game can move or show one at a time:

- `moon-buggies`: `static`, `earth`, `alien`, `dish`, `wheel`, `steering-wheel`, `car-0`, `car-1`, `car-2`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=moon-buggies>.

The numbers come from [its definition](../../../src/simulation/content/rides/moon-buggies.json).

## More pictures

![Moon Buggies in a park](../../../docs/screenshots/moon-buggies.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
