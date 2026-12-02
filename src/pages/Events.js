import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { EVENTS } from '../data/seedData'
import { track } from '../lib/track'
import { CATEGORY_LIST } from '../lib/categories'
import { ageLabel } from '../lib/kids'

function RSVPModal({ event, onClose, onSuccess }) {
  const { user, member, kids } = useAuth()
  // Default: all of your kids are coming; uncheck any who aren't
  const [form, setForm] = useState({ adultCount: 1, kidCount: 1, selectedKids: kids.map(k => k.id), waiver: false, photoOk: false })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function toggleKid(kidId) {
    setForm(f => ({ ...f, selectedKids: f.selectedKids.includes(kidId) ? f.selectedKids.filter(id => id !== kidId) : [...f.selectedKids, kidId] }))
  }

  async function handleRSVP() {
    if (!form.waiver) { setError('Please accept the event waiver to RSVP.'); return }
    setLoading(true); setError('')
    try {
      const { error } = await supabase.from('rsvps').insert({
        event_id: event.id, member_id: user.id,
        adult_count: parseInt(form.adultCount, 10) || 1,
        kid_count: kids.length > 0 ? form.selectedKids.length : (parseInt(form.kidCount, 10) || 0),
        kid_ids: kids.length > 0 ? form.selectedKids : [],
        waiver_accepted_at: new Date().toISOString(),
        photo_ok: form.photoOk
      })
      if (error) throw error
      track('rsvp', { event_id: event.id })
      onSuccess()
    } catch (e) {
      setError(e.message.includes('unique') || e.message.includes('duplicate') ? "You're already signed up for this event!" : e.message)
    } finally { setLoading(false) }
  }

  const eventDate = new Date(event.event_date)
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <button className="modal-close" onClick={onClose} aria-label="Close">✕</button>
        <div style={{background:'var(--navy)', borderRadius:12, padding:'16px 20px', marginBottom:24, display:'flex', gap:14, alignItems:'center'}}>
          <div style={{fontSize:32}}>{event.image_emoji}</div>
          <div>
            <div style={{color:'#fff', fontWeight:600, fontSize:15}}>{event.title}</div>
            <div style={{color:'rgba(255,255,255,0.55)', fontSize:13, marginTop:2}}>{eventDate.toLocaleDateString('en-US', {weekday:'long', month:'long', day:'numeric'})} · {eventDate.toLocaleTimeString('en-US', {hour:'numeric', minute:'2-digit'})}</div>
            <div style={{color:'rgba(255,255,255,0.55)', fontSize:13}}>{event.location}</div>
          </div>
        </div>
        <div className="modal-title">RSVP for this event</div>
        <div className="modal-sub">Hi {member?.first_name}! Confirm your spot below.</div>
        <div className="form-group">
          <label className="form-label">Number of adults</label>
          <select className="form-select" value={form.adultCount} onChange={e => setForm(f => ({...f, adultCount: e.target.value}))}>
            {[1,2,3,4].map(n => <option key={n} value={n}>{n} adult{n > 1 ? 's' : ''}</option>)}
          </select>
        </div>
        {kids.length > 0 ? (
          <div className="form-group">
            <label className="form-label">Which kids are coming?</label>
            <div style={{display:'flex', flexDirection:'column', gap:8}}>
              {kids.map(kid => (
                <label key={kid.id} style={{display:'flex', alignItems:'center', gap:10, padding:'10px 14px', border:'1.5px solid', borderColor: form.selectedKids.includes(kid.id) ? 'var(--amber)' : 'var(--border)', borderRadius:9, cursor:'pointer', background: form.selectedKids.includes(kid.id) ? 'var(--amber-light)' : '#fff'}}>
                  <input type="checkbox" checked={form.selectedKids.includes(kid.id)} onChange={() => toggleKid(kid.id)} style={{accentColor:'var(--amber)'}}/>
                  <span style={{fontWeight:500, fontSize:14}}>{kid.name || 'Your kid'} <span style={{color:'var(--muted)', fontWeight:400}}>· {ageLabel(kid)}</span></span>
                </label>
              ))}
            </div>
          </div>
        ) : (
          <div className="form-group">
            <label className="form-label">Number of kids attending</label>
            <select className="form-select" value={form.kidCount} onChange={e => setForm(f => ({...f, kidCount: e.target.value}))}>
              {[0,1,2,3,4,5].map(n => <option key={n} value={n}>{n} kid{n !== 1 ? 's' : ''}</option>)}
            </select>
          </div>
        )}
        <div style={{background:'var(--gray)', borderRadius:10, padding:'14px 16px', marginBottom:14, display:'flex', flexDirection:'column', gap:12}}>
          <label style={{display:'flex', gap:10, alignItems:'flex-start', fontSize:13, lineHeight:1.5, color:'#333', cursor:'pointer'}}>
            <input type="checkbox" checked={form.waiver} onChange={e => setForm(f => ({...f, waiver: e.target.checked}))} style={{marginTop:3, width:18, height:18, accentColor:'var(--amber)', flexShrink:0}} />
            <span>I accept the <a href="/terms#waiver" target="_blank" rel="noreferrer">event waiver</a>. I'm the parent or guardian of the kids I'm bringing and will supervise them the whole time.</span>
          </label>
          <label style={{display:'flex', gap:10, alignItems:'flex-start', fontSize:13, lineHeight:1.5, color:'#333', cursor:'pointer'}}>
            <input type="checkbox" checked={form.photoOk} onChange={e => setForm(f => ({...f, photoOk: e.target.checked}))} style={{marginTop:3, width:18, height:18, accentColor:'var(--amber)', flexShrink:0}} />
            <span>Photos OK: group photos that include my kids may be shared by the club (never with names). Optional.</span>
          </label>
        </div>
        <button className="btn btn-primary btn-full btn-lg" onClick={handleRSVP} disabled={loading} style={{marginTop:8}}>
          {loading ? <span className="spinner"/> : "Confirm RSVP 🎉"}
        </button>
        {error && <p className="form-error" style={{marginTop:8}}>{error}</p>}
      </div>
    </div>
  )
}

