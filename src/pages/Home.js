import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Users, MapPin } from 'lucide-react'
import { useAuth } from '../lib/AuthContext'
import { supabase } from '../lib/supabase'
import { loadEvents, TRIBES, LIVE_TRIBE, nextSaturday, fmt } from '../lib/events'
import { CATEGORY_LIST } from '../lib/categories'
import CategoryIcon from '../components/CategoryIcon'
import EventRow from '../components/EventRow'
import mark from '../brand/mark-primary.svg'
import markReverse from '../brand/mark-reverse.svg'

export default function Home({ onSignupClick }) {
  const { user } = useAuth()
  const [events, setEvents] = useState(null)
  const [mine, setMine] = useState([])

  useEffect(() => { loadEvents().then(list => setEvents(list.slice(0, 5))) }, [])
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
                <MapPin size={18} strokeWidth={1.75} aria-hidden="true" /> {LIVE_TRIBE}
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
          {/* Story quote */}
          <section className="section section-dark">
            <div className="section-inner split-2">
              <div>
                <div className="eyebrow eyebrow-dark">The reason we started</div>
                <p className="display" style={{ fontSize: 'var(--fs-h2)', lineHeight: 1.05, margin: '16px 0 20px' }}>“We could though. We just have to decide to.”</p>
                <p style={{ color: 'rgba(246,241,232,0.85)', maxWidth: 420, marginBottom: 20 }}>One small decision can turn an ordinary Saturday into something they remember.</p>
                <Link to="/our-story" style={{ color: 'var(--brand-orange)', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44 }}>
                  Read our story <ArrowRight size={18} strokeWidth={2} />
                </Link>
              </div>
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <img src={markReverse} alt="" width="320" height="171" style={{ width: '100%', maxWidth: 320, height: 'auto', opacity: 0.95 }} />
              </div>
            </div>
          </section>

          {/* Tribes */}
          <section className="section">
            <div className="section-inner">
              <div className="eyebrow">One club / many tribes</div>
              <h2 className="section-title" style={{ marginTop: 8 }}>Local by design.</h2>
              <p className="section-sub">Different places. Different Saturdays. Same club.</p>
              <div className="tribe-cards">
                {TRIBES.map(t => (
                  <Link key={t.name} to="/tribes" className="tribe-card" style={{ textDecoration: 'none', color: 'var(--brand-navy)' }}>
                    <img src={mark} alt="" width="56" height="30" style={{ width: 56, height: 'auto' }} />
                    <div>
                      <div className="eyebrow">{t.status === 'founding' ? 'Founding tribe' : 'Planned tribe'}</div>
                      <div className="display" style={{ fontSize: 26, textTransform: 'none', letterSpacing: '-0.02em', marginTop: 2 }}>{t.name}</div>
                      <div style={{ fontSize: 14, color: 'var(--brand-slate)' }}>{t.region}</div>
                    </div>
                  </Link>
                ))}
                <Link to="/tribes" className="tribe-card" style={{ background: 'var(--brand-navy)', color: 'var(--brand-sand)', textDecoration: 'none' }}>
                  <div style={{ width: 56, height: 56, border: '2px dashed var(--brand-orange)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: 28, color: 'var(--brand-orange)', fontWeight: 700 }}>+</div>
                  <div>
                    <div className="eyebrow eyebrow-dark">Your city?</div>
                    <div className="display" style={{ fontSize: 26, textTransform: 'none', letterSpacing: '-0.02em', marginTop: 2 }}>Start a tribe</div>
                    <div style={{ fontSize: 14, color: 'rgba(246,241,232,0.8)' }}>It takes one dad.</div>
                  </div>
                </Link>
              </div>
            </div>
          </section>

          {/* Join CTA */}
          <section className="section section-alt">
            <div className="section-inner" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
              <div>
                <div className="eyebrow">The next Saturday is yours.</div>
                <h2 className="section-title" style={{ marginTop: 8, marginBottom: 4 }}>Show up. Have fun.</h2>
                <p style={{ color: 'var(--brand-slate)' }}>Start with one Saturday.</p>
              </div>
              {user
                ? <Link to="/events" className="btn btn-primary">Find an event <ArrowRight size={18} strokeWidth={2} /></Link>
                : <button onClick={onSignupClick} className="btn btn-primary">Join free <ArrowRight size={18} strokeWidth={2} /></button>}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
