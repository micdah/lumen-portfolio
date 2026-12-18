# 0005 — Testing strategy

## Context

Tests should give fast feedback while working and catch regressions before merging. The plugin runs inside WordPress, alongside FileBird and a database, so much of its behaviour only shows up against a real site. Tests that pass on one machine only, or fail only sometimes, cost more than they catch. Waiting on timing, and depending on data shared with other tests, are the usual causes. A maintainer must be able to tell test code from production code at a glance.

## Decision

**Two kinds of test**

- **Unit tests** are small and fast, and test only their subject. They live beside the file they test as `<file>.spec.ts` (Vitest) or `<file>.spec.php` (PHPUnit). PHP unit tests cover pure logic. Anything that needs WordPress is an integration test.
- **Integration tests** are organised by feature under `test/integration/<feature>/`. They use Playwright, in a browser and over HTTP, against a real WordPress with FileBird, as close to real use as possible. They still have to be fast: each sets up only the data it needs.
- **All other test code** lives under `test/`: fixtures, helpers, the Docker stack, convention checks and scripts. Production code never imports from `test/` or from a spec file.

**One Docker stack, locally and in CI**

- A Docker Compose stack runs pinned versions of WordPress, MariaDB and FileBird. One script drives it, in a dev mode and a test mode. CI calls the same script, with nothing CI-only except caches.
- Suites start from a database snapshot, which is restored between suites.
- **Snapshots are built by the script, never by hand.** A snapshot is keyed by a hash of everything that shapes it, such as versions and the seed script. When any of it changes, for example a WordPress version bump, the script builds a new snapshot on its own. CI uses the same key as its cache key.
- **Integration tests run against two setups:** the minimum WordPress on the minimum PHP (ADR 0001), and the latest of both.

**Reliable tests**

- **Never rely on timing.** No sleeps and no fixed waits: a test waits for a state, not for time. A convention check fails on fixed waits.
- Slow and failing paths are simulated (held requests, test hooks, injected clocks), not waited for.
- **Tests never depend on data they didn't create,** and assert only on their own data, so tests that share a database can't affect each other.
- A flaky test is a bug. Its root cause is found and fixed, and a suite is never rerun to get a pass.

**Running tests**

- While working, run only the tests the change can affect, for fast feedback.
- Run the full suite once when the work is done, before opening a pull request.

## Alternatives considered

- **A third tier of end-to-end tests.** Integration tests already run against a real site in a real browser. A separate tier would duplicate them and slow the suite.
- **wp-env**, WordPress's Docker tool. Less to set up, but slower resets and less control over versions and the database.
- **WordPress Playground.** Needs no Docker, but runs on SQLite, which differs from real MySQL or MariaDB sites.
- **A WordPress test library for PHP unit tests.** These tests would need a database and become integration tests by another name.

## Consequences

- The full suite needs Docker. Unit tests run without it.
- Every behaviour needs a test at the cheapest level that can show it.
- Each flaky test costs an investigation. In return, a red run always means something.
