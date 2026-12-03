# Balloon Celebration winner frame

The active frame uses three transparent PNG assets created with the built-in `image_gen` tool for this presentation. **winner-letters.png** places glossy blue, orange, and red foil letters spelling **WINNER** above the portrait. **balloon-cluster.png** supplies blue, orange, and red balloons at the upper-left and lower-right corners; **paper-streamers.png** adds matching curled paper streamers and small confetti pieces along the sides. The right-hand decorations mirror the same source assets. Exact prompts are saved in [balloon-generation-prompts.txt](balloon-generation-prompts.txt).

All three PNGs retain their original RGBA pixels and real alpha transparency. The crop metadata in `src/data/winnerFrameArtwork.js` clips empty transparent margins through CSS rather than editing the images. Coordinates below are source pixels, measured from the top-left; each crop is `[left, top, width, height]`.

| Asset | PNG dimensions | CSS crop |
| --- | --- | --- |
| `winner-letters.png` | 2172 × 724 | `[26, 88, 2121, 549]` |
| `balloon-cluster.png` | 1024 × 1536 | `[93, 12, 800, 1511]` |
| `paper-streamers.png` | 1024 × 1536 | `[187, 41, 625, 1447]` |

`WinnerPhotoFrame.jsx` composes these pieces around the complete winner illustration, with a rotating blue, orange, red, and warm-ivory gradient border, a luminous rim, and a restrained glow. The normal prize-and-winner pair, centred winner view, and image enlargement overlay reuse the same frame. Width-relative extensions in `winner-photo-frame.css` reserve 9% on each side, 18% above, and 9% below the portrait. The centred view measures the full decorated bounds; the enlargement overlay uses the same extension values to fit and centre the frame. Explicit image dimensions and crop aspect ratios reserve decoration space before decoding.

**gold-laurel.png** and [generation-prompt.txt](generation-prompt.txt) remain as unused artwork history from the earlier gold-laurel design. The old `top.svg` and `bottom.svg` are also unused source history. Those came from the user-supplied `1534030392.svg`: [Black vintage frame with gold flourishes](https://freesvg.org/black-vintage-frame-with-gold-flourishes), carrying a CC0 dedication and crediting leandrosciola's [Vintage Frame](https://openclipart.org/detail/304942/vintage-frame).
