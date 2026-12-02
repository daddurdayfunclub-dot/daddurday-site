// Activity card (Latitude): 4:3 cover or category graphic, title, facts, save.
import { Link } from 'react-router-dom'
import { Bookmark } from 'lucide-react'
import CategoryIcon from './CategoryIcon'
import { activityFacts } from '../lib/activities'

export function ActivityCover({ activity, ratio = '4 / 3', iconSize = 64 }) {
  if (activity.cover_url) return <img src={activity.cover_url} alt="" loading="lazy" style={{ width: '100%', aspectRatio: ratio, objectFit: 'cover', display: 'block' }} />
  return (
    <div style={{ aspectRatio: ratio, background: 'var(--brand-navy)', color: 'var(--brand-orange)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <CategoryIcon category={activity.category} size={iconSize} strokeWidth={1.5} />
    </div>
  )
}

export default function ActivityCard({ activity, saved, onToggleSave }) {
  return (
    <article className="card" style={{ display: 'flex', flexDirection: 'column', position: 'relative' }}>
      <Link to={`/activities/${activity.id}`} style={{ color: 'inherit', textDecoration: 'none', display: 'flex', flexDirection: 'column', flex: 1 }}>
        <ActivityCover activity={activity} />
        <div style={{ padding: '18px 20px 20px', flex: 1 }}>
          <div className="eyebrow" style={{ display: 'flex', alignItems: 'center', gap: 6 }}><CategoryIcon category={activity.category} size={16} /> {activity.category}</div>
          <h3 className="display" style={{ fontSize: 24, lineHeight: 1.15, textTransform: 'none', letterSpacing: '-0.02em', margin: '8px 0 6px' }}>{activity.title}</h3>
          {activity.description && <p style={{ fontSize: 15, color: 'var(--brand-slate)', marginBottom: 10 }}>{activity.description}</p>}
          <div style={{ fontSize: 13, fontWeight: 600 }}>{activityFacts(activity).join(' · ')}</div>
        </div>
      </Link>
      {onToggleSave && (
        <button onClick={() => onToggleSave(activity)} aria-pressed={saved} aria-label={saved ? `Remove ${activity.title} from saved` : `Save ${activity.title}`}
          style={{ position: 'absolute', right: 10, top: 10, width: 44, height: 44, border: 'none', borderRadius: 'var(--radius)', background: 'var(--brand-sand)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: saved ? 'var(--accent-text)' : 'var(--brand-navy)' }}>
          <Bookmark size={22} strokeWidth={2} fill={saved ? 'currentColor' : 'none'} />
        </button>
      )}
    </article>
  )
}
