<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Racing Sim

Climb into your own racing car, wait for the green lights, and chase three rivals round a rolling track.

![Racing Sim](../../../public/pictures/ride-racing-sim.webp)

## In the game

|                    |                                    |
| ------------------ | ---------------------------------- |
| Kind               | Ride with the `show` engine        |
| Size               | 6 by 6 tiles, 11.4 m high          |
| Room for           | 8 riders                           |
| One ride takes     | 91 seconds                         |
| Excitement         | 5.4 out of 10                      |
| Intensity          | 3.3 out of 10                      |
| Nausea             | 2.9 out of 10                      |
| Costs to build     | £4,600                             |
| First ticket price | £6.50                              |
| Research           | £750, after Go-Karts and 4D Cinema |
| Light after dark   | Reaches 13 m                       |

## Model

| File                                                  | What it is     | Size    | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ------- | --------------------------- | ----------------------------------------------------- |
| [`racing-sim`](../../../public/models/racing-sim.glb) | The whole Ride | 2433 KB | 166,354, 86,720, 18,198     | [Code](../../../scripts/models/sources/racing-sim.ts) |

Its parts, which the game can move or show one at a time:

- `racing-sim`: `static`, `inside`, `inside-pod-red`, `inside-nose-red`, `inside-pod-yellow`, `inside-nose-yellow`, `inside-pod-blue`, `inside-nose-blue`, `inside-pod-green`, `inside-nose-green`, `inside-drum`, `inside-rival-orange`, `inside-rival-purple`, `inside-rival-white`, `inside-lamp-red`, `inside-lamp-green`, `inside-balloon`, `inside-trophy`, `inside-flag`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=racing-sim>.

The numbers come from [its definition](../../../src/simulation/content/rides/racing-sim.json).

## More pictures

![Racing Sim in a park](../../../docs/screenshots/racing-sim.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
