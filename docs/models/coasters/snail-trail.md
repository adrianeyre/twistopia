<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Snail Trail

Wind slowly up a giant snail shell, then slide away down the garden and through a tipped-over flowerpot.

![Snail Trail](../../../public/pictures/blueprint-snail-trail.webp)

## In the game

|                    |                                |
| ------------------ | ------------------------------ |
| Kind               | Junior Coaster                 |
| Room for           | 12 riders in a train           |
| Pieces of track    | 37                             |
| Excitement         | 4.6 out of 10                  |
| Intensity          | 2.8 out of 10                  |
| Nausea             | 2.2 out of 10                  |
| Costs to build     | £9,123                         |
| First ticket price | £6                             |
| Research           | £500, after Caterpillar Capers |

## Models

| File                                                                    | What it is           | Size    | Triangles, from near to far | Made by                                                        |
| ----------------------------------------------------------------------- | -------------------- | ------- | --------------------------- | -------------------------------------------------------------- |
| [`snail-trail-car`](../../../public/models/snail-trail-car.glb)         | One car of the train | 324 KB  | 26,758, 8,158, 1,284        | [Code](../../../scripts/models/sources/snail-trail-car.ts)     |
| [`snail-trail-station`](../../../public/models/snail-trail-station.glb) | The station          | 1194 KB | 77,408, 33,772, 7,012       | [Code](../../../scripts/models/sources/snail-trail-station.ts) |
| [`snail-trail-pot`](../../../public/models/snail-trail-pot.glb)         | Scenery on the track | 374 KB  | 24,980, 14,982, 2,090       | [Code](../../../scripts/models/sources/snail-trail-pot.ts)     |

Its parts, which the game can move or show one at a time:

- `snail-trail-car`: `car`, `nose`, `tail`
- `snail-trail-station`: `static`
- `snail-trail-pot`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=snail-trail-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/snail-trail.json).

## More pictures

![Snail Trail in a park](../../../docs/screenshots/snail-trail.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
