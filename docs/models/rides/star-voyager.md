<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Star Voyager

Strap in, leave the hangar and dodge the asteroids, then jump to light speed and wave to a friendly alien.

![Star Voyager](../../../public/pictures/ride-star-voyager.webp)

## In the game

|                    |                                 |
| ------------------ | ------------------------------- |
| Kind               | Ride with the `show` engine     |
| Size               | 8 by 5 tiles, 9.4 m high        |
| Room for           | 12 riders                       |
| One ride takes     | 77 seconds                      |
| Excitement         | 6.1 out of 10                   |
| Intensity          | 4.6 out of 10                   |
| Nausea             | 3.9 out of 10                   |
| Costs to build     | £6,800                          |
| First ticket price | £8.50                           |
| Research           | £1,200, after Flight Over Peaks |
| Light after dark   | Reaches 15 m                    |

## Model

| File                                                      | What it is     | Size    | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------- |
| [`star-voyager`](../../../public/models/star-voyager.glb) | The whole Ride | 2644 KB | 161,816, 64,862, 14,548     | [Code](../../../scripts/models/sources/star-voyager.ts) |

Its parts, which the game can move or show one at a time:

- `star-voyager`: `static`, `ship`, `hatch`, `hatch-back`, `radar`, `inside`, `inside-cabin`, `inside-door`, `inside-door-back`, `inside-hangar-left`, `inside-hangar-right`, `inside-stars-near`, `inside-stars-far`, `inside-asteroid-0`, `inside-asteroid-1`, `inside-asteroid-2`, `inside-ringed-planet`, `inside-green-planet`, `inside-station`, `inside-saucer`, `inside-saucer-arm`, `inside-saucer-lights`, `inside-warp`, `inside-warp-rings`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=star-voyager>.

The numbers come from [its definition](../../../src/simulation/content/rides/star-voyager.json).

## More pictures

![Star Voyager in a park](../../../docs/screenshots/star-voyager.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
