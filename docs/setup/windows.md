# Set up on Windows

You only need this to work on the game. To play it, open [twistopia.adrianeyre.co.uk](https://twistopia.adrianeyre.co.uk).

You need [Git](https://git-scm.com), [Node.js](https://nodejs.org) 22.18 or newer, and a current version of Chrome, Edge, Firefox or Safari. Node.js 26 is the version in `.nvmrc`.

## 1. Install Git and Node.js

Open **PowerShell** and use [winget](https://learn.microsoft.com/windows/package-manager/winget/), which comes with Windows 11 and current versions of Windows 10:

```powershell
winget install --id Git.Git -e
winget install --id OpenJS.NodeJS.LTS -e
```

Close PowerShell and open it again, so that it finds them.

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

- **"Running scripts is disabled on this system".** PowerShell is blocking `npm`. Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, or use Command Prompt instead.
- **`npm ci` is very slow, or files are locked.** Keep the folder out of OneDrive, and close any editor that has it open.
- **Port 3240 is already in use.** Another copy of the game is running. Stop it, or close its terminal.
- **"This browser cannot run the game".** Turn on hardware acceleration in the browser's settings, and update the graphics driver.
- **`npm ci` warns about an unsupported engine.** The release tool wants a newer Node.js. It runs only on GitHub, so you can ignore this, or use the version in `.nvmrc`.

---

[macOS](macos.md) · [Linux](linux.md) · [Back to the README](../../README.md)
