# Parks are kept in local storage

A Player can keep up to 10 parks, each in an entry of its own in local storage, compressed with gzip and written as base64. Local storage is easy to look at, and one entry holds both a park and its line in the list, so a save happens completely or not at all.

Browsers give a site about 5 MB of local storage. A park with 270 Visitors takes about 70 KB, but one with the full 2,000 would take about 500 KB, so ten of those might not fit. A park that does not fit is kept in IndexedDB instead, where every park was before. `src/storage/slots.ts` hides the difference from the rest of the game.

## Considered options

- **Only IndexedDB**, as before: far more room, but not what was asked for.
- **Only local storage**: simpler, but a Player with several large parks could no longer save.
- **Move every old park at once**: a failure part way could lose one. Instead, each moves the next time that it is saved, and the old copy goes only after the new one is written.

## Consequences

- A Worker cannot use local storage. It still does the slow work of writing and compressing a park, and then the page puts the result away.
- Earlier months and Blueprints stay in IndexedDB, because six more copies of each park would not fit.
- Where both have a copy of one park, the one that was saved last counts.
- A Player who already had more than 10 parks keeps them all, but cannot add another until there are fewer than 10.
