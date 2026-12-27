# Releasing

The game is static files on GitHub Pages, at <https://twistopia.adrianeyre.co.uk> ([ADR 0001](../architectural-decision-record/0001-no-backend.md)). Every merge to `main` runs [`release.yml`](../../.github/workflows/release.yml), which checks the game, makes a release, and then deploys it with [`deploy.yml`](../../.github/workflows/deploy.yml). While the repository is private, releases are made but nothing is deployed.

## What a release does

[semantic-release](https://semantic-release.gitbook.io) reads the commit messages since the last release, and does the rest by itself:

1. Chooses the next version from [the kinds of commit](../../CONTRIBUTING.md#commit-messages).
2. Adds what changed to `CHANGELOG.md`, and puts the version in `package.json`.
3. Commits those files to `main`, and tags that commit, such as `v1.2.0`.
4. Makes a [GitHub release](https://github.com/adrianeyre/twistopia/releases) with the same notes.

The footer of the title screen shows the version, and opens the changelog. Never change either by hand. If no commit needs a release, the game is deployed without a new version.

The first release is 1.0.0, because semantic-release always starts there. To start lower, tag the last commit before it first: `git tag v0.1.0 && git push origin v0.1.0` makes the next feature 0.2.0.

The settings are in `.releaserc.json`. If you protect `main` with a rule, let GitHub Actions past it, or the release cannot push its commit.

## What a deployment does

1. Builds the site. [`checks.yml`](../../.github/workflows/checks.yml) has already run everything in `pnpm run check`, in jobs side by side. The browser tests are not part of it, so run them before you merge.
2. Adds the files of earlier versions, with `scripts/keep-old-files.ts`.
3. Publishes everything at once.

To deploy `main` again without a release, use **Actions → Deploy → Run workflow**. That runs the checks first.

To go back to an earlier version, revert the commit on `main`. Do not go back past a change to `SAVE_VERSION`, because the older version could not open newer parks.

## Tabs that are already open

GitHub Pages replaces the whole site each time, but an open tab still asks for the models, pictures, sounds and scripts of its own version. Two things keep that tab working:

- **Every such file has a hash of its contents in its name.** Vite does this for scripts, and `scripts/hashed-files.ts` for models, pictures and sounds. Code finds a file with `addressOf` in `src/addresses.ts`.
- **Old files stay for 30 days** after the last version that used them, or for less if the site would pass 900 MB. Each version lists its files in `files.json`, and the next deployment downloads the old ones from the live site.

The deployment stops if it cannot read the live site, instead of dropping files that somebody may need. Run it again once the site answers.

`tests/e2e/deploy.spec.ts` deploys a new version under an open tab, and checks all of this.

## Going public for the first time

Making the repository public cannot really be undone. Finish the trademark search ([#105](https://github.com/adrianeyre/twistopia/issues/105)) first, and read the results of the history check in [#104](https://github.com/adrianeyre/twistopia/issues/104). Then, for [#106](https://github.com/adrianeyre/twistopia/issues/106):

1. **Check the history again** if there are new commits since that check. The command is [below](#checking-the-history).
2. **Rename** the repository to `twistopia`, in **Settings → General**. Then run `git remote set-url origin https://github.com/adrianeyre/twistopia.git`.
3. **Make it public**, at the bottom of the same page.
4. **Turn on Pages**: in **Settings → Pages**, set the source to **GitHub Actions**, and the custom domain to `twistopia.adrianeyre.co.uk`.
5. **Add the DNS record**: a `CNAME` from `twistopia.adrianeyre.co.uk` to `adrianeyre.github.io`. In Cloudflare, set it to **DNS only**, because its proxy can stop GitHub from making the HTTPS certificate. No `CNAME` file is needed in the repository.
6. **Deploy**: in **Actions → Deploy → Run workflow**, tick **There is no site at the web address yet**. Tick it only this once, because it drops the files of earlier versions.
7. **Enforce HTTPS** in **Settings → Pages**, once GitHub has made the certificate. This can take an hour.
8. **Turn on secret scanning and push protection** in **Settings → Advanced Security**, and protect `main` with a rule in **Settings → Rules** that [lets the release past](#what-a-release-does).
9. **Tell the search engines** about the site, as [this guide](search-and-sharing.md#after-the-first-deployment) explains.

## Checking the live site

These run the same tests as usual, but against a site on the web. They build nothing. For [#107](https://github.com/adrianeyre/twistopia/issues/107), run them all:

```sh
export TWISTOPIA_URL=https://twistopia.adrianeyre.co.uk
pnpm run test:e2e          # plays the game, and checks accessibility, the first download and third-party requests
pnpm run test:rides        # places and rides every Ride, about 50 minutes
node scripts/benchmark.ts  # compare it with the same command without TWISTOPIA_URL, after pnpm run build
```

Then check that a park outlives a deployment. Save one on the live site, deploy again, and continue it in the same browser.

## Checking the history

Everything in the history becomes public with the repository, and so do issues and pull requests. This looks for secrets in every commit, including those of pull requests:

```sh
git fetch origin '+refs/pull/*/head:refs/remotes/pull/*'
docker run --rm -v "$PWD:/repo:ro" ghcr.io/gitleaks/gitleaks:latest git /repo --log-opts=--all --redact
```

`pnpm run check:assets` covers the licences of the files that are there now. For files that were deleted, compare `git log --all --diff-filter=D --name-only` with the register.
