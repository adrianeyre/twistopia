<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Dusty Rhodes

Spins a lasso and tips a hat.

![Dusty Rhodes](../../../public/pictures/staff-cowboy.webp)

## In the game

|      |             |
| ---- | ----------- |
| Job  | Entertainer |
| Wage | £70 a month |

## Models

| File                                                          | What it is                      | Size   | Triangles, from near to far | Made by                                                   |
| ------------------------------------------------------------- | ------------------------------- | ------ | --------------------------- | --------------------------------------------------------- |
| [`costume-cowboy`](../../../public/models/costume-cowboy.glb) | The costume, and what they hold | 777 KB | 80,492, 14,226, 2,664       | [Code](../../../scripts/models/sources/costume-cowboy.ts) |
| [`person`](../../../public/models/person.glb)                 | The body under the costume      | 666 KB | 56,516, 17,410, 682         | [Code](../../../scripts/models/sources/person.ts)         |

Its parts, which the game can move or show one at a time:

- `costume-cowboy`: `chest`, `upper-arm`, `forearm`, `hips`, `thigh`, `shin`, `foot`, `head`, `prop`
- `person`: `hips`, `chest`, `head`, `upper-arm`, `long-sleeve`, `forearm`, `long-cuff`, `thigh`, `shin`, `bare-thigh`, `bare-shin`, `foot`, `hair-short`, `hair-long`, `hair-tail`, `hair-curly`, `cap`, `glasses`, `skirt`, `backpack`, `mat`, `hard-hat`, `tabard`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=costume-cowboy>.

[Staff](../README.md#staff) · [All models](../README.md)
