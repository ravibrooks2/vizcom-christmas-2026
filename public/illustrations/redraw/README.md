# Redraw corner artwork

Independent transparent PNG assets generated with the built-in image_gen tool from the user-approved looping-arrow concept.

- [Gold clockwise looping arrow](redraw-gold-loop-arrow.png): 1254 × 1254 RGBA, reused beside the REDRAW heading.
- [REDRAW wordmark](redraw-title.png): 2172 × 724 RGBA, red faces with gold bevels.

Exact prompts: [arrow](redraw-gold-loop-arrow-prompt.txt), [wordmark](redraw-title-prompt.txt).

The assets appear only on redraw prize slides in a fixed, horizontally centred row near the top of the slide, including during number entry. The title and arrows are siblings of the slide content, outside the prize image's reveal and docking wrappers. The wordmark is larger, with enlarged arrows close beside it and aligned through the same horizontal centre. The row does not change the prize card dimensions. The prize retains its previous 30-screen-pixel downward offset independently.

The original intro and heading are visually hidden on redraw slides, retaining their measured rows to preserve card size and placement. Only the arrow images rotate: one clockwise turn every 12 seconds with linear GSAP easing, independently of the prize entrance and docking. Rotation pauses while the presentation or browser tab is hidden, resumes from the same phase and is disabled for reduced motion. The REDRAW wordmark stays stationary at the top centre.

Alpha greater than 12 bounds: arrow [93, 54, 1098, 1188]; wordmark [81, 152, 2108, 575]. Both images contain genuine transparency (alpha range 0–255).

Isolated browser QA: `output/qa/redraw-artwork-preview.html`. This preview uses production slide components and motion hooks without reading or modifying saved event results.
