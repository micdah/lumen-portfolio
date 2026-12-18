# Lumen Portfolio

Lumen Portfolio is a WordPress plugin for photography portfolios. It adds a Gallery block and a Posts block. Galleries take their look from shared templates and their images from FileBird folders or hand-picked media, so a portfolio stays current without editing pages.

## Problem

With typical gallery blocks, every block repeats the same settings, so changing a layout or a gap means editing every block. Images are picked per block, so adding, replacing or removing a photo means editing each gallery that shows it. FileBird's own gallery block follows its folders, but has few options and rendering bugs in some layouts.

## Goals

- Create a gallery page in a few clicks: pick a template, pick folders, done.
- Change the look of every gallery in one place.
- Galleries follow their FileBird folders without page edits.

## Mantras

These principles guide design and implementation.

- **Visually pleasing:** for visitors and for the people who run the site.
- **Simple:** easy to set up, with good defaults so little needs changing.
- **Fast:** visitors load only what they see, scripts load only on pages with a block, and galleries with thousands of images stay smooth.
- **Accessible:** WCAG 2.2 level AA, full keyboard use, screen readers and reduced motion.
- **Never lose content:** saved blocks survive updates, a deleted template or a removed FileBird. They never cause an error, keep their settings, and recover when what they depend on returns.

## Platform

Published on wordpress.org (ADR 0001).

## Features

### Settings

- **Image sizes:** Lumen Small, Lumen Medium and Lumen Large, by default 500, 1920 and 3840 px on the longest edge. The user chooses which are used and can change their dimensions. Images use `srcset`, so browsers pick the right file.
- **Regenerate:** shows how many images lack the chosen sizes and creates them in the background. Until then, the nearest existing size is used.
- **Default template** for each block type.

### Templates

Shared settings for a block type, linked rather than copied (ADR 0002).

- Each template has a name and a description to help when choosing one.
- The editor shows which settings come from the template and which are overridden, and any override can be reset.
- The templates screen shows where each template is used.

### Gallery block

- **Source:** hand-picked media (in manual order), or one or more FileBird folders. Images in several folders appear once.
- **Media:** images and videos.
- **Layouts:** grid, justified and masonry, each with its own settings (gap, columns or row height). Layouts adapt per device at the theme's breakpoints.
- **Sort:** by title, file name, date or manual order, ascending or descending, or random. Random order is fresh on every page view, even behind page caches (this needs JavaScript; without it, a cached page keeps one order).
- **Pagination:** none, Load more, numbered pages or infinite scroll. Images always lazy-load. The first page is server-rendered HTML, so it works without JavaScript and search engines can read it.
- **Hover effects:** zoom, colour (greyscale until hovered, or a tint) and details (hidden, on hover or always shown), combined freely.
- **Lightbox** (on by default): full screen with a dark or light backdrop; animated opening, closing and navigation; zoom, download, filmstrip, caption and EXIF details, and right-click protection (a deterrent only); keyboard and touch navigation; deep links to each image.

### Posts block

For gallery overview pages: each tile links to a post that holds a gallery.

- **Source:** posts of any public post type (Posts by default), shown by their featured image. Posts without a featured image are skipped.
- **Filters:** categories and tags. With no filter, all posts show. Otherwise a post shows if it is in any selected category or has any selected tag.
- Layout, sort, pagination and hover settings are the same as in the Gallery block. Clicking a tile opens the post; there is no lightbox.

### FileBird integration

Optional and read-only (ADR 0003).

## Out of scope

- Shortcodes, the classic editor and page builders.
- Importing from other gallery plugins.
- Uploading or editing media; WordPress and FileBird already do this.

## Inspirations

Other plugins set the quality bar, for example [Visual Portfolio](https://www.visualportfolio.com/) for the polish of its galleries and lightbox. Lumen Portfolio is a clean-room implementation: its design comes from [design.md](design.md), and no code, markup, styles, assets or wording are copied from other plugins.

- [wp-upload](https://github.com/micdah/wp-upload): a justified grid over 50,000 items (the full ordered list of ids and sizes, with full data loaded only for visible items), keyboard support and accessibility, and its lightbox.

## Way of working

- **Depth first:** each roadmap milestone delivers a complete, installable plugin, as one pull request, before the next one starts. Reviews stay small, and the roadmap can change between milestones. The workflow for each milestone is in [CLAUDE.md](../CLAUDE.md).
- **Docs:** [design.md](design.md) describes the UI, [roadmap.md](roadmap.md) tracks the milestones, and [adr/](adr/README.md) records the decisions.
