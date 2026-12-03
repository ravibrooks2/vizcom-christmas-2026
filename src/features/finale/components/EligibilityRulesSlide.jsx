import { Reveal } from '../../../components/Reveal.jsx'
import { howToPlayCopy } from '../../../data/gameShowCopy.js'
import { OpeningSlideLayout } from './OpeningIllustration.jsx'

export function EligibilityRulesSlide({ slide, beat = 0 }) {
  return <OpeningSlideLayout slide={slide} beat={beat} className="opening-rules game-rules-simple"
    title="HOW TO PLAY">
    <Reveal as="p" beat={beat} at={0} className="rules-intro">
      {howToPlayCopy.instruction[0]}<strong>{howToPlayCopy.instruction[1]}</strong>{howToPlayCopy.instruction[2]}
    </Reveal>
    <Reveal beat={beat} at={0} className="rules-options">
      {howToPlayCopy.choices.map((choice) => <article key={choice.id}
        className={`rules-option rules-option--${choice.id}`} aria-labelledby={`${slide.id}-${choice.id}`}>
        <h3 id={`${slide.id}-${choice.id}`}>{choice.title}</h3><p>{choice.body}</p>
      </article>)}
    </Reveal>
    <Reveal beat={beat} at={0} className="rules-timeout">
      <strong>{howToPlayCopy.timeoutTitle}</strong><p>{howToPlayCopy.timeout}</p>
    </Reveal>
    <p className="rules-footer"><span>{howToPlayCopy.johnNote}</span><span>{howToPlayCopy.fullRules}</span></p>
  </OpeningSlideLayout>
}
