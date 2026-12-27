<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Pip's Express

A bright toy train that puffs through the hill and past the sheep, right on time.

![Pip's Express](../../../public/pictures/blueprint-pips-express.webp)

## In the game

|                    |                                |
| ------------------ | ------------------------------ |
| Kind               | Junior Coaster                 |
| Room for           | 12 riders in a train           |
| Pieces of track    | 35                             |
| Excitement         | 4.1 out of 10                  |
| Intensity          | 1.9 out of 10                  |
| Nausea             | 2.1 out of 10                  |
| Costs to build     | £6,439                         |
| First ticket price | £5.50                          |
| Research           | £450, after Caterpillar Capers |

## Models

| File                                                                      | What it is           | Size    | Triangles, from near to far | Made by                                                         |
| ------------------------------------------------------------------------- | -------------------- | ------- | --------------------------- | --------------------------------------------------------------- |
| [`pips-express-car`](../../../public/models/pips-express-car.glb)         | One car of the train | 270 KB  | 21,576, 6,044, 1,294        | [Code](../../../scripts/models/sources/pips-express-car.ts)     |
| [`pips-express-station`](../../../public/models/pips-express-station.glb) | The station          | 1150 KB | 80,460, 29,844, 5,424       | [Code](../../../scripts/models/sources/pips-express-station.ts) |
| [`pips-express-hill`](../../../public/models/pips-express-hill.glb)       | Scenery on the track | 665 KB  | 55,598, 19,856, 3,952       | [Code](../../../scripts/models/sources/pips-express-hill.ts)    |

Its parts, which the game can move or show one at a time:

- `pips-express-car`: `car`, `nose`
- `pips-express-station`: `static`
- `pips-express-hill`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=pips-express-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/pips-express.json).

## More pictures

![Pip's Express in a park](../../../docs/screenshots/pips-express.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
