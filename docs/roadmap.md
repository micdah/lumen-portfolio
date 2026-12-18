# Roadmap

Milestones in order, following "Way of working" in [project.md](project.md). Each merges through a pull request gated by `CI Test`. From the grid gallery on, each ends with a plugin that does something useful.

**Design mock.** The [interactive mock](https://claude.ai/artifact/RLP4rVWSGTZqbxYu43y8Qm) (private to the maintainer) and its snapshots in [design/mock/](design/mock/) show the target screens. They are reference visuals only: [design.md](design.md) applies where they differ. Each milestone's plan names the screens it builds from.

Status: ✅ done · ⬜ planned

| Milestone | Usable at the end | ADRs | Status |
| --- | --- | --- | --- |
| **Foundations** | An installable plugin without features, in the public GitHub repository. Linting, convention checks, unit and integration tests, the Docker stack, Plugin Check (with a minimal `readme.txt`), `CI Test` and `CI Build` all run, and Renovate is configured. | 0001, 0004, 0005, 0006 | ✅ |
| **Grid gallery** | A Gallery block with hand-picked media in a grid, with gap and column settings and a live editor preview. Rendered on the server, with native lazy loading and `srcset`; a click opens the full image. The block stores only the settings someone sets. Then submitted to wordpress.org to reserve the slug. | 0001; new: rendering and front-end scripts | ⬜ |
| **Templates** | Gallery templates in the admin with a live preview, a default template on a new Settings screen, linked blocks, override dots and reset, a where-used list with refused delete, and the missing-template fallback. | 0002 | ⬜ |
| **FileBird folders** | Folders as a gallery source, with the folder picker, subfolders, live contents (newest first until sorting arrives), FileBird's status in Settings, and the FileBird-missing state. | 0003 | ⬜ |
| **Justified and masonry** | Both layouts, plus responsive values: derived for tablet and phone, with optional per-device values at the theme's breakpoints. Decides how per-device values combine with templates and overrides. | 0001, 0002 | ⬜ |
| **Lightbox** | A full-screen lightbox, on by default, with a dark or light backdrop, fading controls, keyboard and touch navigation, zoom, deep links and animations. | New: lightbox | ⬜ |
| **Large galleries** | Load more, numbered pages and infinite scroll, with shaped placeholders and retry, smooth with thousands of images. The lightbox and deep links reach images that aren't loaded yet. | Amends the rendering ADR | ⬜ |
| **Sort and hover** | Every sort order, including random shuffled per page view, and the combinable hover effects. | | ⬜ |
| **Lightbox panels** | Filmstrip, details (caption and camera data), download and the right-click deterrent, as panels that make room. | | ⬜ |
| **Image sizes** | Lumen Small, Medium and Large in Settings, the missing-sizes count and background regeneration. | 0001 | ⬜ |
| **Posts block** | Posts by featured image, with post type, category and tag filters, sharing the gallery's layout, sort, pagination and hover, and Posts templates. | 0002 | ⬜ |
| **Video** | Videos in galleries, as tiles and played in the lightbox. Needs a design first. | | ⬜ |
| **Product README** | The README becomes a product page: logo, badges, an animated demo, why Lumen Portfolio, and a tour of its features with screenshots of the real plugin, before the technical details. These screenshots replace the design mock: its link and `docs/design/mock/` are removed. | | ⬜ |
| **Renovate** | The Renovate GitHub App is installed, so Renovate keeps every pin current. It starts once the features are built, so dependency updates don't interrupt feature work. | 0006 | ⬜ |
| **wordpress.org release** | A complete `readme.txt`, the directory assets, and the workflow that publishes a chosen release to the directory. | 0006 | ⬜ |
