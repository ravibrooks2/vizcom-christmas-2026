# Holding and winner photos

1. Copy staff portraits and slideshow extras into `public/ai-staff-members` (subfolders are supported).
2. From the React project folder, run `pnpm photos:refresh`.
3. Reload the app, or run `pnpm build` to include the updated collection in a production build.

Supported formats: JPG, JPEG, PNG, WebP, AVIF, GIF, and SVG. Filenames can contain spaces and non-English characters. Store source images in `public`, because `pnpm build` replaces `dist`. Vite copies `public/ai-staff-members` into `dist/ai-staff-members` during the build. Keep the original `placeholder-*` illustrations in `public/photos` as source artwork; separate accent layers still use some of them.

## Illustrations and the closing slideshow

Press **H** from a presentation slide to pause. Ordinary pauses show the presentation title; the intermission retains its own scene. Press **H** or **Escape** to return to the same slide and reveal position.

Real photos play after the completed final results. Press **Space**, **Right Arrow**, **Page Down**, or click the slide background to start them. Press **H** or **Escape** to return to the results. If no real photos are available, the results stay visible with a notice.

Press **T** during holding mode to hide or show the title and on-screen hints. The presentation honors the browser's reduced-motion preference.

When `public/ai-staff-members` contains images, that folder supplies the closing slideshow and contestant portraits. All supported images are included in the closing slideshow, including unnumbered extras. Files in `public/photos` do not enter that slideshow while the staff collection is present. If the staff folder is absent or empty, the refresh script uses the original `public/photos` collection.

In `public/photos`, names starting with `placeholder-` remain illustrations; every other supported image belongs to the legacy photo collection. The prefix check is case-insensitive and applies inside subfolders. When the same illustration stem has multiple formats, PNG takes priority over other raster formats and SVG. The twelve shipped root SVGs are excluded from the illustration manifest, including the winter scenes numbered 01 and 02. If no illustration files are found, the manifest retains the ten summer PNG paths. These former holding illustrations remain project assets and are not displayed during ordinary pauses.

The ten presentation PNGs are 3840 × 2160 lossless RGB exports. ImageGen supplied 1672 × 941 originals, and the user approved careful 4K upscaling. Untouched generated originals, scene descriptions, exact prompts, and export instructions are kept in [artwork/holding](../../artwork/holding/README.md). These exports improve display sizing but do not claim native 4K source detail.

## Contestant portraits

In `public/ai-staff-members`, use the contestant's number as the complete filename before the extension: `01.jpg`, `1.jpg`, `25.png`, or `41.PNG`. Numbers 1–65 are stored as 01–65. Unnumbered names and filenames such as `25 Brendon.png` are slideshow extras only. Numbered portraits also remain in the closing slideshow. The legacy `public/photos` collection still accepts number prefixes such as `25 Brendon.png` and `41-Daniel.png`.

When two files match the same contestant number, the first path in deterministic character order wins and the script reports the duplicate. The ordering is independent of the computer's language or locale.

Winners without a numbered photo, or whose assigned photo fails to load, show their name and number with “Photo unavailable.” The manifest supplies no shared winner fallback: illustrations and unnumbered extras never substitute for a contestant's portrait, including when the legacy collection is used.

The script generates `src/data/photos.js` as a JavaScript module. Do not edit that generated file directly: add, remove, or rename images in the source folders, then run `pnpm photos:refresh` again. Each path segment is URL-encoded, filename casing is preserved, and URLs honor Vite's configured deployment base path. The script uses Node's built-in modules and needs no additional dependencies.
