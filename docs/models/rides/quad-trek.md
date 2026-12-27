<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Quad Trek

Ride your own quad bike over dusty humps, past cacti and under a huge arch of red rock.

![Quad Trek](../../../public/pictures/ride-quad-trek.webp)

## In the game

|                    |                                |
| ------------------ | ------------------------------ |
| Kind               | Ride with the `driving` engine |
| Size               | 12 by 10 tiles, 9 m high       |
| Room for           | 8 riders                       |
| One ride takes     | 96 seconds                     |
| Excitement         | 6.4 out of 10                  |
| Intensity          | 5.2 out of 10                  |
| Nausea             | 2.4 out of 10                  |
| Costs to build     | £9,400                         |
| First ticket price | £9.20                          |
| Research           | £1,100, after Moon Buggies     |
| Light after dark   | Reaches 16 m                   |

## Model

| File                                                | What it is     | Size    | Triangles, from near to far | Made by                                              |
| --------------------------------------------------- | -------------- | ------- | --------------------------- | ---------------------------------------------------- |
| [`quad-trek`](../../../public/models/quad-trek.glb) | The whole Ride | 1697 KB | 113,316, 40,168, 7,760      | [Code](../../../scripts/models/sources/quad-trek.ts) |

Its parts, which the game can move or show one at a time:

- `quad-trek`: `static`, `pump-wheel`, `eagle`, `handlebars`, `tyre`, `car-0`, `car-1`, `car-2`, `car-3`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=quad-trek>.

The numbers come from [its definition](../../../src/simulation/content/rides/quad-trek.json).

## More pictures

![Quad Trek in a park](../../../docs/screenshots/quad-trek.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
