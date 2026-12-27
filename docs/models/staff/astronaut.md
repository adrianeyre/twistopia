<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Astro Nova

Walks on the Moon without leaving the park.

![Astro Nova](../../../public/pictures/staff-astronaut.webp)

## In the game

|      |             |
| ---- | ----------- |
| Job  | Entertainer |
| Wage | £70 a month |

## Models

| File                                                                | What it is                      | Size   | Triangles, from near to far | Made by                                                      |
| ------------------------------------------------------------------- | ------------------------------- | ------ | --------------------------- | ------------------------------------------------------------ |
| [`costume-astronaut`](../../../public/models/costume-astronaut.glb) | The costume, and what they hold | 666 KB | 64,702, 15,368, 3,066       | [Code](../../../scripts/models/sources/costume-astronaut.ts) |
| [`person`](../../../public/models/person.glb)                       | The body under the costume      | 666 KB | 56,516, 17,410, 682         | [Code](../../../scripts/models/sources/person.ts)            |

Its parts, which the game can move or show one at a time:

- `costume-astronaut`: `chest`, `hips`, `upper-arm`, `forearm`, `thigh`, `shin`, `foot`, `head`, `prop`
- `person`: `hips`, `chest`, `head`, `upper-arm`, `long-sleeve`, `forearm`, `long-cuff`, `thigh`, `shin`, `bare-thigh`, `bare-shin`, `foot`, `hair-short`, `hair-long`, `hair-tail`, `hair-curly`, `cap`, `glasses`, `skirt`, `backpack`, `mat`, `hard-hat`, `tabard`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=costume-astronaut>.

[Staff](../README.md#staff) · [All models](../README.md)
