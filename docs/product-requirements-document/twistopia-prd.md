# Twistopia: Product Requirements Document

| | |
|---|---|
| **Version** | 0.9 (draft) |
| **Date** | 27 December 2026 |
| **Owner** | Adi |
| **Related documents** | [Glossary](../../GLOSSARY.md), [architectural decision records](../architectural-decision-record/) |

Terms such as Player, Avatar, Visitor, Ride and Blueprint have the exact meanings given in the glossary.

## Contents

1. [Vision](#1-vision)
2. [Goals and scope](#2-goals-and-scope)
3. [Players](#3-players)
4. [Core loop](#4-core-loop)
5. [Game modes](#5-game-modes)
6. [Functional requirements](#6-functional-requirements)
7. [Ride catalogue](#7-ride-catalogue)
8. [Visual quality and assets](#8-visual-quality-and-assets)
9. [Technical approach](#9-technical-approach)
10. [Non-functional requirements](#10-non-functional-requirements)
11. [Milestones](#11-milestones)
12. [Success measures](#12-success-measures)
13. [Risks](#13-risks)
14. [Decisions and open items](#14-decisions-and-open-items)

## 1. Vision

Twistopia is a browser-based 3D theme park game. Players design and run a park from above, then drop into it as an Avatar, walk around and ride what they built.

It is an original game inspired by the theme park management genre. It uses its own name, art, characters, sounds and ride designs.

## 2. Goals and scope

### Goals

- Building a park is quick and satisfying.
- Every Ride can be experienced from the inside in explore mode.
- Models look professional and high quality, especially up close.
- Version 1.0 ships with 60 Rides: 15 Coasters and 45 others.
- The full catalogue grows to 200 Rides (50 Coasters and 150 others) in batches after 1.0.
- The game runs entirely in the browser, with no backend.

### Out of scope for version 1.0

- Touch controls and mobile devices (P2)
- Multiplayer
- VR
- Monetisation

Accounts, cloud saves and an online park gallery are ruled out permanently, not only for 1.0. See [ADR 0001](../architectural-decision-record/0001-no-backend.md).

## 3. Players

- **Builders** enjoy layout, coaster design and optimisation.
- **Explorers** enjoy walking around and riding.
- **Families and casual players** want sandbox play with simple controls.

## 4. Core loop

1. Build Rides, paths and Stalls.
2. Open the gates and watch Visitors arrive.
3. Earn money.
4. Expand the park. In Career, research also unlocks more to build.
5. Explore the park and ride what was built.

## 5. Game modes

| ID | Mode | Description | Can the park fail? | Priority |
|---|---|---|---|---|
| G1 | Sandbox | Everything unlocked. Money is tracked, with an "unlimited money" option | No | P0 |
| G2 | Career | Start small and unlock Rides and Stalls through research | Yes | P1 |
| G3 | Challenge | Five scenarios, each with its own starting park, goal, budget and time limit, such as rescuing a failing park | Yes | P1 |

## 6. Functional requirements

| Priority | Meaning |
|---|---|
| **P0** | First playable |
| **P1** | Version 1.0 |
| **P2** | Later |

### 6.1 Build view

| ID | Requirement | Priority |
|---|---|---|
| B1 | Orbit, pan and zoom camera | P0 |
| B2 | Place, rotate, move and delete objects, with undo and redo | P0 |
| B3 | Paths, ride entrances, exits and queue lines | P0 |
| B4 | Terrain editing: hills, lakes and tunnels | P1 |
| B5 | Scenery: trees, fences, lamps and queue decorations | P1 |
| B6 | Themed zones: pirate and jungle | P1 |
| B7 | More themed zones, including space, medieval, Wild West, under the sea, winter, ancient Egypt, candy, prehistoric and neon city | P2 |
| B8 | Rides, Stalls and paths snap to a square grid, with 90° rotation and stepped heights | P0 |
| B9 | Bridges and underpasses take a path from one side of a track to the other | P1 |
| B10 | The build and staff menus show a picture of every item, made from its own 3D model | P1 |

### 6.2 Coaster designer

| ID | Requirement | Priority |
|---|---|---|
| C1 | Piece-by-piece track: straights, curves, slopes and banking. Track starts on the grid, then curves and slopes freely | P0 |
| C2 | Lift hills, stations, brakes and test run | P0 |
| C3 | Loops, corkscrews, launches and inversions | P1 |
| C4 | Excitement, intensity and nausea ratings from track physics | P1 |
| C5 | Collision and unsafe-track validation. A Coaster cannot open until it passes a test run | P0 |
| C6 | 15 supplied Blueprints that can be placed and edited. One, Timber Fang, is P0 | P1 |
| C7 | Players can save their own Blueprints. Editing a placed Coaster never changes its Blueprint | P1 |

Coasters never crash and Visitors are never injured. A breakdown stops the Ride safely.

### 6.3 Explore mode

| ID | Requirement | Priority |
|---|---|---|
| E1 | Switch instantly between build view and a walking 3D Avatar | P0 |
| E2a | Keyboard and mouse controls | P0 |
| E2b | Gamepad controls | P1 |
| E2c | Touch controls | P2 |
| E3 | Queue for, board and ride any Ride | P0 |
| E4 | First-person and third-person ride cameras, with front or back seat where the Ride has them | P0 |
| E5 | Collect food, drink and souvenirs and carry them around (stowed on Rides) | P1 |
| E6 | Comfort options: reduced camera shake and motion, skip ride | P0 |
| E7 | The park keeps running in explore mode, and the Player can pause in either view | P0 |
| E8 | The Avatar rides and shops for free, with no effect on park income | P0 |

The Avatar is in the live park. It joins real queues, and a breakdown can affect the Ride it is on.

### 6.4 Visitors

| ID | Requirement | Priority |
|---|---|---|
| V1 | Walk paths, choose Rides, queue and pay | P0 |
| V2 | Hunger, thirst, tiredness, happiness and nausea, shown as thoughts | P1 |
| V3 | Preferences by ride intensity | P1 |
| V4 | Queue times affect mood | P1 |
| V5 | Optional paid fast pass | P2 |

### 6.5 Stalls, Facilities and staff

| ID | Group | Items | Priority |
|---|---|---|---|
| S1 | First Stalls | Ice cream, burgers, drinks | P0 |
| S2 | More food and drink | Chips, doughnuts, candyfloss, coffee, slushies | P1 |
| S3 | Games and shops | Hook-a-duck, coconut shy, balloons, hats, souvenirs | P1 |
| S4 | Facilities | Toilets, benches, bins, maps, first aid, and eleven more that each do something different | P1 |
| S5 | Staff | Cleaners, mechanics and 20 different entertainers | P1 |
| S6 | Stall management | Players set stock levels. Location and weather affect sales | P1 |

### 6.6 Management and simulation

| ID | Requirement | Priority |
|---|---|---|
| M1 | Entry, Ride and Stall prices, running costs and an income report | P0 |
| M2 | Loans | P1 |
| M3 | Ride breakdowns, inspections and repairs | P1 |
| M4 | Weather: rain cuts Coaster demand, sun raises ice cream sales | P1 |
| M5 | Day and night cycle with ride lights | P1 |
| M6 | Research tree that unlocks Rides and Stalls in Career | P1 |
| M7 | Seasonal events: Halloween and Christmas makeovers | P2 |
| M8 | Fireworks | P2 |
| M9 | In Career and Challenge, a park below zero cannot make new purchases, and fails after three in-game months in a row below zero | P1 |
| M10 | In-game calendar, with pause and speed controls | P0 |

### 6.7 Saving and sharing

| ID | Requirement | Priority |
|---|---|---|
| X1 | Save and load in the browser | P0 |
| X2 | Export and import a park file that others can explore | P1 |
| X5 | From 1.0, every newer version opens older parks, upgrading them step by step. Saves made before 1.0 may break | P1 |
| X6 | Imported files are treated as untrusted: checked against a schema, limited in size and never able to run code | P1 |
| X7 | Title screen with a list of up to 10 parks: new, load, rename and delete | P0 |
| X8 | Autosave | P0 |

### 6.8 Extras

| ID | Requirement | Priority |
|---|---|---|
| X3 | Photo mode and on-ride snapshots | P2 |
| X9 | Short guided start for new Players, which can be skipped | P1 |
| X10 | Credits screen, as CC BY licences require | P1 |
| X11 | Ride, crowd and park sounds, music and volume controls | P1 |
| X4 | Playable mini-games: hook-a-duck, dodgems, shooting gallery | P2 |

### 6.9 Rides

| ID | Requirement | Priority |
|---|---|---|
| R1 | Three non-Coaster Rides: Gallopers, Pirate Galleon and Helter Skelter | P0 |
| R2 | The 60 Rides marked for 1.0 in section 7, with at least three from every ride engine | P1 |
| R3 | The remaining 140 Rides, released in batches | P2 |

## 7. Ride catalogue

Names are working titles. Each Ride needs a distinct combination of model, theme, motion and stats, not only a new colour.

**Bold** marks the Rides in version 1.0. The other 140 were made in stage 7.

### 7.1 Coasters (50, of which 15 in 1.0)

| Family | Five Coasters |
|---|---|
| Wooden | **Timber Fang**, **Old Rattler**, **Barnstormer**, Sawmill Sprint, Oak Serpent |
| Steel sit-down | **Silver Comet**, **Vortex Peak**, **Skyline Fury**, Iron Gale, Pulse |
| Launched | **Ion Burst**, **Cannon Run**, **Afterburner**, Slingshot Nova, Turbine |
| Mine train | **Gold Gulch**, **Runaway Ore**, **Crystal Cavern**, Dynamite Dash, Lost Shaft |
| Family and junior | **Caterpillar Capers**, **Puffin Flyer**, **Pip's Express**, Bumble Loop, Snail Trail |
| Inverted | Night Talon, Hanging Hydra, Bat Loft, Gravity Thief, Root Ripper |
| Water coaster | Kraken Splash, Rapids Rocket, Tidal Twist, Pelican Plunge, Monsoon |
| Flying | Sky Manta, Falcon Glide, Dragon Drift, Zephyr, Albatross |
| Spinning | Teacup Tornado, Dizzy Mouse, Cosmic Whirl, Spin Cycle, Top Spinner |
| Indoor and dark | Black Comet, Phantom Line, Yeti Hollow, Neon Maze, Crypt Runner |

The five families held back until stage 7 have special trains, track or buildings.

### 7.2 Other Rides (150, of which 45 in 1.0)

| Ride engine | Ten Rides |
|---|---|
| Carousels | **Gallopers**, **Sea Horses**, **Jungle Parade**, Star Steeds, Dragon Round, Penny Farthings, Swan Circle, Robot Rodeo, Frost Fillies, Bug Ball |
| Big wheels | **Grand Wheel**, **Balloon Wheel**, **Mini Wheel**, Lantern Wheel, Sky Pods, Cog Wheel, Moon Wheel, Castle Wheel, Twin Wheel, Cloud Eye |
| Swing rides | **Chair-o-Planes**, **Wave Swinger**, **Tower Swings**, Kite Swings, Bee Swings, Comet Chains, Maypole, Storm Swinger, Lily Swings, Sky Flyer |
| Pendulums | **Pirate Galleon**, **Frisbee Frenzy**, **Banana Boat**, Viking Longboat, Axe Swing, Meteor Arm, Clock Pendulum, Anchor Drop, Sky Hammer, Rocking Tug |
| Drop towers | **Plunge Tower**, **Frog Hopper**, **Beanstalk**, Rocket Drop, Lighthouse Leap, Bell Ringer, Lava Drop, Sky Jump, Piston, Parachute Tower |
| Flat spinners | **Waltzer**, **Teacups**, **Octopus**, Scrambler, Cyclone Bowl, Honey Pots, Gyro Disc, Breakdance Floor, Orbiter, Whip |
| Arm lifters | **Biplanes**, **Pterosaur Perch**, **Bumblebees**, Flying Elephants of Brass, Jet Circuit, Paper Planes, Saucer Squadron, Magic Rugs, Sky Whales, Gliders |
| Water rides | **Log Flume**, **River Rapids**, **Jungle Cruise Raft**, Swan Boats, Bumper Boats, Splash Battle, Tube Slide, Water Chute, Canoe Trail, Wave Tank |
| Dark rides | **Ghost Manor**, **Dino Valley**, **Candy Works**, Space Patrol, Deep Sea Dive, Dragon Keep, Toy Attic, Mummy's Vault, Robot Factory, Enchanted Wood |
| Transport | **Park Railway**, **Monorail**, **Chairlift**, Cable Cars, Vintage Cars, Paddle Steamer, Land Train, Sky Pedals, Tram, Airship Line |
| Driving rides | **Dodgems**, **Go-Karts**, **Tractor Trail**, Mini Diggers, Moon Buggies, Snowmobiles, Fire Engines, Hover Pucks, Quad Trek, Stock Cars |
| Slides and play | **Helter Skelter**, **Mat Racer**, **Rope Bridges**, Drop Slide, Ball Pit Fort, Net Climb, Zip Line, Soft Play Barn, Bouncy Keep, Tunnel Town |
| Walk-throughs | **Mirror Maze**, **Fun House**, **Pirate Hideout**, Haunted Walk, Hedge Maze, Tilted Cottage, Ice Cave, Laser Vault, Vortex Tunnel, Butterfly Dome |
| Simulators and shows | **4D Cinema**, **Flight Over Peaks**, **Puppet Theatre**, Star Voyager, Submarine Sim, Planetarium, Stunt Arena, Magic Show, Time Capsule, Racing Sim |
| Thrill machines | **Catapult**, **Loop Swing**, **Top Scan**, Gyroscope, Mega Claw, Human Cannon, Bungee Sphere, Tumbler, Windmill, Gravity Drum |

## 8. Visual quality and assets

### 8.1 Style

Models are polished and stylised: smooth, detailed shapes with realistic materials and lighting, in the manner of a modern console park game. They are neither basic low-poly nor photorealistic. See [ADR 0006](../architectural-decision-record/0006-stylised-high-quality-models.md).

| ID | Requirement | Priority |
|---|---|---|
| A1 | Every model has several detail levels: full quality close up and on the current Ride, simpler at a distance | P0 |
| A2 | Visitors are detailed nearby and very simple far away | P0 |
| A3 | Low, Medium and High graphics settings | P1 |
| A4 | Every Ride passes the sign-off checklist in 8.2 | P0 |

### 8.2 Sign-off checklist

The owner signs off each Ride by eye. The four Rides in the first playable set the benchmark for the rest.

- [ ] Materials look convincing in daylight and at night
- [ ] Detail holds up from the Avatar's eye level and from the seat
- [ ] Animation is smooth and matches the Ride's motion
- [ ] There are no visible seams, gaps or flickering surfaces
- [ ] Changes between detail levels are not distracting
- [ ] Scale and style match the benchmark Rides

### 8.3 Sources and licences

- Track, supports and simple structures are generated by code.
- Characters and detailed ride models are generated by code too, or use openly licensed assets (CC0 or CC BY), with credits. All models in the first playable are generated by code.
- Models are commissioned or bought only where nothing suitable exists, and only if their licence allows redistribution.
- No asset that cannot be redistributed may ever be committed, because the repository and its history will become public.
- Every asset has its source, author and licence recorded. This covers audio too.

See [ADR 0007](../architectural-decision-record/0007-redistributable-assets-only.md).

## 9. Technical approach

| Area | Approach | Decision |
|---|---|---|
| Hosting | GitHub Pages, static files only | [ADR 0001](../architectural-decision-record/0001-no-backend.md) |
| Simulation | Plain TypeScript in a Web Worker, driven by commands and snapshots | [ADR 0002](../architectural-decision-record/0002-simulation-in-a-web-worker.md) |
| Time and randomness | Fixed time step, seeded randomness, repeatable results | [ADR 0003](../architectural-decision-record/0003-repeatable-simulation.md) |
| Coasters | Spline track with custom physics for speed and G-force | [ADR 0004](../architectural-decision-record/0004-coasters-follow-the-track.md) |
| Rides | One engine per motion type, one JSON definition per Ride | [ADR 0005](../architectural-decision-record/0005-data-driven-ride-engines.md) |
| Assets | glTF models with several detail levels | [ADR 0006](../architectural-decision-record/0006-stylised-high-quality-models.md) |
| Language and UI | TypeScript (strict), React, Vite | |
| 3D | three.js with React Three Fiber | |
| UI state | Zustand | |
| Storage | Local storage for parks, and IndexedDB for earlier months and Blueprints, with a version number in every save | [ADR 0011](../architectural-decision-record/0011-parks-in-local-storage.md) |
| Models | Built by code into compressed glTF. See the [models guide](../guides/models-and-materials.md) | |
| Sounds | Built by code into WAV files, and played with the Web Audio API | |
| Testing | Vitest for the simulation, Playwright for key flows in Chromium, Firefox and WebKit, axe for accessibility | |

Simulation, rendering and UI code stay separate. GitHub Pages cannot set custom response headers, so features that need them, such as SharedArrayBuffer, are avoided.

**Web address:** `twistopia.adrianeyre.co.uk`. Browser saves belong to one address, so it must not change after launch.

**Repository:** development happens in a private repository. When development is complete it is renamed to `github.com/adrianeyre/twistopia` and made public. Until then, checks run locally and nothing is deployed. The [releasing guide](../guides/releasing.md) lists the steps.

**Licence:** the code is "all rights reserved". Third-party assets keep their own licences.

## 10. Non-functional requirements

| ID | Area | Target | Priority |
|---|---|---|---|
| N1 | Frame rate | 60 fps at 1080p on Medium, with 500 visible Visitors, on the reference machine | P1 |
| N2 | Crowd size | Up to 2,000 Visitors in a park | P1 |
| N3 | First download | Under 10 MB | P1 |
| N4 | Ride assets | Loaded on demand, up to about 5 MB per Ride | P1 |
| N5 | Menus and panels | Meet WCAG 2.2 AA | P1 |
| N6 | Keyboard | All building can be done by keyboard, and controls can be remapped | P1 |
| N7 | Motion | Respects the device's reduced-motion setting, alongside E6 | P0 |
| N8 | Audio and colour | Subtitles for audio cues and colour-blind-friendly indicators | P1 |
| N9 | Privacy | No personal data collected | P0 |
| N10 | Mobile frame rate | 30 fps on mid-range mobile | P2 |
| N11 | Browsers | Current desktop versions of Chrome, Edge, Firefox and Safari | P1 |

**Reference machine:** 2020 M1 MacBook Air.

The 3D view itself cannot fully meet WCAG. The comfort options and accessible menus reduce that gap but do not close it.

## 11. Milestones

| Stage | Delivers | Exit test |
|---|---|---|
| 1. Prototype | One Coaster, walking Avatar, ride camera | Riding it is fun |
| 2. First playable | All P0: Sandbox, builder, paths, Visitors, money, saving, 1 Coaster, 3 other Rides, 3 Stalls | A park can be built, run and explored, and the four Rides are signed off as the quality benchmark |
| 3. Systems | Needs, Facilities, staff, weather, research, ratings, terrain | A full Career game is playable |
| 4. Content | The 60 Rides for 1.0, two themed zones, all Stalls | Every 1.0 Ride passes the place-and-ride test and visual sign-off |
| 5. Completion | Challenges, park sharing, polish, performance | All P1 requirements are done and section 10 targets are met locally |
| 6. Release 1.0 | Repository renamed and made public, GitHub Pages and web address set up, test period on the live site | Section 10 targets are met on the live site and the trademark search is complete |
| 7. Later | The other 140 Rides in batches, touch and mobile, remaining P2 features | Set for each batch |

## 12. Success measures

- A new Player builds a working park and rides something within 10 minutes.
- All 60 Rides in 1.0 pass an automated place-and-ride test and visual sign-off.
- Performance targets are met on the reference machine.

## 13. Risks

| Risk | Mitigation |
|---|---|
| High-quality models are hard to find in one consistent style | Set the benchmark in stage 2, use the sign-off checklist, commission where needed |
| 60 Rides, then 200, is a very large content effort | Shared ride engines, modular models, later Rides do not block 1.0 |
| Detailed models and crowds hurt performance | Detail levels, instancing, Visitor cap, graphics settings |
| Motion sickness | Comfort options (E6, N7) |
| Coaster physics and editor complexity | Prototype first |
| Browser storage can be cleared | Prompt Players to export parks |
| Hosting problems appear late, because nothing is deployed until stage 6 | Test period on the live site before 1.0 is announced |
| The name is used by other small projects and products | Trademark search before release |

## 14. Decisions and open items

### Settled in version 0.2

| Question from version 0.1 | Answer |
|---|---|
| Visual style | Polished and stylised, high quality |
| Mobile support | Desktop first, mobile is P2. Touch came in stage 7 |
| Web address | `twistopia.adrianeyre.co.uk` |
| Name | Keep Twistopia |
| Supported browsers (new) | Current desktop versions of Chrome, Edge, Firefox and Safari |

An informal search on 26 December 2026 found small games, toys and a 2013 US trademark application for paper goods using the name, but no major commercial game. This was not legal clearance.

### Settled in version 0.4

| Question | Answer |
|---|---|
| Where the first models come from | Generated by code, so they share one style and carry no third-party licence. The owner still signs off the four benchmark Rides |
| Undoing a paid change | Undo gives all the money back. Deleting gives back part of it |

### Settled in version 0.5

| Question | Answer |
|---|---|
| How fast the day passes | The sun goes round once in each in-game month, which is five minutes at normal speed. A real in-game day lasts ten seconds, and light that changed that fast would be unpleasant |
| How land is shaped | In whole levels of one metre for each tile, joined by slopes |
| What unlocks new track | Launches, loops, corkscrews and barrel rolls are researched too, after the first Coaster |
| Going back after a park fails | The browser keeps a save from the start of each of the last six months |
| Balance settings | One place for each system, such as `NEEDS`, `RELIABILITY` and `MODES`, so that balance can change without new code |

### Settled in version 0.6

| Question | Answer |
|---|---|
| Who drives | On driving Rides the Avatar steers its own car and Visitors drive the rest. On arm lifters the Avatar works the lever of its own car. Neither keeps score |
| How walk-throughs work for the Avatar | It walks freely inside, for as long as the Player likes. Skip ride leads to the exit |
| Transport | Each has one station and a full circuit. The Player can draw the route, within limits on its length, bends and corners |
| How a zone looks | Marking a zone is free, and changes only its paving and railings. Themed scenery can be placed anywhere |
| Where saved Blueprints are kept | In the browser, beside the parks, so every park can use them. Each needs its pieces to be unlocked before it can be placed in Career |
| How Coasters differ | Five styles share the track engine. Each supplied Blueprint also has its own train, station, colours and scenes, and keeps them when the Player changes its track |
| High ratings | Scores level off towards 10 instead of stopping there, so that two great Coasters rarely score the same |
| What the Avatar can carry | One thing in the hand, one under the arm, one on the head and one balloon |
| Games on Stalls | A Visitor pays to play and sometimes wins. The games that a Player can play themselves are still P2 (X4) |
| Research budget | The most that can be spent each month is £5,000, which unlocks everything in under four years |

### Settled in version 0.7

| Question | Answer |
|---|---|
| Where sounds and music come from | Generated by code, like the models, so they carry no third-party licence |
| How a scenario is won | All of its goals must be met at the same moment, before the time runs out |
| What a scenario lets the Player build | Its own list, with no research. Paths, land and scenery are always there |
| What a park file is | One compressed file with everything in the park. Importing always makes a new park |
| What a gamepad does | Everything in explore mode, and its menus. Building needs a mouse or a keyboard |
| Which graphics setting comes first | Low on slow graphics cards, otherwise Medium. High is only ever the Player's own choice |
| How the first download is counted | Every file up to a playable new park, before any compression |
| Losing the graphics card | The park is paused and saved, and carries on when the view is drawn again |

### Settled in version 0.8

| Question | Answer |
|---|---|
| What happens to a tab that is open when a new version is deployed | It carries on. Files of earlier versions stay on the site for 30 days after they are replaced |
| When a deployment happens | After every merge to `main`, once the checks pass. Browser tests are run before merging |

### Settled in version 0.9

| Question | Answer |
|---|---|
| How a fast pass works | It is bought at the gate for the day, and only if the Player sells it. Pass holders go ahead in every queue, one between every two who have none, and each person they pass is a little less happy |
| When events happen | Halloween in October and Christmas in December. The Player can also hold one all year, or neither. An event changes how the park looks, and brings about an eighth more Visitors |
| How fireworks stay safe | No more than two open in any second, under the limit of three flashes. With reduced motion they fade in place, and nothing streaks |
| Where pictures go | Into the browser's downloads. Pictures of a ride are offered when it ends, and forgotten unless they are saved |
| Which games keep score | Hook-a-Duck, the Shooting Gallery and the Dodgems. This replaces the decision in version 0.6 that driving keeps no score. Best scores stay in the browser |
| How touch builds | One finger aims and a button builds, because a finger covers what it points at. Paths, land and rows are drawn directly, since they are easy to undo |
| Which graphics setting a phone gets | The same rule as a computer. Low is drawn a little sharper on a touch screen, which is held closer |

### Still to do

- [ ] Complete a proper trademark search before release.
