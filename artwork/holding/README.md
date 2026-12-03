# Western Australian Christmas holding artwork

Created on 2026-12-01 with the **built-in imagegen tool**, using each original SVG scene (rendered for reference) and the newly generated beach scene as a style reference. The subjects and broad layouts match the original illustrations; the artwork has been recreated with detailed foliage, fabrics, timber, ornaments, and warm summer lighting.

## Resolution and exports

All ten generated originals are **1672 × 941** RGB PNGs and remain untouched in [originals/](originals/). The user explicitly approved **upscaling to 3840 × 2160** for the event display. The slideshow PNGs are upscaled 4K exports, rather than native 4K generations. Upscaling cannot create true source detail.

[Export script](../../scripts/render-holding-art.mjs) uses Lanczos3 with a very small center crop for the aspect-ratio difference, restrained luminance sharpening, and lossless 24-bit RGB PNG encoding. There is no palette reduction or JPEG compression. Generated originals stay outside `public/` so the production build contains only presentation copies.

Regenerate presentation copies with `node scripts/render-holding-art.mjs` when Sharp is installed, or pass a node_modules directory containing Sharp as the first argument. Then run `pnpm photos:refresh` and `pnpm build`.

## Scenes

| ID | Scene | Presentation export | Source |
| --- | --- | --- | --- |
| 03 | Christmas gifts and baubles | [4K PNG](../../public/photos/placeholder-03.png) | [Generated original](originals/placeholder-03.png) |
| 04 | Western Australian beach Christmas | [4K PNG](../../public/photos/placeholder-04.png) | [Generated original](originals/placeholder-04.png) |
| 05 | Swan River Christmas picnic | [4K PNG](../../public/photos/placeholder-05.png) | [Generated original](originals/placeholder-05.png) |
| 06 | Perth native garden Christmas | [4K PNG](../../public/photos/placeholder-06.png) | [Generated original](originals/placeholder-06.png) |
| 07 | Perth backyard Christmas barbecue | [4K PNG](../../public/photos/placeholder-07.png) | [Generated original](originals/placeholder-07.png) |
| 08 | Coastal Christmas campsite | [4K PNG](../../public/photos/placeholder-08.png) | [Generated original](originals/placeholder-08.png) |
| 09 | Christmas harbour | [4K PNG](../../public/photos/placeholder-09.png) | [Generated original](originals/placeholder-09.png) |
| 10 | Red-dirt Western Australian Christmas | [4K PNG](../../public/photos/placeholder-10.png) | [Generated original](originals/placeholder-10.png) |
| 11 | Christmas jetty and beach picnic | [4K PNG](../../public/photos/placeholder-11.png) | [Generated original](originals/placeholder-11.png) |
| 12 | Gum forest Christmas picnic | [4K PNG](../../public/photos/placeholder-12.png) | [Generated original](originals/placeholder-12.png) |

The snowy evergreen grove (01) and snowy village (02) were intentionally not recreated and are excluded from the holding-screen rotation. All original SVGs remain in `public/photos/` as source material; the separately extracted presentation lights and accents keep working.

The exact final prompt for every image, references, source paths, and export paths are saved in [manifest.json](manifest.json). The slideshow continues to use pre-decoded images with its existing 1.8-second crossfade and text toggle.

