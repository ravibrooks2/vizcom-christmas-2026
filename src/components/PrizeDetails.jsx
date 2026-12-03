import { formatCurrency } from '../lib/formatCurrency.js'

export function PrizeDetails({ prize, label = prize.label, titleClassName = 'prize-name', className = 'prize-details' }) {
  return <div className={className || undefined}>
    <p className="prize-label">{label}</p>
    <h3 className={titleClassName}>{prize.name}</h3>
    <p className="prize-value">
      {prize.valueNote && <><span className="prize-value-note">{prize.valueNote}</span>{' '}</>}
      {formatCurrency(prize.value)}
    </p>
  </div>
}
