# No backend

Twistopia is hosted as static files on GitHub Pages and will never have a server of its own. Parks are saved in the browser and shared only as exported files. This keeps hosting free, avoids running a service and means no personal data is collected.

## Considered options

- **A small backend for accounts, cloud saves and a park gallery**: rejected because of the running cost, moderation and privacy duties it would bring.

## Consequences

- Accounts, cloud saves and an online gallery are ruled out permanently, not just postponed.
- An exported park file is the Player's only backup, so the game prompts Players to export, and from 1.0 newer versions must open older files.
- Imported files come from strangers and are treated as untrusted.
- GitHub Pages cannot set custom response headers, so features such as SharedArrayBuffer are unavailable.
- Browser saves belong to one web address, so the address must not change after launch.
