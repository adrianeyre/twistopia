# Only a few mirrors are true reflections

Mirror Maze needs mirrors that look real, but a true reflection means drawing the room again, and a maze has dozens of them. So only the three flat mirrors that fill most of the view are true reflections, at 60% of the sharpness of the view. All the others work out which part of the floor or ceiling they would show, and look it up in one picture of each. That costs almost nothing.

The models only name a surface `mirror`. `src/rendering/mirrors.ts` finds the flat ones inside a building by itself, so no Ride has code of its own ([ADR 0005](0005-data-driven-ride-engines.md)).

## Considered options

- **Make every mirror true**: the best picture, but the cost grows with every wall.
- **Reflect only the sky**, as other shiny surfaces do: free, but a maze of mirrors that never shows the Player fools nobody.

## Consequences

- Nothing outside the building appears in its mirrors.
- A mirror far down a passage shows the floor, ceiling and light, but no people.
- On a fast computer (Apple M5 Max) at 1920×1080, the mirrors add about 3 ms to a frame of 16.7 ms. A slower computer has not been measured yet.
