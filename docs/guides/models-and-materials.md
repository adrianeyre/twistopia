# Models, materials and lighting

Everything in the game shares one set of materials and one lighting setup, so that Rides made at different times look like they belong together.

## Building models

```sh
npm run models                  # builds every model
npm run models -- gallopers     # builds one
npm run check:models            # checks sizes, detail levels and moving parts
```

The command writes one compressed glTF file for each model to `public/models/`, which is what the game loads. It has two kinds of source:

- **Code**, in `scripts/models/sources/`. Each file builds its shapes from the kit in `scripts/models/kit/`. All models so far are made this way.
- **A glTF file**, in `assets/source/`. The command makes the simpler levels by removing triangles. Name each material after one in the list below, and each moving part after the name its ride engine uses.

Add every file to the [asset register](../../CONTRIBUTING.md#adding-an-asset).

## Rules

- Units are metres. The origin is the middle of the Ride at ground level, and the front faces +Z. Coaster cars face -Z.
- Each model has at least three detail levels, and each is simpler than the last.
- One Ride's models add up to no more than 5 MB. For a Coaster, that is its car and its station.
- Each moving part is a separate node with the name its engine uses.

`npm run check` fails if any of the last three is broken.

## Detail levels

The game picks a level from how much of the screen's height a model fills, so zooming in brings detail back. The limits are in `src/rendering/models/levels.ts`. A model must grow a little past a limit before it changes back, and one level fades into the next, so changes are hard to notice. The Ride that the Avatar is on is always drawn in full.

Copies of one model are drawn together, whatever they are: horses, Coaster cars, trees or Visitors.

## Materials

Models name a surface and give it a colour. `src/rendering/models/materials.ts` decides how it looks, so one change there reaches every Ride.

| Name     | For                                                           |
| -------- | ------------------------------------------------------------- |
| `gloss`  | Shiny fairground paint                                        |
| `matte`  | Flat paint, plaster and stone                                 |
| `wood`   | Bare or stained timber, with a grain                          |
| `metal`  | Steel and iron                                                |
| `gold`   | Polished brass and gold leaf                                  |
| `cloth`  | Canopies, flags and clothes                                   |
| `skin`   | Visitors and the Avatar                                       |
| `leaf`   | Leaves and grass                                              |
| `bulb`   | Light bulbs, brighter after dark                              |
| `glow`   | Neon, crystals, ghosts and screens, in their own colour       |
| `glass`  | Windows and cups                                              |
| `water`  | Water in a channel, which ripples and runs downhill           |
| `mirror` | Looking-glasses. Flat ones inside a building show reflections |

Mirrors that fill most of the view are true reflections, and the rest are close copies ([ADR 0010](../architectural-decision-record/0010-few-true-mirrors.md)). Only the inside of a building has either.

Grain and wear are worked out while drawing, so no texture files are needed.

## Costumes

Staff have the same body as Visitors, with a costume over it. Each costume is a model called `costume-` and the ID of the job or entertainer, and its parts are named after the joints that they hang from, such as `head` and `forearm`. A part called `prop` is held in the hand. The kit for them is `scripts/models/kit/costumes.ts`, and `src/rendering/people/look.ts` says what is worn under each one.

To add an entertainer, add it to `src/simulation/staff/acts.ts`, build its costume, list it in `look.ts`, and take its picture.

## Pictures in the menus

```sh
npm run pictures                    # takes every picture, in a few minutes
npm run pictures -- ride-gallopers  # takes only those whose names start like this
```

The build and staff menus show a picture of everything, because loading every model to open a menu would take far too long. The command opens a small studio in a browser, sets each item up there with the game's own models, materials and light, and writes the pictures to `public/pictures/`. A Blueprint that the Player has saved is photographed in the same studio while they play.

Take a picture again after changing the model that it shows. `src/rendering/studio/sets.ts` decides where the camera goes and what stands around each item. Add new pictures to the [asset register](../../CONTRIBUTING.md#adding-an-asset). A test fails if anything in a menu has no picture.

## Lighting

`src/rendering/Lighting.tsx` holds the only lights: one sun or moon with soft shadows, light from the sky, and reflections of that same sky. The model viewer uses it too. Do not add lights to a single Ride. Inside a building it is dark all day, and the `brightness` of the Ride's `interior` says how dark.

The sun goes round once in each in-game month. The time of day is worked out in `src/simulation/daylight.ts`.

After dark, light on the ground comes from the `light` setting of each Ride, Stall, Facility and lamp. `src/rendering/night.ts` paints every pool of light into one picture of the park from above, and every surface looks itself up there. Hundreds of lamps therefore cost no more to draw than one. For the glow of the lamp itself, use the `bulb` material.

Nothing may flash more than three times a second. Lights fade in and out with the sky, and never flicker.

## The model viewer

Run `npm run dev`, then open <http://localhost:3240/viewer.html>. It shows any model at each detail level, standing still or moving, by day or at night, and from the seat. A costume is shown on somebody who is wearing it.
