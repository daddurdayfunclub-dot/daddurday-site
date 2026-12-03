import { useEffect, useState, useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CalendarDays, MapPin, Users, Clock, Calendar, Share2, Flag, ShieldCheck, Check, Camera, Navigation } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { track } from '../lib/track'
import { decorate, fmt, timeRange, ageRange, duration, downloadIcs, shareEvent, LIVE_TRIBE, isPaidEvent, spotsLabel } from '../lib/events'
import CategoryIcon from '../components/CategoryIcon'
import RSVPModal from '../components/RSVPModal'
import MessageAttendees from '../components/MessageAttendees'
import ReportModal from '../components/ReportModal'
import EventAlbum from '../components/EventAlbum'
import { EventMap } from '../components/Maps'
import { placesEnabled, ensureCoords } from '../lib/places'
import { isAdminLevel, isChief } from '../lib/roles'
import { ageOf } from '../lib/kids'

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
  const { user, member } = useAuth()
  const [ev, setEv] = useState(undefined)
  const [attendees, setAttendees] = useState(null)
  const [myRsvp, setMyRsvp] = useState(null)
  const [waitPos, setWaitPos] = useState(null)   // my place on the waitlist (1 = next)
  const [waiting, setWaiting] = useState(0)      // families on the waitlist
  const [series, setSeries] = useState([])       // other dates of a repeating event
  const [showWait, setShowWait] = useState(false)
  const [going, setGoing] = useState([])          // signed-in members see who's going
  const [sheet, setSheet] = useState(null)        // check-in counts for host / admins / chief
  const [reporting, setReporting] = useState(false)
  const [showRsvp, setShowRsvp] = useState(false)
  const [showMap, setShowMap] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [toast, setToast] = useState('')

  const load = useCallback(async () => {
    const { data: row } = await supabase.from('events').select('*, tribe:tribes(name, slug)').eq('id', id).maybeSingle()
    if (!row) { setEv(null); return }
    const [{ data: counts }, { data: hosts }] = await Promise.all([supabase.rpc('event_rsvp_counts'), supabase.rpc('event_hosts')])
    setEv(decorate(row, (counts || []).find(c => c.event_id === id), (hosts || []).find(h => h.event_id === id)))
    const { data: wl } = await supabase.rpc('event_waitlist_counts')
    setWaiting(Number((wl || []).find(w => w.event_id === id)?.waiting || 0))
    if (row.series_id) {
      const { data: sib } = await supabase.from('events').select('id, event_date, approval_status').eq('series_id', row.series_id).order('event_date')
      setSeries((sib || []).filter(x => new Date(x.event_date) > new Date()))
    } else setSeries([])
  }, [id])
  const loadMine = useCallback(async () => {
    if (!user) { setMyRsvp(null); return }
    const { data } = await supabase.from('rsvps').select('id, kid_count, adult_count').eq('event_id', id).eq('member_id', user.id).maybeSingle()
    setMyRsvp(data || null)
    const { data: pos } = await supabase.rpc('my_waitlist_position', { p_event: id })
    setWaitPos(!data && typeof pos === 'number' ? pos : null)
  }, [id, user])
  useEffect(() => { load() }, [load])
  // The host (and organizers) see who's coming, including kids' names and ages
  const canSeeAttendees = !!(ev && user && (ev.created_by === user.id || isAdminLevel(member)))
  useEffect(() => {
    if (!canSeeAttendees) { setAttendees(null); return }
    (async () => {
      const { data } = await supabase.from('rsvps').select('id, adult_count, kid_count, kid_ids, checked_in_at, paid_at, members(first_name, email)').eq('event_id', id)
      const ids = (data || []).flatMap(r => r.kid_ids || [])
      const { data: kids } = ids.length ? await supabase.from('kids').select('id, name, birth_year, birth_month, age').in('id', ids) : { data: [] }
      const byId = Object.fromEntries((kids || []).map(k => [k.id, k]))
      setAttendees((data || []).map(r => ({ ...r, kids: (r.kid_ids || []).map(k => byId[k]).filter(Boolean) })))
    })()
  }, [canSeeAttendees, id, ev?.families])
  async function review(status, all = false) {
    let q = supabase.from('events').update({ approval_status: status, reviewed_by: user.id, reviewed_at: new Date().toISOString() })
    q = all && ev.series_id ? q.eq('series_id', ev.series_id).eq('approval_status', 'pending') : q.eq('id', id)
    const { error } = await q
    if (error) flash(error.message); else { flash(status === 'approved' ? 'Approved. It is live.' : 'Declined.'); load() }
  }
  useEffect(() => { loadMine() }, [loadMine])
  const canCheckIn = !!(ev && user && ev.approval_status === 'approved' &&
    (ev.created_by === user.id || isAdminLevel(member) || (isChief(member) && ev.tribe_id === member?.tribe_id)))
  useEffect(() => {
    if (!canCheckIn) { setSheet(null); return }
    supabase.rpc('checkin_list', { p_event: id }).then(({ data }) => setSheet(data ? { total: data.length, here: data.filter(r => r.checked_in_at).length } : null))
  }, [canCheckIn, id])
  useEffect(() => {
    if (!user) { setGoing([]); return }
    supabase.rpc('event_going', { p_event: id }).then(({ data }) => setGoing(data || []))
  }, [user, id, ev?.families])
  useEffect(() => { if (ev) document.title = `${ev.title} | Daddurday Fun Club` }, [ev])
  // Venue position for the map (fills in or refreshes it, and saves it for everyone)
  const [pos, setPos] = useState(null)
  useEffect(() => {
    if (!ev || !placesEnabled) return
    ensureCoords([ev], { save: user ? (eid, c) => supabase.rpc('set_event_coords', { p_event: eid, p_lat: c.lat, p_lng: c.lng }) : null, max: 1 })
      .then(found => found[ev.id] && setPos(found[ev.id]))
  }, [ev?.id, ev?.coords_at, user]) // eslint-disable-line

  const flash = msg => { setToast(msg); setTimeout(() => setToast(''), 3000) }
  async function cancel() {
    const { error } = await supabase.from('rsvps').delete().eq('id', myRsvp.id).eq('member_id', user.id)
    if (!error) { track('rsvp_cancel', { event_id: id }); setConfirmCancel(false); flash("You're off the list. Thanks for letting us know."); loadMine(); load() }
  }
  async function leaveWaitlist() {
    const { error } = await supabase.from('event_waitlist').delete().eq('event_id', id).eq('member_id', user.id)
    if (!error) { flash("You're off the waitlist."); loadMine(); load() }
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

  const startMs = new Date(ev.event_date).getTime(), endMs = new Date(ev.end_date || ev.event_date).getTime()
  const checkInOpen = Date.now() >= startMs - 2 * 3600e3 && Date.now() <= endMs + 3 * 86400e3
  const pct = ev.max_spots ? Math.min(100, Math.round(100 * ev.used / ev.max_spots)) : 0
  const mapEv = pos ? { ...ev, ...pos } : ev
  // Directions go to the meeting spot when the host dropped one, otherwise the venue
  const dest = ev.meet_lat != null ? { lat: ev.meet_lat, lng: ev.meet_lng } : mapEv.lat != null ? { lat: mapEv.lat, lng: mapEv.lng } : null
  const placeQ = [ev.location, ev.address].filter(Boolean).join(', ')
  const mapsUrl = dest
    ? `https://www.google.com/maps/dir/?api=1&destination=${dest.lat},${dest.lng}${ev.meet_lat == null && ev.place_id ? `&destination_place_id=${encodeURIComponent(ev.place_id)}` : ''}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(placeQ)}${ev.place_id ? `&query_place_id=${encodeURIComponent(ev.place_id)}` : ''}`
  const appleUrl = dest
    ? `https://maps.apple.com/?daddr=${dest.lat},${dest.lng}&q=${encodeURIComponent(ev.meet_lat != null ? `Meet here: ${ev.location}` : ev.location)}`
    : `https://maps.apple.com/?daddr=${encodeURIComponent(placeQ)}`
  const mapEmbed = `https://www.google.com/maps?q=${encodeURIComponent([ev.location, ev.address].filter(Boolean).join(', '))}&output=embed`

  const primary = ev.approval_status !== 'approved'
    ? <button className="btn btn-full" disabled>RSVPs open after approval</button>
    : ev.isPast
    ? <button className="btn btn-full" disabled>This event has happened</button>
    : myRsvp
      ? <div className="btn btn-full" style={{ background: 'var(--green-bg)', color: 'var(--success)', cursor: 'default' }}><Check size={18} strokeWidth={2.5} /> You're going</div>
      : waitPos
        ? <div className="btn btn-full" style={{ background: 'var(--surface-muted)', cursor: 'default' }}>You're #{waitPos} on the waitlist</div>
      : ev.isFull
        ? (user ? <button className="btn btn-primary btn-full" onClick={() => setShowWait(true)}>Join the waitlist</button>
                : <button className="btn btn-primary btn-full" onClick={onSignupClick}>Join free to get on the waitlist</button>)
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

          {ev.approval_status === 'pending' && (
            <div role="status" style={{ background: 'var(--surface-white)', border: '1px solid var(--brand-navy)', borderLeft: '4px solid var(--brand-orange)', padding: 16, marginBottom: 20 }}>
              <strong>Waiting for approval.</strong> Only the host and club organizers can see this page. It goes live, and RSVPs open, once it's approved.
              {(isAdminLevel(member) || isChief(member)) && (
                <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                  {series.filter(x => x.approval_status === 'pending').length > 1
                    ? <>
                        <button className="btn btn-primary btn-sm" onClick={() => review('approved', true)}>Approve all {series.filter(x => x.approval_status === 'pending').length} dates</button>
                        <button className="btn btn-secondary btn-sm" onClick={() => review('approved')}>Just this date</button>
                        <button className="btn btn-secondary btn-sm" onClick={() => review('declined', true)}>Decline all</button>
                      </>
                    : <>
                        <button className="btn btn-primary btn-sm" onClick={() => review('approved')}>Approve and publish</button>
                        <button className="btn btn-secondary btn-sm" onClick={() => review('declined')}>Decline</button>
                      </>}
                </div>
              )}
            </div>
          )}
          {ev.approval_status === 'declined' && (
            <div role="status" style={{ background: 'var(--red-bg)', color: 'var(--error)', padding: 16, marginBottom: 20, fontWeight: 600 }}>
              This event wasn't approved. Questions? Email daddurdayfunclub@gmail.com.
            </div>
          )}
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

          <div className="eyebrow" style={{ marginTop: 28 }}>{ev.tribe ? <Link to={`/tribes/${ev.tribe.slug}`} style={{ color: 'inherit', textDecoration: 'none' }}>{ev.tribe.name} tribe</Link> : `${LIVE_TRIBE} tribe`} · {ev.category}</div>
          <h1 className="display" style={{ fontSize: 'clamp(45px, 5vw, 64px)', lineHeight: 1, margin: '8px 0 24px' }}>{ev.title}</h1>
          {!ev.is_active && <p className="badge badge-red" style={{ marginBottom: 16 }}>This event is no longer listed</p>}
          {canCheckIn && checkInOpen && (
            <Link to={`/events/${ev.id}/checkin`} className="checkin-cta">
              <span>Check families in</span>
              <span>{sheet ? `${sheet.here} of ${sheet.total} here` : ''} <ArrowRight size={20} strokeWidth={2.5} style={{ verticalAlign: 'middle' }} /></span>
            </Link>
          )}
          {canCheckIn && !checkInOpen && !ev.isPast && (
            <Link to={`/events/${ev.id}/checkin`} className="btn btn-secondary" style={{ marginBottom: 24 }}>Check-in list · opens 2 hours before</Link>
          )}

          <div className="event-facts">
            <Fact icon={CalendarDays} title={fmt.long(ev.event_date)} sub={timeRange(ev)} />
            <Fact icon={MapPin} title={ev.location} sub={ev.address} />
            <Fact icon={Users} title={ageRange(ev)} sub="Kids with their dads" />
            <Fact icon={Clock} title={duration(ev) || (ev.price || 'Free')} sub={duration(ev) ? (ev.price || 'Free') : null} />
          </div>

          {user && ev.approval_status === 'approved' && Date.now() >= startMs - 30 * 60e3 && <EventAlbum ev={ev} />}

          {series.length > 1 && (
            <section className="event-section">
              <h2>Repeats {({ weekly: 'every week', biweekly: 'every 2 weeks', monthly: 'every month' })[ev.repeat_rule] || 'regularly'}</h2>
              <p style={{ fontSize: 15, color: 'var(--brand-slate)', marginBottom: 12 }}>Each date has its own RSVP. Pick the ones that work for you.</p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {series.map(x => x.id === ev.id
                  ? <span key={x.id} className="btn btn-sm" style={{ background: 'var(--brand-navy)', color: 'var(--brand-sand)', cursor: 'default' }}>{fmt.long(x.event_date)}</span>
                  : <Link key={x.id} to={`/events/${x.id}`} className="btn btn-secondary btn-sm">{fmt.long(x.event_date)}{x.approval_status !== 'approved' ? ' (pending)' : ''}</Link>)}
              </div>
            </section>
          )}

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
                <div><div style={{ fontWeight: 700 }}>{user && ev.created_by ? <Link to={`/members/${ev.created_by}`} style={{ color: 'var(--brand-navy)' }}>{ev.host.host_name}</Link> : ev.host.host_name}</div><div style={{ fontSize: 14, color: 'var(--brand-slate)' }}>{ROLE[ev.host.host_role] || 'Host'} · {ev.tribe?.name || LIVE_TRIBE} tribe</div></div>
              </div>
              <p style={{ fontSize: 15, color: 'var(--brand-slate)', marginBottom: 12 }}>Your host will welcome first-timers and help families get settled.</p>
              <Link to="/code-of-conduct" className="link-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44 }}><ShieldCheck size={20} strokeWidth={1.75} /> Read the code of conduct</Link>
            </section>
          )}

          {user && ev.approval_status === 'approved' && Date.now() < startMs - 30 * 60e3 && (myRsvp || canCheckIn) && (
            <section className="event-section">
              <h2>Photos</h2>
              <div className="album-note" style={{ marginBottom: 0 }}>
                <Camera size={18} strokeWidth={1.75} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                <div>The photo album opens on this page when the event starts. Everyone who's going can add photos from their phone, up to 30 days after. Albums are private to the families who went, the tribe and organizers.</div>
              </div>
            </section>
          )}

          <section className="event-section">
            <h2>Where we'll meet</h2>
            {placesEnabled && mapEv.lat != null ? (
              <>
                <EventMap ev={mapEv} />
                <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginTop: 12 }}>
                  <MapPin size={20} strokeWidth={1.75} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                  <div><div style={{ fontWeight: 700 }}>{ev.location}</div>{ev.address && <div style={{ fontSize: 14, color: 'var(--brand-slate)' }}>{ev.address}</div>}</div>
                </div>
                {ev.meet_lat != null && (
                  <div className="album-note" style={{ marginTop: 12, marginBottom: 0 }}>
                    <Navigation size={18} strokeWidth={1.75} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                    <div><strong>Meeting spot</strong> (the dark pin){ev.meet_note ? `: ${ev.meet_note}` : '. Directions take you right there.'}</div>
                  </div>
                )}
                <div className="directions">
                  <a className="btn btn-primary btn-sm" href={mapsUrl} target="_blank" rel="noopener noreferrer">Directions · Google Maps</a>
                  <a className="btn btn-secondary btn-sm" href={appleUrl} target="_blank" rel="noopener noreferrer">Apple Maps</a>
                </div>
              </>
            ) : showMap ? (
              <iframe title={`Map of ${ev.location}`} src={mapEmbed} style={{ width: '100%', height: 320, border: 0, display: 'block', borderRadius: 'var(--radius)' }} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
            ) : (
              <div style={{ background: 'var(--surface-muted)', padding: '32px 20px', textAlign: 'center', borderRadius: 'var(--radius)' }}>
                <MapPin size={24} strokeWidth={1.75} aria-hidden="true" />
                <div style={{ fontWeight: 700, marginTop: 6 }}>{ev.location}</div>
                {ev.address && <div style={{ fontSize: 14, color: 'var(--brand-slate)', marginTop: 2 }}>{ev.address}</div>}
                <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 16, flexWrap: 'wrap' }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => setShowMap(true)}>Show map</button>
                  <a className="btn btn-secondary btn-sm" href={mapsUrl} target="_blank" rel="noopener noreferrer">Directions</a>
                  <a className="btn btn-secondary btn-sm" href={appleUrl} target="_blank" rel="noopener noreferrer">Apple Maps</a>
                </div>
              </div>
            )}
          </section>
        </main>

        <aside className="event-rail" aria-label="RSVP">
          <div className="eyebrow">Your Saturday plan</div>
          <div className="display" style={{ fontSize: 44, lineHeight: 1.05, margin: '6px 0 16px' }}>{myRsvp ? "You're in." : 'You in?'}</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15 }}>
            <strong>{ev.isFull ? 'Full' : ev.spotsLeft !== null ? spotsLabel(ev) : 'Open'}</strong>
            <span>{ev.price || 'Free'}</span>
          </div>
          {ev.max_spots ? <div className="progress" role="img" aria-label={`${ev.used} of ${ev.max_spots} ${ev.capacity_unit === 'kids' ? 'kid ' : ''}spots taken`}><div style={{ width: `${pct}%` }} /></div> : <div style={{ height: 20 }} />}
          {primary}
          {myRsvp && !ev.isPast && (
            <button className="link-btn" onClick={() => (confirmCancel ? cancel() : setConfirmCancel(true))} style={{ minHeight: 44, marginTop: 4, color: confirmCancel ? 'var(--error)' : undefined }}>
              {confirmCancel ? 'Tap again to cancel your RSVP' : "Can't make it? Cancel RSVP"}
            </button>
          )}
          {waitPos && !ev.isPast && (
            <p style={{ fontSize: 14, color: 'var(--brand-slate)', marginTop: 8 }}>If a spot opens, you're in automatically and we'll email you. <button className="link-btn" style={{ minHeight: 44 }} onClick={leaveWaitlist}>Leave waitlist</button></p>
          )}
          {ev.isFull && !myRsvp && !waitPos && waiting > 0 && <p style={{ fontSize: 14, color: 'var(--brand-slate)', marginTop: 8 }}>{waiting} famil{waiting === 1 ? 'y' : 'ies'} on the waitlist.</p>}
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
            {going.length > 0 && (
              <ul style={{ listStyle: 'none', padding: 0, margin: '12px 0 0' }}>
                {going.map((g, i) => {
                  const ages = (g.kid_ages || []).filter(a => a !== null)
                  const kids = ages.length ? `kids ${ages.join(', ')}` : g.kid_count ? `${g.kid_count} kid${g.kid_count > 1 ? 's' : ''}` : ''
                  const label = <><strong>{g.display_name}</strong>{g.is_host ? ' (host)' : ''}{kids ? <span style={{ color: 'var(--brand-slate)' }}> · {kids}</span> : ''}</>
                  return <li key={i} style={{ padding: '6px 0', fontSize: 14 }}>{g.member_id ? <Link to={`/members/${g.member_id}`} style={{ color: 'var(--brand-navy)', textDecoration: 'none' }}>{label}</Link> : label}</li>
                })}
              </ul>
            )}
            {!user && ev.families > 0 && <p style={{ fontSize: 13, color: 'var(--brand-slate)', marginTop: 8 }}>Members can see who's going.</p>}
            {attendees && waiting > 0 && <div style={{ fontSize: 14, color: 'var(--brand-slate)', marginTop: 4 }}>{waiting} on the waitlist. They move up automatically if someone cancels.</div>}
          </div>
          {attendees && (
            <div id="checkin" style={{ borderTop: '1px solid var(--border-subtle)', marginTop: 20, paddingTop: 20, scrollMarginTop: 90 }}>
              <div className="eyebrow" style={{ marginBottom: 8 }}>Host view · only hosts and organizers see this</div>
              {attendees.length === 0 ? <div style={{ fontSize: 14, color: 'var(--brand-slate)' }}>No RSVPs yet. Share the link to get families in.</div>
                : <>
                  {attendees.map(a => (
                  <div key={a.id} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--border-subtle)', fontSize: 14 }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700 }}>{a.members?.first_name || 'Member'}</div>
                      <div style={{ color: 'var(--brand-slate)' }}>{a.adult_count || 1} adult{(a.adult_count || 1) > 1 ? 's' : ''}{a.kids.length ? ` · ${a.kids.map(k => { const g = ageOf(k); return `${k.name || 'Kid'} (${g ?? '?'}${g != null && (g < (ev.age_min ?? 0) || g > (ev.age_max ?? 99)) ? ', outside ages' : ''})` }).join(', ')}` : a.kid_count ? ` · ${a.kid_count} kid${a.kid_count > 1 ? 's' : ''}` : ''}</div>
                    </div>
                    {isPaidEvent(ev) && a.paid_at ? <span className="badge">Paid</span> : null}
                    {a.checked_in_at ? <span className="badge badge-green">Here</span> : null}
                  </div>
                  ))}
                </>}
              {!ev.isPast && <MessageAttendees eventId={ev.id} count={attendees.length} />}
              {attendees.length > 0 && <button className="link-btn" style={{ minHeight: 44 }} onClick={async () => { try { await navigator.clipboard.writeText(attendees.map(a => a.members?.email).filter(Boolean).join(', ')); flash('Emails copied') } catch {} }}>Copy attendee emails</button>}
            </div>
          )}
          {user
            ? <button className="link-btn" onClick={() => setReporting(true)} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44, marginTop: 16 }}><Flag size={18} strokeWidth={1.75} /> Report event</button>
            : <a href={`mailto:daddurdayfunclub@gmail.com?subject=${encodeURIComponent(`Report event: ${ev.title}`)}&body=${encodeURIComponent(`Event: ${window.location.href}\n\nWhat happened:`)}`} className="link-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44, marginTop: 16 }}><Flag size={18} strokeWidth={1.75} /> Report event</a>}
        </aside>
      </div>

      {canCheckIn && checkInOpen && (
        <div className="event-mobile-bar">
          <div style={{ flex: 1, minWidth: 0, fontWeight: 700 }}>{sheet ? `${sheet.here} of ${sheet.total} here` : 'Check-in is open'}</div>
          <Link to={`/events/${ev.id}/checkin`} className="btn btn-primary">Check families in</Link>
        </div>
      )}
      {!(canCheckIn && checkInOpen) && ev.approval_status === 'approved' && !ev.isPast && !myRsvp && !waitPos && (
        <div className="event-mobile-bar">
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{fmt.long(ev.event_date)} · {fmt.time(ev.event_date)}</div>
            <div style={{ fontSize: 13, color: 'var(--brand-slate)' }}>{ev.isFull ? 'Full · ' : ev.spotsLeft !== null ? `${spotsLabel(ev)} · ` : ''}{ev.price || 'Free'}</div>
          </div>
          {!user ? <button className="btn btn-primary" onClick={onSignupClick}>{ev.isFull ? 'Join for waitlist' : 'Join to RSVP'}</button>
            : ev.isFull ? <button className="btn btn-primary" onClick={() => setShowWait(true)}>Waitlist</button>
            : <button className="btn btn-primary" onClick={() => setShowRsvp(true)}>RSVP</button>}
        </div>
      )}

      {showRsvp && <RSVPModal event={ev} onClose={() => setShowRsvp(false)} onSuccess={() => { setShowRsvp(false); flash("You're in. See you there."); loadMine(); load() }} />}
      {reporting && <ReportModal eventId={ev.id} name={ev.title} onClose={() => setReporting(false)} />}
      {showWait && <RSVPModal event={ev} waitlist onClose={() => setShowWait(false)} onSuccess={() => { setShowWait(false); flash("You're on the waitlist."); loadMine(); load() }} />}
      {toast && <div className="toast success" role="status">{toast}</div>}
    </div>
  )
}
