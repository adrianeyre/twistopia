<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Pelican Plunge

A friendly first water Coaster. Float round the harbour and splash down under a hungry pelican.

![Pelican Plunge](../../../public/pictures/blueprint-pelican-plunge.webp)

## In the game

|                    |                                    |
| ------------------ | ---------------------------------- |
| Kind               | Water Coaster                      |
| Room for           | 12 riders in a train               |
| Pieces of track    | 28                                 |
| Excitement         | 4.5 out of 10                      |
| Intensity          | 3 out of 10                        |
| Nausea             | 2.6 out of 10                      |
| Costs to build     | £12,258                            |
| First ticket price | £8                                 |
| Research           | £900, after water and Puffin Flyer |

## Models

| File                                                                          | What it is           | Size    | Triangles, from near to far | Made by                                                           |
| ----------------------------------------------------------------------------- | -------------------- | ------- | --------------------------- | ----------------------------------------------------------------- |
| [`pelican-plunge-car`](../../../public/models/pelican-plunge-car.glb)         | One car of the train | 658 KB  | 63,912, 16,336, 2,132       | [Code](../../../scripts/models/sources/pelican-plunge-car.ts)     |
| [`pelican-plunge-station`](../../../public/models/pelican-plunge-station.glb) | The station          | 1574 KB | 131,956, 45,824, 6,384      | [Code](../../../scripts/models/sources/pelican-plunge-station.ts) |
| [`pelican-plunge-pelican`](../../../public/models/pelican-plunge-pelican.glb) | Scenery on the track | 819 KB  | 60,052, 18,932, 3,450       | [Code](../../../scripts/models/sources/pelican-plunge-pelican.ts) |

Its parts, which the game can move or show one at a time:

- `pelican-plunge-car`: `car`, `nose`, `tail`
- `pelican-plunge-station`: `static`
- `pelican-plunge-pelican`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=pelican-plunge-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/pelican-plunge.json).

## More pictures

![Pelican Plunge in a park](../../../docs/screenshots/pelican-plunge.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
