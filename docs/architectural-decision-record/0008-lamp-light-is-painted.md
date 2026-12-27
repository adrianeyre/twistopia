# Lamp light is painted, not simulated

A finished park can have hundreds of lamps and thousands of bulbs. Real lights are worked out for every surface they might reach, so more than a handful would be far too slow. Instead, the pools of light from every lamp and Ride are painted into one picture of the park seen from above, and each surface looks up its own light there. It fades in as the sky gets dark.

## Considered options

- **Real lights near the camera only**: look better close up, but pools of light appear and vanish as the Player moves.
- **Light worked out in advance for each Ride**: cannot follow a park that the Player builds.

## Consequences

- Any number of lamps costs the same to draw, and nothing can flicker.
- Lamps cast no shadows, and light everything up to a few metres above the ground in the same way.
- The picture is painted again only when something that gives light is built, moved or removed.
- A definition describes its light by colour and reach, so new Rides need no lighting code.
