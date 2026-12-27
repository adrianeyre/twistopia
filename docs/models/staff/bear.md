<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Barnaby Bear

Gives out hugs and balloons.

![Barnaby Bear](../../../public/pictures/staff-bear.webp)

## In the game

|      |             |
| ---- | ----------- |
| Job  | Entertainer |
| Wage | £70 a month |

## Models

| File                                                        | What it is                   | Size   | Triangles, from near to far | Made by                                                  |
| ----------------------------------------------------------- | ---------------------------- | ------ | --------------------------- | -------------------------------------------------------- |
| [`costume-bear`](../../../public/models/costume-bear.glb)   | The costume                  | 420 KB | 43,520, 11,672, 2,288       | [Code](../../../scripts/models/sources/costume-bear.ts)  |
| [`person`](../../../public/models/person.glb)               | The body under the costume   | 666 KB | 56,516, 17,410, 682         | [Code](../../../scripts/models/sources/person.ts)        |
| [`balloon-bunch`](../../../public/models/balloon-bunch.glb) | What the entertainer carries | 60 KB  | 4,404, 1,350, 400           | [Code](../../../scripts/models/sources/balloon-bunch.ts) |

Its parts, which the game can move or show one at a time:

- `costume-bear`: `chest`, `hips`, `thigh`, `shin`, `upper-arm`, `forearm`, `foot`, `head`
- `person`: `hips`, `chest`, `head`, `upper-arm`, `long-sleeve`, `forearm`, `long-cuff`, `thigh`, `shin`, `bare-thigh`, `bare-shin`, `foot`, `hair-short`, `hair-long`, `hair-tail`, `hair-curly`, `cap`, `glasses`, `skirt`, `backpack`, `mat`, `hard-hat`, `tabard`
- `balloon-bunch`: `item`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=costume-bear>.

[Staff](../README.md#staff) · [All models](../README.md)
