# Happy Greg winner artwork

Created using the **built-in imagegen tool**. Eight distinct happy Greg reactions for valid winning numbers, plus a dedicated Grand Prize version. `WinnerNumberEntry.jsx` shows them above the existing garland after both numeric preview reels stop on an eligible current selection, and during confirmation. Editing or clearing the number removes the reaction until that new selection is ready; errors retain their angry Greg artwork. The Grand Prize always uses the tuxedo version. Other reactions are stable for a selected number, cycling through the eight artworks across numbers 01–65.

All originals are 1536 × 1024 transparent RGBA PNGs with full waist-up framing and both shoulders. Different hairstyles, hand gestures, facial expressions and body language are documented in `manifest.json`. No afro hairstyles.

Open `index.html` for the full gallery, or visit `http://localhost:5174/illustrations/winner-success/index.html` while the project dev server is running.

The art overlays the number display without changing its dimensions. The app preloads the nine PNGs during the opening. `output/qa/happy-greg-entry-preview.html` exercises original, returned-prize and locked Grand Prize entry with isolated in-memory fixtures; `?motion=reduce` checks the reduced-motion counter path. Tests cover readiness after both reels, stale callbacks, validation, all eight ordinary variants, and the Grand Prize override.

| ID | Hairstyle | Quote | File |
| --- | --- | --- | --- |
| 01 | Elvis-inspired jet-black pompadour | WE HAVE A WINNER! | [PNG](greg-happy-01-elvis-pompadour.png) |
| 02 | Beatles-inspired dark mop-top | THAT'S YOUR LUCKY NUMBER! | [PNG](greg-happy-02-beatles-mop-top.png) |
| 03 | Bowie-inspired copper Ziggy shag | GO ON, TAKE A BOW—YOU'VE WON! | [PNG](greg-happy-03-ziggy-copper-shag.png) |
| 04 | 1990s heartthrob blond curtains | NOW THAT'S WORTH SMILING ABOUT! | [PNG](greg-happy-04-nineties-curtains.png) |
| 05 | Fabio-inspired long golden mane | WINNER, WINNER—CHRISTMAS DINNER! | [PNG](greg-happy-05-fabio-golden-mane.png) |
| 06 | Beckham-inspired frosted spikes | WELL, LOOK WHO GOT LUCKY! | [PNG](greg-happy-06-beckham-frosted-spikes.png) |
| 07 | 1980s pop-star colourful side ponytail | MERRY CHRISTMAS, YOU LUCKY THING! | [PNG](greg-happy-07-eighties-side-ponytail.png) |
| 08 | Country-icon long silver braids | BIG CHEERS FOR OUR WINNER! | [PNG](greg-happy-08-country-silver-braids.png) |
| 09 (Grand Prize) | Rugged swept-back shoulder-length blond mane with gold crown | YOU'VE WON THE GRAND PRIZE! | [PNG](greg-happy-09-grand-prize-rockstar-king.png) |

The eight ordinary reactions wear Greg's white collared shirt. Grand Prize Greg wears a black tuxedo with satin lapels, white pleated shirt, gold bow tie and pocket square, a crown, and rugged swept-back shoulder-length blond hair. The Grand Prize design includes sparse gold and ivory confetti.

Exact prompts are preserved in `*-prompt.txt` siblings. The Grand Prize prompt file records the initial composition, tuxedo edit and final hair edit. `generation-brief.json` preserves the initial eight-image art direction; `manifest.json` describes the delivered set.

