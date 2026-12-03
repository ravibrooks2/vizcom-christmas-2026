import { Reveal } from '../../../components/Reveal.jsx'
import { gameShowCopy, howToPlayCopy } from '../../../data/gameShowCopy.js'
import { OpeningIllustration, OpeningSlideLayout } from './OpeningIllustration.jsx'

export function GameTitleSlide({ slide, beat = 0 }) {
  return <OpeningSlideLayout slide={slide} beat={beat} className="game-title game-title--illustrated" title={gameShowCopy.title} ribbonEntrance>
    <Reveal as="figure" beat={beat} at={0} className="game-title-board">
      <OpeningIllustration artwork="fastSevenRules" className="game-title-board-art" />
      <figcaption className="visually-hidden">
        <p>{gameShowCopy.subtitle}</p>
        <p>{howToPlayCopy.instruction.join('')}</p>
        <dl>{howToPlayCopy.choices.map((choice) => <div key={choice.id}>
          <dt>{choice.title}</dt><dd>{choice.body}</dd>
        </div>)}</dl>
        <p>{howToPlayCopy.timeoutTitle} {howToPlayCopy.timeout}</p>
      </figcaption>
    </Reveal>
  </OpeningSlideLayout>
}
