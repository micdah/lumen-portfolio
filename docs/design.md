# Design

How Lumen Portfolio looks and behaves for site editors and visitors. The features are listed in [project.md](project.md), and the rules that must not change without a new decision are in the [ADRs](adr/README.md).

## Principles

- In the admin and the editor, follow WordPress's own look. The plugin adds no visual style of its own there.
- On the site, follow the theme: fonts, colours and widths come from the theme, except inside the lightbox.
- Every control works with a keyboard and a screen reader, and every animation stops under reduced motion.

## Admin

- A **Lumen Portfolio** menu holds Templates and Settings.
- **Templates** lists each block type's templates, with a tab per block type once there is more than one. Each row shows a small preview, the name and description, where the template is used, and a badge on the default template.
- **Template names** are unique for each block type, whatever their case. A name already taken is refused on the name field, here and when saving a gallery as a new template, which suggests a free name.
- **Where a template is used** opens from its count: a dialog lists every place, with its status, linking to where it is edited.
- **Deleting a template in use** is refused, with the same list (ADR 0002). Deleting an unused template asks for confirmation; for the default template, it says new blocks will then use the plugin defaults.
- **Editing a template** shows the form beside a live preview, or above it on narrow screens. The preview uses the newest images in the media library, or a chosen folder when FileBird is active. Without images, coloured tiles stand in for them, as in the list's small previews. A notice says how many places the change affects.
- **Template settings** use the same dot and Reset as block overrides: a dot marks a setting the template sets, and Reset returns it to the plugin default.
- **Settings** holds the default template for each block type, FileBird's status, and the image sizes with a count of images missing them. Missing sizes are created by a background job that can be paused.

## Block editor

- **Live preview:** the block shows the real gallery, and it matches what visitors see.
- **Template panel:** at the top of the inspector, with a template picker and an info button that describes the template and how the block links to it, in a tooltip or when pressed. Below are a link to edit the template in the admin, saving the block's settings as a new template, which asks for a name, and unlinking. Only those who manage templates see the first two.
- **Overrides:**
  - An overridden setting shows a blue dot before its label and a reset button. Settings that follow the template show no mark.
  - The template panel counts the overrides and can reset them all.
  - Switching to another template, or to none, keeps the overrides that still differ from it. The look may change, so a notice offers to undo it.
  - Unlinking needs no confirmation, since the gallery looks the same afterwards; a notice offers to undo it.
  - With several galleries selected, a change applies to each from its own template, and undoing it restores each. Images are edited one gallery at a time.
- **Source panel:** FileBird folders or media. Folders are chosen from a tree with checkboxes and an option to include subfolders, and they show as removable chips with their image counts. Without FileBird, only media is offered.
- **Responsive values:** settings are set for desktop. Tablet and phone derive smaller values from them (fewer columns, lower rows, smaller gaps) until someone sets values for that device with the device switcher.
- **Block toolbar:** shows the template in use, opens the folder picker, and offers Wide and Full width alignment, which give a gallery more room than the theme's content column.

## On the site

- **Grid:** square tiles, with each image centre-cropped to fill its tile. Columns drop on narrow screens, so tiles stay large enough to see.
- **Without the lightbox,** a tile links to the full-size image.
- **Loading:** placeholders take each image's real shape, so the layout doesn't jump when images arrive.
- **Hover:** by default the image zooms slightly and its details fade in. Keyboard focus shows the same effect as hover.
- **Pagination:** Load more is the default and shows how many of the images are visible. A failed load replaces the loader with a retry button.

## Lightbox

- **Dark by default;** a template can switch it to light.
- **The image fills** as much of the screen as its shape allows.
- **Controls float over the image:** position, zoom, filmstrip, details, download, close, and previous and next arrows. They fade after a short idle time and return on pointer movement, a tap or a key press. Under reduced motion they don't fade.
- **Filmstrip and details** (caption and camera data) are closed by default and opened with their own buttons. An open panel makes room: the image shrinks to fit beside or above it instead of being covered.
- **Keyboard:** arrow keys move between images and Escape closes. Focus stays in the lightbox while it is open and returns to the tile when it closes.
- **Touch:** swipe sideways to move between images, swipe down to close, pinch or double-tap to zoom, and tap to show or hide the controls.
- **Deep links:** the URL names the open image, and Back closes the lightbox.

## Posts block

- Tiles always show the post's title and date on the image.
- Under the category and tag filters, the inspector sums up in one line which posts match and how many.

## Empty and error states

| State | What the editor shows | What visitors see |
| --- | --- | --- |
| New block | A choice of media, or folders when FileBird is active, and the template in use | Nothing |
| FileBird inactive | A warning naming the kept folders | Nothing |
| Deleted image | A warning counting the images no longer in the media library, offering to remove them from the gallery | The gallery without them |
| Missing template | A warning offering to choose a template or keep the block without one | The gallery with its own settings over the plugin defaults |
| Templates not loaded | An error offering to try again. The template and layout settings wait until it succeeds | The gallery as usual |
| Empty folder | A message to add images to the folder | Nothing |
| No matching posts | A message that no posts match the filters | Nothing |
