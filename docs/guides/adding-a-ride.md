# Adding a Ride

Most Rides need a JSON file and a model, but no new code ([ADR 0005](../architectural-decision-record/0005-data-driven-ride-engines.md)). A Ride that moves in a new way needs a new ride engine first.

## A Ride on an existing engine

| Engine         | Moves                                                                               | Example        |
| -------------- | ----------------------------------------------------------------------------------- | -------------- |
| `carousel`     | Rows of mounts or benches going round, rising and falling, alone or in a swell      | Gallopers      |
| `big-wheel`    | Level cabins on an upright wheel, or a pair, which stops for each or never stops    | Grand Wheel    |
| `swing`        | Chairs on chains, which fly out as their ring speeds up. It can also lean and climb | Wave Swinger   |
| `pendulum`     | A swinging arm with rows of seats, a spinning disc or a cradle                      | Pirate Galleon |
| `drop-tower`   | A carriage that follows a list of rises, pauses, drops and bounces                  | Plunge Tower   |
| `spinner`      | Parts that turn on top of other turning parts, over hills or on rising arms         | Waltzer        |
| `arm-lifter`   | Cars on arms that rise and fall. The Avatar works the lever of its own car          | Biplanes       |
| `thrill`       | A chain of joints from the ground to the seats, each moving to its own times        | Top Scan       |
| `water`        | Boats that float round a channel or a wavy pool, climb lifts, drop and splash       | Log Flume      |
| `dark-ride`    | Cars on a track through a dark building, past scenes that start as each one arrives | Ghost Manor    |
| `transport`    | Trains, chairs, cars, boats or airships on a route that the Player can draw         | Park Railway   |
| `driving`      | Cars that the Avatar and Visitors steer, in a walled arena or round a course        | Dodgems        |
| `route`        | Riders on foot, sliding or bouncing on a set route, one by one or in races          | Helter Skelter |
| `walk-through` | Rooms to walk round. Visitors follow a route and the Avatar goes where it likes     | Mirror Maze    |
| `show`         | An audience that sits down, watches and leaves together, on still or moving seats   | 4D Cinema      |

1. **Copy a definition** in `src/simulation/content/rides/` that uses the same engine. Name the file after the new Ride's ID, such as `sea-horses.json`. Never reuse or change the ID of a released Ride, because saved parks refer to it.
2. **Fill it in.** `src/simulation/content/schema.ts` describes every setting. The main ones are:

   | Setting                             | Meaning                                                                                                          |
   | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
   | `size`                              | Tiles covered. A tile is 3 m wide                                                                                |
   | `entrance`, `exit`                  | Tiles just outside the Ride, counted from its corner                                                             |
   | `capacity`, `duration`              | The most riders at once, and seconds from setting off to stopping                                                |
   | `cost`, `runningCost`, `price`      | In pennies. The running cost is for each day                                                                     |
   | `excitement`, `intensity`, `nausea` | From 0 to 10                                                                                                     |
   | `research`                          | `"start"` to have it from the first day of a Career, or its `cost` in pennies and the IDs that must come `after` |
   | `light`                             | The colour and reach of the light on the ground round it at night, if it has any                                 |
   | `inRain`                            | How many people still want to ride in the rain, from 0 to 1. Left out, it uses the usual share                   |
   | `interior`                          | A dark box inside the Ride. Leave it out for a Ride in the open air                                              |
   | `follow`                            | Metres from the Avatar to the third-person camera. Lower it if a roof gets in the way                            |
   | `colour`                            | The plain block shown while the model loads, or if it cannot                                                     |
   | `motion`                            | Settings for the engine                                                                                          |

