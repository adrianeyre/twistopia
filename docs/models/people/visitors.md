<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Visitors

Everybody who comes to the park. Height, build, skin, hair and clothes follow from the number of each Visitor, so the same one always looks the same.

![Visitors](../../../docs/screenshots/models/visitors.jpg)

## Model

| File                                          | What it is                         | Size   | Triangles, from near to far | Made by                                           |
| --------------------------------------------- | ---------------------------------- | ------ | --------------------------- | ------------------------------------------------- |
| [`person`](../../../public/models/person.glb) | The body, clothes, hair and extras | 666 KB | 56,516, 17,410, 682         | [Code](../../../scripts/models/sources/person.ts) |

Its parts, which the game can move or show one at a time:

- `person`: `hips`, `chest`, `head`, `upper-arm`, `long-sleeve`, `forearm`, `long-cuff`, `thigh`, `shin`, `bare-thigh`, `bare-shin`, `foot`, `hair-short`, `hair-long`, `hair-tail`, `hair-curly`, `cap`, `glasses`, `skirt`, `backpack`, `mat`, `hard-hat`, `tabard`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=person>.

[Avatar and Visitors](../README.md#avatar-and-visitors) · [All models](../README.md)
