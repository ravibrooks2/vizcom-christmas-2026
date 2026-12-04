import { grandPrize, prizes } from './prizes.js'
import { redrawCopy } from './presentationCopy.js'

export const firstAiShowcaseSlides = [
  ['dj', 'DJ'],
  ['john', 'John'],
  ['kim', 'Kim'],
  ['matt', 'Matt'],
].map(([id, name]) => ({
  id: `first-ai-${id}`,
  type: 'ai-showcase',
  lastBeat: 0,
  heading: [`${name} AI artwork`],
  image: `first-ai-images/${id}-ai.png`,
}))

const title = {
  id: 'title',
  type: 'intro',
  title: true,
  lastBeat: 0,
  heading: ['Welcome to the Vizcom Christmas Lucky Draw'],
  caption: ['All prizes must go'],
}

const intermission = {
  id: 'intermission',
  type: 'intro',
  lastBeat: 2,
  intro: 'Grab some food, enjoy a drink and have a chat.',
  invitation: ['Grab some food, enjoy a drink', 'and have a chat.'],
  heading: ['COME BACK IN 20 MINUTES'],
  caption: ['More prizes still to come'],
}

const specialThanks = {
  id: 'special-thanks',
  type: 'thank-you',
  lastBeat: 0,
  heading: ['A special thank you to…'],
}

const johnGiveaway = {
  id: 'john-prize-winners',
  type: 'john-giveaway',
  lastBeat: 0,
  heading: ['JOHN’S CHRISTMAS GIVEAWAYS'],
  caption: [''],
}

const redraws = prizes.map((prize) => ({
  ...prize,
  id: `redraw-${prize.id}`,
  redrawOf: prize.id,
  ...redrawCopy,
}))

const withDecisions = (prizeList) => prizeList.flatMap((prize) => [
  prize,
  { id: `decision-${prize.id}`, type: 'decision', prizeId: prize.id, lastBeat: 0, theme: 'summer-decision' },
  { id: `outcome-${prize.id}`, type: 'outcome', prizeId: prize.id, lastBeat: 0 },
  redraws.find((redraw) => redraw.redrawOf === prize.id),
])

// This list is the presentation order. The draw model skips unneeded redraws
// and skips the grand-prize round when everyone keeps their original prize.
export const slides = [
  { id: 'christmas-celebration', type: 'celebration', title: true, lastBeat: 0,
    heading: ['Vizcom 2026 Christmas Celebration'] },
  ...firstAiShowcaseSlides,
  { id: 'rocky-video', type: 'video', lastBeat: 0,
    heading: ['Rocky'], video: 'video/rocky-greg.mp4', videoScale: 4,
    videoCrop: [0, 146, 360, 346] },
  title,
  { id: 'fast-seven-title', type: 'game-title', lastBeat: 0 },
  { id: 'prize-gallery', type: 'gallery', lastBeat: prizes.length - 1, theme: 'summer-gallery' },
  { id: 'mystery-grand-prize', type: 'offer', lastBeat: 1, theme: 'finale-offer' },
  { id: 'lets-begin', type: 'lets-begin', lastBeat: 0 },
  ...withDecisions(prizes),
  intermission,
  specialThanks,
  { id: 'russell-video', type: 'video', lastBeat: 0,
    heading: ['Selwyn Scott'], tribute: 'selwyn', video: 'video/russell-coight-selwyn.mp4',
    videoWidth: 1920, videoHeight: 1080, videoScale: 1 },
  johnGiveaway,
  { id: 'ai-competition-winner', type: 'ai-award', lastBeat: 0, heading: ['AI Competition Winner'] },
  { id: 'finale-choices', type: 'choices', lastBeat: 0, theme: 'finale-view' },
  { ...grandPrize, presentation: 'grand-prize-offer' },
  { id: 'finale-results', type: 'results', lastBeat: 0, theme: 'finale-view' },
]
