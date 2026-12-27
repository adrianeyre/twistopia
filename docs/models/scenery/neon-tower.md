<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Neon Tower

Lit signs climb a dark tower: a bowl of noodles, a cat and an arrow to who knows where.

![Neon Tower](../../../public/pictures/scenery-neon-tower.webp)

## In the game

|                  |                           |
| ---------------- | ------------------------- |
| Goes             | On the ground             |
| Size             | 2 by 2 tiles, 10.6 m high |
| Costs to build   | £380                      |
| Light after dark | Reaches 9 m               |

## Model

| File                                                  | What it is     | Size   | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ------ | --------------------------- | ----------------------------------------------------- |
| [`neon-tower`](../../../public/models/neon-tower.glb) | The whole item | 289 KB | 13,364, 7,046, 528          | [Code](../../../scripts/models/sources/neon-tower.ts) |

Its parts, which the game can move or show one at a time:

- `neon-tower`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=neon-tower>.

The numbers come from [its definition](../../../src/simulation/content/scenery/neon-tower.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
