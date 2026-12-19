# Lumen Portfolio

A WordPress plugin for photography portfolios, with a Gallery block and a Posts block driven by shared templates. See [docs/project.md](docs/project.md) for its goals and features, and [docs/roadmap.md](docs/roadmap.md) for its progress.

## Development

### Requirements

- Node.js, at the version in `.node-version`
- PHP 8.4 or newer and Composer, for the lint and test tools
- Docker with Compose, for the development site and the integration tests

### Setup

```sh
npm ci
composer install
npx playwright install chromium
```

### Checks and tests

`npm run lint` runs every linter, type check and convention check, as CI does, and `npm run format` applies the formatters. `npm test` runs the unit tests without Docker. The scripts in `package.json` list the rest. Every test run also writes JUnit reports to `reports/junit/`, from which CI shows a summary of all suites on each run's page.

### The Docker stack

`test/stack/stack.sh` runs WordPress with FileBird in Docker, in two setups: `latest` (the newest WordPress on the newest PHP, the default) and `min` (the minimum WordPress on the minimum PHP). Every version it uses is pinned in `test/stack/versions.env`.

`test/stack/stack.sh help` lists its commands: the development site, the integration tests, Plugin Check against a built zip, and WP-CLI.

The development site mounts this working tree as the plugin, keeps its database between runs, and logs in as `admin` / `password`. It listens on all interfaces, so it can be opened from other devices on the LAN; the script prints the address. The test site is a separate copy of the stack: it restores a database snapshot before every run, so tests never touch the development site's content. Each checkout gets its own sites, so worktrees can run tests at the same time.

The site loads the blocks from `build/`. Run `npm run build` after a change, or keep `npm run start` running to rebuild on every change. The integration tests build before they run.

Snapshots are built by the script and cached in `~/.cache/lumen-portfolio/snapshots/`, shared by every clone and worktree on the machine. Each file name carries a hash of everything that shapes the snapshot, so a version bump builds a new one automatically. Old snapshots can be deleted at any time. The stack's Docker image is tagged with the same hash and built only when no image with that tag exists; CI caches it under that name. Remove an image with `docker image rm` to rebuild it, for example to pick up newer operating-system packages.

## Releases

Every merge to `master` publishes the zip as a GitHub release ([ADR 0006](docs/adr/0006-ci-releases-and-dependencies.md)). Major and minor versions are set in `package.json`.

## License

[GPL-2.0-or-later](LICENSE).
