# Coasters follow the track

Coaster trains move along the track's spline, with speed worked out from gravity, friction, lifts, launches and brakes. We do not use a general rigid-body physics engine. Following the track is cheap, repeatable and easy to test, and it still gives the speeds and G-forces that ride ratings need.

## Considered options

- **A rigid-body physics engine**: would allow trains to derail, but is harder to tune, can be unstable at speed and adds to the download.

## Consequences

- Loops and other inversions are track like any other. A train too slow for one rolls back, and its test run fails.
- Ratings are worked out from the speeds and G-forces of the test run, so the same track always gets the same ratings.
- Trains cannot derail. Unsafe track is found by validation and a test run, and a Coaster cannot open until it passes.
- There are no crashes or injured Visitors, which suits a family audience.
- Swinging or spinning cars need their own motion added on top of the track movement.
