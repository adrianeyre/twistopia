<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Sky Manta

Lie back, tip over and soar above a coral reef under the wings of a huge manta ray.

![Sky Manta](../../../public/pictures/blueprint-sky-manta.webp)

## In the game

|                    |                      |
| ------------------ | -------------------- |
| Kind               | Flying Coaster       |
| Room for           | 12 riders in a train |
| Pieces of track    | 41                   |
| Excitement         | 9.5 out of 10        |
| Intensity          | 9.2 out of 10        |
| Nausea             | 7.7 out of 10        |
| Costs to build     | £48,364              |
| First ticket price | £17.50               |
| Research           | £2,600, after flying |

## Models

| File                                                                | What it is           | Size    | Triangles, from near to far | Made by                                                      |
| ------------------------------------------------------------------- | -------------------- | ------- | --------------------------- | ------------------------------------------------------------ |
| [`sky-manta-car`](../../../public/models/sky-manta-car.glb)         | One car of the train | 356 KB  | 31,616, 8,716, 1,358        | [Code](../../../scripts/models/sources/sky-manta-car.ts)     |
| [`sky-manta-station`](../../../public/models/sky-manta-station.glb) | The station          | 1747 KB | 123,840, 50,296, 6,940      | [Code](../../../scripts/models/sources/sky-manta-station.ts) |
| [`sky-manta-reef`](../../../public/models/sky-manta-reef.glb)       | Scenery on the track | 1903 KB | 135,844, 44,514, 8,266      | [Code](../../../scripts/models/sources/sky-manta-reef.ts)    |

Its parts, which the game can move or show one at a time:

- `sky-manta-car`: `car`, `nose`, `tail`
- `sky-manta-station`: `static`
- `sky-manta-reef`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=sky-manta-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/sky-manta.json).

## More pictures

![Sky Manta in a park](../../../docs/screenshots/sky-manta.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
