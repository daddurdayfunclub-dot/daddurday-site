// Tribe grid used on the homepage and the Tribes page, ending with "Start a tribe".
import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import mark from '../brand/mark-primary.svg'
import { sortTribes, chiefLine } from '../lib/tribes'

export default function TribeCards({ tribes, myTribeId, hideStart }) {
  return (
    <div className="tribe-cards">
      {sortTribes(tribes, myTribeId).map(t => (
        <Link key={t.id} to={`/tribes/${t.slug}`} className="tribe-card" style={{ textDecoration: 'none', color: 'var(--brand-navy)' }}>
          <img src={mark} alt="" width="56" height="30" style={{ width: 56, height: 'auto' }} />
          <div>
            <div className="eyebrow">{t.id === myTribeId ? 'Your tribe' : t.status === 'live' ? (t.sort_order === 1 ? 'Founding tribe' : 'Live tribe') : 'Coming soon'}</div>
            <div className="display" style={{ fontSize: 26, textTransform: 'none', letterSpacing: '-0.02em', marginTop: 2 }}>{t.name}</div>
            <div style={{ fontSize: 14, color: 'var(--brand-slate)' }}>{[t.state, t.country !== 'United States' && t.country].filter(Boolean).join(', ') || t.region}</div>
            <div style={{ fontSize: 14, marginTop: 6, fontWeight: 600 }}>{chiefLine(t) ? `Chief: ${chiefLine(t)}` : <span style={{ color: 'var(--accent-text)' }}>Chief needed</span>}</div>
          </div>
        </Link>
      ))}
      {!hideStart && <Link to="/tribes#start" className="tribe-card" style={{ background: 'var(--brand-navy)', color: 'var(--brand-sand)', textDecoration: 'none' }}>
        <div style={{ width: 56, height: 56, border: '2px dashed var(--brand-orange)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Plus size={28} strokeWidth={2} color="var(--brand-orange)" /></div>
        <div>
          <div className="eyebrow eyebrow-dark">Your city?</div>
          <div className="display" style={{ fontSize: 26, textTransform: 'none', letterSpacing: '-0.02em', marginTop: 2 }}>Start a tribe</div>
          <div style={{ fontSize: 14, color: 'rgba(246,241,232,0.8)' }}>It takes one dad.</div>
        </div>
      </Link>}
    </div>
  )
}
