<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Teacup Tornado

Somebody left the tea things out in a storm. Hold on to your cup as it whirls round the tornado.

![Teacup Tornado](../../../public/pictures/blueprint-teacup-tornado.webp)

## In the game

|                    |                        |
| ------------------ | ---------------------- |
| Kind               | Spinning Coaster       |
| Room for           | 16 riders in a train   |
| Pieces of track    | 33                     |
| Excitement         | 6.7 out of 10          |
| Intensity          | 4.9 out of 10          |
| Nausea             | 5.5 out of 10          |
| Costs to build     | £14,802                |
| First ticket price | £11                    |
| Research           | £1,400, after spinning |

## Models

| File                                                                          | What it is           | Size    | Triangles, from near to far | Made by                                                           |
| ----------------------------------------------------------------------------- | -------------------- | ------- | --------------------------- | ----------------------------------------------------------------- |
| [`teacup-tornado-car`](../../../public/models/teacup-tornado-car.glb)         | One car of the train | 481 KB  | 38,016, 13,764, 1,594       | [Code](../../../scripts/models/sources/teacup-tornado-car.ts)     |
| [`teacup-tornado-station`](../../../public/models/teacup-tornado-station.glb) | The station          | 1423 KB | 109,824, 41,236, 6,512      | [Code](../../../scripts/models/sources/teacup-tornado-station.ts) |
| [`teacup-tornado-storm`](../../../public/models/teacup-tornado-storm.glb)     | Scenery on the track | 1161 KB | 85,992, 28,940, 4,944       | [Code](../../../scripts/models/sources/teacup-tornado-storm.ts)   |

Its parts, which the game can move or show one at a time:

- `teacup-tornado-car`: `car`, `cab`, `nose`
- `teacup-tornado-station`: `static`
- `teacup-tornado-storm`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=teacup-tornado-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/teacup-tornado.json).

## More pictures

![Teacup Tornado in a park](../../../docs/screenshots/teacup-tornado.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
