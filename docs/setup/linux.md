# Set up on Linux

You only need this to work on the game. To play it, open [twistopia.adrianeyre.co.uk](https://twistopia.adrianeyre.co.uk).

You need [Git](https://git-scm.com), [Node.js](https://nodejs.org) 22.18 or newer, and a current version of Chrome, Edge, Firefox or Safari. Node.js 26 is the version in `.nvmrc`.

## 1. Install Git and Node.js

Install Git and curl. On Ubuntu or Debian:

```sh
sudo apt update
sudo apt install -y git curl
```

On Fedora, use `sudo dnf install -y git curl`. On Arch, use `sudo pacman -S git curl`.

The Node.js that comes with a distribution is often too old, so install it with [nvm](https://github.com/nvm-sh/nvm#installing-and-updating). Follow the instructions there, open a new terminal, then run:

```sh
nvm install 26
```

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
npx playwright install --with-deps
npm run test:e2e
```

The second command downloads three browsers, and is needed only once. [Development](../development.md) explains every command.

## If something goes wrong

- **The game is very slow.** The browser may be drawing without the graphics card. Look at `chrome://gpu` or `about:support`, and install the driver for your card.
- **Playwright cannot install its libraries.** `--with-deps` supports Ubuntu and Debian. On others, run `npx playwright install` and add any library that it names.
- **"System limit for number of file watchers reached".** Run `echo fs.inotify.max_user_watches=524288 | sudo tee /etc/sysctl.d/60-watches.conf && sudo sysctl --system`.
- **Port 3240 is already in use.** Another copy of the game is running. Stop it, or close its terminal.
- **"This browser cannot run the game".** Turn on hardware acceleration in the browser's settings, and update the graphics driver.
- **`npm ci` warns about an unsupported engine.** The release tool wants a newer Node.js. It runs only on GitHub, so you can ignore this, or use the version in `.nvmrc`.

---

[Windows](windows.md) · [macOS](macos.md) · [Back to the README](../../README.md)
