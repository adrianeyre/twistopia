<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Cleaner

Clears litter and empties bins.

![Cleaner](../../../public/pictures/staff-cleaner.webp)

## In the game

|      |             |
| ---- | ----------- |
| Job  | Cleaner     |
| Wage | £60 a month |

## Models

| File                                                            | What it is                 | Size   | Triangles, from near to far | Made by                                                    |
| --------------------------------------------------------------- | -------------------------- | ------ | --------------------------- | ---------------------------------------------------------- |
| [`costume-cleaner`](../../../public/models/costume-cleaner.glb) | The costume                | 356 KB | 32,266, 7,340, 1,562        | [Code](../../../scripts/models/sources/costume-cleaner.ts) |
| [`person`](../../../public/models/person.glb)                   | The body under the costume | 666 KB | 56,516, 17,410, 682         | [Code](../../../scripts/models/sources/person.ts)          |
| [`broom`](../../../public/models/broom.glb)                     | What a cleaner carries     | 35 KB  | 1,292, 340, 40              | [Code](../../../scripts/models/sources/broom.ts)           |

Its parts, which the game can move or show one at a time:

- `costume-cleaner`: `hips`, `thigh`, `shin`, `upper-arm`, `forearm`, `foot`, `chest`, `head`
- `person`: `hips`, `chest`, `head`, `upper-arm`, `long-sleeve`, `forearm`, `long-cuff`, `thigh`, `shin`, `bare-thigh`, `bare-shin`, `foot`, `hair-short`, `hair-long`, `hair-tail`, `hair-curly`, `cap`, `glasses`, `skirt`, `backpack`, `mat`, `hard-hat`, `tabard`
- `broom`: `item`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=costume-cleaner>.

[Staff](../README.md#staff) · [All models](../README.md)
