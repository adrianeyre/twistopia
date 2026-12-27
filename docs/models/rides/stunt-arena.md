<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Stunt Arena

Find a place on the stand and hold your breath: cars fly, crates smash and bikes loop the loop.

![Stunt Arena](../../../public/pictures/ride-stunt-arena.webp)

## In the game

|                    |                                      |
| ------------------ | ------------------------------------ |
| Kind               | Ride with the `show` engine          |
| Size               | 10 by 8 tiles, 12.4 m high           |
| Room for           | 24 riders                            |
| One ride takes     | 88 seconds                           |
| Excitement         | 6.2 out of 10                        |
| Intensity          | 1.6 out of 10                        |
| Nausea             | 0.2 out of 10                        |
| Costs to build     | £9,800                               |
| First ticket price | £7.50                                |
| Research           | £1,300, after 4D Cinema and Go-Karts |
| Light after dark   | Reaches 18 m                         |

## Model

| File                                                    | What it is     | Size    | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------ |
| [`stunt-arena`](../../../public/models/stunt-arena.glb) | The whole Ride | 2250 KB | 158,468, 59,810, 18,866     | [Code](../../../scripts/models/sources/stunt-arena.ts) |

Its parts, which the game can move or show one at a time:

- `stunt-arena`: `static`, `stunt-car`, `truck`, `bike-gold`, `bike-blue`, `fire-hoop`, `flames`, `jet`, `crate`, `diver`, `air-bag`, `starter`, `starter-flag`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=stunt-arena>.

The numbers come from [its definition](../../../src/simulation/content/rides/stunt-arena.json).

## More pictures

![Stunt Arena in a park](../../../docs/screenshots/stunt-arena.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
