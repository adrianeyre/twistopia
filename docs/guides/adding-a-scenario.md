# Adding a scenario

A scenario is one JSON file. It needs no new code, unless it has a new kind of goal.

1. **Copy a file** in `src/simulation/content/scenarios/`, and name it after the new scenario's ID. Never reuse or change the ID of a released scenario, because saved parks refer to it.
2. **Fill it in.** `scenarioSchema` in `src/simulation/content/schema.ts` describes every setting. The main ones are:

   | Setting                               | Meaning                                                                                           |
   | ------------------------------------- | ------------------------------------------------------------------------------------------------- |
   | `order`, `difficulty`, `introduction` | Where it comes in the list, and what the Player reads before starting                             |
   | `months`                              | The time limit. One month is five minutes at normal speed                                         |
   | `budget`, `loan`                      | Pennies in the bank, and pennies owed, at the start                                               |
   | `goals`                               | One to four. All of them must be met at the same moment to win                                    |
   | `available`                           | The IDs of what can be built. Paths, land and scenery are always there                            |
   | `park`                                | The starting park: land first, then paths, then buildings, each with its price and how worn it is |

3. **Check it** with `pnpm run check:definitions`.
4. **Win it by script.** Add a player for it to `src/simulation/testing/scenario-players.ts`. It plays through the same commands as a Player, so it proves that the scenario can be won. `scenarios.test.ts` runs it, and also checks that doing nothing does not win.
5. **Record its ID** with `pnpm run saves:record`.
6. **Play it yourself**, at least once. A script shows that it can be won, and not that it is fun.

A park loses when the time runs out, or after three months in a row below zero, as in Career.
