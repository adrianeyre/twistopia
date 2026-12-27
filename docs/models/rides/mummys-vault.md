<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Mummy's Vault

Sail a golden barge down into the pyramid, where the sarcophagi creak open as you pass.

![Mummy's Vault](../../../public/pictures/ride-mummys-vault.webp)

## In the game

|                    |                                  |
| ------------------ | -------------------------------- |
| Kind               | Ride with the `dark-ride` engine |
| Size               | 9 by 7 tiles, 16 m high          |
| Room for           | 44 riders                        |
| One ride takes     | 95 seconds                       |
| Excitement         | 6.6 out of 10                    |
| Intensity          | 4 out of 10                      |
| Nausea             | 2 out of 10                      |
| Costs to build     | £14,800                          |
| First ticket price | £9.50                            |
| Research           | £1,650, after Dino Valley        |
| Light after dark   | Reaches 15 m                     |

## Model

| File                                                      | What it is     | Size    | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------- |
| [`mummys-vault`](../../../public/models/mummys-vault.glb) | The whole Ride | 3016 KB | 209,704, 62,460, 17,043     | [Code](../../../scripts/models/sources/mummys-vault.ts) |

Its parts, which the game can move or show one at a time:

- `mummys-vault`: `static`, `inside`, `car`, `door-left`, `door-right`, `inside-jackal`, `inside-staff`, `inside-scarab`, `inside-king-scarab`, `inside-wing`, `inside-wing-left`, `inside-cobra`, `inside-piper`, `inside-case`, `inside-mummy`, `inside-dancer`, `inside-pharaoh`, `inside-sceptre`, `inside-fan`, `inside-cat`, `inside-cat-tail`, `inside-boulder`, `inside-runner`, `inside-drummer`, `inside-beat`, `inside-sun`, `inside-bird`, `inside-feather`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=mummys-vault>.

The numbers come from [its definition](../../../src/simulation/content/rides/mummys-vault.json).

## More pictures

![Mummy's Vault in a park](../../../docs/screenshots/mummys-vault.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
