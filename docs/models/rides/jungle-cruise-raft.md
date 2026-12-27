<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Jungle Cruise Raft

Drift past hippos, crocodiles and a lost temple on a raft with a thatched roof.

![Jungle Cruise Raft](../../../public/pictures/ride-jungle-cruise-raft.webp)

## In the game

|                    |                              |
| ------------------ | ---------------------------- |
| Kind               | Ride with the `water` engine |
| Size               | 10 by 9 tiles, 9.5 m high    |
| Room for           | 32 riders                    |
| One ride takes     | 69 seconds                   |
| Excitement         | 4.4 out of 10                |
| Intensity          | 1.6 out of 10                |
| Nausea             | 1 out of 10                  |
| Costs to build     | £9,800                       |
| First ticket price | £6                           |
| Research           | £900, after Helter Skelter   |
| Light after dark   | Reaches 16 m                 |

## Model

| File                                                                  | What it is     | Size    | Triangles, from near to far | Made by                                                       |
| --------------------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------------- |
| [`jungle-cruise-raft`](../../../public/models/jungle-cruise-raft.glb) | The whole Ride | 2506 KB | 191,456, 50,518, 12,980     | [Code](../../../scripts/models/sources/jungle-cruise-raft.ts) |

Its parts, which the game can move or show one at a time:

- `jungle-cruise-raft`: `static`, `boat-0`, `boat-1`, `foam-0`, `foam-1`, `hippo`, `croc-jaw`, `elephant-head`, `monkey`, `parrot`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=jungle-cruise-raft>.

The numbers come from [its definition](../../../src/simulation/content/rides/jungle-cruise-raft.json).

## More pictures

![Jungle Cruise Raft in a park](../../../docs/screenshots/jungle-cruise-raft.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
