# Western Australian summer draw artwork

Seven separate transparent PNG elements created on 2026-12-02 with the built-in `image_gen` tool, with transparency enabled. These are production illustrations for the mystery teaser, eligibility rules, regular-prize gallery, individual winner decisions, and the no-value entry ticket on the choice summary.

The original generated pixels and native alpha transparency are preserved. The PNGs are not full-screen slide backgrounds and have not been enlarged to claim native 4K detail. `src/data/summerDrawArtwork.js` records native dimensions and `[left, top, width, height]` crop metadata; `SummerIllustration.jsx` clips transparent margins in CSS without altering the files. The app preloads the elements during the opening.

| File | Native pixels | Purpose |
| --- | --- | --- |
| [mystery-box.png](mystery-box.png) | 1254 × 1254 | Closed blue mystery gift with orange bow, question mark, and sunglasses |
| [keep-shield.png](keep-shield.png) | 1254 × 1254 | Original friendly shield, retained as a backup |
| [take-it-handshake.png](take-it-handshake.png) | 1254 × 1254 | Gold handshake with emerald velvet sleeves for the TAKE IT choice |
| [entry-ticket.png](entry-ticket.png) | 1536 × 1024 | Orange GRAND PRIZE ENTRY ticket with no monetary amount |
| [stopwatch.png](stopwatch.png) | 1254 × 1254 | Blue stopwatch with an empty face for the live countdown |
| [summer-corner.png](summer-corner.png) | 1536 × 1024 | Eucalyptus, bottlebrush, beach parasol, sunhat, sunglasses, gifts, and bauble |
| [win-prize.png](win-prize.png) | 1254 × 1254 | Gift on a number-one podium for the regular-prize rule |
| [redraw-prize.png](redraw-prize.png) | 1254 × 1254 | Gift with curved redraw arrows and caution badge |

The exact prompts, keyed to the asset names used in the source, are in [generation-prompts.txt](generation-prompts.txt). Generation is a one-off authoring step and is not part of the production build.

The TAKE IT handshake was added on 2026-12-03 using the built-in `image_gen` tool with transparency enabled. Its metallic gold and emerald velvet match the later vault artwork. The original PNG and alpha are preserved; only transparent margins are clipped in CSS. Its exact prompt is in [take-it-handshake-prompt.txt](../../../output/imagegen/take-it-handshake-prompt.txt).

The palette is cobalt blue, vivid orange, festive red, and warm ivory, with dimensional material shading and crisp cutout edges. This set depicts a hot December in Western Australia: no snow, frost, icicles, snowmen, snowy trees, winter clothing, pine/fir scenery, or cold-weather Christmas assets. It reveals no crown, hotel, resort, grand-prize item, or prize amount.

Slide headings, instructions, contestant names, option labels, question-mark accents, and timer digits remain live HTML/CSS, keeping them crisp on the shared 3840 × 2160 presentation canvas. The ticket's lettering and the podium's number are part of their PNGs. The new slides retain the existing gradient and vector decorations; they do not stretch a generated mockup over the display. The later grand-prize reveal keeps its separate native 3840 × 2160 lossless background rendered from the editable vector master in `public/backgrounds/`, documented in [the grand-prize artwork README](../grand-prize/README.md).
