# Rides are data run by shared engines

The catalogue targets 200 Rides, which is too many to code one by one. Each motion type, such as carousel or pendulum, has one ride engine, and each Ride is a JSON definition that supplies its model, theme, motion settings and stats. Coasters share the track engine described in [ADR 0004](0004-coasters-follow-the-track.md), with their layouts supplied as Blueprints.

## Consequences

- Adding a Ride to an existing engine should need data and assets, but no new code.
- A Ride that does not fit an engine means extending that engine for all its Rides, not adding a special case.
- Definitions are checked against a schema, and one automated place-and-ride test covers every Ride.
- Saved parks refer to Rides by ID, so a released ID must never be reused or removed.
