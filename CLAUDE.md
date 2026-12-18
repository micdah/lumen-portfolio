# Lumen Portfolio

A WordPress plugin with a Gallery block and a Posts block, driven by shared templates.

## Docs

- [docs/project.md](docs/project.md): goals, mantras, features and scope.
- [docs/design.md](docs/design.md): how the admin, the editor and the site look and behave.
- [docs/roadmap.md](docs/roadmap.md): milestones and their status. A milestone's pull request marks it done.
- [docs/adr/](docs/adr/README.md): decisions and the rules changes must keep. Read the relevant ADR before changing behaviour it covers, and follow the authoring and coherence rules in its README. Don't work around an ADR: changing one needs the owner's agreement and an amended ADR in the same change.

## Workflow

- Each milestone: plan, implement, then an independent review (the `final-reviewer` agent where available). Address the findings worth acting on and report the rest.
- Tests follow ADR 0005; read it before writing or running tests.
- Clean room: never copy code, markup, styles, assets or wording from other plugins (see "Inspirations" in docs/project.md). Build from docs/design.md.
- Conventional-commit prefixes (`feat:`, `fix:`, `docs:`, `chore:`, …) for commit subjects and pull request titles.

## No process references

Code, comments, test names, commit messages and docs never refer to how they came about: no phases, iterations, reviews, "for now" or "v1". Someone who never saw that process must understand the repository on its own. The only decision reference allowed is an ADR number ("ADR 0002").
