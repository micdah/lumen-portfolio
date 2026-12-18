# 0007 — Rendering and front-end scripts

## Context

A gallery's markup depends on things outside the block: its template (ADR 0002), the contents of its FileBird folders (ADR 0003), and the images still in the media library. Markup saved into post content would go stale as soon as any of these change, and every markup change would need a deprecation (ADR 0001).

Visitors should load only what they see, and scripts only on pages with a block (project.md). Search engines and visitors without JavaScript should still get the images. Site editors expect the editor preview to change as they move a slider, and to match the site.

## Decision

**Rendering**

- **Blocks are rendered on the server.** Saved content holds only the block's attributes. Markup can change freely. A change to the attributes still needs a deprecation (ADR 0001).
- **Attributes have no defaults in the block definition.** A stored attribute is an override, and a missing one inherits (ADR 0002). The server owns the settings: their defaults, ranges and resolution rules. Invalid or out-of-range stored values are corrected when resolved, never an error. The editor receives the defaults and ranges from the server and applies the same rules, so its preview resolves like the site.
- **The editor preview is rendered in the browser** from the same markup structure and the same stylesheet as the server, so changes show immediately. An integration test checks that the editor and the site lay out alike.
- **Images come from the media library's own sizes** with `srcset`, are lazy-loaded natively, and are sized for how they are cropped in their tile.

**Front-end scripts**

- **The server HTML is complete without JavaScript.** Images show, and a tile without the lightbox links to the full-size image. Scripts only enhance this HTML.
- **Scripts are plain TypeScript script modules**, enqueued only on pages that render a block, and only for the features that block uses. A block that needs no script loads none.
- **No front-end framework,** including WordPress's Interactivity API.

## Alternatives considered

- **Static markup saved by the block.** No PHP at render time, but templates, folders and deleted images couldn't take effect without re-saving every page, and every markup change would need a deprecation.
- **`ServerSideRender` for the editor preview.** Exactly the site's markup, but each change waits for a server round trip and the preview flickers.
- **Defaults in the block definition.** The editor would treat the default as a stored value, so "inherit" and "set to the default" couldn't be told apart, which the override model needs.
- **The Interactivity API.** WordPress's standard for front-end behaviour, and aware of client-side navigation. Its declarative model fits the lightbox's zoom and touch gestures, and paging through thousands of images, less well than direct code, and it adds a shared runtime to every page with a gallery.
- **Classic scripts.** Supported everywhere, but they load eagerly and share the global scope.

## Consequences

- Every page view runs PHP for each block. Page caches serve most visitors.
- The preview's markup and its settings resolution mirror the server's by hand. The layout test catches markup drift, and unit tests on both sides pin the resolution rules. Each new setting, and templates (ADR 0002), extend both.
- Features that must work behind page caches, such as a random order per view, need a script.
- Without a framework, front-end state, focus handling and history are written and tested in the plugin.
