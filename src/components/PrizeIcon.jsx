import { Beef, Coffee, Footprints, Gift, Package, Shirt, ShoppingBag, Wine } from 'lucide-react'

const icons = {
  parcel: Package,
  boot: Footprints,
  cheers: Wine,
  bag: ShoppingBag,
  hanger: Shirt,
  steak: Beef,
  coffee: Coffee,
  gift: Gift,
}

export function PrizeIcon({ name, className = 'prize-art' }) {
  const Icon = icons[name] || Gift
  return <Icon className={className} aria-hidden="true" focusable="false" />
}
