<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Mechanic

Repairs and inspects Rides.

![Mechanic](../../../public/pictures/staff-mechanic.webp)

## In the game

|      |             |
| ---- | ----------- |
| Job  | Mechanic    |
| Wage | £90 a month |

## Models

| File                                                              | What it is                 | Size   | Triangles, from near to far | Made by                                                     |
| ----------------------------------------------------------------- | -------------------------- | ------ | --------------------------- | ----------------------------------------------------------- |
| [`costume-mechanic`](../../../public/models/costume-mechanic.glb) | The costume                | 471 KB | 43,058, 10,600, 2,272       | [Code](../../../scripts/models/sources/costume-mechanic.ts) |
| [`person`](../../../public/models/person.glb)                     | The body under the costume | 666 KB | 56,516, 17,410, 682         | [Code](../../../scripts/models/sources/person.ts)           |
| [`toolbox`](../../../public/models/toolbox.glb)                   | What a mechanic carries    | 39 KB  | 2,696, 436, 68              | [Code](../../../scripts/models/sources/toolbox.ts)          |

Its parts, which the game can move or show one at a time:

- `costume-mechanic`: `chest`, `hips`, `thigh`, `shin`, `upper-arm`, `forearm`, `foot`, `head`
- `person`: `hips`, `chest`, `head`, `upper-arm`, `long-sleeve`, `forearm`, `long-cuff`, `thigh`, `shin`, `bare-thigh`, `bare-shin`, `foot`, `hair-short`, `hair-long`, `hair-tail`, `hair-curly`, `cap`, `glasses`, `skirt`, `backpack`, `mat`, `hard-hat`, `tabard`
- `toolbox`: `item`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=costume-mechanic>.

[Staff](../README.md#staff) · [All models](../README.md)