export default function Events({ onSignupClick }) {
  const { user } = useAuth()
  const [events, setEvents] = useState([])
  const [rsvps, setRsvps] = useState([])
  const [counts, setCounts] = useState({})
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('All')
  const [rsvpEvent, setRsvpEvent] = useState(null)
  const [toast, setToast] = useState('')
  const CATEGORIES = ['All', ...CATEGORY_LIST]

  useEffect(() => { loadEvents() }, [])
  useEffect(() => { if (user) loadRsvps() }, [user])

  async function loadEvents() {
    const { data } = await supabase.from('events').select('*').eq('is_active', true).order('event_date')
    setEvents(data?.length ? data : EVENTS.map((e, i) => ({...e, id: `seed-${i}`})))
    const { data: c } = await supabase.rpc('event_rsvp_counts')
    setCounts(Object.fromEntries((c || []).map(r => [r.event_id, r])))
    setLoading(false)
  }
  async function loadRsvps() {
    const { data } = await supabase.from('rsvps').select('event_id').eq('member_id', user?.id)
    setRsvps(data?.map(r => r.event_id) || [])
  }
  function showToast(msg) { setToast(msg); setTimeout(() => setToast(''), 3000) }
  const filtered = filter === 'All' ? events : events.filter(e => e.category === filter)

  return (
    <div>
      <section style={{background:'var(--navy)', padding:'clamp(48px,8vw,80px) 1.5rem clamp(56px,9vw,90px)'}}>
        <div style={{maxWidth:1080, margin:'0 auto'}}>
          <div className="section-tag section-tag-dark">Meetups</div>
          <h1 className="bebas section-title section-title-white">Upcoming Events</h1>
          <p className="section-sub section-sub-white">Real Daddurday meetups near you. Show up, make memories.</p>
        </div>
      </section>
      <section className="section">
        <div className="section-inner">
          <div style={{display:'flex', gap:8, flexWrap:'wrap', marginBottom:28}}>
            {CATEGORIES.map(cat => (
              <button key={cat} onClick={() => setFilter(cat)} className="btn btn-sm" style={{background: filter === cat ? 'var(--navy)' : '#fff', color: filter === cat ? 'var(--amber)' : 'var(--muted)', border:'1.5px solid', borderColor: filter === cat ? 'var(--navy)' : 'var(--border)'}}>{cat}</button>
            ))}
          </div>
          {loading ? (
            <div className="loading-center"><div className="spinner" style={{borderTopColor:'var(--navy)'}}/></div>
          ) : filtered.length === 0 ? (
            <div style={{textAlign:'center', padding:'60px 20px'}}><div style={{fontSize:48, marginBottom:16}}>📅</div><div style={{fontSize:18, fontWeight:600, color:'var(--navy)', marginBottom:8}}>No events yet</div></div>
          ) : (
            <div style={{display:'flex', flexDirection:'column', gap:14}}>
              {filtered.map(event => {
                const date = new Date(event.event_date)
                const hasRsvp = rsvps.includes(event.id)
                const c = counts[event.id] || { families: 0, kids: 0 }
                const spotsLeft = event.max_spots ? Math.max(event.max_spots - Number(c.families), 0) : null
                const isFull = spotsLeft === 0
                return (
                  <div key={event.id} style={{border:'1px solid var(--border)', borderRadius:14, padding:'18px 20px', background:'#fff', display:'flex', gap:16, alignItems:'flex-start', flexWrap:'wrap'}}>
                    <div style={{minWidth:56, textAlign:'center', background:'var(--navy)', borderRadius:10, padding:'10px 8px', flexShrink:0}}>
                      <div style={{fontSize:9, color:'var(--amber)', fontWeight:600, letterSpacing:1}}>{date.toLocaleString('en-US',{month:'short'}).toUpperCase()}</div>
                      <div className="bebas" style={{fontSize:28, color:'#fff', lineHeight:1}}>{date.getDate()}</div>
                    </div>
                    <div style={{flex:1, minWidth:200}}>
                      <div style={{display:'flex', alignItems:'flex-start', gap:10, flexWrap:'wrap', marginBottom:6}}>
                        <div style={{fontSize:16, fontWeight:600, color:'var(--navy)'}}>{event.title}</div>
                        {hasRsvp && <span className="badge badge-green">✓ You're going!</span>}
                      </div>
                      <div style={{fontSize:13, color:'var(--muted)', marginBottom:6}}>📍 {event.location} · {date.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})} · Ages {event.age_min}+</div>
                      <div style={{fontSize:13, color:'#444', lineHeight:1.5, marginBottom:10}}>{event.description}</div>
                      <div style={{display:'flex', gap:8, alignItems:'center', flexWrap:'wrap'}}>
                        {Number(c.families) > 0 && <span className="badge badge-blue">{c.families} famil{Number(c.families) === 1 ? 'y' : 'ies'} going{Number(c.kids) > 0 ? ` · ${c.kids} kid${Number(c.kids) === 1 ? '' : 's'}` : ''}</span>}
                        {spotsLeft !== null && <span className={`badge ${isFull ? 'badge-red' : spotsLeft <= 3 ? 'badge-amber' : 'badge-green'}`}>{isFull ? 'Full' : `${spotsLeft} spot${spotsLeft === 1 ? '' : 's'} left`}</span>}
                        <span className="badge badge-amber">{event.category}</span>
                      </div>
                    </div>
                    <div style={{flexShrink:0, alignSelf:'center'}}>
                      {hasRsvp ? <button className="btn btn-secondary btn-sm" disabled style={{opacity:0.6}}>Reserved ✓</button>
                      : isFull ? <button className="btn btn-secondary btn-sm" disabled style={{opacity:0.6}}>Full</button>
                      : user ? <button className="btn btn-primary btn-sm" onClick={() => setRsvpEvent(event)}>RSVP</button>
                      : <button className="btn btn-primary btn-sm" onClick={onSignupClick}>Join to RSVP</button>}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </section>
      {rsvpEvent && <RSVPModal event={rsvpEvent} onClose={() => setRsvpEvent(null)} onSuccess={() => { setRsvpEvent(null); loadRsvps(); loadEvents(); showToast("You're in! 🎉 See you there!") }} />}
      {toast && <div className="toast success">{toast}</div>}
    </div>
  )
}
