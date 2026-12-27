<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Flight Over Peaks

Bank between snowy mountains with the eagles, on a platform that tips and climbs as you fly.

![Flight Over Peaks](../../../public/pictures/ride-flight-over-peaks.webp)

## In the game

|                    |                             |
| ------------------ | --------------------------- |
| Kind               | Ride with the `show` engine |
| Size               | 6 by 6 tiles, 10.5 m high   |
| Room for           | 12 riders                   |
| One ride takes     | 94 seconds                  |
| Excitement         | 4.9 out of 10               |
| Intensity          | 3.1 out of 10               |
| Nausea             | 2.6 out of 10               |
| Costs to build     | £4,700                      |
| First ticket price | £6.50                       |
| Research           | £1,000, after 4D Cinema     |
| Light after dark   | Reaches 13 m                |

## Model

| File                                                                | What it is     | Size    | Triangles, from near to far | Made by                                                      |
| ------------------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------------ |
| [`flight-over-peaks`](../../../public/models/flight-over-peaks.glb) | The whole Ride | 3409 KB | 219,540, 69,866, 14,040     | [Code](../../../scripts/models/sources/flight-over-peaks.ts) |

Its parts, which the game can move or show one at a time:

- `flight-over-peaks`: `static`, `propeller`, `inside`, `inside-platform`, `inside-world`, `inside-sun`, `inside-cloud`, `inside-balloon-red`, `inside-balloon-blue`, `inside-eagle`, `inside-eagle-wing-left`, `inside-eagle-wing-right`, `inside-goose`, `inside-goose-wing-left`, `inside-goose-wing-right`, `inside-plane`, `inside-propeller`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=flight-over-peaks>.

The numbers come from [its definition](../../../src/simulation/content/rides/flight-over-peaks.json).

## More pictures

![Flight Over Peaks in a park](../../../docs/screenshots/flight-over-peaks.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
