// One line icon per activity category (Lucide, 2px stroke).
import { Box, Gamepad2, Waves, Bike, CookingPot, Mountain, Tent, Palette } from 'lucide-react'

const ICONS = { Build: Box, Play: Gamepad2, Swim: Waves, Ride: Bike, Cook: CookingPot, Explore: Mountain, Camp: Tent, Create: Palette }

export default function CategoryIcon({ category, size = 24, strokeWidth = 1.75, ...rest }) {
  const Icon = ICONS[category] || Mountain
  return <Icon size={size} strokeWidth={strokeWidth} aria-hidden="true" {...rest} />
}

// A square tile with the icon, used in event rows and as a no-photo cover
export function CategoryTile({ category, size = 72, dark = false }) {
  return (
    <div style={{ width: size, height: size, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: dark ? 'var(--brand-navy)' : 'var(--surface-muted)', color: dark ? 'var(--brand-orange)' : 'var(--brand-navy)', borderRadius: 'var(--radius)' }}>
      <CategoryIcon category={category} size={Math.round(size * 0.42)} />
    </div>
  )
}
