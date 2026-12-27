# The simulation is repeatable

The simulation advances in fixed time steps and takes all randomness from a seeded generator stored with the park. The same starting park, seed and commands, with each command applied at the same step, give the same result on the same build. This makes automated ride tests and bug reports reliable.

## Consequences

- Simulation code must not use `Math.random`, the system clock or frame timing.
- Avatar actions that affect the park are commands too, so they are part of what gets replayed.
- Identical results across different browsers or versions are not promised, because floating-point maths functions can differ. Saves therefore store park state, not a list of commands to replay.
