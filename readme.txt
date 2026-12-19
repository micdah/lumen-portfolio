=== Lumen Portfolio ===
Contributors: micdah
Tags: gallery, portfolio, photography, grid, block
Requires at least: 7.1
Tested up to: 7.2
Requires PHP: 8.1
Stable tag: 0.2.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Photography portfolio galleries for the block editor: hand-picked photos in a clean, responsive grid.

== Description ==

Lumen Portfolio adds a Lumen Gallery block for photography portfolios. Pick photos from the media library, put them in order, and choose how many columns and how much space between them. The editor previews the gallery as visitors will see it.

= Gallery block =

* Hand-picked photos, added, removed and ordered in WordPress's own media dialog.
* A grid of square tiles, each photo centre-cropped to fill its tile.
* Columns and gap settings, and Wide or Full width alignment. Settings left at their defaults aren't stored in the block.
* On narrow screens, columns drop so photos stay large enough to see.
* A click on a photo opens the full-size image.
* Fast: images are lazy-loaded and served at the size each screen needs, and the gallery loads no scripts.
* Works without JavaScript and can be read by search engines, because galleries are rendered on the server.
* Keyboard accessible, with a visible focus outline on every photo.
* If a photo is deleted from the media library, the gallery leaves it out, and the editor offers to remove it.

= Coming next =

Lumen Portfolio is in active development. Shared templates, FileBird folders as a gallery source, justified and masonry layouts, and a full-screen lightbox are planned.

= Source code =

The plugin's JavaScript and stylesheets in `build/` are compiled from the TypeScript and CSS in `src/`. The full source and its build tools are public at [github.com/micdah/lumen-portfolio](https://github.com/micdah/lumen-portfolio). To build them, run `npm ci` and then `npm run build`.

== Installation ==

1. Install the plugin from the Plugins screen, or upload the zip under Plugins → Add New Plugin → Upload Plugin.
2. Activate it.
3. In the block editor, add the Lumen Gallery block and choose "Select from media".

== Frequently Asked Questions ==

= Which images can a gallery show? =

Images from the media library. Video support is planned.

= Why do my galleries show fewer columns than I chose? =

Columns drop when the gallery is too narrow for them, so each photo stays large enough to see. Choose Wide or Full width in the block toolbar to give the gallery more room.

= Does the plugin send data anywhere? =

No. It makes no external requests.

== Changelog ==

= 0.2.0 =
* New: the Lumen Gallery block, with hand-picked photos in a grid, column and gap settings, Wide and Full width alignment, and a live editor preview.

= 0.1.0 =
* The plugin installs and activates. It has no features yet.
