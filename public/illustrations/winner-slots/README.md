# Winner slot artwork

The festive garland and gift overlays are documented in [christmas-decorations.md](christmas-decorations.md), with their exact ImageGen prompts and approved concept under `artwork/winner-slot-christmas/`.

- `vizcom-crystal.png`: the approved diamond-cut orange Vizcom symbol with its left-pointing silver wedge and no wordmark. Original 1254 × 1254 RGBA PNG from the built-in image generator, copied without editing from `artwork/slot-symbol-options/01-vizcom-crystal.png`.

`WinnerSlotReel` places the complete PNG in an 80 × 80 SVG image within each 64 × 100 reel cell. Its transparent margins leave the painted logo about 56 units wide, centred with breathing room. The final row uses the same strip and exposure animation as the numeric rows. The app preloads the image, and reduced motion uses the same logo without spinning.
