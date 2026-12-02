import { useEffect, useState, useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CalendarDays, MapPin, Users, Clock, Calendar, Share2, Flag, ShieldCheck, Check } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { track } from '../lib/track'
import { decorate, fmt, timeRange, ageRange, duration, downloadIcs, shareEvent, LIVE_TRIBE } from '../lib/events'
import CategoryIcon from '../components/CategoryIcon'
import RSVPModal from '../components/RSVPModal'

const POSTER = {
  Build: 'Build something together.', Play: 'Game on. Together.', Swim: 'Get in the water.', Ride: 'Ride together.',
  Cook: 'Cook something together.', Explore: 'Go find something new.', Camp: 'A night outside together.', Create: 'Make something together.'
}
const ROLE = { owner: 'Founder', admin: 'Organizer', chief: 'Chief', member: 'Host' }

function Fact({ icon: Icon, title, sub }) {
  return (
    <div className="event-fact">
      <Icon size={22} strokeWidth={1.75} aria-hidden="true" />
      <div><div style={{ fontWeight: 700 }}>{title}</div>{sub && <div style={{ fontSize: 14, color: 'var(--brand-slate)' }}>{sub}</div>}</div>
    </div>
  )
}

export default function EventDetail({ onSignupClick, onLoginClick }) {
  const { id } = useParams()
  const { user } = useAuth()
  const [ev, setEv] = useState(undefined)
  const [myRsvp, setMyRsvp] = useState(null)
  const [showRsvp, setShowRsvp] = useState(false)
  const [showMap, setShowMap] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [toast, setToast] = useState('')

  const load = useCallback(async () => {
    const { data: row } = await supabase.from('events').select('*').eq('id', id).maybeSingle()
    if (!row) { setEv(null); return }
    const [{ data: counts }, { data: hosts }] = await Promise.all([supabase.rpc('event_rsvp_counts'), supabase.rpc('event_hosts')])
    setEv(decorate(row, (counts || []).find(c => c.event_id === id), (hosts || []).find(h => h.event_id === id)))
  }, [id])
  const loadMine = useCallback(async () => {
    if (!user) { setMyRsvp(null); return }
    const { data } = await supabase.from('rsvps').select('id, kid_count, adult_count').eq('event_id', id).eq('member_id', user.id).maybeSingle()
    setMyRsvp(data || null)
  }, [id, user])
  useEffect(() => { load() }, [load])
  useEffect(() => { loadMine() }, [loadMine])
  useEffect(() => { if (ev) document.title = `${ev.title} | Daddurday Fun Club` }, [ev])

  const flash = msg => { setToast(msg); setTimeout(() => setToast(''), 3000) }
  async function cancel() {
    const { error } = await supabase.from('rsvps').delete().eq('id', myRsvp.id).eq('member_id', user.id)
    if (!error) { track('rsvp_cancel', { event_id: id }); setConfirmCancel(false); flash("You're off the list. Thanks for letting us know."); loadMine(); load() }
  }
  async function share() {
    const r = await shareEvent(ev)
    if (r) track('share', { event_id: id })
    if (r === 'copied') flash('Link copied')
  }

  if (ev === undefined) return <div className="loading-center"><div className="spinner" /></div>
  if (ev === null || (!ev.is_active && !myRsvp)) return (
    <div className="section"><div className="section-inner">
      <h1 className="section-title">Event not found.</h1>
      <p style={{ color: 'var(--brand-slate)', marginBottom: 20 }}>It may have been moved or canceled.</p>
      <Link to="/events" className="btn btn-primary">See upcoming events</Link>
    </div></div>
  )

  const pct = ev.max_spots ? Math.min(100, Math.round(100 * ev.families / ev.max_spots)) : 0
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([ev.location, ev.address].filter(Boolean).join(', '))}`
  const mapEmbed = `https://www.google.com/maps?q=${encodeURIComponent([ev.location, ev.address].filter(Boolean).join(', '))}&output=embed`

  const primary = ev.isPast
    ? <button className="btn btn-full" disabled>This event has happened</button>
    : myRsvp
      ? <div className="btn btn-full" style={{ background: 'var(--green-bg)', color: 'var(--success)', cursor: 'default' }}><Check size={18} strokeWidth={2.5} /> You're going</div>
      : ev.isFull
        ? <button className="btn btn-full" disabled>Full</button>
        : user
          ? <button className="btn btn-primary btn-full" onClick={() => setShowRsvp(true)}>RSVP {(ev.price || 'Free').toLowerCase() === 'free' ? 'free' : ''} <ArrowRight size={18} strokeWidth={2} /></button>
          : <button className="btn btn-primary btn-full" onClick={onSignupClick}>Join free to RSVP <ArrowRight size={18} strokeWidth={2} /></button>

  return (
    <div>
      <div className="event-layout">
        <main>
          <Link to="/events" className="link-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minHeight: 44, color: 'var(--brand-navy)', marginBottom: 12 }}>
            <ArrowLeft size={18} strokeWidth={2} /> All events
          </Link>

          {ev.cover_url ? (
            <img src={ev.cover_url} alt="" style={{ width: '100%', aspectRatio: '16 / 7', objectFit: 'cover', display: 'block', borderRadius: 'var(--radius)' }} />
          ) : (
            <div style={{ background: 'var(--brand-navy)', color: 'var(--brand-sand)', padding: 'clamp(24px,4vw,40px)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 24, minHeight: 220, borderRadius: 'var(--radius)' }}>
              <div>
                <div className="eyebrow eyebrow-dark">Daddurday / {ev.category}</div>
                <div className="display" style={{ fontSize: 'clamp(30px,4vw,46px)', lineHeight: 1.02, marginTop: 12, maxWidth: 320 }}>{POSTER[ev.category] || 'Saturdays are Daddurdays.'}</div>
              </div>
              <CategoryIcon category={ev.category} size={140} strokeWidth={1.5} style={{ color: 'var(--brand-orange)', flexShrink: 0, maxWidth: '35%' }} />
            </div>
          )}

          <div className="eyebrow" style={{ marginTop: 28 }}>{LIVE_TRIBE} tribe · {ev.category}</div>
          <h1 className="display" style={{ fontSize: 'clamp(45px, 5vw, 64px)', lineHeight: 1, margin: '8px 0 24px' }}>{ev.title}</h1>
          {!ev.is_active && <p className="badge badge-red" style={{ marginBottom: 16 }}>This event is no longer listed</p>}

          <div className="event-facts">
            <Fact icon={CalendarDays} title={fmt.long(ev.event_date)} sub={timeRange(ev)} />
            <Fact icon={MapPin} title={ev.location} sub={ev.address} />
            <Fact icon={Users} title={ageRange(ev)} sub="Kids with their dads" />
            <Fact icon={Clock} title={duration(ev) || (ev.price || 'Free')} sub={duration(ev) ? (ev.price || 'Free') : null} />
          </div>

          {ev.description && (
            <section className="event-section">
              <h2>What we're doing</h2>
              <div style={{ fontSize: 17, lineHeight: 1.65, whiteSpace: 'pre-line' }}>{ev.description}</div>
            </section>
          )}

          {ev.host && (
            <section className="event-section">
              <h2>Meet your host</h2>
              <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 12 }}>
                <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'var(--surface-muted)', border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>
                  {ev.host.host_name.split(' ').map(p => p[0]).join('').slice(0, 2)}
                </div>
                <div><div style={{ fontWeight: 700 }}>{ev.host.host_name}</div><div style={{ fontSize: 14, color: 'var(--brand-slate)' }}>{ROLE[ev.host.host_role] || 'Host'} · {LIVE_TRIBE} tribe</div></div>
              </div>
              <p style={{ fontSize: 15, color: 'var(--brand-slate)', marginBottom: 12 }}>Your host will welcome first-timers and help families get settled.</p>
              <Link to="/code-of-conduct" className="link-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44 }}><ShieldCheck size={20} strokeWidth={1.75} /> Read the code of conduct</Link>
            </section>
          )}

          <section className="event-section">
            <h2>Where we'll meet</h2>
            {showMap ? (
              <iframe title={`Map of ${ev.location}`} src={mapEmbed} style={{ width: '100%', height: 320, border: 0, display: 'block', borderRadius: 'var(--radius)' }} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
            ) : (
              <div style={{ background: 'var(--surface-muted)', padding: '32px 20px', textAlign: 'center', borderRadius: 'var(--radius)' }}>
                <MapPin size={24} strokeWidth={1.75} aria-hidden="true" />
                <div style={{ fontWeight: 700, marginTop: 6 }}>{ev.location}</div>
                {ev.address && <div style={{ fontSize: 14, color: 'var(--brand-slate)', marginTop: 2 }}>{ev.address}</div>}
                <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 16, flexWrap: 'wrap' }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => setShowMap(true)}>Show map</button>
                  <a className="btn btn-secondary btn-sm" href={mapsUrl} target="_blank" rel="noopener noreferrer">Directions</a>
                </div>
              </div>
            )}
          </section>
        </main>

        <aside className="event-rail" aria-label="RSVP">
          <div className="eyebrow">Your Saturday plan</div>
          <div className="display" style={{ fontSize: 44, lineHeight: 1.05, margin: '6px 0 16px' }}>{myRsvp ? "You're in." : 'You in?'}</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15 }}>
            <strong>{ev.isFull ? 'Full' : ev.spotsLeft !== null ? `${ev.spotsLeft} spot${ev.spotsLeft === 1 ? '' : 's'} left` : 'Open'}</strong>
            <span>{ev.price || 'Free'}</span>
          </div>
          {ev.max_spots ? <div className="progress" role="img" aria-label={`${ev.families} of ${ev.max_spots} spots taken`}><div style={{ width: `${pct}%` }} /></div> : <div style={{ height: 20 }} />}
          {primary}
          {myRsvp && !ev.isPast && (
            <button className="link-btn" onClick={() => (confirmCancel ? cancel() : setConfirmCancel(true))} style={{ minHeight: 44, marginTop: 4, color: confirmCancel ? 'var(--error)' : undefined }}>
              {confirmCancel ? 'Tap again to cancel your RSVP' : "Can't make it? Cancel RSVP"}
            </button>
          )}
          {!user && !ev.isPast && <p style={{ fontSize: 13, color: 'var(--brand-slate)', marginTop: 10 }}>Already a member? <button className="link-btn" onClick={onLoginClick}>Log in</button></p>}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8, marginTop: 12 }}>
            <button className="btn btn-secondary btn-sm" onClick={() => downloadIcs(ev)}><Calendar size={18} strokeWidth={1.75} /> Calendar</button>
            <button className="btn btn-secondary btn-sm" onClick={share}><Share2 size={18} strokeWidth={1.75} /> Share</button>
          </div>

          <div style={{ borderTop: '1px solid var(--border-subtle)', margin: '24px 0 0', paddingTop: 24 }}>
            <div className="display" style={{ fontSize: 24, marginBottom: 8 }}>Who's going</div>
            {ev.families > 0
              ? <div style={{ fontWeight: 700 }}>{ev.families} famil{ev.families === 1 ? 'y' : 'ies'}{ev.kids > 0 ? ` + ${ev.kids} kid${ev.kids === 1 ? '' : 's'}` : ''}</div>
              : <div style={{ color: 'var(--brand-slate)' }}>Be the first family in.</div>}
          </div>
          <a href={`mailto:daddurdayfunclub@gmail.com?subject=${encodeURIComponent(`Report event: ${ev.title}`)}&body=${encodeURIComponent(`Event: ${window.location.href}\n\nWhat happened:`)}`}
            className="link-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44, marginTop: 16 }}>
            <Flag size={18} strokeWidth={1.75} /> Report event
          </a>
        </aside>
      </div>

      {!ev.isPast && !myRsvp && !ev.isFull && (
        <div className="event-mobile-bar">
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{fmt.long(ev.event_date)} · {fmt.time(ev.event_date)}</div>
            <div style={{ fontSize: 13, color: 'var(--brand-slate)' }}>{ev.spotsLeft !== null ? `${ev.spotsLeft} spots left · ` : ''}{ev.price || 'Free'}</div>
          </div>
          {user ? <button className="btn btn-primary" onClick={() => setShowRsvp(true)}>RSVP</button> : <button className="btn btn-primary" onClick={onSignupClick}>Join to RSVP</button>}
        </div>
      )}

      {showRsvp && <RSVPModal event={ev} onClose={() => setShowRsvp(false)} onSuccess={() => { setShowRsvp(false); flash("You're in. See you there."); loadMine(); load() }} />}
      {toast && <div className="toast success" role="status">{toast}</div>}
    </div>
  )
}
