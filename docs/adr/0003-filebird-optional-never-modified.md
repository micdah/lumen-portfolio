# 0003 — FileBird is optional and never modified

## Context

Many photographers organise their media library in FileBird folders. A gallery linked to a folder stays current without page edits: adding, replacing or removing an image in the folder updates every gallery that shows it. FileBird is a third-party plugin, its internals change between releases, and many sites don't use it. It has a free edition (Lite) and a paid one (Pro).

## Decision

- **FileBird is optional.** Without it, galleries use hand-picked media, and no folder UI is shown.
- **FileBird is never modified.** The plugin writes nothing to FileBird: no tables, options or schema changes, not even an index. It reads folders and their contents through FileBird's public functions where they exist, and otherwise with read-only queries.
- **Only what Lite offers is used,** so the integration works on both editions.
- **Folder contents are read live.** A change to a folder shows in its galleries on the next render. Any cache is invalidated by folder changes.
- **When FileBird is missing** (deactivated or uninstalled), or doesn't offer what the plugin reads, a gallery with a folder source renders empty on the site, and the editor shows a notice. The block keeps its folder settings, so the gallery returns when FileBird does.

## Alternatives considered

- **Copying folder contents into the block when saved.** Stable, but it loses the live link that makes folders worth supporting.
- **FileBird's internal REST routes.** Undocumented, and they change between releases.

## Consequences

- FileBird's own UI and upgrades are unaffected.
- The plugin depends on FileBird's public functions and its table layout, and must detect both. Compatibility is tested against one pinned FileBird version (ADR 0005), which is kept current (ADR 0006).
