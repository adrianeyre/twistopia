<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Skull Rock

A huge skull of weathered stone. Its eyes glow at night.

![Skull Rock](../../../public/pictures/scenery-skull-rock.webp)

## In the game

|                  |                          |
| ---------------- | ------------------------ |
| Goes             | On the ground            |
| Size             | 2 by 2 tiles, 5.8 m high |
| Costs to build   | £320                     |
| Light after dark | Reaches 8 m              |

## Model

| File                                                  | What it is     | Size   | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ------ | --------------------------- | ----------------------------------------------------- |
| [`skull-rock`](../../../public/models/skull-rock.glb) | The whole item | 569 KB | 44,570, 14,984, 2,370       | [Code](../../../scripts/models/sources/skull-rock.ts) |

Its parts, which the game can move or show one at a time:

- `skull-rock`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=skull-rock>.

The numbers come from [its definition](../../../src/simulation/content/scenery/skull-rock.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
