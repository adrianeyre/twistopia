<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Wizard Wimble

Casts spells that nearly work.

![Wizard Wimble](../../../public/pictures/staff-wizard.webp)

## In the game

|      |             |
| ---- | ----------- |
| Job  | Entertainer |
| Wage | £70 a month |

## Models

| File                                                          | What it is                      | Size   | Triangles, from near to far | Made by                                                   |
| ------------------------------------------------------------- | ------------------------------- | ------ | --------------------------- | --------------------------------------------------------- |
| [`costume-wizard`](../../../public/models/costume-wizard.glb) | The costume, and what they hold | 482 KB | 45,788, 9,868, 2,228        | [Code](../../../scripts/models/sources/costume-wizard.ts) |
| [`person`](../../../public/models/person.glb)                 | The body under the costume      | 666 KB | 56,516, 17,410, 682         | [Code](../../../scripts/models/sources/person.ts)         |

Its parts, which the game can move or show one at a time:

- `costume-wizard`: `chest`, `hips`, `thigh`, `shin`, `foot`, `upper-arm`, `forearm`, `head`, `prop`
- `person`: `hips`, `chest`, `head`, `upper-arm`, `long-sleeve`, `forearm`, `long-cuff`, `thigh`, `shin`, `bare-thigh`, `bare-shin`, `foot`, `hair-short`, `hair-long`, `hair-tail`, `hair-curly`, `cap`, `glasses`, `skirt`, `backpack`, `mat`, `hard-hat`, `tabard`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=costume-wizard>.

[Staff](../README.md#staff) · [All models](../README.md)
