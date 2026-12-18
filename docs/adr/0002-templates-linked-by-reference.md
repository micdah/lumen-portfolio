# 0002 — Templates are linked by reference

## Context

A portfolio has many gallery pages that should look alike. When every block holds its own copy of the settings, setting up a new page means repeating them, and changing a gap or a layout means editing every block. The source differs on every page: the images, folders or post filters are what make each page distinct.

## Decision

- **A template is a named set of settings.** Each block type has its own templates, holding only the settings that block uses.
- **Blocks link to a template; they don't copy it.** A change to a template shows on every block that uses it, immediately.
- **Each setting resolves in this order:** the block's override, then the template, then the plugin default. A template may leave a setting unset. Any override can be reset, so the setting resolves from the template again.
- **An override exists only while it differs from what the setting would inherit.** Setting a block's value to the inherited one (the template's, or the plugin default where the template leaves it unset) removes the override. A block can't pin a value to protect it from later template changes.
- **Templates hold appearance and behaviour, never the source.** The source is always set on the block.
- **Each block type has at most one default template.** A new block links to it. Without one, the block uses the plugin defaults.
- A block can switch to another template. **Unlinking a block copies the template's current values into the block as overrides,** so the block looks the same afterwards.
- **A template can't be deleted while anything references it.** References are counted conservatively: every post status, including drafts and trash, plus patterns and site-editor templates.
- **A missing template** (for example in imported content) never breaks a page. The block renders with its overrides on top of the plugin defaults, and the editor shows a warning.

## Alternatives considered

- **Shared templates across block types.** One list for gallery and posts pages, but each template would carry settings that one of its blocks ignores, which makes editing more complex.
- **Copying template settings into the block on insert.** Simple to render, but changes would no longer spread, which is the problem templates exist to solve.
- **A source in the template.** Handy for one overview reused on several pages, but it makes the override model harder to follow for little gain.
- **Unlinking to plugin defaults.** The gallery's look would change without warning.
- **Keeping overrides that equal the inherited value**, to pin a value against later template changes. More control, but a setting would show as overridden while it looks the same, which makes the indicator harder to trust.

## Consequences

- Rendering a block needs its template, so blocks are rendered on the server.
- Deleting a template needs a reference index that stays correct as content changes.
- Every new setting must fit the three-level resolution and its override UI.
