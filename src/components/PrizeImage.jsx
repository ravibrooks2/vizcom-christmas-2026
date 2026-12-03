import { formatCurrency } from '../lib/formatCurrency.js'
import { ImageExpandButton } from './ImageExpandButton.jsx'

export function PrizeImage({ prize, className = 'prize-photo', onExpand }) {
  return <><img
    className={className}
    src={`${import.meta.env.BASE_URL}${prize.image}`}
    alt={`${prize.name} · ${formatCurrency(prize.value)}`}
    width={1672}
    height={941}
    decoding="async"
  />
    <ImageExpandButton label={`Enlarge ${prize.name} image`} onExpand={onExpand} />
  </>
}
