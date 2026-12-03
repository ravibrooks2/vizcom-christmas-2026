import { Reveal } from '../../../components/Reveal.jsx'
import { OpeningGiftCorners, OpeningIllustration, OpeningSlideLayout } from './OpeningIllustration.jsx'

export const eligibilityRules = [
  { title: 'ONE FAST 7 PRIZE PER PERSON', body: 'Once your number is drawn in the Fast 7, you cannot be selected again in any remaining Fast 7 draws.', artwork: 'lotteryCage' },
  { title: '30 SECONDS TO CHOOSE', body: 'Keep your prize or give it up for an entry into the Grand Prize draw. No decision within 30 seconds means you lose your prize.', artwork: 'brassStopwatch' },
  { title: 'REDRAW WINNERS MUST KEEP THEIR PRIZE', body: 'Any prize given up will be redrawn. Redraw winners must keep their prize and cannot enter the Grand Prize draw.', artwork: 'redrawGift' },
  { title: 'JOHN’S PRIZES ARE OPEN TO EVERYONE', body: 'You can win John’s Under the Christmas Tree prizes regardless of whether you have won a Fast 7 prize. John’s prizes do not grant Grand Prize entry.', artwork: 'johnGifts' },
  { title: 'GRAND PRIZE — ELIGIBLE WINNERS ONLY', body: 'Only original Fast 7 winners who choose to give up their prize within 30 seconds are eligible for the Grand Prize draw.', artwork: 'mysteryGift' },
]

export function EligibilityRulesBackupSlide({ slide, beat = 0 }) {
  return <OpeningSlideLayout slide={slide} beat={beat} className="opening-rules"
    title="HOW TO PLAY" subtitle="The Fast 7. Your prize. Your choice."
    decoration={<OpeningGiftCorners />}>
    <ol className="opening-rules-grid">
      {eligibilityRules.map((rule) => <Reveal as="li" key={rule.title} beat={beat} at={0}
        className="opening-rule-panel">
        <div className="opening-rule-art"><OpeningIllustration artwork={rule.artwork} /></div>
        <div className="opening-rule-copy"><h3>{rule.title}</h3><p>{rule.body}</p></div>
      </Reveal>)}
    </ol>
  </OpeningSlideLayout>
}
