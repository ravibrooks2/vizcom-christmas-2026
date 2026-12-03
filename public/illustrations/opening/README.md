# Opening slide artwork

PNGs created with the built-in imagegen tool. The approved welcome composition was selected on 2026-12-02 and refined in preview v6 with all four men smiling with teeth visible and revised top lettering. The original emblem and ribbon were created on 2026-12-01; the standalone Santa logo, both earlier Christmas team portraits, and the notice card were created on 2026-12-02. True alpha transparency is preserved; generated pixels are not resized or edited.

- [Approved welcome composition](vizcom-christmas-welcome.png): 1536 × 1024 px. The active opening artwork, copied unchanged from approved preview v6. Four illustrated team members smile with teeth visible and stand together with natural upright poses behind green, orange, red and blue presents. Matching cream serif lettering printed across the wrapping reads “Vizcom Christmas”; the top lettering says “Welcome to the”, the bottom ribbon says “Lucky Draw”, and small outer gift tags say “All prizes must go”. The entire composition appears immediately as one accessible heading. A 1152 × 1024 CSS frame omits side padding while preserving the complete painted ribbon and its tails. [Exact generation prompt](vizcom-christmas-welcome-prompt.txt).
- [Earlier illustrated Vizcom Christmas team](vizcom-christmas-team-illustrated.png): 1774 × 887 px. Preserved previous artwork with four team members in a polished painted style, Greg bald and John as Santa holding an orange “Vizcom” gift. No longer displayed on the welcome slide.
- [Original Vizcom Christmas team](vizcom-christmas-team.png): 1774 × 887 px. The earlier photographic-style cutout with a green gift, preserved unchanged as the identity/composition reference for the illustrated version.
- [Vizcom Santa logo](vizcom-santa-logo.png): 1254 × 1254 px. The earlier orange/grey Vizcom mark, Santa hat and VIZCOM wordmark on a transparent background, preserved as unused source artwork.
- [Vizcom Christmas emblem](vizcom-christmas-emblem.png): 1254 × 1254 px. The original inverted triangle, orange/grey logo, Santa hat, VIZCOM wordmark, snowflake branches, ornaments and holly, with a fine gold rim. Preserved unchanged and reused as six mini pennant flags, three on each side of the light string, hanging between bulbs.
- [Earlier Lucky Draw ribbon](lucky-draw-ribbon.png): 2172 × 724 px. Preserved source artwork with **Lucky Draw** baked into the PNG; no longer rendered separately on the welcome slide.
- [Earlier Santa’s notice card](all-prizes-must-go-santa-notice.png): 2172 × 724 px. Preserved cream parchment source artwork with red lettering, holly, gold details and a Santa wax seal; no longer rendered separately or revealed after a delay.

The earlier generation prompts below document the retained source artwork. The active composition's prompt is stored beside its PNG.

## Illustrated Christmas team prompt

Created with the built-in imagegen tool and transparency enabled. The original group portrait was the edit target and identity reference; the user's gift screenshot supplied the illustrated material finish and ivory contour. The final correction to keep Greg bald is reflected in this prompt; the hair reference was not used.

```text
Use case: style-transfer with identity preservation.
Asset type: high-resolution transparent PNG of four Vizcom team members in Christmas outfits, for the opening slide of a festive presentation.
Input image 1 is the EDIT TARGET and strict identity/composition reference: the existing four-man Christmas team cutout.
Input image 2 is ONLY the ART STYLE AND FINISH REFERENCE: the illustrated gift stacks. Match its rich dimensional colours, soft painted material shading, warm luminous highlights, satin bow folds, polished festive picture-book/sticker quality, and crisp warm-ivory outer contour. Do not include the reference's background or extra presents.
Transform the WHOLE four-man group into a cohesive polished hand-painted digital illustration that belongs with those gift decorations. This must clearly be artistic illustrated artwork, with smooth painted forms, carefully modelled faces, stylized fabric folds, decorative knit patterns and beautifully rendered materials, rather than a photograph with a filter. Keep the four individual men recognizable from image 1: preserve their face shapes, apparent ages, glasses and facial hair, and avoid generic cartoon replacements or exaggerated proportions.
Keep exactly FOUR men in the same left-to-right order:
1. GREG, on the far left in the forest-green Christmas jumper. KEEP HIM COMPLETELY BALD with his original bare scalp; do not give him hair, a wig or a hat. Preserve his characteristic face. Give him a broad cheerful natural smile.
2. JOHN, centre-left, as Santa in the rich red coat and hat with plush white trim and black belt. Keep his own short grey hair, glasses and recognizable face. Do not add an artificial Santa beard. Give him a delighted laughing smile.
3. The short brown-bearded man with round dark glasses, festive jumper and green/red elf cap. Change his serious expression to a wide genuine joyful smile, with happy eyes and teeth visible; he should clearly look like he is having a great time.
4. The white-haired man with rectangular glasses, neat white beard, burgundy snowflake cardigan and green scarf. Give him an open warm cheerful smile.
All four look happy and relaxed, sharing a Christmas celebration, leaning together with friendly arms around shoulders. Each face remains unobscured and individually recognizable. Keep hands anatomically plausible.
PRESENT: John holds the same large present in front at waist level, but change its wrapping from green to vivid saturated VIZCOM ORANGE, like the orange company mark, approximately #FF8000. The orange wrapping has rich illustrated shading and a premium satin/foil finish matching the gift reference, with an elegant warm-gold ribbon and sculptural gold bow. Keep the broad front face clear and display exactly "Vizcom" in large clean warm-ivory sans-serif letters. All six letters V-i-z-c-o-m must be crisp and easy to read, unobstructed by hands or ribbon. Keep it distinctly orange rather than red, yellow or gold.
Composition: compact landscape group, approximately 2:1 canvas, waist/upper-hip view matching image 1, all heads, hats, shoulders, hands and the entire gift comfortably within frame. Small transparent margins above and beside the group; no clipping of heads, hats or outer shoulders. A delicate consistent warm-ivory outline around the combined outer silhouette ties the group to the illustrated gifts. Keep internal facial details free of heavy cartoon outlines. Transparent negative spaces remain clean.
Scene/backdrop: genuinely transparent alpha outside the group and held present. No backdrop, orange presentation background, room, floor, panel, rectangle, disc, checkerboard or outer glow. No extra people, extra objects, floating logo, caption, name labels, additional text or watermark.
Text (verbatim): "Vizcom".
```

