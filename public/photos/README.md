# Holding and winner photos

1. Copy real photos into `public/photos` (subfolders are supported).
2. From the React project folder, run `pnpm photos:refresh`.
3. Reload the app, or run `pnpm build` to include the updated collection in a production build.

Supported formats: JPG, JPEG, PNG, WebP, AVIF, GIF, and SVG. Filenames can contain spaces and non-English characters. The holding slideshow uses ten summer Christmas illustrations, `placeholder-03.png` through `placeholder-12.png`. Keep the original twelve `placeholder-*.svg` files as source artwork; separate accent layers still use some of them.

## Illustrations and the closing slideshow

Press **H** from any presentation slide to show the illustrations. Press **H** or **Escape** to return to the same slide and reveal position.

Real photos play after the completed final results. Press **Space**, **Right Arrow**, **Page Down**, or click the slide background to start them. Press **H** or **Escape** to return to the results. If no real photos are available, the results stay visible with a notice.

Press **T** during either slideshow to hide or show the title and on-screen hints. The presentation honors the browser's reduced-motion preference.

The refresh script separates images by filename: names starting with `placeholder-` are illustrations; every other supported image belongs to the closing photo slideshow. The prefix check is case-insensitive and applies inside subfolders. When the same illustration stem has multiple formats, PNG takes priority over other raster formats and SVG. The twelve shipped root SVGs are excluded from the holding slideshow, including the winter scenes numbered 01 and 02. If no illustration files are found, the manifest retains the ten summer PNG paths.

The ten presentation PNGs are 3840 × 2160 lossless RGB exports. ImageGen supplied 1672 × 941 originals, and the user approved careful 4K upscaling. Untouched generated originals, scene descriptions, exact prompts, and export instructions are kept in [artwork/holding](../../artwork/holding/README.md). These exports improve display sizing but do not claim native 4K source detail.

## Contestant portraits

Start a photo's filename with the contestant's number: `01.jpg`, `1.jpg`, `25 Brendon.png`, or `41-Daniel.png`. Numbers 1–65 are stored as 01–65; names alone are not matched. Numbered portraits also remain in the closing slideshow.

When two files match the same contestant number, the first path in deterministic character order wins and the script reports the duplicate. The ordering is independent of the computer's language or locale.

Winners without a numbered photo use the first real photo in that same path order as a temporary fallback (currently `Brad Ennis.png`). When there are no real photos, the fallback is `placeholder-03.png`.

The script generates `src/data/photos.js` as a JavaScript module. Do not edit that generated file directly: add, remove, or rename images here, then run `pnpm photos:refresh` again. Each path segment is URL-encoded, and URLs honor Vite's configured deployment base path. The script uses Node's built-in modules and needs no additional dependencies.
