# Set up on Linux

You only need this to work on the game. To play it, open [twistopia.adrianeyre.co.uk](https://twistopia.adrianeyre.co.uk).

You need [Git](https://git-scm.com), [Node.js](https://nodejs.org) 26.15.1 or newer, [pnpm](https://pnpm.io), and a current version of Chrome, Edge, Firefox or Safari. `.nvmrc` holds the version of Node.js that the checks use.

## 1. Install Git, Node.js and pnpm

Install Git and curl. On Ubuntu or Debian:

```sh
sudo apt update
sudo apt install -y git curl
```

On Fedora, use `sudo dnf install -y git curl`. On Arch, use `sudo pacman -S git curl`.

The Node.js that comes with a distribution is often too old, so install it with [nvm](https://github.com/nvm-sh/nvm#installing-and-updating). Follow the instructions there, open a new terminal, then run:

```sh
nvm install 26.15.1
```

Then install pnpm. It switches to the version that `package.json` names by itself:

```sh
npm install --global pnpm
```

Check that all three are there. The second must say `v26.15.1` or higher:

```sh
git --version
node --version
pnpm --version
```

## 2. Get the code

```sh
git clone https://github.com/adrianeyre/twistopia.git
cd twistopia
pnpm install
```

## 3. Run the game

```sh
pnpm run dev
```

Open <http://localhost:3240>. The page updates by itself when you change a file. Press <kbd>Ctrl</kbd>+<kbd>C</kbd> to stop.

## 4. Run the tests

```sh
pnpm run check
pnpm exec playwright install --with-deps
pnpm run test:e2e
```

The second command downloads three browsers, and is needed only once. [Development](../development.md) explains every command.

## If something goes wrong

- **The game is very slow.** The browser may be drawing without the graphics card. Look at `chrome://gpu` or `about:support`, and install the driver for your card.
- **Playwright cannot install its libraries.** `--with-deps` supports Ubuntu and Debian. On others, run `pnpm exec playwright install` and add any library that it names.
- **"System limit for number of file watchers reached".** Run `echo fs.inotify.max_user_watches=524288 | sudo tee /etc/sysctl.d/60-watches.conf && sudo sysctl --system`.
- **Port 3240 is already in use.** Another copy of the game is running. Stop it, or close its terminal.
- **"This browser cannot run the game".** Turn on hardware acceleration in the browser's settings, and update the graphics driver.
- **`pnpm install` warns about an unsupported engine.** Your Node.js is too old. Install the version in `.nvmrc`.

---

[Windows](windows.md) · [macOS](macos.md) · [Back to the README](../../README.md)
