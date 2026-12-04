// Member home: your next Saturday, events you host, your RSVPs, saved ideas, profile.
import { useState, useEffect } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, Plus, Settings, Camera } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { isStaff } from '../lib/roles'
import { track } from '../lib/track'
import { loadEvents, nextSaturday, fmt, decorate } from '../lib/events'
import { toggleSaved } from '../lib/activities'
import EventRow from '../components/EventRow'
import ActivityCard from '../components/ActivityCard'
import ProfileEditor from '../components/ProfileEditor'
import InstallTip from '../components/InstallTip'

const TABS = [['home', 'Home'], ['events', 'My events'], ['saved', 'Saved'], ['profile', 'Profile']]
const isPast = ev => new Date(ev.end_date || ev.event_date) < new Date()

function RsvpItem({ rsvp, past, onCancel }) {
  const [confirm, setConfirm] = useState(false)
  return (
    <div style={{ borderBottom: '1px solid var(--border-subtle)' }}>
      <div className="no-row-border"><EventRow ev={rsvp.events} going={!past} /></div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', padding: '0 0 16px', fontSize: 14, color: 'var(--brand-slate)' }}>
        <span>{past ? (rsvp.checked_in_at ? 'Checked in' : 'You RSVP’d') : 'You’re going'} with {rsvp.kid_count} kid{rsvp.kid_count === 1 ? '' : 's'}</span>
        {past && rsvp.events?.id && <Link to={`/events/${rsvp.events.id}#photos`} className="link-btn" style={{ minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>Photos</Link>}
        {!past && (confirm
          ? <><button className="btn btn-sm" style={{ background: 'var(--error)', color: '#fff' }} onClick={onCancel}>Yes, cancel my RSVP</button>
              <button className="link-btn" style={{ minHeight: 44 }} onClick={() => setConfirm(false)}>Keep it</button></>
          : <button className="link-btn" style={{ minHeight: 44, color: 'var(--error)' }} onClick={() => setConfirm(true)}>Can't make it</button>)}
      </div>
    </div>
  )
}

// Past events you went to, missed or hosted, with a way back into each event's photos
function PastEvents({ list }) {
  if (list === null) return <div className="loading-center"><div className="spinner" /></div>
  if (!list.length) return <Empty title="No past events yet." body="After your first Saturday, it shows up here with its photos." to="/events" cta="Find an event" />
  return (
    <div style={{ borderTop: '1px solid var(--border-subtle)' }}>
      {list.map(x => {
        const hosted = x.my_role === 'hosted'
        const status = hosted ? { label: 'You hosted', tone: 'amber' }
          : x.checked_in ? { label: 'You went', tone: 'green' }
          : x.checkin_used ? { label: 'Missed', tone: 'red' }
          : { label: "You RSVP'd", tone: '' }
        const ended = new Date(x.ev.end_date || x.ev.event_date).getTime()
        const canAdd = hosted || (Date.now() - ended < 30 * 86400e3)
        return (
          <div key={x.ev.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
            <div className="no-row-border"><EventRow ev={x.ev} badges={[status]} /></div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', padding: '0 0 16px', fontSize: 14, color: 'var(--brand-slate)' }}>
              {!hosted && x.kid_count != null && <span>With {x.kid_count} kid{x.kid_count === 1 ? '' : 's'}</span>}
              <Link to={`/events/${x.ev.id}#photos`} className="link-btn" style={{ minHeight: 44, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Camera size={16} strokeWidth={2} /> {x.photos > 0 ? `${x.photos} photo${x.photos === 1 ? '' : 's'}` : canAdd ? 'Add photos' : 'Photos'}
              </Link>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function Empty({ title, body, to, cta }) {
  return (
    <div style={{ padding: '32px 0', borderTop: '1px solid var(--border-subtle)', borderBottom: '1px solid var(--border-subtle)' }}>
      <p style={{ fontSize: 17, fontWeight: 600, marginBottom: 6 }}>{title}</p>
      {body && <p style={{ color: 'var(--brand-slate)', marginBottom: 16 }}>{body}</p>}
      {to && <Link to={to} className="btn btn-primary btn-sm">{cta}</Link>}
    </div>
  )
}

export default function Dashboard() {
  const { user, member, kids, loading } = useAuth()
  const [params, setParams] = useSearchParams()
  const tab = TABS.some(([k]) => k === params.get('tab')) ? params.get('tab') : 'home'
  const setTab = t => setParams(t === 'home' ? {} : { tab: t })
  const [rsvps, setRsvps] = useState(null)
  const [hosting, setHosting] = useState([])
  const [saved, setSaved] = useState([])
  const [waits, setWaits] = useState([])
  const [checkins, setCheckins] = useState([])
  const [tribeEvents, setTribeEvents] = useState(null)
  const [pastEvents, setPastEvents] = useState(null)
  const when = params.get('when') === 'past' ? 'past' : 'upcoming'
  const setWhen = w => setParams(w === 'past' ? { tab: 'events', when: 'past' } : { tab: 'events' })

  async function load() {
    const { data: ci } = await supabase.rpc('my_checkin_events')
    setCheckins(ci || [])
    const { data: w } = await supabase.from('event_waitlist').select('id, event_id, kid_count, events(*)').eq('member_id', user.id)
    setWaits((w || []).filter(x => x.events && !isPast(x.events)))
    const [{ data: r }, { data: h }, { data: s }] = await Promise.all([
      supabase.from('rsvps').select('*, events(*)').eq('member_id', user.id),
      supabase.from('events').select('*').eq('created_by', user.id).order('event_date'),
      supabase.from('saved_activities').select('*, activities(*)').eq('member_id', user.id)
    ])
    setRsvps((r || []).filter(x => x.events).sort((a, b) => new Date(a.events.event_date) - new Date(b.events.event_date)))
    setHosting((h || []).filter(e => new Date(e.end_date || e.event_date).getTime() > Date.now() - 3 * 86400e3)) // keep for 3 days so hosts can check in
    setSaved((s || []).filter(x => x.activities))
    const { data: pe } = await supabase.rpc('my_past_events')
    setPastEvents((pe || []).map(x => ({ ...x, ev: decorate(x.ev) })))
  }
  useEffect(() => { if (user) load() }, [user])
  useEffect(() => { if (user) loadEvents({ tribeId: member?.tribe_id || null }).then(l => setTribeEvents(l.slice(0, 3))) }, [user, member?.tribe_id])

  async function cancelRsvp(rsvp) {
    const { error } = await supabase.from('rsvps').delete().eq('id', rsvp.id).eq('member_id', user.id)
    if (!error) { track('rsvp_cancel', { event_id: rsvp.event_id }); load() }
  }
  async function leaveWait(w) {
    await supabase.from('event_waitlist').delete().eq('id', w.id)
    setWaits(list => list.filter(x => x.id !== w.id))
  }
  async function unsave(activity) {
    await toggleSaved(user.id, activity.id, true)
    setSaved(list => list.filter(x => x.activity_id !== activity.id))
  }

  if (loading) return <div className="loading-center"><div className="spinner" /></div>
  if (!user) return <Navigate to="/" replace />

  const upcoming = (rsvps || []).filter(r => !isPast(r.events))
  const past = (rsvps || []).filter(r => isPast(r.events)).reverse()
  const next = upcoming[0]
  const sat = nextSaturday()
  const stats = [[upcoming.length, 'Coming up', 'events'], [past.length, 'Saturdays so far', 'events-past'], [saved.length, 'Saved ideas', 'saved'], [kids.length, kids.length === 1 ? 'Kid' : 'Kids', 'profile']]

  return (
    <div>
      <section className="section" style={{ paddingBottom: 0 }}>
        <div className="section-inner">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, flexWrap: 'wrap' }}>
            <div>
              <div className="eyebrow slash-eyebrow">{member?.tribe ? <Link to={`/tribes/${member.tribe.slug}`} style={{ color: 'inherit', textDecoration: 'none' }}>{member.tribe.name} tribe</Link> : 'Your Saturdays'}</div>
              <h1 className="display" style={{ fontSize: 'var(--fs-h1)', lineHeight: 'var(--lh-h1)', margin: '12px 0 8px' }}>Hey, {member?.first_name || 'Dad'}.</h1>
              <p style={{ fontSize: 17, color: 'var(--brand-slate)' }}>{next ? `Next up: ${next.events.title}, ${fmt.long(next.events.event_date)}.` : 'Nothing on the calendar yet. Let’s fix that.'}</p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {isStaff(member) && <Link to="/admin" className="btn btn-secondary btn-sm"><Settings size={18} strokeWidth={2} /> Admin</Link>}
              <Link to="/events/new" className="btn btn-secondary btn-sm"><Plus size={18} strokeWidth={2} /> Host an event</Link>
              <Link to="/events" className="btn btn-primary btn-sm">Find an event <ArrowRight size={18} strokeWidth={2} /></Link>
            </div>
          </div>
          {member?.suspended_at && (
            <div role="alert" style={{ marginTop: 24, padding: '16px 20px', borderLeft: '4px solid var(--error)', background: 'var(--surface-white)' }}>
              <strong>Your account is paused.</strong> You can't RSVP or host right now. Questions? <Link to="/contact" style={{ color: 'var(--accent-text)' }}>Contact us</Link>.
            </div>
          )}
          <InstallTip />
          {checkins.length > 0 && (
            <div style={{ marginTop: 24 }}>
              {checkins.map(c => (
                <Link key={c.event_id} to={`/events/${c.event_id}/checkin`} className="checkin-cta" style={{ marginBottom: 8 }}>
                  <span><span style={{ display: 'block', fontSize: 13, letterSpacing: '.08em', textTransform: 'uppercase' }}>Check-in is open · {fmt.time(c.event_date)}</span>{c.title}</span>
                  <span style={{ whiteSpace: 'nowrap' }}>{c.here} of {c.families} here <ArrowRight size={20} strokeWidth={2.5} style={{ verticalAlign: 'middle' }} /></span>
                </Link>
              ))}
            </div>
          )}
          <div className="dash-tabs" role="tablist" aria-label="Dashboard sections">
            {TABS.map(([k, label]) => (
              <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>{label}</button>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 32 }}>
        <div className="section-inner">
          {rsvps === null && tab !== 'profile' ? <div className="loading-center"><div className="spinner" /></div> : <>

          {tab === 'home' && <>
            <div className="dash-stats">
              {stats.map(([n, label, t]) => (
                <button key={label} onClick={() => (t === 'events-past' ? setWhen('past') : setTab(t))}>
                  <span className="display">{n}</span><span>{label}</span>
                </button>
              ))}
            </div>

            <div className="eyebrow" style={{ marginTop: 40 }}>{next ? 'Your next Saturday' : `This Saturday / ${fmt.day(sat)} ${fmt.mon(sat)}`}</div>
            <h2 className="section-title" style={{ margin: '8px 0 16px' }}>{next ? 'See you there.' : 'Make a plan.'}</h2>
            {next ? <div style={{ borderTop: '1px solid var(--border-subtle)' }}><EventRow ev={next.events} going /></div>
              : tribeEvents === null ? <div className="loading-center"><div className="spinner" /></div>
              : tribeEvents.length ? <div className="event-list">{tribeEvents.map(ev => <EventRow key={ev.id} ev={ev} />)}</div>
              : <Empty title="Nothing scheduled in your tribe yet." body="Be the first. Any member can host a meetup." to="/events/new" cta="Host an event" />}

            {hosting.length > 0 && <>
              <div className="eyebrow" style={{ marginTop: 40 }}>You're hosting</div>
              <div className="event-list" style={{ marginTop: 8 }}>
                {hosting.map(ev => (
                  <div key={ev.id} style={{ position: 'relative' }}>
                    <EventRow ev={ev} />
                    {ev.approval_status !== 'approved' && (
                      <span className={`badge ${ev.approval_status === 'declined' ? 'badge-red' : 'badge-amber'}`} style={{ position: 'absolute', top: 8, right: 0 }}>
                        {ev.approval_status === 'declined' ? 'Not approved' : 'Waiting for approval'}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </>}

            {kids.some(k => !k.birth_year) && (
              <div style={{ marginTop: 40, padding: 20, background: 'var(--surface-muted)', borderLeft: '3px solid var(--brand-orange)' }}>
                <strong>Add your kids' birth years</strong> so hosts can plan for the right ages. <button className="link-btn" style={{ minHeight: 44 }} onClick={() => setTab('profile')}>Update profile</button>
              </div>
            )}
          </>}

          {tab === 'events' && <>
            <div className="when-toggle" role="group" aria-label="Which events" style={{ marginBottom: 24 }}>
              <button aria-pressed={when === 'upcoming'} onClick={() => setWhen('upcoming')}>Coming up ({upcoming.length})</button>
              <button aria-pressed={when === 'past'} onClick={() => setWhen('past')}>Past{pastEvents ? ` (${pastEvents.length})` : ''}</button>
            </div>
            {when === 'past' ? <PastEvents list={pastEvents} /> : <>
            <div className="eyebrow">Coming up</div>
            <div style={{ marginTop: 8, borderTop: '1px solid var(--border-subtle)' }}>
              {upcoming.length ? upcoming.map(r => <RsvpItem key={r.id} rsvp={r} onCancel={() => cancelRsvp(r)} />)
                : <Empty title="No RSVPs yet." body="Pick a Saturday and bring the crew." to="/events" cta="Browse events" />}
            </div>
            {waits.length > 0 && <>
              <div className="eyebrow" style={{ marginTop: 40 }}>On the waitlist</div>
              <div style={{ marginTop: 8, borderTop: '1px solid var(--border-subtle)' }}>
                {waits.map(w => (
                  <div key={w.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <div className="no-row-border"><EventRow ev={w.events} /></div>
                    <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', padding: '0 0 16px', fontSize: 14, color: 'var(--brand-slate)' }}>
                      <span>If a spot opens, you're in automatically and we'll email you.</span>
                      <button className="link-btn" style={{ minHeight: 44 }} onClick={() => leaveWait(w)}>Leave waitlist</button>
                    </div>
                  </div>
                ))}
              </div>
            </>}
            {pastEvents?.length > 0 && <button className="link-btn" style={{ minHeight: 44, marginTop: 24 }} onClick={() => setWhen('past')}>See your past events ({pastEvents.length}) <ArrowRight size={16} strokeWidth={2} style={{ verticalAlign: 'middle' }} /></button>}
            </>}
          </>}

          {tab === 'saved' && (saved.length
            ? <div className="journal-grid">{saved.map(s => <ActivityCard key={s.id} activity={s.activities} saved onToggleSave={unsave} />)}</div>
            : <Empty title="No saved ideas yet." body="Tap the bookmark on any activity to keep it here." to="/activities" cta="Browse activities" />)}

          {tab === 'profile' && <ProfileEditor />}
          </>}
        </div>
      </section>
    </div>
  )
}
