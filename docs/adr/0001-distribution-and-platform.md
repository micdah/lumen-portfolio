# 0001 — Distribution and platform

## Context

Lumen Portfolio should be easy to find and install for anyone it can help. The wordpress.org plugin directory is where site owners look, and it has review rules a plugin must meet before it is listed.

Block names are saved in post content. A renamed block, or a block that changes its saved markup without a migration, breaks every page that uses it.

Before 7.1, WordPress lacks APIs the plugin relies on: theme-defined responsive breakpoints, media REST responses that report missing image sizes, and an editor that always runs in an iframe. In December 2026, about 70% of sites ran WordPress 7.1 or newer, and adoption rises quickly after each release. About 78% of sites ran PHP 8.1 or newer.

## Decision

- **The plugin is published on wordpress.org** and follows the directory's guidelines: GPL-2.0-or-later, no external requests without consent, every string translatable, and a `readme.txt`.
- **Minimums are WordPress 7.1 and PHP 8.1.** PHP 8.1 is chosen for its reach and its modern syntax (enums, readonly properties), not for security support, which it no longer has. A minimum is raised only when a feature needs a newer version.
- Manual testing uses the latest WordPress. Automated tests also cover the minimums (ADR 0005).
- **Block names are `lumen-portfolio/<block>` and never change.**
- **Saved content never breaks.** A change to a block's saved markup or attributes ships with a deprecation that migrates old content. A missing dependency, such as a deleted template (ADR 0002) or a removed FileBird (ADR 0003), never causes an error: the block keeps its settings and recovers when the dependency returns.

## Alternatives considered

- **GitHub releases only.** Fewer constraints, but site owners rarely find plugins outside the directory.
- **WordPress 6.8 or 7.0 as minimum.** About 5–15% more sites, but without the 7.1 APIs listed above, and with a non-iframe editor to support.
- **PHP 7.4, WordPress's own minimum.** About 15% more sites, in exchange for older syntax and one more PHP version to test.
- **PHP 8.3, the oldest version with security support.** Only about half of sites.

## Consequences

- Plugin Check runs in CI (ADR 0004), so directory rules are caught before review.
- Sites below the minimums can't install the plugin from the directory.
- Every change to a block's saved format needs a deprecation and a test that old content still loads.
