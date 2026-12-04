# Gold Grand Prize winner celebration

Generated with the built-in ImageGen tool from the approved concept in `output/imagegen/grand-prize-winner/grand-prize-winner-gold-concept.png`. The original winner illustration and Crown Perth prize card remain live, separate images; the mockup is not used as a flattened slide.

- `celebration-stage.png`: 1672 × 941 opaque charcoal stage, burgundy curtains, warm spotlights and floor. No lettering or foreground artwork.
- `gold-winner-letters.png`: 2172 × 724 RGBA foil balloon lettering. Native transparent canvas retained; CSS crop metadata is in `src/data/grandWinnerArtwork.js`.
- `gold-balloon-cluster.png`: 1024 × 1536 RGBA, gold and pearl balloons with a gold star and curling ribbons. Mirrored for the other side, preserving alpha.
- `congratulations-card.png`: 1672 × 941 burgundy keepsake card with gold cursive lettering and trim.

Exact final prompts are in the corresponding `*-prompt.txt` files. The small GRAND PRIZE label, portrait frame, glints and perimeter confetti are independent live elements. The Grand Prize winner alone selects these layers. GSAP starts its continuing letter/card movement, confetti and glints after the entrance; holding and hidden tabs pause them, and reduced motion uses the static composition.

`output/qa/grand-prize-winner-preview.html` renders the production component without changing event results. It includes ordinary/Grand Prize switching, replay and pause controls; `?motion=reduce` exercises the static preference branch only in that preview.
