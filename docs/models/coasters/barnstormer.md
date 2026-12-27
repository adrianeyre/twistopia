<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Barnstormer

Fly an old biplane straight through the barn, then climb away over the fields and round the haystack.

![Barnstormer](../../../public/pictures/blueprint-barnstormer.webp)

## In the game

|                    |                           |
| ------------------ | ------------------------- |
| Kind               | Wooden Coaster            |
| Room for           | 20 riders in a train      |
| Pieces of track    | 38                        |
| Excitement         | 7.3 out of 10             |
| Intensity          | 6.3 out of 10             |
| Nausea             | 3.6 out of 10             |
| Costs to build     | £18,182                   |
| First ticket price | £10                       |
| Research           | £1,300, after Timber Fang |

## Models

| File                                                                    | What it is           | Size   | Triangles, from near to far | Made by                                                        |
| ----------------------------------------------------------------------- | -------------------- | ------ | --------------------------- | -------------------------------------------------------------- |
| [`barnstormer-car`](../../../public/models/barnstormer-car.glb)         | One car of the train | 373 KB | 30,756, 7,404, 784          | [Code](../../../scripts/models/sources/barnstormer-car.ts)     |
| [`barnstormer-station`](../../../public/models/barnstormer-station.glb) | The station          | 917 KB | 52,616, 17,180, 3,896       | [Code](../../../scripts/models/sources/barnstormer-station.ts) |
| [`barnstormer-barn`](../../../public/models/barnstormer-barn.glb)       | Scenery on the track | 538 KB | 27,228, 11,232, 3,452       | [Code](../../../scripts/models/sources/barnstormer-barn.ts)    |

Its parts, which the game can move or show one at a time:

- `barnstormer-car`: `car`, `nose`, `tail`
- `barnstormer-station`: `static`
- `barnstormer-barn`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=barnstormer-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/barnstormer.json).

## More pictures

![Barnstormer in a park](../../../docs/screenshots/barnstormer.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
