<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Captain Comet

Saves the day, and strikes a pose.

![Captain Comet](../../../public/pictures/staff-superhero.webp)

## In the game

|      |             |
| ---- | ----------- |
| Job  | Entertainer |
| Wage | £70 a month |

## Models

| File                                                                | What it is                      | Size   | Triangles, from near to far | Made by                                                      |
| ------------------------------------------------------------------- | ------------------------------- | ------ | --------------------------- | ------------------------------------------------------------ |
| [`costume-superhero`](../../../public/models/costume-superhero.glb) | The costume, and what they hold | 486 KB | 49,182, 10,692, 2,698       | [Code](../../../scripts/models/sources/costume-superhero.ts) |
| [`person`](../../../public/models/person.glb)                       | The body under the costume      | 666 KB | 56,516, 17,410, 682         | [Code](../../../scripts/models/sources/person.ts)            |

Its parts, which the game can move or show one at a time:

- `costume-superhero`: `chest`, `hips`, `thigh`, `shin`, `upper-arm`, `forearm`, `foot`, `head`, `prop`
- `person`: `hips`, `chest`, `head`, `upper-arm`, `long-sleeve`, `forearm`, `long-cuff`, `thigh`, `shin`, `bare-thigh`, `bare-shin`, `foot`, `hair-short`, `hair-long`, `hair-tail`, `hair-curly`, `cap`, `glasses`, `skirt`, `backpack`, `mat`, `hard-hat`, `tabard`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=costume-superhero>.

[Staff](../README.md#staff) · [All models](../README.md)
