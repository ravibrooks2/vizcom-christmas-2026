# Festive vector decorations

Baubles, ribbon, pine, stars, and sparkles are extracted from the existing local illustration `public/photos/placeholder-03.svg` (original canvas: 1920 × 1080). The seven gift assets are redrawn as flat vectors inspired by the supplied gift-box reference. The original holding-screen SVG is unchanged.

These files contain only decorative vector elements on transparent backgrounds. Gift boxes use solid paper and darker lids in blood orange, forest green, slate blue, red, warm yellow, lavender, and teal, with nearly square corners and compact ivory outline bows. Blood orange, red, and forest green wrapping has broad diagonal ivory stripes; slate blue and warm yellow wrapping has thin ivory cross ribbons on the bodies. The small lavender and teal gifts use staggered ivory polka dots. All lids are solid with no ribbon strips through their centres. Each body has an eight-unit outline in its own colour mixed 35% toward ivory; each lid has an eight-unit darker outline in its own colour. Outlines sit inside the existing edges to avoid clipping at the base. The cross ribbons are drawn over the body outlines so the ivory bands remain uninterrupted across the edges; striped and polka-dot wrapping sits beneath the body outline. Gifts have no gradients, shadows, or metallic highlights. Their viewBoxes end exactly at the painted box bases, so bottom-aligned images share a level baseline. Top and side padding preserve the complete bows and lids; other assets retain their source paths, transforms, gradients, and safety around the painted bounds.

| Asset | Intrinsic size | ViewBox |
| --- | --- | --- |
| `bauble-berry.svg` | 197 × 327 | `147 -4 197 327` |
| `bauble-evergreen.svg` | 229 × 381 | `1565 -4 229 381` |
| `bauble-midnight.svg` | 197 × 327 | `147 -4 197 327` |
| `bauble-plum.svg` | 197 × 327 | `147 -4 197 327` |
| `gift-berry.svg` | 313 × 398 | `37 707 313 398` |
| `gift-evergreen.svg` | 339 × 398 | `1588 712 339 398` |
| `gift-midnight.svg` | 313 × 398 | `37 707 313 398` |
| `gift-plum.svg` | 313 × 398 | `37 707 313 398` |
| `gift-gold.svg` | 263 × 226 | `267 881 263 226` |
| `gift-lavender.svg` | 280 × 280 | `0 0 280 280` |
| `gift-teal.svg` | 280 × 280 | `0 0 280 280` |
| `ribbon.svg` | 305 × 177 | `-41 380 305 177` |
| `star.svg` | 58 × 55 | `-29 -27 58 55` |
| `sparkle.svg` | 38 × 38 | `-19 -19 38 38` |
| `pine.svg` | 280 × 104 | `-5 -70 280 104` |

Midnight and plum baubles reuse the berry geometry and alter only the primary gradient stops. Gift filenames retain their established identifiers: `gift-berry.svg` is red, `gift-evergreen.svg` is forest green, `gift-midnight.svg` is slate blue, `gift-plum.svg` is blood orange, and `gift-gold.svg` is warm yellow. `gift-lavender.svg` and `gift-teal.svg` supply a distinct polka-dot colour for each corner. Each corner displays five gifts, with the polka-dot gift in front of the central and inner tall gifts. The gold asset remains the smallest gift; the polka-dot gifts are slightly larger and shorter than the tall gifts.

The bauble files include their original hanging strings and source rotations: berry bauble −9° and evergreen bauble +8°. All seven gift assets are upright. Their painted bases meet the viewBox bottom at source y = 1105 for berry/midnight/plum, y = 1110 for evergreen, y = 1107 for gold, and y = 280 for lavender/teal. Keep gift images unrotated and bottom-aligned to preserve the shared baseline.

For reference-matched sizing, use `u = min(viewportWidth / 1920, viewportHeight / 1080)` and scale the intrinsic dimensions by `u`, while anchoring each decoration to the physical viewport edge. This gives widths of approximately 10.3%/11.9% of the fitted 16:9 width for the baubles, 16.3%/17.7% for the tall gifts, 13.5% for the short gift, and 15.9% for the ribbon. Keep `height: auto` to preserve the source proportions. All gift artwork is complete, including portions that originally extended below the 1080-unit source canvas.

The ribbon preserves its complete original visible bounds, including its negative left coordinates. Pine is the original horizontal sprig and can be positioned or rotated independently. Stars and sparkles have their original local shapes with representative original pale-gold fills.


## Top string lights

`lights.svg` adapts the top draped cable and warm bulbs from the existing `public/photos/placeholder-02.svg`. Its center hook is raised above the viewport, and all seventeen bulb origins follow the updated cable; the viewport naturally clips bulbs near the raised hook. The original `bulb` group and radial `glow` gradient remain unchanged. The source holding-screen illustration is unchanged; no sky, landscape, buildings, foliage, or other artwork is included.

Intrinsic size: **1920 × 180**, viewBox **`0 0 1920 180`**, aspect ratio **32:3**. The original cable endpoints at x = −40 and 1960 remain intact outside the viewport, allowing the line to continue through both edges. The lowest retained glow reaches approximately y = 161.956, leaving approximately 18 source units of bottom padding. `preserveAspectRatio="xMidYMin meet"` preserves the native proportions and top-aligns the artwork if used within a differently sized SVG viewport. Use `width: 100%; height: auto` for natural scaling; independent stretching is left to the consuming layout.


## Individual bulb for responsive layouts

`light-bulb.svg` contains the unchanged original bulb group and radial glow from `placeholder-02.svg`. Its intrinsic size is **48 × 48** and viewBox **`-24 -18 48 48`**. The halo spans x = −23…23 and y = −17…29, leaving one unit of clear padding. The original attachment coordinate `(0, 0)` is at asset-local pixel `(24, 18)`. Scale the bulb uniformly when stretching a separate cable across an ultrawide screen.

Original cable: `M-40 42Q440 199 960 103Q1460 208 1960 39`, fill `none`, stroke `#654c38`, stroke width `4`. Its original viewport is `0 0 1920 180`.

Original bulb attachment coordinates `(x, y)` are: `(40, 67)`, `(153, 96)`, `(270, 117)`, `(389, 131)`, `(507, 136)`, `(625, 134)`, `(742, 126)`, `(858, 115)`, `(975, 106)`, `(1092, 127)`, `(1209, 140)`, `(1327, 145)`, `(1445, 141)`, `(1563, 127)`, `(1680, 105)`, `(1797, 76)`, `(1910, 42)`.


## Raised-center light layout

The current reference cable is `M-40 42Q440 260 960 -64Q1460 260 1960 39`. Endpoints remain `(−40, 42)` and `(1960, 39)`, while the center hook moves to `(960, −64)` and both control points use y = 260. The existing `0 0 1920 180` viewBox clips the hook above the screen.

Bulb origins equal the cable y-coordinate plus four units, so each original socket stem meets the cable. The left quadratic is solved for x before evaluating y; the right quadratic has linear x progression. All seventeen origins are retained, including the negative center origins and the partially clipped bulb at x = 1092. The viewBox clips them naturally, matching the consuming layout. The current origins are: `(40, 78.4701)`, `(153, 111.385)`, `(270, 129.901)`, `(389, 132.955)`, `(507, 120.719)`, `(625, 93.7077)`, `(742, 52.7372)`, `(858, -1.45784)`, `(975, -50.4026)`, `(1092, 16.0399)`, `(1209, 67.5615)`, `(1327, 104.41)`, `(1445, 126.082)`, `(1563, 132.577)`, `(1680, 124.032)`, `(1797, 100.566)`, `(1910, 63.7375)`.
