# Saving and moving parks

You can keep up to **10 parks**, each in its own place in the browser. **Your parks** on the title screen shows them all, and how many places are left. When all are full, delete one to start or import another.

Parks are saved every 30 seconds, whenever you leave the page, and when you press the name of the park and then **Save now**. There is no account, and no copy anywhere else.

## Keep your parks safe

Parks live in your browser, so clearing its data deletes them. **Export** on the title screen saves a park as a file. **Import a park** opens that file in any browser, always as a new park.

## Go back to an earlier month

The game keeps a save from the start of each of the last six months. If a Career park closes, you can go back to one of them and try again.

## Where they are

Each park has an entry of its own in the browser's local storage, compressed to save room. A browser gives a site about 5 MB of it, which is plenty for 10 ordinary parks. If a very large park does not fit, the game keeps it in the browser's database instead, and you will not notice a difference. Earlier months and your own Blueprints are always in the database ([ADR 0011](architectural-decision-record/0011-parks-in-local-storage.md)).

## Newer versions

A park opens in every later version of the game, which upgrades it step by step. Your original stays in the browser until the upgraded one has been written in full.

---

[How to play](playing.md) · [Back to the README](../README.md)
