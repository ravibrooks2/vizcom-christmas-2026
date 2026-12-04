# Decision portrait frame

`contestant-photo-frame.png` is the original 1610 × 977 RGBA output from the built-in ImageGen tool. Its outside and photograph opening retain native transparency. The exact generation prompt is saved alongside it.

`DecisionPortrait` overlays this asset on the selected contestant's numbered image. The opening is positioned by `src/data/decisionPhotoFrameArtwork.js`; the image uses `object-fit: contain` to retain the photograph and its embedded caption. The frame sits to the left of the decision countdown on desktop and above it on narrow screens. It is preloaded with the presentation artwork.
