<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Frosty Flake

Keeps cool in the longest of queues.

![Frosty Flake](../../../public/pictures/staff-snowman.webp)

## In the game

|      |             |
| ---- | ----------- |
| Job  | Entertainer |
| Wage | £70 a month |

## Models

| File                                                            | What it is                      | Size   | Triangles, from near to far | Made by                                                    |
| --------------------------------------------------------------- | ------------------------------- | ------ | --------------------------- | ---------------------------------------------------------- |
| [`costume-snowman`](../../../public/models/costume-snowman.glb) | The costume, and what they hold | 618 KB | 62,068, 14,536, 3,284       | [Code](../../../scripts/models/sources/costume-snowman.ts) |
| [`person`](../../../public/models/person.glb)                   | The body under the costume      | 666 KB | 56,516, 17,410, 682         | [Code](../../../scripts/models/sources/person.ts)          |

Its parts, which the game can move or show one at a time:

- `costume-snowman`: `chest`, `hips`, `thigh`, `shin`, `foot`, `upper-arm`, `forearm`, `head`, `prop`
- `person`: `hips`, `chest`, `head`, `upper-arm`, `long-sleeve`, `forearm`, `long-cuff`, `thigh`, `shin`, `bare-thigh`, `bare-shin`, `foot`, `hair-short`, `hair-long`, `hair-tail`, `hair-curly`, `cap`, `glasses`, `skirt`, `backpack`, `mat`, `hard-hat`, `tabard`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=costume-snowman>.

[Staff](../README.md#staff) · [All models](../README.md)
