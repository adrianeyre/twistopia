# Set up on macOS

You only need this to work on the game. To play it, open [twistopia.adrianeyre.co.uk](https://twistopia.adrianeyre.co.uk).

You need [Git](https://git-scm.com), [Node.js](https://nodejs.org) 22.18 or newer, and a current version of Chrome, Edge, Firefox or Safari. Node.js 26 is the version in `.nvmrc`.

## 1. Install Git and Node.js

Open **Terminal** and use [Homebrew](https://brew.sh):

```sh
brew install git node
```

If you use [nvm](https://github.com/nvm-sh/nvm), run `nvm install` in the project folder after step 2 instead, which reads `.nvmrc`.

Check that both are there. The second must say `v22.18.0` or higher:

```sh
git --version
node --version
```

## 2. Get the code

```sh
git clone https://github.com/adrianeyre/twistopia.git
cd twistopia
npm ci
```

## 3. Run the game

```sh
npm run dev
```

Open <http://localhost:3240>. The page updates by itself when you change a file. Press <kbd>Ctrl</kbd>+<kbd>C</kbd> to stop.

## 4. Run the tests

```sh
npm run check
npx playwright install
npm run test:e2e
```

The second command downloads three browsers, and is needed only once. [Development](../development.md) explains every command.

## If something goes wrong

- **Playwright's Firefox stops with "Could not find profile folder".** Give it an empty home folder, as [Contributing](../../CONTRIBUTING.md#browser-tests) shows.
- **Port 3240 is already in use.** Another copy of the game is running. Stop it, or close its terminal.
- **"This browser cannot run the game".** Turn on hardware acceleration in the browser's settings, and update the graphics driver.
- **`npm ci` warns about an unsupported engine.** The release tool wants a newer Node.js. It runs only on GitHub, so you can ignore this, or use the version in `.nvmrc`.

---

[Windows](windows.md) · [Linux](linux.md) · [Back to the README](../../README.md)