## Original Christmas team prompt

Created with the built-in imagegen tool, using the four user-supplied portrait photographs in their original order as individual identity references and enabling transparency.

```text
Use case: identity-preserve / compositing.
Asset type: one high-resolution transparent PNG group portrait to replace the logo above the heading on a Vizcom Christmas lucky-draw presentation.
Create exactly FOUR adult men standing closely together, smiling naturally at the camera in Christmas outfits. The four supplied photographs are strict individual IDENTITY REFERENCES, not background or clothing references. Preserve their individual faces, apparent ages, facial structure, hairlines, facial hair, glasses, and distinct recognizable identities. These must look like these particular men rather than generic models or generic Santa/elf characters.
Input image 1: identity reference for the bald, clean-shaven man in a dark T-shirt. Include him on the left in a tasteful forest-green knitted Christmas sweater with small ivory festive motifs.
Input image 2: identity reference for JOHN, the older man with short wavy grey hair, glasses and a broad smile. He MUST be the Santa, standing prominently in the middle-left of the group, wearing a classic rich red velvet Santa coat with white faux-fur trim, black belt and red Santa hat. Preserve John's own face and glasses completely. Do not add an artificial Santa beard or moustache or otherwise conceal his face; he should be immediately recognizable as the man in image 2 wearing a Santa costume.
Input image 3: identity reference for the foreground man with the short brown beard, round dark-rimmed glasses and black baseball cap. Use ONLY that foreground man, not the background people. Include him to John's right, in a red-and-green festive knit Christmas jumper and a tasteful green-and-red elf cap; preserve his beard, glasses, face and proportions.
Input image 4: identity reference for the older man with short white hair, rectangular glasses, a white moustache and closely trimmed white beard. Include him on the far right in a burgundy Christmas knit cardigan with an ivory snowflake pattern and a dark-green scarf. Preserve his own natural white facial hair and smile.
Branding: John holds one large, elegant emerald-green wrapped gift box at waist level, with a gold ribbon and clearly printed lettering on the broad front face that reads exactly "Vizcom", in large clean warm-ivory sans-serif letters. Spell V-i-z-c-o-m accurately. Keep the word fully visible and unobstructed by hands or ribbon. This gift is held naturally by John; the other men pose casually alongside him, friendly and relaxed. A small matching embroidered "Vizcom" on the green jumper is welcome if it remains legible, but the main gift branding must be clear.
Style: polished photorealistic festive studio group portrait, believable skin and fabric texture, warm soft flattering light, friendly team celebration. Keep faces natural and recognizable. No caricature, cartoon faces, exaggerated features, beautification, glossy plastic skin or generic replacements.
Composition: wide compact group, approximately 2:1 landscape canvas, all four heads and hats fully visible, each face unobscured, view from heads to waist/upper hips. Shoulder-to-shoulder but no merging bodies. Gift box forms a neat central foreground base. Keep everyone and the box fully inside the left/right edges, with small balanced transparent breathing room. Target at least 2000 px wide if possible so all four faces remain sharp. Crisp natural cutout edges around hair, hats, clothes and box. Genuine transparent alpha everywhere outside the people and their held gift, including gaps between arms. No scene, floor, room, orange slide, background color, backdrop, rectangle, frame, checkerboard, extra people, standalone company logo or watermark.
Text (verbatim): "Vizcom".
```

## Santa logo prompt

Created using the built-in imagegen tool with `vizcom-christmas-emblem.png` as the reference and transparency enabled.

