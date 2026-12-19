# 0006 — CI, releases and dependency updates

## Context

Every change should pass the same checks before it reaches `master`, and every merge should produce a zip that can be installed on a site. Pinned versions keep builds reproducible, but pins only stay safe while something keeps them current.

## Decision

**CI (GitHub Actions)**

- **`CI Test`** runs on every pull request to `master` and is the required gate. It runs the checks (ADR 0004), the unit and integration tests (ADR 0005), and Plugin Check on the built zip.
- **`CI Build`** runs on every push to `master`. It repeats the checks and tests, then builds the zip and publishes it as a GitHub release.
- **Least privilege:** only the release step holds a write token, so dependency install scripts never see one.

**Releases**

- **Version:** `<major>.<minor>.<run>`. Major and minor are bumped by hand; the patch is the build workflow's run number, so patch numbers can have gaps.
- Each build tags the commit `v<version>` and attaches the zip to a GitHub release. The tag is pushed only after the build succeeds.
- Builds run one at a time, so versions and tags are created in order.
- **Only chosen releases reach wordpress.org.** A manually started workflow publishes a GitHub release picked by the maintainer to the directory. A merge never reaches sites by itself.

**Pinned versions and updates**

- **Every dependency is pinned exactly where its source allows it:** npm and Composer packages, Docker images, FileBird, and GitHub Actions (by a release's commit SHA). Where a source can't be pinned exactly, it is pinned to the narrowest line it offers.
- **Renovate keeps every pin current.** Its pull requests go through the same required checks, and **there is no automerge.** Updates are batched on a schedule, and security updates don't wait for it.
- **The minimum WordPress and PHP versions** (ADR 0001) only take updates within their release line, so a dependency update never raises a minimum.
- **MariaDB follows its long-term support releases,** as most hosts do. Renovate keeps it on the latest patch of the current long-term line, and a new long-term line is adopted by hand.

## Alternatives considered

- **Workflow artifacts instead of releases.** They expire, and nothing marks which commit produced which zip.
- **Checks that aren't a required status.** Merges could skip them.
- **Publishing every build to wordpress.org.** Sites would get frequent updates, including ones that only bump dependencies.

## Consequences

- Required status checks are set in GitHub's settings, not in the repository.
- Each merged Renovate pull request publishes a new GitHub release, but not a directory release.
- FileBird isn't a package Renovate knows, so its pin needs a custom lookup against wordpress.org.
- A WordPress, FileBird or PHP update rebuilds the test snapshot automatically (ADR 0005), so it needs no manual step.
- Some inputs float within their line, so a build can change without a commit: operating-system packages in the test image (their repositories keep only the newest version), the patch release of PHP for the CI tools, and the CI runner image.
