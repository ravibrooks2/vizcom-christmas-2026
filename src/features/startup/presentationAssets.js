import { grandPrize, prizes } from '../../data/prizes.js'
import { firstAiShowcaseSlides } from '../../data/slides.js'
import { holdingPhotos, holdingPlaceholders, winnerPhotos } from '../../data/photos.js'
import { grandWinnerAssetUrls } from '../../data/grandWinnerArtwork.js'
import { openingRulesArtwork } from '../../data/openingRulesArtwork.js'
import { summerDrawArtwork } from '../../data/summerDrawArtwork.js'
import { winnerFrameArtwork } from '../../data/winnerFrameArtwork.js'
import { finaleResultsArtwork } from '../../data/finaleResultsArtwork.js'
import { redrawArtworkImagePaths } from '../../data/redrawArtwork.js'
import { johnLoopImagePaths } from '../../data/johnLoopArtwork.js'
import { fixedPresentLayout } from '../draw/model/cornerLayout.js'
import { winnerSuccessArtworks, grandWinnerSuccessArtwork } from '../draw/model/winnerSuccessArtwork.js'

const baseUrl = import.meta.env?.BASE_URL ?? '/'
const relativePath = (source) => source.startsWith(baseUrl) ? source.slice(baseUrl.length) : source
const encodedPath = (path) => path.split('/').map((part) => encodeURIComponent(decodeURIComponent(part))).join('/')

// Only active presentation artwork belongs here; unused concepts and preview
// exports in public/ must not delay the event. Keep the opening artwork first.
const fixedImagePaths = [
  'illustrations/opening/vizcom-wordmark.png',
  'illustrations/opening/celebration-year-2026.png',
  'illustrations/opening/christmas-lettering.png',
  'illustrations/opening/celebration-lettering.png',
  ...firstAiShowcaseSlides.map(({ image }) => image),
  'backgrounds/grand-prize-contenders/02-grand-prize-gallery.png',
  'illustrations/opening/vizcom-christmas-welcome.png',
  'illustrations/opening/vizcom-christmas-emblem.png',
  'illustrations/loading/vizcom-christmas-gift.png',
  'illustrations/selwyn-tribute/selwyn-scott.png',
  'illustrations/selwyn-tribute/thank-you.png',
  'illustrations/festive/star.svg',
  'illustrations/festive/sparkle.svg',
  'illustrations/festive/light-bulb.svg',
  'backgrounds/grand-prize-theatre-4k.webp',
  'backgrounds/cinema-options/emerald-cinema.png',
  'backgrounds/fast-seven-curtains.png',
  'backgrounds/decision-christmas-vault.png',
  'backgrounds/take-it-christmas-lounge.png',
  'backgrounds/risk-it-christmas-vault.png',
  'backgrounds/lets-begin-av-stage.png',
  'backgrounds/ai-competition-av-stage.png',
  'backgrounds/finale-winners-celebration.png',
  'backgrounds/grand-prize-contenders/01-finalists-stage.png',
  'backgrounds/under-the-christmas-tree-fireplace.png',
  'backgrounds/under-the-christmas-tree-fireplace-portrait.png',
  'illustrations/ai-competition/ai-av-award-mascot.png',
  'illustrations/decision/contestant-photo-frame.png',
  'illustrations/intermission/break-party-background-management.png',
  'illustrations/intermission/break-food-platter.png',
  'illustrations/intermission/break-drinks.png',
  'illustrations/thank-you/thank-you-charcoal-background.png',
  'illustrations/grand-prize/grand-prize-title.png',
  'illustrations/opening-rules/festive-christmas-card.png',
  'illustrations/winner-slots/vizcom-crystal.png',
  'illustrations/winner-slots/christmas-garland.png',
  'illustrations/winner-slots/christmas-gifts.png',
  'illustrations/finale/rocket-gift.png',
  'illustrations/finale/all-in-chip.png',
  'illustrations/finale/sunglasses-gift.png',
  'illustrations/finale/festive-ribbon.png',
  'illustrations/winner-errors/greg-error-01-brunette-waves.png',
  'illustrations/winner-errors/greg-error-02-silver-mane.png',
  'illustrations/winner-errors/greg-error-03-mullet.png',
  'illustrations/winner-errors/greg-error-04-bowl-cut.png',
  'illustrations/winner-errors/greg-error-05-pompadour.png',
  'illustrations/winner-errors/greg-error-06-mohawk.png',
  'illustrations/winner-errors/greg-error-fallback-brunette-waves.png',
]

const openingArtworkKeys = [
  'emeraldRibbon', 'johnChristmasTree',
  'fastSevenRules', 'decisionVaultClock', 'decisionVaultKeep', 'decisionVaultRisk',
  'riskEntryConfirmed', 'letsBeginReindeer',
]
const summerArtworkKeys = ['takeItHandshake', 'entryTicket']

/** The complete image dependency list for the slides, including fallback states. */
export const presentationImagePaths = Object.freeze([...new Set([
  ...fixedImagePaths,
  ...redrawArtworkImagePaths,
  ...johnLoopImagePaths,
  ...[...prizes, grandPrize].map(({ image }) => image),
  ...Object.values(fixedPresentLayout).flat().map(({ asset }) => `illustrations/presents/${asset}`),
  ...openingArtworkKeys.map((key) => `illustrations/opening-rules/${openingRulesArtwork[key].file}`),
  ...summerArtworkKeys.map((key) => `illustrations/summer-draw/${summerDrawArtwork[key].file}`),
  ...Object.values(winnerFrameArtwork).map(({ file }) => `illustrations/winner-frame/${file}`),
  ...Object.values(finaleResultsArtwork).map(({ file }) => `illustrations/finale/${file}`),
  ...[...winnerSuccessArtworks, grandWinnerSuccessArtwork].map(({ src }) => src),
  ...grandWinnerAssetUrls.map(relativePath),
  ...[...holdingPhotos, ...holdingPlaceholders, ...Object.values(winnerPhotos)].map(relativePath),
].map(encodedPath))])

export const presentationImageSources = Object.freeze(presentationImagePaths.map((path) => `${baseUrl}${path}`))