```text
Use case: precise-object-edit.
Asset type: transparent PNG logo for the opening slide of a Christmas presentation.
Input image 1 is the edit target and strict identity reference: the existing triangular Vizcom Christmas pennant.
Primary request: Create a NEW isolated logo consisting ONLY of the existing orange C-shaped circular Vizcom symbol with its grey LEFT-POINTING angular wedge, its red Santa hat with fluffy white brim and white pompom perched over the upper-left of the orange symbol, and the uppercase grey VIZCOM wordmark underneath.
Preserve the exact brand identity, symbol proportions, grey left-pointing wedge geometry, vivid orange color, the Santa hat shape and plush finish, and the wordmark style and spelling in the reference. Keep the relative layout of the symbol, hat and wordmark, with the wordmark neatly centred underneath. Logo should be crisp at small and large presentation sizes; subtly dimensional material matching the reference, without additional ornamental elements.
Remove the triangular black pennant completely. Remove the gold border, all snowflakes, branching embroidery, baubles, pinecones and holly. The inside of the C, spaces between pieces, and everything outside the actual logo, lettering and hat must be genuinely transparent alpha, with no dark panel behind the symbol.
Text (verbatim): "VIZCOM".
Composition: upright front view, complete hat, symbol and lettering comfortably in frame, centered on a square canvas with small balanced transparent padding. High-resolution PNG, at least 1536 pixels square if possible. No background color, orange backdrop, triangle, banner, badge, shadow panel, additional text, watermark, or checkerboard.
```

## Emblem prompt

```text
Use case: compositing.
Asset type: high-resolution transparent PNG emblem for the opening slide of a 3840 x 2160 Christmas presentation.
Input image 1 is the PRIMARY IDENTITY REFERENCE: the boss's existing VIZCOM Christmas badge. Input image 2 is a SUPPORTING COMPOSITION/FINISH REFERENCE: the approved slide mockup.
Create ONLY the isolated badge, front-on and upright, as a high-resolution raster artwork with genuine transparent pixels outside its silhouette. Do not include a slide, backdrop, photographed room, surrounding panel, ribbon title or any other objects.
Recreate the original badge VERY faithfully, keeping its original distinctive inverted triangle: a broad straight top edge tapering downward to a single bottom tip. Black/charcoal slightly textured surface. Preserve the central orange C-shaped circle and grey LEFT-POINTING wedge/arrow mark geometry and colors exactly as shown. Keep the red Santa hat with white plush brim and bobble perched at the logo's upper-left, uppercase grey VIZCOM immediately underneath, delicate ivory snowflake and branching garlands along the top and both sloping edges, small red/green baubles and pinecones to either side of the wordmark, and the small holly leaves/red berries at the bottom point. Do not redesign the mark, alter its geometry, replace lettering, simplify away the original Christmas ornaments, or turn this into a different badge.
Text (verbatim): "VIZCOM".
Finish: clean, crisp, carefully recreated high-resolution details, very fine warm gold outer rim as in image 2, gentle dimensional finish and restrained edge shadow compatible with the glossy illustrated gift boxes on that slide. Keep its recognizable original appearance and handmade festive charm. All snowflake and holly details should be clean rather than blurred. No excessive reflections or glow.
Framing: complete badge fully visible with small transparent breathing room, approximately square canvas, badge taking up almost all the canvas. Target at least 1536 pixels square so it is sharp when displayed about 600 pixels wide on the presentation. Actual alpha transparency outside the badge; no checkerboard, solid background, mockup, additional text or watermark.
```

## Ribbon prompt

```text
Use case: compositing.
Asset type: standalone wide transparent PNG title ribbon for a 3840 x 2160 Christmas opening slide.
Input image 1 is the STYLE AND SHAPE REFERENCE: the approved slide mockup. Recreate ONLY its central forest-green satin ribbon, including gold trim, folded ends, holly, and the title baked into the image.
Create an elegant very wide horizontal deep FOREST-GREEN SATIN ribbon with lustrous dark emerald folds, a calm broad central face, fine champagne GOLD edging, and short fishtail ends curving slightly behind. Compact glossy green holly leaves and three red berries overlap each end, matching the reference's premium polished illustrated finish. Straight, front-facing composition, rich tonal green material, crisp detailed edges, restrained dimensional shadows. The outer tails and holly must be entirely in frame.
Write exactly "Lucky Draw" across the central face in LARGE white/ivory bold geometric sans-serif lettering, comparable to Space Grotesk Bold. NO full stop or punctuation. The two words form one line on a straight horizontal baseline, perfectly centered with balanced spacing and comfortable side padding. Letterforms must be clean, complete, smooth, and readable. Treat this lettering as final artwork baked into the ribbon.
Framing: extremely wide horizontal banner, approximately 4.5:1 including all holly and ends, filling the canvas with minimal transparent padding. Target around 3072 x 768 pixels or the highest available similarly wide high-resolution output. Actual transparent alpha outside ribbon and holly. No background, orange slide, badge, gifts, stars, top heading, captions, additional text, checkerboard or watermark.
```

