# John's looping prize presentation

The four isolated John poses and fixed wrapped-gift display are native RGBA PNG outputs from the built-in ImageGen tool. Native pixels and transparency are retained; the slide crops empty pose margins in CSS. The four pose edits used the same approved `john-sony-bravia-illustrated-no-tree.png` as the likeness reference and explicitly preserved John's face, glasses, silver hair, smile, Santa hat and outfit.

- `john-01-welcome.png`: welcoming open-handed pose.
- `john-02-present-tv.png`: presents the television.
- `john-03-present-speaker.png`: gestures toward the speaker.
- `john-04-mystery-gifts.png`: gestures toward the wrapped surprises.
- `wrapped-prize-display.png`: the active fixed scene of fully wrapped gifts, including one large, flat television-shaped box on the burgundy plinth. No exposed products, logos or labels.

The existing Christmas tree, fireplace room and ribbon are reused. Only John’s pose layers change after the entrance. All four poses use the same floor baseline and display height, with modest changes of horizontal position. Each six-second interval holds a pose, then dissolves for 700 ms to the next; the complete loop takes 24 seconds. Holding mode and hidden tabs freeze the active phase; reduced motion shows the first pose. The slide waits for manual Next for as long as John is speaking. Product labels and the earlier exposed-product display are excluded from the slide.

The active built-in ImageGen prompts are saved in `john-pose-prompts.txt` and `wrapped-prize-display-prompt.txt`. The earlier `prize-display.png`, `speaker.png` and their prompts remain unused source history. `src/data/johnLoopArtwork.js` records the native dimensions, transparent-margin crops and fixed scene positions. All live image assets are included in startup preloading.
