# 0004 — Project layout and tooling

## Context

The plugin has a PHP side (rendering, REST, settings) and a TypeScript side (the block editor UI and the front end). The code should look the same whoever writes it, and problems should surface before review. wordpress.org reviews plugins against its own rules (ADR 0001). The shipped zip should contain only what a site runs.

## Decision

- **TypeScript** for all JavaScript, built with `@wordpress/scripts`. It handles `block.json`, script modules and WordPress's dependency extraction.
- **Biome** lints and formats TypeScript, JSON and CSS.
- **PHPCS with the WordPress Coding Standards** lints PHP, and **PHPStan** type-checks it.
- **Plugin Check**, wordpress.org's own checker, runs in CI against the built plugin.
- **A convention check fails on any JavaScript or TypeScript translation call without the plugin's text domain.** Neither Biome nor Plugin Check checks these, and a wrong domain leaves the string untranslated without any error.
- One command runs every linter and type check, and another applies the formatters. CI runs the same command.
- **Production code and its unit tests share one source tree.** Everything else that only serves tests lives under `test/` (ADR 0005). The zip leaves out spec files and `test/`, and holds only production code and built assets.
- Versions are pinned and kept current (ADR 0006).

## Alternatives considered

- **ESLint, Prettier and Jest from `@wordpress/scripts`.** They include WordPress-specific lint rules, but they are slower and differ from the maintainer's other projects.
- **ESLint alongside Biome, for the translation rules only.** Official rules, but a second linter to configure and update for one check.
- **Vite for the build.** Faster, but it needs custom work for block registration, script modules and dependency extraction, which `@wordpress/scripts` provides.

## Consequences

- Other WordPress-specific JavaScript lint rules aren't enforced. A rule worth having becomes another convention check.
- Spec files hold test classes, which the WordPress Coding Standards' file-naming rules don't expect, so they use a test-specific PHPCS ruleset.
- Lint and formatter updates can report new issues. Those dependency updates fail CI until the code is fixed on the branch.
