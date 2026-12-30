# Architecture Decision Records

Each ADR records one decision: what was decided, why, and the rules that later changes must keep. Refer to them as "ADR 0002".

## What an ADR holds

- **Context:** the forces and constraints behind the decision.
- **Decision:** the concept and its rules, stated as current fact. A rule is an invariant a future change must keep.
- **Alternatives considered:** options that were rejected, with the reason.
- **Consequences:** the trade-offs accepted.

An ADR leaves out what the code or another doc already says: field and attribute shapes, routes, configuration keys and defaults, package versions, tuning values, UI wording, and lists of tests or scripts. An order of magnitude is fine where the magnitude is the decision.

Test for each sentence: if it changed, would that be a new decision? If not, it doesn't belong in an ADR.

## Authoring rules

- Edit an ADR only when a decision or one of its rules changes. Building out a feature within the rules needs no ADR edit. ADRs are edited in place; git keeps their history.
- Add an ADR only for a new concept that no existing ADR covers.
- Prefer a few concept-level ADRs to many narrow ones, and merge ADRs that describe one concept.
- Never write a rule that forces ADR edits on routine changes.
- Every ADR here is a decision in force. There are no proposed, rejected or superseded records.

## Numbering and replacing

Numbers are never reused. To reverse a decision, rewrite its ADR in place and move the old decision into its alternatives. When a new concept replaces an old one, add the new ADR, move the old decision into its alternatives, and delete the old ADR; its number stays retired.

## Coherence rule

Whenever an ADR is added, changed or removed:

1. Re-read all ADRs and fix any that contradict each other.
2. Check the other docs ([project.md](../project.md), [design.md](../design.md), [roadmap.md](../roadmap.md), [CLAUDE.md](../../CLAUDE.md)), the tests and the code against the change. Raise every discrepancy and decide how to resolve it: update the work, amend the ADR, or accept it and note it. Never fix it silently.

A code or doc change that contradicts an ADR either changes course or comes with an amended or new ADR in the same change.

## Index

| #    | Title                                                                               |
| ---- | ----------------------------------------------------------------------------------- |
| 0001 | [Distribution and platform](0001-distribution-and-platform.md)                      |
| 0002 | [Templates are linked by reference](0002-templates-linked-by-reference.md)          |
| 0003 | [FileBird is optional and never modified](0003-filebird-optional-never-modified.md) |
| 0004 | [Project layout and tooling](0004-project-layout-and-tooling.md)                    |
| 0005 | [Testing strategy](0005-testing-strategy.md)                                        |
| 0006 | [CI, releases and dependency updates](0006-ci-releases-and-dependencies.md)         |
| 0007 | [Rendering and front-end scripts](0007-rendering-and-front-end-scripts.md)          |
| 0008 | [Typed data in PHP](0008-typed-data-in-php.md)                                      |
