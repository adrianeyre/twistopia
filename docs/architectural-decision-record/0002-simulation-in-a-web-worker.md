# Simulation runs in a Web Worker

A park can hold 2,000 Visitors while the page aims for 60 fps, so the simulation runs in a Web Worker that owns all park state. The page sends commands ("place Ride", "set price") and receives snapshots, and it draws smoothly between snapshots. Build view and explore mode are two views of this one live simulation.

## Considered options

- **Simulation on the main thread**: simpler, but a heavy simulation step would cause visible stutter.
- **Memory shared between threads**: faster, but SharedArrayBuffer needs response headers that GitHub Pages cannot set (see [ADR 0001](0001-no-backend.md)).

## Consequences

- The page never changes park state directly. UI stores hold only interface state and copies of snapshots.
- The Avatar's walking runs on the page so that controls feel instant. The Worker confirms actions that affect the park, such as joining a queue or boarding.
- Snapshots must stay compact, because they are sent between threads many times a second.
