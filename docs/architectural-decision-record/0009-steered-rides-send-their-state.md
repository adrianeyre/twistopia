# Rides that people steer send their state

Most Rides are worked out from their definition and the time alone, so the Worker and the page always agree without sending anything ([ADR 0005](0005-data-driven-ride-engines.md)). Nobody can predict what a Player will steer, so Rides that the Avatar controls also keep a small state: the height of a lever, or the place and speed of each car. The Worker steps it, saves it in the park and sends it with every snapshot. The page smooths it between snapshots like everything else.

## Considered options

- **Work out the steering on the page**: answers the Player sooner, but the park would no longer be repeatable, and Visitors' cars could not bump into the Avatar's.
- **Send the state of every Ride**: one rule for all, but it sends far more data to say what both sides already know.

## Consequences

- The page sends steering as a command, so the same commands still give the same park ([ADR 0003](0003-repeatable-simulation.md)).
- Visitors steer with the park's own seeded randomness.
- The Avatar's car answers a fraction of a second late.
- Only engines with a `lever` or a `drive` have this state. The rest are unchanged.
