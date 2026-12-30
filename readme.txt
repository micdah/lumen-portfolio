=== Lumen Portfolio ===
Contributors: micdah
Tags: gallery, portfolio, photography, grid, block
Requires at least: 7.1
Tested up to: 7.2
Requires PHP: 8.1
Stable tag: 0.3.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Photography portfolio galleries for the block editor: hand-picked photos in a responsive grid, styled by shared templates.

== Description ==

Lumen Portfolio adds a Lumen Gallery block for photography portfolios. Pick photos from the media library, put them in order, and give the gallery its look from a shared template. Change the template, and every gallery that uses it changes too. The editor previews the gallery as visitors will see it.

= Gallery block =

* Hand-picked photos, added, removed and ordered in WordPress's own media dialog.
* A grid of square tiles, each photo centre-cropped to fill its tile.
* Columns and gap settings, and Wide or Full width alignment. A gallery stores only the settings it changes.
* On narrow screens, columns drop so photos stay large enough to see.
* A click on a photo opens the full-size image.
* Fast: images are lazy-loaded and served at the size each screen needs, and the gallery loads no scripts.
* Works without JavaScript and can be read by search engines, because galleries are rendered on the server.
* Keyboard accessible, with a visible focus outline on every photo.
* If a photo is deleted from the media library, the gallery leaves it out, and the editor offers to remove it.

= Templates =

* Templates hold a gallery's look: columns and gap. Galleries link to a template rather than copying it, so a change to the template shows in every gallery that uses it.
* Manage templates under Lumen Portfolio → Templates, with a live preview of the newest photos in the media library.
* Choose the template new galleries start with under Lumen Portfolio → Settings.
* In the editor, pick a template, change any setting for one gallery, and see which settings differ from the template, with a reset for each.
* Save a gallery's look as a new template, or unlink it to keep its settings without a template.
* The templates screen shows where each template is used, including drafts, trashed posts, patterns and widgets, and a template in use can't be deleted.
* If a gallery's template is missing, for example in content from another site, the gallery still shows, with its own settings over the plugin defaults.
* Only administrators manage templates; anyone who edits posts can choose one.

= Coming next =

Lumen Portfolio is in active development. FileBird folders as a gallery source, justified and masonry layouts, and a full-screen lightbox are planned.

= Source code =

The plugin's JavaScript and stylesheets in `build/` are compiled from the TypeScript and CSS in `src/`. The full source and its build tools are public at [github.com/micdah/lumen-portfolio](https://github.com/micdah/lumen-portfolio). To build them, run `npm ci` and then `npm run build`.

== Installation ==

1. Install the plugin from the Plugins screen, or upload the zip under Plugins → Add New Plugin → Upload Plugin.
2. Activate it.
3. Optionally, add a template under Lumen Portfolio → Templates and make it the default for new galleries.
4. In the block editor, add the Lumen Gallery block and choose "Select from media".

== Frequently Asked Questions ==

= Which images can a gallery show? =

Images from the media library. Video support is planned.

= Why do my galleries show fewer columns than I chose? =

Columns drop when the gallery is too narrow for them, so each photo stays large enough to see. Choose Wide or Full width in the block toolbar to give the gallery more room.

= Does the plugin send data anywhere? =

No. It makes no external requests.

== Changelog ==

= 0.3.0 =
* New: shared gallery templates, linked rather than copied, with a templates screen, a live preview, a default template in Settings, overrides with reset in the editor, a where-used list, and a fallback for missing templates.

= 0.2.0 =
* New: the Lumen Gallery block, with hand-picked photos in a grid, column and gap settings, Wide and Full width alignment, and a live editor preview.

= 0.1.0 =
* The plugin installs and activates. It has no features yet.
