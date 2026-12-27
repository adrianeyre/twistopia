<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Patches

Scares nobody, not even the crows.

![Patches](../../../public/pictures/staff-scarecrow.webp)

## In the game

|      |             |
| ---- | ----------- |
| Job  | Entertainer |
| Wage | £70 a month |

## Models

| File                                                                | What it is                      | Size   | Triangles, from near to far | Made by                                                      |
| ------------------------------------------------------------------- | ------------------------------- | ------ | --------------------------- | ------------------------------------------------------------ |
| [`costume-scarecrow`](../../../public/models/costume-scarecrow.glb) | The costume, and what they hold | 926 KB | 91,372, 16,624, 2,282       | [Code](../../../scripts/models/sources/costume-scarecrow.ts) |
| [`person`](../../../public/models/person.glb)                       | The body under the costume      | 666 KB | 56,516, 17,410, 682         | [Code](../../../scripts/models/sources/person.ts)            |

Its parts, which the game can move or show one at a time:

- `costume-scarecrow`: `chest`, `upper-arm`, `forearm`, `hips`, `thigh`, `shin`, `foot`, `head`, `prop`
- `person`: `hips`, `chest`, `head`, `upper-arm`, `long-sleeve`, `forearm`, `long-cuff`, `thigh`, `shin`, `bare-thigh`, `bare-shin`, `foot`, `hair-short`, `hair-long`, `hair-tail`, `hair-curly`, `cap`, `glasses`, `skirt`, `backpack`, `mat`, `hard-hat`, `tabard`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=costume-scarecrow>.

[Staff](../README.md#staff) · [All models](../README.md)
