// Host an event: any member can propose one. Members' events wait for a quick
// OK from an admin or chief; chiefs' and admins' events go live right away.
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { isStaff } from '../lib/roles'
import { track } from '../lib/track'
import { CATEGORY_LIST } from '../lib/categories'
import CategoryIcon from '../components/CategoryIcon'
import { useEffect } from 'react'
import { loadTribes } from '../lib/tribes'
import { repeatDates, REPEAT_LABEL, priceText } from '../lib/events'
import CostField, { costError } from '../components/CostField'
import PlaceInput from '../components/PlaceInput'
import MeetingSpotField from '../components/MeetingSpotField'
import { placesEnabled } from '../lib/places'
import { CheckCircle } from 'lucide-react'

export default function HostEvent({ onSignupClick, onLoginClick }) {
  const { user, member, loading } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [form, setForm] = useState({
    title: '', category: CATEGORY_LIST.includes(params.get('category')) ? params.get('category') : '',
    date: '', start: '09:00', end: '11:00', location: '', address: '', description: '', age_min: 3, age_max: 14, max_spots: '12', capacity_unit: 'families', place_id: null, venue: null, meet: { lat: null, lng: null, note: '' }, repeat: '', count: 4, cost: { paid: false, amount: '', per: 'family' }
  })
  const [tribes, setTribes] = useState([])
  const [tribeId, setTribeId] = useState('')
  useEffect(() => { loadTribes().then(all => setTribes(all.filter(t => t.status === 'live'))) }, [])
  useEffect(() => { if (!tribeId && tribes.length) setTribeId(member?.tribe_id && tribes.some(t => t.id === member.tribe_id) ? member.tribe_id : tribes[0].id) }, [tribes, member, tribeId])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const staff = isStaff(member)

  if (loading) return <div className="loading-center"><div className="spinner" /></div>
  if (!user) return (
    <div className="section"><div className="section-inner" style={{ maxWidth: 640 }}>
      <div className="eyebrow slash-eyebrow">Host an event</div>
      <h1 className="section-title" style={{ marginTop: 12 }}>Got a Saturday idea?</h1>
      <p style={{ fontSize: 17, color: 'var(--brand-slate)', marginBottom: 24 }}>Any member can host. Join free (or log in) and you can post your first event in a couple of minutes.</p>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <button className="btn btn-primary" onClick={onSignupClick}>Join free</button>
        <button className="btn btn-secondary" onClick={onLoginClick}>Log in</button>
      </div>
    </div></div>
  )

  async function submit(e) {
    e.preventDefault()
    if (!form.title.trim() || !form.category || !form.date || !form.start || !form.location.trim()) {
      setError('Add a title, activity, date, start time and place.'); return
    }
    const start = new Date(`${form.date}T${form.start}`)
    const end = form.end ? new Date(`${form.date}T${form.end}`) : null
    if (start < new Date()) { setError('Pick a date and time in the future.'); return }
    if (end && end <= start) { setError('End time needs to be after the start time.'); return }
    if (costError(form.cost)) { setError(costError(form.cost)); return }
    setSaving(true); setError('')
    const dates = repeatDates(form.date, form.repeat || null, form.repeat ? Math.min(12, Math.max(2, parseInt(form.count, 10) || 2)) : 1)
    const seriesId = form.repeat ? crypto.randomUUID() : null
    const base = {
      title: form.title.trim().slice(0, 120), category: form.category,
      location: form.location.trim().slice(0, 120), address: form.address.trim().slice(0, 200) || null,
      description: form.description.trim().slice(0, 4000) || null,
      age_min: parseInt(form.age_min, 10) || 0, age_max: parseInt(form.age_max, 10) || 18,
      max_spots: form.max_spots ? Math.max(1, parseInt(form.max_spots, 10)) : null, capacity_unit: form.capacity_unit, place_id: form.place_id || null,
      lat: form.venue?.lat ?? null, lng: form.venue?.lng ?? null, coords_at: form.venue ? new Date().toISOString() : null,
      meet_lat: form.meet.lat, meet_lng: form.meet.lng, meet_note: form.meet.note.trim().slice(0, 200) || null,
      price: form.cost.paid ? priceText(form.cost.amount, form.cost.per) : 'Free',
      price_amount: form.cost.paid ? Math.round(Number(form.cost.amount) * 100) / 100 : null, price_per: form.cost.paid ? form.cost.per : null,
      is_active: true, created_by: user.id, tribe_id: tribeId || null,
      approval_status: staff ? 'approved' : 'pending',
      series_id: seriesId, repeat_rule: form.repeat || null
    }
    const rows = dates.map(day => ({
      ...base,
      event_date: new Date(`${day}T${form.start}`).toISOString(),
      end_date: form.end ? new Date(`${day}T${form.end}`).toISOString() : null
    }))
    const { data, error } = await supabase.from('events').insert(rows).select('id, event_date')
    setSaving(false)
    if (error) { setError(error.message); return }
    track('host_event', { category: form.category, pending: !staff, dates: rows.length })
    const first = [...(data || [])].sort((a, b) => new Date(a.event_date) - new Date(b.event_date))[0]
    navigate(first ? `/events/${first.id}` : '/dashboard')
  }

  return (
    <div className="section">
      <form className="section-inner" style={{ maxWidth: 760 }} onSubmit={submit} noValidate>
        <Link to="/events" className="link-btn" style={{ display: 'flex', width: 'fit-content', alignItems: 'center', gap: 6, minHeight: 44, color: 'var(--brand-navy)' }}><ArrowLeft size={18} strokeWidth={2} /> All events</Link>
        <div className="eyebrow slash-eyebrow" style={{ marginTop: 12 }}>Host an event</div>
        <h1 className="display" style={{ fontSize: 'clamp(45px,5vw,64px)', lineHeight: 1, margin: '10px 0 12px' }}>Make a plan.</h1>
        <p style={{ fontSize: 17, color: 'var(--brand-slate)', marginBottom: 32 }}>
          {staff ? 'Your event goes live as soon as you post it.' : 'Post it here. A club organizer gives it a quick OK, usually within a day, then it goes live and families can RSVP.'}
        </p>

        <fieldset className="form-group" style={{ border: 'none' }}>
          <legend className="form-label" style={{ marginBottom: 8 }}>Activity *</legend>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 8 }}>
            {CATEGORY_LIST.map(c => (
              <label key={c} style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 52, padding: '0 14px', cursor: 'pointer', borderRadius: 'var(--radius)', fontWeight: 600,
                border: `1px solid ${form.category === c ? 'var(--brand-navy)' : 'var(--border-subtle)'}`, background: form.category === c ? 'var(--brand-navy)' : 'var(--surface-white)', color: form.category === c ? 'var(--brand-sand)' : 'var(--brand-navy)' }}>
                <input type="radio" name="category" value={c} checked={form.category === c} onChange={() => set('category', c)} className="sr-only" />
                <CategoryIcon category={c} size={20} /> {c}
              </label>
            ))}
          </div>
        </fieldset>

        {tribes.length > 1 && (
          <div className="form-group"><label className="form-label" htmlFor="h-tribe">Tribe</label>
            <select id="h-tribe" className="form-select" value={tribeId} onChange={e => setTribeId(e.target.value)}>
              {tribes.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select></div>
        )}
        <div className="form-group"><label className="form-label" htmlFor="h-title">Event name *</label>
          <input id="h-title" className="form-input" maxLength={120} value={form.title} onChange={e => set('title', e.target.value)} placeholder="Saturday morning bike ride" /></div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
          <div className="form-group"><label className="form-label" htmlFor="h-date">Date *</label>
            <input id="h-date" type="date" className="form-input" value={form.date} onChange={e => set('date', e.target.value)} /></div>
          <div className="form-group"><label className="form-label" htmlFor="h-start">Starts *</label>
            <input id="h-start" type="time" className="form-input" value={form.start} onChange={e => set('start', e.target.value)} /></div>
          <div className="form-group"><label className="form-label" htmlFor="h-end">Ends</label>
            <input id="h-end" type="time" className="form-input" value={form.end} onChange={e => set('end', e.target.value)} /></div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
          <div className="form-group"><label className="form-label" htmlFor="h-repeat">Repeats</label>
            <select id="h-repeat" className="form-select" value={form.repeat} onChange={e => set('repeat', e.target.value)}>
              <option value="">Doesn't repeat</option>
              {Object.entries(REPEAT_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select></div>
          {form.repeat && <div className="form-group"><label className="form-label" htmlFor="h-count">How many dates</label>
            <select id="h-count" className="form-select" value={form.count} onChange={e => set('count', e.target.value)}>
              {[2, 3, 4, 5, 6, 8, 10, 12].map(n => <option key={n} value={n}>{n} dates</option>)}
            </select></div>}
        </div>
        {form.repeat && form.date && (
          <p className="form-hint" style={{ marginTop: -8, marginBottom: 16 }}>
            {repeatDates(form.date, form.repeat, parseInt(form.count, 10)).map(d => new Date(`${d}T12:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })).join(' · ')}
            . Each date gets its own RSVP list{staff ? '' : ', and one approval covers them all'}.
          </p>
        )}

        <div className="form-group"><label className="form-label" htmlFor="h-loc">Where *</label>
          <PlaceInput id="h-loc" maxLength={120} value={form.location} placeholder="Doheny State Beach"
            onChange={v => set('location', v)}
            onPick={p => setForm(f => ({ ...f, location: p.name.slice(0, 120), address: p.address, place_id: p.placeId, venue: p.lat != null ? { lat: p.lat, lng: p.lng } : null, meet: { lat: null, lng: null, note: f.meet.note } }))} />
          <div className="form-hint">{placesEnabled ? 'Start typing a park, beach or address and pick it from the list. ' : ''}Use a public place for meetups with families you haven't met yet.</div></div>
        <div className="form-group"><label className="form-label" htmlFor="h-addr">Street address</label>
          <PlaceInput id="h-addr" value={form.address} placeholder="25300 Dana Point Harbor Dr, Dana Point, CA"
            onChange={v => setForm(f => ({ ...f, address: v, place_id: null, venue: null }))}
            onPick={p => setForm(f => ({ ...f, address: p.address, place_id: p.placeId, location: f.location || p.name.slice(0, 120), venue: p.lat != null ? { lat: p.lat, lng: p.lng } : null }))} />
          {form.place_id && <div className="form-hint" style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--success)', fontWeight: 600 }}><CheckCircle size={16} strokeWidth={2} /> Verified address</div>}</div>
        <MeetingSpotField venue={form.venue} value={form.meet} onChange={v => set('meet', v)} />

        <div className="form-group"><label className="form-label" htmlFor="h-desc">What you'll do</label>
          <textarea id="h-desc" className="form-input" rows={6} maxLength={4000} value={form.description} onChange={e => set('description', e.target.value)}
            placeholder={'The plan, where to meet, and what to bring.\n\nExample: Meet at the north lot. Easy 5-mile ride on the bike path, then tacos. Bring helmets and water.'} /></div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
          <div className="form-group"><label className="form-label" htmlFor="h-amin">Kids' ages from</label>
            <input id="h-amin" type="number" min="0" max="18" className="form-input" value={form.age_min} onChange={e => set('age_min', e.target.value)} /></div>
          <div className="form-group"><label className="form-label" htmlFor="h-amax">to</label>
            <input id="h-amax" type="number" min="0" max="18" className="form-input" value={form.age_max} onChange={e => set('age_max', e.target.value)} /></div>
          <div className="form-group" style={{ gridColumn: 'span 2' }}><label className="form-label" htmlFor="h-spots">Limit</label>
            <div style={{ display: 'flex', gap: 6 }}>
              <input id="h-spots" type="number" min="1" max="200" className="form-input" style={{ flex: '0 0 84px' }} value={form.max_spots} onChange={e => set('max_spots', e.target.value)} />
              <select className="form-select" value={form.capacity_unit} onChange={e => set('capacity_unit', e.target.value)} aria-label="Limit counts">
                <option value="families">families</option>
                <option value="kids">kids</option>
              </select>
            </div>
            <div className="form-hint">Blank for no limit. Pick kids when it's about supplies, like 12 birdhouse kits.</div></div>
        </div>
        <CostField id="h-cost" value={form.cost} onChange={v => set('cost', v)} />

        <div style={{ background: 'var(--surface-white)', border: '1px solid var(--border-subtle)', padding: 16, borderRadius: 'var(--radius)', fontSize: 14, lineHeight: 1.55, margin: '8px 0 24px' }}>
          As host, you'll welcome families and follow the <Link to="/code-of-conduct">Code of Conduct</Link>. Every parent supervises their own kids.
        </div>
        <button type="submit" className="btn btn-primary btn-lg" disabled={saving} aria-busy={saving}>{saving ? <span className="spinner" /> : staff ? (form.repeat ? `Post ${form.count} dates` : 'Post event') : 'Send for approval'}</button>
        {error && <p className="form-error" role="alert" style={{ marginTop: 10 }}>{error}</p>}
      </form>
    </div>
  )
}
