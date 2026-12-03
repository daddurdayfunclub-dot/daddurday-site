// One tribe's landing page. Live tribes: local hero, chiefs, upcoming events,
// numbers (once 10+ members), join/move. Planned tribes: coming soon + waitlist.
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Plus, Check } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { track } from '../lib/track'
import { loadTribe, isLive, showStats } from '../lib/tribes'
import { loadEvents } from '../lib/events'
import EventRow from '../components/EventRow'
import mark from '../brand/mark-primary.svg'
import markReverse from '../brand/mark-reverse.svg'

function Lockup({ tribe, dark }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
      <img src={dark ? markReverse : mark} alt="" width="72" height="39" style={{ width: 72, height: 'auto' }} />
      <div>
        <div className="display" style={{ fontSize: 'clamp(40px,6vw,72px)', lineHeight: 0.95, color: dark ? 'var(--brand-sand)' : 'var(--brand-navy)' }}>{tribe.name}</div>
        <div style={{ fontWeight: 600, letterSpacing: '0.10em', fontSize: 14, color: dark ? 'var(--brand-orange)' : 'var(--accent-text)' }}>TRIBE</div>
      </div>
    </div>
  )
}

function ChiefCard({ c, tribe }) {
  return (
    <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', marginTop: 16 }}>
      <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'var(--surface-muted)', border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, flexShrink: 0 }}>
        {c.chief_name.split(' ').map(p => p[0]).join('').slice(0, 2)}
      </div>
      <div>
        <div style={{ fontWeight: 700, fontSize: 17 }}>{c.chief_name}</div>
        <div style={{ fontSize: 14, color: 'var(--brand-slate)' }}>Chief · {tribe.name} tribe</div>
        {c.bio && <p style={{ fontSize: 15, marginTop: 6 }}>{c.bio}</p>}
      </div>
    </div>
  )
}

function Waitlist({ tribe }) {
  const { user } = useAuth()
  const [email, setEmail] = useState(user?.email || '')
  const [lead, setLead] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  async function submit(e) {
    e.preventDefault(); setError('')
    const { error } = await supabase.from('tribe_interest').insert({ tribe_id: tribe.id, email: email.trim(), wants_to_lead: lead, member_id: user?.id || null })
    if (error) setError(error.message.includes('email') ? 'Check the email address.' : 'Something went wrong. Try again.')
    else { setDone(true); track('waitlist_join', { tribe: tribe.slug }) }
  }
  if (done) return <p style={{ fontSize: 17, fontWeight: 600, display: 'flex', gap: 8, alignItems: 'center' }}><Check size={22} strokeWidth={2.5} color="var(--success)" /> You're on the {tribe.name} list. We'll email you when it launches.</p>
  return (
    <form onSubmit={submit} style={{ maxWidth: 520 }}>
      <div className="form-group">
        <label className="form-label" htmlFor="wl-email">Email</label>
        <input id="wl-email" type="email" required className="form-input" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" />
      </div>
      <label style={{ display: 'flex', gap: 10, alignItems: 'center', minHeight: 44, cursor: 'pointer', marginBottom: 12 }}>
        <input type="checkbox" checked={lead} onChange={e => setLead(e.target.checked)} style={{ width: 20, height: 20, accentColor: 'var(--brand-navy)' }} />
        I'd like to help lead it as chief
      </label>
      <button className="btn btn-primary" type="submit">I'm in. Tell me when it launches</button>
      {error && <p className="form-error" style={{ marginTop: 8 }}>{error}</p>}
    </form>
  )
}

