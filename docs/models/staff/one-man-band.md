<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Oompah Otto

Plays every instrument at once.

![Oompah Otto](../../../public/pictures/staff-one-man-band.webp)

## In the game

|      |             |
| ---- | ----------- |
| Job  | Entertainer |
| Wage | £70 a month |

## Models

| File                                                                      | What it is                      | Size   | Triangles, from near to far | Made by                                                         |
| ------------------------------------------------------------------------- | ------------------------------- | ------ | --------------------------- | --------------------------------------------------------------- |
| [`costume-one-man-band`](../../../public/models/costume-one-man-band.glb) | The costume, and what they hold | 762 KB | 69,308, 15,900, 2,910       | [Code](../../../scripts/models/sources/costume-one-man-band.ts) |
| [`person`](../../../public/models/person.glb)                             | The body under the costume      | 666 KB | 56,516, 17,410, 682         | [Code](../../../scripts/models/sources/person.ts)               |

Its parts, which the game can move or show one at a time:

- `costume-one-man-band`: `chest`, `upper-arm`, `forearm`, `hips`, `thigh`, `shin`, `foot`, `head`, `prop`
- `person`: `hips`, `chest`, `head`, `upper-arm`, `long-sleeve`, `forearm`, `long-cuff`, `thigh`, `shin`, `bare-thigh`, `bare-shin`, `foot`, `hair-short`, `hair-long`, `hair-tail`, `hair-curly`, `cap`, `glasses`, `skirt`, `backpack`, `mat`, `hard-hat`, `tabard`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=costume-one-man-band>.

[Staff](../README.md#staff) · [All models](../README.md)
