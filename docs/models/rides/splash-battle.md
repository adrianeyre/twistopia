<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Splash Battle

Man the water cannons, and soak the crabs who guard a giant sandcastle. They squirt back!

![Splash Battle](../../../public/pictures/ride-splash-battle.webp)

## In the game

|                    |                                  |
| ------------------ | -------------------------------- |
| Kind               | Ride with the `water` engine     |
| Size               | 10 by 9 tiles, 10.5 m high       |
| Room for           | 36 riders                        |
| One ride takes     | 65 seconds                       |
| Excitement         | 5.6 out of 10                    |
| Intensity          | 2.6 out of 10                    |
| Nausea             | 1.2 out of 10                    |
| Costs to build     | £11,800                          |
| First ticket price | £7                               |
| Research           | £1,150, after Jungle Cruise Raft |
| Light after dark   | Reaches 17 m                     |

## Model

| File                                                        | What it is     | Size    | Triangles, from near to far | Made by                                                  |
| ----------------------------------------------------------- | -------------- | ------- | --------------------------- | -------------------------------------------------------- |
| [`splash-battle`](../../../public/models/splash-battle.glb) | The whole Ride | 2282 KB | 161,174, 57,146, 11,546     | [Code](../../../scripts/models/sources/splash-battle.ts) |

Its parts, which the game can move or show one at a time:

- `splash-battle`: `static`, `crab`, `squirt`, `ball`, `foam-0`, `foam-1`, `boat-0`, `boat-1`, `boat-2`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=splash-battle>.

The numbers come from [its definition](../../../src/simulation/content/rides/splash-battle.json).

## More pictures

![Splash Battle in a park](../../../docs/screenshots/splash-battle.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
