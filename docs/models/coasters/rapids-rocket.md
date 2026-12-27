<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Rapids Rocket

Three, two, one, splash! A rocket boat blasts off twice, and takes a short cut under the launch pad.

![Rapids Rocket](../../../public/pictures/blueprint-rapids-rocket.webp)

## In the game

|                    |                                          |
| ------------------ | ---------------------------------------- |
| Kind               | Water Coaster                            |
| Room for           | 12 riders in a train                     |
| Pieces of track    | 40                                       |
| Excitement         | 6.7 out of 10                            |
| Intensity          | 5.4 out of 10                            |
| Nausea             | 3.2 out of 10                            |
| Costs to build     | £23,083                                  |
| First ticket price | £14                                      |
| Research           | £2,200, after Kraken Splash and launched |

## Models

| File                                                                        | What it is           | Size   | Triangles, from near to far | Made by                                                          |
| --------------------------------------------------------------------------- | -------------------- | ------ | --------------------------- | ---------------------------------------------------------------- |
| [`rapids-rocket-car`](../../../public/models/rapids-rocket-car.glb)         | One car of the train | 414 KB | 38,116, 10,420, 1,294       | [Code](../../../scripts/models/sources/rapids-rocket-car.ts)     |
| [`rapids-rocket-station`](../../../public/models/rapids-rocket-station.glb) | The station          | 802 KB | 58,152, 22,598, 4,324       | [Code](../../../scripts/models/sources/rapids-rocket-station.ts) |
| [`rapids-rocket-pad`](../../../public/models/rapids-rocket-pad.glb)         | Scenery on the track | 487 KB | 38,084, 14,452, 5,032       | [Code](../../../scripts/models/sources/rapids-rocket-pad.ts)     |

Its parts, which the game can move or show one at a time:

- `rapids-rocket-car`: `car`, `nose`, `tail`
- `rapids-rocket-station`: `static`
- `rapids-rocket-pad`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=rapids-rocket-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/rapids-rocket.json).

## More pictures

![Rapids Rocket in a park](../../../docs/screenshots/rapids-rocket.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
