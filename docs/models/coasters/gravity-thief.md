<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Gravity Thief

Fire the getaway launch, spin through the bank vault and be gone before anybody counts the coins.

![Gravity Thief](../../../public/pictures/blueprint-gravity-thief.webp)

## In the game

|                    |                           |
| ------------------ | ------------------------- |
| Kind               | Inverted Coaster          |
| Room for           | 14 riders in a train      |
| Pieces of track    | 35                        |
| Excitement         | 9.3 out of 10             |
| Intensity          | 9.3 out of 10             |
| Nausea             | 8.5 out of 10             |
| Costs to build     | £37,885                   |
| First ticket price | £17                       |
| Research           | £2,400, after Night Talon |

## Models

| File                                                                        | What it is           | Size    | Triangles, from near to far | Made by                                                          |
| --------------------------------------------------------------------------- | -------------------- | ------- | --------------------------- | ---------------------------------------------------------------- |
| [`gravity-thief-car`](../../../public/models/gravity-thief-car.glb)         | One car of the train | 557 KB  | 43,608, 14,320, 2,206       | [Code](../../../scripts/models/sources/gravity-thief-car.ts)     |
| [`gravity-thief-station`](../../../public/models/gravity-thief-station.glb) | The station          | 1353 KB | 99,668, 36,696, 7,402       | [Code](../../../scripts/models/sources/gravity-thief-station.ts) |
| [`gravity-thief-vault`](../../../public/models/gravity-thief-vault.glb)     | Scenery on the track | 1290 KB | 89,688, 36,118, 4,939       | [Code](../../../scripts/models/sources/gravity-thief-vault.ts)   |

Its parts, which the game can move or show one at a time:

- `gravity-thief-car`: `car`, `nose`, `tail`
- `gravity-thief-station`: `static`
- `gravity-thief-vault`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=gravity-thief-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/gravity-thief.json).

## More pictures

![Gravity Thief in a park](../../../docs/screenshots/gravity-thief.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
