// Event row from the Latitude design: date block, activity tile, copy, price, arrow.
// The whole row is one link to the event page (44px+ tap area).
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { CategoryTile } from './CategoryIcon'
import { fmt, ageRange } from '../lib/events'

export default function EventRow({ ev, going, badges = [] }) {
  const past = new Date(ev.end_date || ev.event_date) < new Date()
  const status = past ? null : ev.isFull ? 'Full' : (ev.spotsLeft !== null && ev.spotsLeft <= 3 ? `${ev.spotsLeft} ${ev.capacity_unit === 'kids' ? 'kid spot' + (ev.spotsLeft === 1 ? '' : 's') + ' ' : ''}left` : null)
  return (
    <Link to={`/events/${ev.id}`} className="event-row">
      <div className="event-row-date" aria-hidden="true">
        <span>{fmt.dow(ev.event_date)}</span>
        <strong>{fmt.day(ev.event_date)}</strong>
        <span>{fmt.mon(ev.event_date)}</span>
      </div>
      <div className="event-row-icon"><CategoryTile category={ev.category} size={72} /></div>
      <div className="event-row-copy">
        <div className="eyebrow">{fmt.time(ev.event_date)} · {ageRange(ev)}</div>
        <h3 className="event-row-title">{ev.title}</h3>
        <div className="event-row-meta">
          {ev.location}
          <span className="event-row-price-inline"> · {ev.price || 'Free'}</span>
          {going && !past && <span className="badge badge-green" style={{ marginLeft: 8 }}>You're going</span>}
          {badges.map(b => <span key={b.label} className={`badge ${b.tone ? `badge-${b.tone}` : ''}`} style={{ marginLeft: 8 }}>{b.label}</span>)}
          {status && <span className={`badge ${ev.isFull ? 'badge-red' : 'badge-amber'}`} style={{ marginLeft: 8 }}>{status}</span>}
        </div>
      </div>
      <div className="event-row-price">{(ev.price || 'Free').toUpperCase()}</div>
      <div className="event-row-arrow" aria-hidden="true"><ArrowRight size={20} strokeWidth={2} /></div>
      <span className="sr-only">{fmt.full(ev.event_date)}, {fmt.time(ev.event_date)}</span>
    </Link>
  )
}