export default function TribePage({ onSignupClick }) {
  const { slug } = useParams()
  const { user, member, refreshMemberData } = useAuth()
  const [tribe, setTribe] = useState(undefined)
  const [events, setEvents] = useState(null)
  const [moveOpen, setMoveOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [msg, setMsg] = useState('')

  useEffect(() => {
    loadTribe(slug).then(t => {
      setTribe(t)
      if (t) document.title = `${t.name} Tribe | Daddurday Fun Club`
      if (t && isLive(t)) loadEvents({ tribeId: t.id }).then(setEvents)
    })
  }, [slug])

  if (tribe === undefined) return <div className="loading-center"><div className="spinner" /></div>
  if (tribe === null) return <div className="section"><div className="section-inner"><h1 className="section-title">Tribe not found.</h1><Link to="/tribes" className="btn btn-primary">All tribes</Link></div></div>

  const mine = member?.tribe_id === tribe.id
  async function join() {
    const { error } = await supabase.rpc('set_my_tribe', { tribe_slug: tribe.slug })
    if (error) setMsg(error.message); else { setMsg(`Welcome to the ${tribe.name} tribe.`); track('tribe_join', { tribe: tribe.slug }); refreshMemberData() }
  }
  async function requestMove(e) {
    e.preventDefault()
    const { error } = await supabase.rpc('request_tribe_move', { target: user.id, to_slug: tribe.slug, why: reason })
    if (error) setMsg(error.message); else { setMsg('Request sent. An organizer will review it.'); track('tribe_move_request', { tribe: tribe.slug }); setMoveOpen(false) }
  }

  const back = <Link to="/tribes" className="link-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minHeight: 44, color: 'inherit' }}><ArrowLeft size={18} strokeWidth={2} /> All tribes</Link>

  if (!isLive(tribe)) return (
    <div>
      <section className="section section-dark">
        <div className="section-inner">
          {back}
          <div style={{ marginTop: 24 }}><Lockup tribe={tribe} dark /></div>
          <div className="eyebrow eyebrow-dark" style={{ marginTop: 24 }}>Coming soon · {[tribe.state, tribe.country !== 'United States' && tribe.country].filter(Boolean).join(', ') || tribe.region}</div>
          <p style={{ fontSize: 19, maxWidth: 620, marginTop: 8, color: 'rgba(246,241,232,0.85)' }}>
            {tribe.tagline || `We're getting ${tribe.name} ready. Get on the list and you'll hear first when the first Saturday is on the calendar.`}
          </p>
          {Number(tribe.stats?.waitlist) >= 5 && <p style={{ marginTop: 12, fontWeight: 700 }}>{tribe.stats.waitlist} dads are already waiting.</p>}
        </div>
      </section>
      <section className="section">
        <div className="section-inner">
          <div className="eyebrow">Meet the chief</div>
          {tribe.chiefs.length ? tribe.chiefs.map(c => <ChiefCard key={c.chief_name} c={c} tribe={tribe} />)
            : <p style={{ marginTop: 8, marginBottom: 32, fontSize: 17 }}><strong>No chief yet.</strong> <span style={{ color: 'var(--brand-slate)' }}>It could be you. Tick the box below and we'll be in touch.</span></p>}
          <h2 className="section-title" style={{ marginTop: 32 }}>Want in?</h2>
          <p className="section-sub">It takes one dad to start a tribe. Tell us you're interested, and tick the box if you'd like to lead it.</p>
          <Waitlist tribe={tribe} />
        </div>
      </section>
    </div>
  )

  return (
    <div>
      {/* Local hero: the tribe's own cover photo or illustration lives here */}
      <section style={{ position: 'relative', background: 'var(--brand-navy)', color: 'var(--brand-sand)', overflow: 'hidden' }}>
        {tribe.cover_url && <img src={tribe.cover_url} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.45 }} />}
        <div className="section-inner" style={{ position: 'relative', padding: '32px var(--page-gutter) 64px' }}>
          {back}
          <div style={{ marginTop: 32 }}><Lockup tribe={tribe} dark /></div>
          <div className="eyebrow eyebrow-dark" style={{ marginTop: 24 }}>Founding tribe · {tribe.region}</div>
          {tribe.tagline && <p style={{ fontSize: 'clamp(17px,2vw,21px)', maxWidth: 640, marginTop: 8 }}>{tribe.tagline}</p>}
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 28 }}>
            {!user && <button className="btn btn-primary" onClick={onSignupClick}>Join this tribe <ArrowRight size={18} strokeWidth={2} /></button>}
            {user && mine && <span className="btn" style={{ background: 'var(--brand-orange)', color: 'var(--brand-navy)', cursor: 'default' }}><Check size={18} strokeWidth={2.5} /> Your home tribe</span>}
            {user && member && !member.tribe_id && <button className="btn btn-primary" onClick={join}>Make this my tribe</button>}
            {user && member?.tribe_id && !mine && <button className="btn" style={{ border: '1px solid var(--brand-sand)', color: 'var(--brand-sand)', background: 'transparent' }} onClick={() => setMoveOpen(o => !o)}>Ask to move here</button>}
            <Link to={`/events/new`} className="btn" style={{ border: '1px solid var(--brand-sand)', color: 'var(--brand-sand)', background: 'transparent' }}><Plus size={18} strokeWidth={2} /> Host an event</Link>
          </div>
          {moveOpen && (
            <form onSubmit={requestMove} style={{ marginTop: 16, maxWidth: 520, background: 'var(--surface-white)', color: 'var(--brand-navy)', padding: 16, borderRadius: 'var(--radius)' }}>
              <label className="form-label" htmlFor="move-why">Why are you moving? (helps the organizer)</label>
              <input id="move-why" className="form-input" maxLength={300} value={reason} onChange={e => setReason(e.target.value)} placeholder="We moved to Irvine" style={{ margin: '6px 0 10px' }} />
              <button className="btn btn-primary btn-sm" type="submit">Send request</button>
            </form>
          )}
          {msg && <p role="status" style={{ marginTop: 12, fontWeight: 600 }}>{msg}</p>}
        </div>
      </section>

      {(
        <section className="section">
          <div className="section-inner split-2" style={{ alignItems: 'start' }}>
            <div>
              <div className="eyebrow">About the tribe</div>
              <p style={{ fontSize: 17, lineHeight: 1.65, marginTop: 12, whiteSpace: 'pre-line' }}>{tribe.description || 'Dads and kids, every Saturday.'}</p>
              {showStats(tribe) && (
                <div style={{ display: 'flex', gap: 32, marginTop: 24, flexWrap: 'wrap' }}>
                  {[[tribe.stats.members, 'dads'], [tribe.stats.kids, 'kids'], [tribe.stats.events_held, 'Saturdays so far']].map(([n, l]) => (
                    <div key={l}><div className="display" style={{ fontSize: 44 }}>{n}</div><div style={{ fontSize: 14, color: 'var(--brand-slate)' }}>{l}</div></div>
                  ))}
                </div>
              )}
            </div>
            <div>
              <div className="eyebrow">{tribe.chiefs.length > 1 ? 'Meet the chiefs' : 'Meet the chief'}</div>
              {tribe.chiefs.length === 0 ? <p style={{ marginTop: 12, color: 'var(--brand-slate)' }}>This tribe is run by the founding team for now. Interested in leading? <a href="mailto:daddurdayfunclub@gmail.com?subject=Chief">Let us know</a>.</p>
                : tribe.chiefs.map(c => <ChiefCard key={c.chief_name} c={c} tribe={tribe} />)}
            </div>
          </div>
        </section>
      )}

      <section className="section section-alt">
        <div className="section-inner">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, flexWrap: 'wrap', marginBottom: 20 }}>
            <div><div className="eyebrow">{tribe.name} tribe</div><h2 className="section-title" style={{ marginTop: 8, marginBottom: 0 }}>Upcoming Saturdays.</h2></div>
            <Link to="/events/new" className="btn btn-primary btn-sm"><Plus size={18} strokeWidth={2} /> Host one</Link>
          </div>
          {events === null ? <div className="loading-center"><div className="spinner" /></div>
            : events.length === 0 ? <p style={{ color: 'var(--brand-slate)' }}>Nothing scheduled yet. Be the dad who puts the first one on the calendar.</p>
            : <div className="event-list">{events.map(ev => <EventRow key={ev.id} ev={ev} />)}</div>}
        </div>
      </section>
    </div>
  )
}