3. **Make the model** by following the [models guide](models-and-materials.md). Its moving parts must have the names that the engine uses. The part called `static` holds everything that stays still. If the Ride has an `interior`, the part called `inside` holds everything still in there. It is drawn only while the camera is inside, along with any part whose name starts with `inside`.
4. **Take its picture** for the build menu with `pnpm run pictures ride-sea-horses`, and add the picture to the [asset register](../../CONTRIBUTING.md#adding-an-asset).
5. **Check it.**

   ```sh
   pnpm run check       # finds mistakes in the definition or model, and rides it without a browser
   pnpm run test:rides  # places and rides it in a real browser
   ```

   Both find the new Ride by themselves.

6. **Look at it** with `pnpm run dev`, at <http://localhost:3240/viewer.html?model=sea-horses>. Then place it in a park and ride it. The owner signs off every Ride against the checklist in section 8.2 of the [PRD](../product-requirements-document/twistopia-prd.md).

The Ride appears in the build menu and the research tree by itself. A test fails if nothing in the tree ever unlocks it.

## A new ride engine

An engine says where every seat and moving part is at any moment. It must depend only on the definition, the time and what the Worker says about this run, so that the Worker and the page always agree ([ADR 0009](../architectural-decision-record/0009-steered-rides-send-their-state.md)).

1. Add a schema for its motion settings to `src/simulation/content/schema.ts`, and add it to `rideSchema`.
2. Write the engine in `src/simulation/rides/`, using the `RideEngine` interface in `engine.ts`. `carousel.ts` is the shortest example.
   - `seatPose` and `parts` must begin and end in the same position, or the Ride will jump between cycles.
   - `problems` returns mistakes that the schema cannot find, such as a moving part that would hit the ground.
   - `flow` says how people get on: `together`, `one-by-one` or `by-car`. With `by-car`, a car leaves every `interval` seconds, and each rider's time starts when theirs does.
   - `lever`, `drive` and `inside` are for Rides that the Avatar controls or walks round.
   - Build on `frame.ts`, which works out where a seat or part is when it turns on something that is also turning. `circuit.ts` does the same for closed tracks.
3. Add it to `ENGINES` in `engines.ts`.
4. Test it in a file of its own beside it. The tests that every engine shares, in `engines.test.ts`, find new Rides by themselves.

If a Ride almost fits an engine, extend the engine for all its Rides. Do not add a special case for one.

## A Stall, a Facility or scenery

These are JSON files too, in `stalls/`, `facilities/` and `scenery/` beside the Rides, with the same schema file. None of them needs new code. Each needs a [picture](models-and-materials.md#pictures-in-the-menus) too.

- A Facility lists the `places` where people stand, sit or go inside, each with a `turn` in degrees if they should look the other way. Who goes there, and what it does for them, depends on what it `serves`. A new kind of service is the one thing here that needs code: a value in the schema, and an entry in `src/simulation/services.ts`.
- Scenery has a `placing`: `ground` for its own tiles, `edge` for fences along the side of a tile, or `queue` for decorations over a queue line. Model an `edge` or `queue` item so that its front faces +Z.
- Scenery with `anywhere` set to true is in the first part of the menu as well as with its themes.
- Anything with a `light` lights the ground round it at night.
- A Stall's product has a `kind`: `food` and `drink` meet needs, a `keepsake` is carried all day, and a `game` gives it as a prize to those who win. Something to wear with `keepsDry` set to true keeps the rain off.

## A theme for zones

A theme is a JSON file in `themes/`. It has a colour for the edges of its zones, the paving, kerbs and railings of its paths, and the IDs of its fence, its lamp and at least eight other pieces of scenery. Themes can share scenery, but each has at least two pieces of its own, and no two have both the same fence and the same lamp. The build menu lists those pieces under the theme's name. `check:definitions` fails if any of them is missing.

## A Coaster

A supplied Coaster is a Blueprint in `src/simulation/content/blueprints/`: a list of track pieces, with a style, a theme, a price, research and ratings. The ratings are worked out by its test run and written down here for reference, and a test fails if the two ever differ. `node scripts/measure-coasters.ts` prints them for a design that is still being drawn, along with any problems on the track.

- **Its style** comes from `src/simulation/coaster/styles.ts`: `wooden`, `steel`, `launched`, `mine`, `junior`, `inverted`, `water`, `flying`, `spinning` or `indoor`. It decides the shape of the rails and supports, how people sit, what the train weighs, how many it carries and what it costs to run.
- **Its theme** is how this one Coaster looks: the models of its train car and station, the colours of its track and lights, and any scenes.
- **A scene** is a tunnel, or a model that the train passes beside or through. Give it a name in `scenes`, then put that name in the `scene` setting of a track piece. It moves with the piece if the Coaster is turned.

The track, supports and tunnels are generated from the pieces, so only the car, the station and scenery need models. Its models follow the [models guide](models-and-materials.md), and add up to at most 5 MB.

Its safety limits are in `src/simulation/coaster/limits.ts`, and the settings for ratings are in `ratings.ts` beside it. Inversions are shaped in `inversions.ts`. The tests fail if a supplied Blueprint cannot pass its own test run, does not fit the park, or looks the same as another.
