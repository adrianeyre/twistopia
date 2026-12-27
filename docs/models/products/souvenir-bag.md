<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Souvenir bag

Sold at the Souvenir Chalet.

![Souvenir bag](../../../docs/screenshots/models/souvenir-bag.jpg)

## In the game

|                     |                                                |
| ------------------- | ---------------------------------------------- |
| Kind                | keepsake                                       |
| Comes from          | [Souvenir Chalet](../stalls/souvenir-stall.md) |
| First price         | £14                                            |
| Each costs the park | £4.50                                          |

## Model

| File                                                      | What it is        | Size  | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | ----------------- | ----- | --------------------------- | ------------------------------------------------------- |
| [`souvenir-bag`](../../../public/models/souvenir-bag.glb) | What people carry | 23 KB | 1,192, 432, 36              | [Code](../../../scripts/models/sources/souvenir-bag.ts) |

Its parts, which the game can move or show one at a time:

- `souvenir-bag`: `item`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=souvenir-bag>.

The numbers come from [its definition](../../../src/simulation/content/stalls/souvenir-stall.json).

[Things to buy and win](../README.md#things-to-buy-and-win) · [All models](../README.md)
