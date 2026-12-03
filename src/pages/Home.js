import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Users, MapPin } from 'lucide-react'
import { useAuth } from '../lib/AuthContext'
import { supabase } from '../lib/supabase'
import { loadEvents, LIVE_TRIBE, nextSaturday, fmt } from '../lib/events'
import { loadTribes } from '../lib/tribes'
import ScrollStory from '../components/ScrollStory'
import { CATEGORY_LIST } from '../lib/categories'
import CategoryIcon from '../components/CategoryIcon'
import EventRow from '../components/EventRow'
import mark from '../brand/mark-primary.svg'

export default function Home({ onSignupClick }) {
  const { user, member } = useAuth()
  const [events, setEvents] = useState(null)
  const [tribes, setTribes] = useState([])
  const [mine, setMine] = useState([])

  useEffect(() => { loadTribes().then(setTribes) }, [])
  // Logged-in dads see their own tribe's Saturdays first
  useEffect(() => { loadEvents({ tribeId: member?.tribe_id || null }).then(list => setEvents(list.slice(0, 5))) }, [member?.tribe_id])
  useEffect(() => {
    if (!user) { setMine([]); return }
    supabase.from('rsvps').select('event_id').eq('member_id', user.id).then(({ data }) => setMine((data || []).map(r => r.event_id)))
  }, [user])

  const sat = nextSaturday()
  return (
    <div>
      {/* Hero */}
      <section className="hero">
        <div className="hero-inner">
          <div>
            <div className="eyebrow slash-eyebrow">The club for dads &amp; kids</div>
            <h1>Saturdays are Daddurdays<span style={{ color: 'var(--brand-orange)' }}>.</span></h1>
            <p className="hero-lede">More time together. More things to do. A local community for dads and kids.</p>
            <div className="hero-actions">
              <Link to="/events" className="btn btn-primary">Find an event <ArrowRight size={18} strokeWidth={2} /></Link>
              {user
                ? <Link to="/dashboard" className="btn btn-secondary">My dashboard</Link>
                : <button onClick={onSignupClick} className="btn btn-secondary">Join free</button>}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, color: 'var(--brand-slate)' }}>
              <Users size={18} strokeWidth={1.75} aria-hidden="true" /> All kinds of dads. All kinds of Saturdays.
            </div>
          </div>
          <div className="hero-mark">
            <img src={mark} alt="" width="420" height="225" />
            <div style={{ marginTop: 20, fontSize: 13, fontWeight: 700, letterSpacing: '0.10em' }}>
              ANY ACTIVITY. ANYWHERE. <span style={{ color: 'var(--accent-text)' }}>TOGETHER.</span>
            </div>
          </div>
        </div>
      </section>

      <div className="home-order">
        {/* Activity strip */}
        <nav className="home-activities activity-strip" aria-label="Browse activities by type">
          {CATEGORY_LIST.map(c => (
            <Link key={c} to={`/activities?category=${c}`}><CategoryIcon category={c} size={24} /><span>{c}</span></Link>
          ))}
        </nav>

        {/* Make a plan */}
        <section className="home-events section">
          <div className="section-inner">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, flexWrap: 'wrap', marginBottom: 24 }}>
              <div>
                <div className="eyebrow">This Saturday / {fmt.day(sat)} {fmt.mon(sat)}</div>
                <h2 className="section-title" style={{ margin: '8px 0 0' }}>Make a plan.</h2>
              </div>
              <div className="btn btn-secondary btn-sm" style={{ cursor: 'default', gap: 8 }}>
                <MapPin size={18} strokeWidth={1.75} aria-hidden="true" /> {member?.tribe?.name || LIVE_TRIBE}
              </div>
            </div>
            {events === null ? <div className="loading-center"><div className="spinner" /></div>
              : events.length === 0 ? (
                <div style={{ padding: '32px 0', borderTop: '1px solid var(--border-subtle)', borderBottom: '1px solid var(--border-subtle)' }}>
                  <p style={{ fontSize: 17, fontWeight: 600, marginBottom: 6 }}>Nothing scheduled near you yet.</p>
                  <p style={{ color: 'var(--brand-slate)', marginBottom: 16 }}>Be the first. Any member can host a meetup.</p>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <Link to="/events/new" className="btn btn-primary btn-sm">Host an event</Link>
                    <Link to="/activities" className="btn btn-secondary btn-sm">Activity library</Link>
                  </div>
                </div>
              ) : (
                <div className="event-list">{events.map(ev => <EventRow key={ev.id} ev={ev} going={mine.includes(ev.id)} />)}</div>
              )}
            <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', marginTop: 20 }}>
              <Link to="/events" className="link-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44 }}>View all events <ArrowRight size={18} strokeWidth={2} /></Link>
              <Link to="/events/new" className="link-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44 }}>Host your own <ArrowRight size={18} strokeWidth={2} /></Link>
            </div>
          </div>
        </section>

        <div className="home-rest">
          <ScrollStory tribes={tribes} events={events} myTribeId={member?.tribe_id} user={user} onSignupClick={onSignupClick} />
        </div>
      </div>
    </div>
  )
}
