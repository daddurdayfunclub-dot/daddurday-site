// src/pages/Admin.js
//
// Admin panel: manage events, blog posts and activities, see attendees, and
// view simple stats. Only members with is_admin = true can use it; the
// database enforces the same rule, so hiding the page is not the only lock.

import { useState, useEffect, useCallback } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { ageOf } from '../lib/kids'
import { CATEGORY_LIST } from '../lib/categories'
import { ROLES, ROLE_INFO, roleOf, isOwner, isAdminLevel, isChief, isStaff } from '../lib/roles'
import RichEditor from '../components/RichEditor'
import CoverPhotoInput from '../components/CoverPhotoInput'
import CostField, { costFromEvent, costError } from '../components/CostField'
import PlaceInput from '../components/PlaceInput'
import MeetingSpotField from '../components/MeetingSpotField'
import { priceText } from '../lib/events'
import { looksLikeHtml, legacyTextToHtml, sectionsToHtml } from '../lib/richText'
import { CategoryTile } from '../components/CategoryIcon'
import { Lock, Plus } from 'lucide-react'

const EVENT_CATEGORIES = CATEGORY_LIST
const ACTIVITY_CATEGORIES = CATEGORY_LIST
const TABS = [
  { id: 'events', label: 'Events', staff: true },
  { id: 'blog', label: 'Journal', staff: true },
  { id: 'activities', label: 'Activities', staff: true },
  { id: 'tribes', label: 'Tribes', staff: true },
  { id: 'members', label: 'Members', staff: false },
  { id: 'stats', label: 'Stats', staff: false },
  { id: 'reports', label: 'Reports', staff: true },
  { id: 'emails', label: 'Inbox & emails', staff: false },
  { id: 'settings', label: 'Settings', staff: false },
]

// ---------- small helpers ----------

// Pending events, with each repeating series shown once (its first date)
function groupSeries(list) {
  const out = [], seen = {}
  for (const ev of [...list].sort((a, b) => new Date(a.event_date) - new Date(b.event_date))) {
    if (ev.series_id && seen[ev.series_id]) { seen[ev.series_id].dates++; continue }
    const item = { ev, dates: 1 }
    if (ev.series_id) seen[ev.series_id] = item
    out.push(item)
  }
  return out
}

function toLocalInput(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  const pad = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function fmtDate(iso, withTime = true) {
  if (!iso) return ''
  const d = new Date(iso)
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) +
    (withTime ? ' · ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '')
}

function slugify(text) {
  return text.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80)
}

function StatusBadge({ item, me }) {
  if (item.published) return <span className="badge badge-green">Live</span>
  if (item.created_by && item.created_by !== me?.id) return <span className="badge badge-red">Needs review</span>
  return <span className="badge badge-amber">{isChief(me) ? 'Waiting for approval' : 'Draft'}</span>
}

function Field({ label, hint, children }) {
  return (
    <div className="form-group">
      <label className="form-label">{label}</label>
      {children}
      {hint && <div className="form-hint">{hint}</div>}
    </div>
  )
}

function Row({ children }) {
  return <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>{children}</div>
}

function EditorModal({ title, onClose, children, wide }) {
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: wide ? 920 : 680 }}>
        <button className="modal-close" onClick={onClose} aria-label="Close">✕</button>
        <div className="modal-title" style={{ marginBottom: 20 }}>{title}</div>
        {children}
      </div>
    </div>
  )
}

function ConfirmButton({ label = 'Delete', confirmLabel = 'Confirm delete', onConfirm, style }) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return
    const t = setTimeout(() => setArmed(false), 4000)
    return () => clearTimeout(t)
  }, [armed])
  return (
    <button
      className="btn btn-sm"
      style={{ background: armed ? 'var(--red)' : 'var(--red-bg)', color: armed ? '#fff' : 'var(--red)', ...style }}
      onClick={() => (armed ? (setArmed(false), onConfirm()) : setArmed(true))}
    >
      {armed ? confirmLabel : label}
    </button>
  )
}

const card = { background: 'var(--surface-white)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius)', padding: '14px 18px', marginBottom: 10 }
const pill = active => ({ background: active ? 'var(--brand-navy)' : 'transparent', color: active ? 'var(--brand-sand)' : 'var(--brand-navy)', border: '1px solid', borderColor: active ? 'var(--brand-navy)' : 'var(--border-subtle)' })

// ---------- Events ----------

const EMPTY_EVENT = {
  title: '', category: 'Explore', event_date: '', location: '', address: '', description: '',
  max_spots: '', age_min: 0, age_max: 18, image_emoji: '🏕️', is_active: true, end_time: '', tribe_id: '', capacity_unit: 'families', venue: null, meet: { lat: null, lng: null, note: '' }, cost: { paid: false, amount: '', per: 'family' }
}

function EventEditor({ initial, onClose, onSaved }) {
  const { member: me } = useAuth()
  const [form, setForm] = useState(initial.id
    ? { ...initial, event_date: toLocalInput(initial.event_date), max_spots: initial.max_spots ?? '', cost: costFromEvent(initial),
        end_time: initial.end_date ? toLocalInput(initial.end_date).slice(11, 16) : '', tribe_id: initial.tribe_id || '',
        venue: initial.lat != null ? { lat: initial.lat, lng: initial.lng } : null, venueFresh: false,
        meet: { lat: initial.meet_lat ?? null, lng: initial.meet_lng ?? null, note: initial.meet_note || '' } }
    : EMPTY_EVENT)
  const [tribes, setTribes] = useState([])
  useEffect(() => {
    supabase.from('tribes').select('id, name, status').order('name').then(({ data }) => {
      setTribes(data || [])
      setForm(f => f.tribe_id ? f : { ...f, tribe_id: me?.tribe_id || (data || []).find(t => t.status === 'live')?.id || '' })
    })
  }, [me?.tribe_id])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  async function save() {
    if (!form.title || !form.event_date || !form.location) { setError('Title, date/time and location are required.'); return }
    if (costError(form.cost)) { setError(costError(form.cost)); return }
    if (!form.tribe_id) { setError('Pick a tribe so the event shows on that tribe\'s Events page.'); return }
    const endDate = form.end_time ? new Date(`${form.event_date.slice(0, 10)}T${form.end_time}`) : null
    if (endDate && endDate <= new Date(form.event_date)) { setError('End time needs to be after the start time.'); return }
    setSaving(true); setError('')
    const row = {
      title: form.title.trim(),
      category: form.category,
      event_date: new Date(form.event_date).toISOString(),
      location: form.location.trim(),
      address: form.address?.trim() || null,
      description: form.description?.trim() || null,
      max_spots: form.max_spots === '' ? null : parseInt(form.max_spots, 10),
      capacity_unit: form.capacity_unit === 'kids' ? 'kids' : 'families',
      place_id: form.place_id || null,
      meet_lat: form.meet?.lat ?? null, meet_lng: form.meet?.lng ?? null, meet_note: (form.meet?.note || '').trim().slice(0, 200) || null,
      ...(form.venueFresh ? { lat: form.venue?.lat ?? null, lng: form.venue?.lng ?? null, coords_at: form.venue ? new Date().toISOString() : null } : {}),
      ...(!form.venue ? { lat: null, lng: null, coords_at: null } : {}),
      age_min: parseInt(form.age_min, 10) || 0,
      age_max: parseInt(form.age_max, 10) || 18,
      image_emoji: form.image_emoji || '🏕️',
      cover_url: form.cover_url || null,
      is_active: !!form.is_active,
      tribe_id: form.tribe_id,
      price: form.cost.paid ? priceText(form.cost.amount, form.cost.per) : 'Free',
      price_amount: form.cost.paid ? Math.round(Number(form.cost.amount) * 100) / 100 : null,
      price_per: form.cost.paid ? form.cost.per : null,
      end_date: endDate ? endDate.toISOString() : null
    }
    const { error } = initial.id
      ? await supabase.from('events').update(row).eq('id', initial.id)
      : await supabase.from('events').insert(row)
    setSaving(false)
    if (error) setError(error.message)
    else onSaved(initial.id ? 'Event updated' : 'Event created')
  }

  return (
    <EditorModal title={initial.id ? 'Edit event' : 'New event'} onClose={onClose}>
      <Field label="Title *"><input className="form-input" value={form.title} onChange={e => set('title', e.target.value)} placeholder="Doheny Beach Bonfire" /></Field>
      <Row>
        <Field label="Date and time *"><input className="form-input" type="datetime-local" value={form.event_date} onChange={e => set('event_date', e.target.value)} /></Field>
        <Field label="Category">
          <select className="form-select" value={form.category} onChange={e => set('category', e.target.value)}>
            {EVENT_CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
        </Field>
      </Row>
      <Row>
        <Field label="Ends at" hint="Optional, same day"><input className="form-input" type="time" value={form.end_time} onChange={e => set('end_time', e.target.value)} /></Field>
        <Field label="Tribe *" hint="Where the event is listed">
          <select className="form-select" value={form.tribe_id} onChange={e => set('tribe_id', e.target.value)}>
            <option value="">Pick a tribe</option>
            {tribes.map(t => <option key={t.id} value={t.id}>{t.name}{t.status !== 'live' ? ' (not live yet)' : ''}</option>)}
          </select>
        </Field>
      </Row>
      <CostField id="admin-cost" value={form.cost} onChange={v => set('cost', v)} />
      <Field label="Location name *" hint="Short name shown on the event card. Start typing to pick a real place.">
        <PlaceInput id="admin-loc" maxLength={120} value={form.location} placeholder="Doheny State Beach" onChange={v => set('location', v)}
          onPick={p => setForm(f => ({ ...f, location: p.name.slice(0, 120), address: p.address, place_id: p.placeId, venue: p.lat != null ? { lat: p.lat, lng: p.lng } : null, venueFresh: true, meet: { lat: null, lng: null, note: f.meet?.note || '' } }))} />
      </Field>
      <Field label="Street address" hint={form.place_id ? '✓ Verified address. Used for the map and directions.' : 'Used for the map and directions'}>
        <PlaceInput id="admin-addr" value={form.address || ''} placeholder="25300 Dana Point Harbor Dr, Dana Point, CA 92629"
          onChange={v => setForm(f => ({ ...f, address: v, place_id: null, venue: null }))}
          onPick={p => setForm(f => ({ ...f, address: p.address, place_id: p.placeId, location: f.location || p.name.slice(0, 120), venue: p.lat != null ? { lat: p.lat, lng: p.lng } : null, venueFresh: true }))} />
      </Field>
      <MeetingSpotField venue={form.venue} value={form.meet} onChange={v => set('meet', v)} />
      <CoverPhotoInput value={form.cover_url || ''} onChange={v => set('cover_url', v)} folder="events" />
      <Field label="Description"><textarea className="form-input" rows={5} value={form.description || ''} onChange={e => set('description', e.target.value)} placeholder="What we're doing, what to bring, where to meet" /></Field>
      <Row>
        <Field label="Limit" hint="Blank = no limit">
          <div style={{ display: 'flex', gap: 6 }}>
            <input className="form-input" type="number" min="1" style={{ flex: '0 0 84px' }} value={form.max_spots} onChange={e => set('max_spots', e.target.value)} aria-label="Limit" />
            <select className="form-select" value={form.capacity_unit || 'families'} onChange={e => set('capacity_unit', e.target.value)} aria-label="Limit counts">
              <option value="families">families</option>
              <option value="kids">kids</option>
            </select>
          </div>
        </Field>
        <Field label="Kids' ages from"><input className="form-input" type="number" min="0" max="18" value={form.age_min} onChange={e => set('age_min', e.target.value)} /></Field>
        <Field label="to"><input className="form-input" type="number" min="0" max="18" value={form.age_max} onChange={e => set('age_max', e.target.value)} /></Field>
      </Row>
      <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, marginBottom: 20, cursor: 'pointer' }}>
        <input type="checkbox" checked={!!form.is_active} onChange={e => set('is_active', e.target.checked)} style={{ accentColor: 'var(--brand-navy)', width: 20, height: 20 }} />
        Show this event on the website
      </label>
      <button className="btn btn-primary btn-full btn-lg" onClick={save} disabled={saving}>{saving ? <span className="spinner" /> : 'Save event'}</button>
      {error && <p className="form-error" style={{ marginTop: 8 }}>{error}</p>}
    </EditorModal>
  )
}

function Attendees({ event, onClose, onChanged }) {
  const [rows, setRows] = useState(null)
  const [kidsById, setKidsById] = useState({})
  const [copied, setCopied] = useState(false)

  const load = useCallback(async () => {
    const { data } = await supabase.from('rsvps')
      .select('id, adult_count, kid_count, kid_ids, created_at, members(first_name, email, city)')
      .eq('event_id', event.id).order('created_at')
    setRows(data || [])
    const ids = (data || []).flatMap(r => r.kid_ids || [])
    if (ids.length) {
      const { data: kids } = await supabase.from('kids').select('*').in('id', ids)
      setKidsById(Object.fromEntries((kids || []).map(k => [k.id, k])))
    }
  }, [event.id])
  useEffect(() => { load() }, [load])

  async function remove(id) {
    const { error } = await supabase.from('rsvps').delete().eq('id', id)
    if (!error) { load(); onChanged() }
  }

  const kidsFor = r => (r.kid_ids?.length ? r.kid_ids.map(id => kidsById[id]).filter(Boolean) : [])
  const kidCount = r => (r.kid_ids?.length ? r.kid_ids.length : Number(r.kid_count) || 0)
  const totals = (rows || []).reduce((t, r) => ({ families: t.families + 1, adults: t.adults + (Number(r.adult_count) || 1), kids: t.kids + kidCount(r) }), { families: 0, adults: 0, kids: 0 })
  const emails = (rows || []).map(r => r.members?.email).filter(Boolean)

  async function copyEmails() {
    try { await navigator.clipboard.writeText(emails.join(', ')); setCopied(true); setTimeout(() => setCopied(false), 2500) } catch { /* ignore */ }
  }

  return (
    <EditorModal title={`Who's coming`} onClose={onClose}>
      <div style={{ fontWeight: 600, color: 'var(--navy)', marginTop: -12 }}>{event.title}</div>
      <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 16 }}>{fmtDate(event.event_date)} · {event.location}</div>
      {rows === null ? <div className="loading-center"><div className="spinner"  /></div> : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8, marginBottom: 16 }}>
            {[['Families', totals.families + (event.max_spots ? ` / ${event.max_spots}` : '')], ['Adults', totals.adults], ['Kids', totals.kids]].map(([l, v]) => (
              <div key={l} style={{ background: 'var(--brand-sand)', borderRadius: 'var(--radius)', padding: 12, textAlign: 'center' }}>
                <div className="display" style={{ fontSize: 28 }}>{v}</div>
                <div style={{ fontSize: 11, color: 'var(--muted)' }}>{l}</div>
              </div>
            ))}
          </div>
          {rows.length === 0 ? <p style={{ color: 'var(--muted)', fontSize: 14 }}>No RSVPs yet.</p> : rows.map(r => (
            <div key={r.id} style={{ ...card, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 180 }}>
                <div style={{ fontWeight: 600, color: 'var(--navy)' }}>{r.members?.first_name || 'Member'}</div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>{r.members?.email}{r.members?.city ? ` · ${r.members.city}` : ''}</div>
                <div style={{ fontSize: 13, color: '#444', marginTop: 4 }}>
                  {Number(r.adult_count) || 1} adult{(Number(r.adult_count) || 1) > 1 ? 's' : ''} · {kidCount(r)} kid{kidCount(r) !== 1 ? 's' : ''}
                  {kidsFor(r).length > 0 && ` (${kidsFor(r).map(k => `${k.name || 'Kid'}, ${ageOf(k)}`).join('; ')})`}
                </div>
              </div>
              <ConfirmButton label="Remove" confirmLabel="Confirm remove" onConfirm={() => remove(r.id)} />
            </div>
          ))}
          {emails.length > 0 && (
            <button className="btn btn-secondary btn-full" style={{ marginTop: 8 }} onClick={copyEmails}>
              {copied ? '✓ Copied. Paste into Gmail BCC' : `Copy all ${emails.length} email${emails.length > 1 ? 's' : ''}`}
            </button>
          )}
        </>
      )}
    </EditorModal>
  )
}

function EventsAdmin({ toast }) {
  const { member: me } = useAuth()
  const [events, setEvents] = useState(null)
  const [counts, setCounts] = useState({})
  const [editing, setEditing] = useState(null)
  const [viewing, setViewing] = useState(null)
  const [showPast, setShowPast] = useState(false)
  const [pending, setPending] = useState([])

  const load = useCallback(async () => {
    let q = supabase.from('events').select('*').neq('approval_status', 'pending').order('event_date', { ascending: true })
    if (!isAdminLevel(me)) q = q.eq('created_by', me.id)
    const { data } = await q
    setEvents(data || [])
    // Member-proposed events waiting for an OK (admins and chiefs review)
    const { data: p } = await supabase.from('events').select('*').eq('approval_status', 'pending').order('created_at', { ascending: true })
    setPending((p || []).filter(e => isAdminLevel(me) || isChief(me) || e.created_by === me.id))
    const { data: r } = await supabase.from('rsvps').select('event_id, kid_count, kid_ids')
    const c = {}
    ;(r || []).forEach(x => {
      c[x.event_id] = c[x.event_id] || { families: 0, kids: 0 }
      c[x.event_id].families += 1
      c[x.event_id].kids += x.kid_ids?.length || Number(x.kid_count) || 0
    })
    setCounts(c)
  }, [me])
  useEffect(() => { load() }, [load])

  async function toggleActive(ev) {
    const { error } = await supabase.from('events').update({ is_active: !ev.is_active }).eq('id', ev.id)
    if (!error) { toast(ev.is_active ? 'Event hidden from the website' : 'Event is live on the website'); load() }
  }
  async function review(ev, status) {
    // A repeating event is reviewed as one: every pending date in the series
    let q = supabase.from('events').update({ approval_status: status, reviewed_by: me.id, reviewed_at: new Date().toISOString() })
    q = ev.series_id ? q.eq('series_id', ev.series_id).eq('approval_status', 'pending') : q.eq('id', ev.id)
    const { error } = await q
    if (error) toast(error.message, 'error'); else { toast(status === 'approved' ? 'Approved. It is live.' : 'Declined'); load() }
  }
  async function remove(ev) {
    const { error } = await supabase.from('events').delete().eq('id', ev.id)
    if (error) toast(error.message, 'error'); else { toast('Event deleted'); load() }
  }

  if (!events) return <div className="loading-center"><div className="spinner"  /></div>
  const now = new Date()
  const upcoming = events.filter(e => new Date(e.event_date) >= now)
  const past = events.filter(e => new Date(e.event_date) < now).reverse()
  const list = showPast ? past : upcoming

  return (
    <div>
      {pending.length > 0 && (
        <div style={{ ...card, borderLeft: '4px solid var(--brand-orange)', padding: 20, marginBottom: 24 }}>
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>Waiting for approval ({groupSeries(pending).length})</div>
          <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 12 }}>Proposed by members. Approving publishes the event and opens RSVPs.</div>
          {groupSeries(pending).map(({ ev, dates }) => (
            <div key={ev.id} style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', padding: '12px 0', borderTop: '1px solid var(--border)' }}>
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ fontWeight: 600 }}>{ev.title}</div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>{ev.category} · {fmtDate(ev.event_date)}{dates > 1 ? ` · repeats, ${dates} dates` : ''} · {ev.location}</div>
              </div>
              <Link to={`/events/${ev.id}`} className="btn btn-secondary btn-sm">View</Link>
              {(isAdminLevel(me) || isChief(me)) && <>
                <button className="btn btn-primary btn-sm" onClick={() => review(ev, 'approved')}>{dates > 1 ? `Approve all ${dates}` : 'Approve'}</button>
                <button className="btn btn-secondary btn-sm" onClick={() => review(ev, 'declined')}>Decline</button>
              </>}
            </div>
          ))}
        </div>
      )}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 16 }}>
        <button className="btn btn-primary" onClick={() => setEditing({})}><Plus size={18} strokeWidth={2} /> New event</button>
        <div style={{ flex: 1 }} />
        {[['Upcoming', false, upcoming.length], ['Past', true, past.length]].map(([l, v, n]) => (
          <button key={l} className="btn btn-sm" onClick={() => setShowPast(v)}
            style={pill(showPast === v)}>{l} ({n})</button>
        ))}
      </div>
      {list.length === 0 && <div style={{ ...card, textAlign: 'center', color: 'var(--muted)', padding: 40 }}>{showPast ? 'No past events.' : 'No upcoming events. Create one!'}</div>}
      {list.map(ev => {
        const c = counts[ev.id] || { families: 0, kids: 0 }
        return (
          <div key={ev.id} style={{ ...card, display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap', opacity: ev.is_active ? 1 : 0.6 }}>
            <CategoryTile category={ev.category} size={48} />
            <div style={{ flex: 1, minWidth: 200 }}>
              <div style={{ fontWeight: 600, color: 'var(--navy)' }}>
                {ev.title} {!ev.is_active && <span className="badge badge-red" style={{ marginLeft: 6 }}>Hidden</span>}
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>{fmtDate(ev.event_date)} · {ev.location}</div>
              <div style={{ fontSize: 12, color: 'var(--green)', fontWeight: 600, marginTop: 2 }}>
                {c.families} famil{c.families === 1 ? 'y' : 'ies'}{ev.max_spots && ev.capacity_unit !== 'kids' ? ` of ${ev.max_spots}` : ''} · {c.kids} kid{c.kids !== 1 ? 's' : ''}{ev.max_spots && ev.capacity_unit === 'kids' ? ` of ${ev.max_spots}` : ''}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {ev.approval_status === 'approved' && Date.now() >= new Date(ev.event_date).getTime() - 2 * 3600e3 && Date.now() <= new Date(ev.end_date || ev.event_date).getTime() + 3 * 86400e3 &&
                <Link to={`/events/${ev.id}/checkin`} className="btn btn-primary btn-sm">Check in</Link>}
              <button className="btn btn-dark btn-sm" onClick={() => setViewing(ev)}>Attendees</button>
              <button className="btn btn-secondary btn-sm" onClick={() => setEditing(ev)}>Edit</button>
              <button className="btn btn-secondary btn-sm" onClick={() => toggleActive(ev)}>{ev.is_active ? 'Hide' : 'Show'}</button>
              <ConfirmButton onConfirm={() => remove(ev)} />
            </div>
          </div>
        )
      })}
      {editing && <EventEditor initial={editing} onClose={() => setEditing(null)} onSaved={msg => { setEditing(null); toast(msg); load() }} />}
      {viewing && <Attendees event={viewing} onClose={() => setViewing(null)} onChanged={load} />}
    </div>
  )
}

// ---------- Blog ----------

const EMPTY_POST = { title: '', slug: '', category: '', excerpt: '', content: '', cover_url: '', author_name: '', author_bio: '', published: false }

function PostEditor({ initial, defaultAuthor, onClose, onSaved }) {
  const { member: me } = useAuth()
  const canPublish = isAdminLevel(me)
  const [form, setForm] = useState(initial.id
    ? { ...initial, content: looksLikeHtml(initial.content) ? initial.content : legacyTextToHtml(initial.content || '') }
    : { ...EMPTY_POST, author_name: defaultAuthor })
  const [slugTouched, setSlugTouched] = useState(!!initial.id)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  async function save(publishOverride) {
    const published = canPublish ? (publishOverride ?? form.published) : false
    if (!form.title || !form.slug || !form.author_name) { setError('Title, web address and author are required.'); return }
    setSaving(true); setError('')
    const row = {
      title: form.title.trim(), slug: slugify(form.slug), category: form.category?.trim() || null,
      excerpt: form.excerpt?.trim() || null, content: form.content || '', author_name: form.author_name.trim(),
      author_bio: form.author_bio?.trim() || null, cover_url: form.cover_url || null,
      published,
      ...(published && !initial.published ? { published_at: new Date().toISOString() } : {})
    }
    const { error } = initial.id
      ? await supabase.from('blog_posts').update(row).eq('id', initial.id)
      : await supabase.from('blog_posts').insert(row)
    setSaving(false)
    if (error) setError(error.message.includes('slug') ? 'That web address is already used by another post.' : error.message)
    else onSaved(published ? 'Post is live' : canPublish ? 'Draft saved' : 'Saved. Sent for approval.')
  }

  return (
    <EditorModal wide title={initial.id ? 'Edit post' : 'New post'} onClose={onClose}>
      <Field label="Title *"><input className="form-input" value={form.title} onChange={e => { set('title', e.target.value); if (!slugTouched) set('slug', slugify(e.target.value)) }} /></Field>
      <Field label="Web address *" hint={`daddurday.com/journal/${form.slug || 'your-post'}`}><input className="form-input" value={form.slug} onChange={e => { setSlugTouched(true); set('slug', e.target.value) }} /></Field>
      <Field label="Category"><input className="form-input" value={form.category || ''} onChange={e => set('category', e.target.value)} placeholder="Camping, Build Together, Our Story..." /></Field>
      <CoverPhotoInput value={form.cover_url} onChange={v => set('cover_url', v)} folder="blog" />
      <Field label="Short summary" hint="Shown on the blog list and in link previews"><textarea className="form-input" rows={2} value={form.excerpt || ''} onChange={e => set('excerpt', e.target.value)} /></Field>
      <div className="form-group">
        <label className="form-label">Post</label>
        <RichEditor value={form.content} onChange={v => set('content', v)} folder="blog" placeholder="Tell the story of the Saturday..." />
      </div>
      <Row>
        <Field label="Author *"><input className="form-input" value={form.author_name} onChange={e => set('author_name', e.target.value)} /></Field>
        <Field label="Author bio"><input className="form-input" value={form.author_bio || ''} onChange={e => set('author_bio', e.target.value)} /></Field>
      </Row>
      <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
        {canPublish ? (
          <>
            <button className="btn btn-secondary btn-lg" style={{ flex: 1 }} onClick={() => save(false)} disabled={saving}>{form.published ? 'Unpublish' : 'Save as draft'}</button>
            <button className="btn btn-primary btn-lg" style={{ flex: 1 }} onClick={() => save(true)} disabled={saving}>{saving ? <span className="spinner" /> : (form.published ? 'Save' : 'Publish')}</button>
          </>
        ) : (
          <button className="btn btn-primary btn-lg" style={{ flex: 1 }} onClick={() => save(false)} disabled={saving}>{saving ? <span className="spinner" /> : 'Save and send for approval'}</button>
        )}
      </div>
      {error && <p className="form-error" style={{ marginTop: 8 }}>{error}</p>}
    </EditorModal>
  )
}

function BlogAdmin({ toast, defaultAuthor }) {
  const { member: me } = useAuth()
  const [posts, setPosts] = useState(null)
  const [editing, setEditing] = useState(null)
  const load = useCallback(async () => {
    let q = supabase.from('blog_posts').select('*').order('published_at', { ascending: false })
    if (!isAdminLevel(me)) q = q.eq('created_by', me.id)
    const { data } = await q
    // Posts waiting for review first
    setPosts((data || []).sort((a, b) => Number(a.published) - Number(b.published)))
  }, [me])
  useEffect(() => { load() }, [load])

  async function remove(p) {
    const { error } = await supabase.from('blog_posts').delete().eq('id', p.id)
    if (error) toast(error.message, 'error'); else { toast('Post deleted'); load() }
  }

  if (!posts) return <div className="loading-center"><div className="spinner"  /></div>
  return (
    <div>
      <button className="btn btn-primary" style={{ marginBottom: 16 }} onClick={() => setEditing({})}>+ New post</button>
      {posts.map(p => (
        <div key={p.id} style={{ ...card, display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
          {p.cover_url
            ? <img src={p.cover_url} alt="" style={{ width: 72, height: 48, objectFit: 'cover', borderRadius: 4 }} />
            : <div style={{ width: 72, height: 48, borderRadius: 4, background: 'var(--gray)', border: '1px dashed var(--border)', fontSize: 10, color: 'var(--muted)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>No photo</div>}
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ fontWeight: 600, color: 'var(--navy)' }}>{p.title}</div>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>
              <StatusBadge item={p} me={me} /> {p.category} · {p.author_name}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <Link className="btn btn-secondary btn-sm" to={`/journal/${p.slug}`}>View</Link>
            {(isAdminLevel(me) || !p.published) && <button className="btn btn-secondary btn-sm" onClick={() => setEditing(p)}>{!p.published && p.created_by !== me.id ? 'Review' : 'Edit'}</button>}
            {(isAdminLevel(me) || !p.published) && <ConfirmButton onConfirm={() => remove(p)} />}
          </div>
        </div>
      ))}
      {editing && <PostEditor initial={editing} defaultAuthor={defaultAuthor} onClose={() => setEditing(null)} onSaved={msg => { setEditing(null); toast(msg); load() }} />}
    </div>
  )
}

// ---------- Activities ----------

const EMPTY_ACTIVITY = { title: '', category: 'Explore', description: '', difficulty: 'Easy', age_min: 3, age_max: 16, duration: '', cost_estimate: '', cover_url: '', body: '', published: false }

function ActivityEditor({ initial, onClose, onSaved }) {
  const { member: me } = useAuth()
  const canPublish = isAdminLevel(me)
  const [form, setForm] = useState(initial.id
    ? { ...initial, body: initial.content?.body_html || sectionsToHtml(initial.content || {}) }
    : EMPTY_ACTIVITY)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  async function save(publishOverride) {
    const published = canPublish ? (publishOverride ?? form.published) : false
    if (!form.title || !form.category) { setError('Title and category are required.'); return }
    setSaving(true); setError('')
    const row = {
      title: form.title.trim(), category: form.category, description: form.description?.trim() || null,
      difficulty: form.difficulty || null, age_min: parseInt(form.age_min, 10) || 0, age_max: parseInt(form.age_max, 10) || 18,
      duration: form.duration?.trim() || null, cost_estimate: form.cost_estimate?.trim() || null,
      cover_url: form.cover_url || null,
      published,
      content: { body_html: form.body || '' }
    }
    const { error } = initial.id
      ? await supabase.from('activities').update(row).eq('id', initial.id)
      : await supabase.from('activities').insert(row)
    setSaving(false)
    if (error) setError(error.message); else onSaved(published ? 'Activity is live' : canPublish ? 'Draft saved' : 'Saved. Sent for approval.')
  }

  return (
    <EditorModal wide title={initial.id ? 'Edit activity' : 'New activity'} onClose={onClose}>
      <Field label="Title *"><input className="form-input" value={form.title} onChange={e => set('title', e.target.value)} /></Field>
      <Row>
        <Field label="Category *"><select className="form-select" value={form.category} onChange={e => set('category', e.target.value)}>{ACTIVITY_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Difficulty"><select className="form-select" value={form.difficulty || ''} onChange={e => set('difficulty', e.target.value)}><option>Easy</option><option>Moderate</option><option>Challenging</option></select></Field>
        <Field label="Ages from"><input className="form-input" type="number" min="0" max="18" value={form.age_min} onChange={e => set('age_min', e.target.value)} /></Field>
        <Field label="to"><input className="form-input" type="number" min="0" max="18" value={form.age_max} onChange={e => set('age_max', e.target.value)} /></Field>
      </Row>
      <Row>
        <Field label="How long"><input className="form-input" value={form.duration || ''} onChange={e => set('duration', e.target.value)} placeholder="2-3 hours" /></Field>
        <Field label="Cost"><input className="form-input" value={form.cost_estimate || ''} onChange={e => set('cost_estimate', e.target.value)} placeholder="$15-25" /></Field>
      </Row>
      <Field label="One-line description" hint="Shown on the activity card"><input className="form-input" value={form.description || ''} onChange={e => set('description', e.target.value)} /></Field>
      <CoverPhotoInput value={form.cover_url} onChange={v => set('cover_url', v)} folder="activities" />
      <div className="form-group">
        <label className="form-label">The guide</label>
        <RichEditor value={form.body} onChange={v => set('body', v)} folder="activities" placeholder="Intro, then sections like Packing List, Steps, Recipes. Add photos of the finished project and a how-to video." />
      </div>
      <div style={{ display: 'flex', gap: 10 }}>
        {canPublish ? (
          <>
            <button className="btn btn-secondary btn-lg" style={{ flex: 1 }} onClick={() => save(false)} disabled={saving}>{form.published ? 'Unpublish' : 'Save as draft'}</button>
            <button className="btn btn-primary btn-lg" style={{ flex: 1 }} onClick={() => save(true)} disabled={saving}>{saving ? <span className="spinner" /> : (form.published ? 'Save' : 'Publish')}</button>
          </>
        ) : (
          <button className="btn btn-primary btn-lg" style={{ flex: 1 }} onClick={() => save(false)} disabled={saving}>{saving ? <span className="spinner" /> : 'Save and send for approval'}</button>
        )}
      </div>
      {error && <p className="form-error" style={{ marginTop: 8 }}>{error}</p>}
    </EditorModal>
  )
}

function ActivitiesAdmin({ toast }) {
  const { member: me } = useAuth()
  const [items, setItems] = useState(null)
  const [editing, setEditing] = useState(null)
  const load = useCallback(async () => {
    let q = supabase.from('activities').select('*').order('category').order('title')
    if (!isAdminLevel(me)) q = q.eq('created_by', me.id)
    const { data } = await q
    setItems((data || []).sort((a, b) => Number(a.published) - Number(b.published)))
  }, [me])
  useEffect(() => { load() }, [load])

  async function remove(a) {
    const { error } = await supabase.from('activities').delete().eq('id', a.id)
    if (error) toast(error.message, 'error'); else { toast('Activity deleted'); load() }
  }

  if (!items) return <div className="loading-center"><div className="spinner"  /></div>
  return (
    <div>
      <button className="btn btn-primary" style={{ marginBottom: 16 }} onClick={() => setEditing({})}>+ New activity</button>
      {items.map(a => (
        <div key={a.id} style={{ ...card, display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ fontWeight: 600, color: 'var(--navy)' }}>{a.title}</div>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}><StatusBadge item={a} me={me} /> {a.category} · {a.difficulty} · Ages {a.age_min}-{a.age_max}</div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {(isAdminLevel(me) || !a.published) && <button className="btn btn-secondary btn-sm" onClick={() => setEditing(a)}>{!a.published && a.created_by !== me.id ? 'Review' : 'Edit'}</button>}
            <ConfirmButton onConfirm={() => remove(a)} />
          </div>
        </div>
      ))}
      {editing && <ActivityEditor initial={editing} onClose={() => setEditing(null)} onSaved={msg => { setEditing(null); toast(msg); load() }} />}
    </div>
  )
}

// ---------- Tribes ----------

function TribesAdmin({ toast }) {
  const { member: me } = useAuth()
  const [tribes, setTribes] = useState(null)
  const [sel, setSel] = useState(null)
  const [form, setForm] = useState(null)
  const [people, setPeople] = useState([])
  const [moves, setMoves] = useState([])
  const [waitlist, setWaitlist] = useState([])
  const [recommend, setRecommend] = useState(null) // { member, to, why }

  const load = useCallback(async () => {
    const { data } = await supabase.from('tribes').select('*').order('name')
    const visible = isAdminLevel(me) ? (data || []) : (data || []).filter(t => t.id === me.tribe_id)
    setTribes(visible)
    setSel(s => s && visible.some(t => t.id === s) ? s : visible[0]?.id || null)
    const { data: mv } = await supabase.from('tribe_move_requests')
      .select('*, who:members!tribe_move_requests_member_id_fkey(first_name, email), from:tribes!tribe_move_requests_from_tribe_fkey(name), to:tribes!tribe_move_requests_to_tribe_fkey(name, id)')
      .eq('status', 'pending').order('created_at')
    setMoves(mv || [])
    if (isAdminLevel(me)) {
      const { data: wl } = await supabase.from('tribe_interest').select('*, tribe:tribes(name)').order('created_at', { ascending: false })
      setWaitlist(wl || [])
    }
  }, [me])
  useEffect(() => { load() }, [load])

  useEffect(() => {
    const t = (tribes || []).find(x => x.id === sel)
    setForm(t ? { ...t } : null)
    if (!t) return
    supabase.from('members').select('id, first_name, email, city, created_at, role').eq('tribe_id', t.id).order('created_at', { ascending: false })
      .then(({ data }) => setPeople(data || []))
  }, [sel, tribes])

  async function save() {
    const row = { tagline: form.tagline || null, description: form.description || null, cover_url: form.cover_url || null }
    if (isAdminLevel(me)) Object.assign(row, { name: form.name, region: form.region, state: form.state || null, country: form.country || 'United States', status: form.status })
    const { error } = await supabase.from('tribes').update(row).eq('id', form.id)
    if (error) toast(error.message, 'error'); else { toast('Tribe page saved'); load() }
  }
  async function addTribe() {
    const name = window.prompt('New tribe name (city or region)')
    if (!name) return
    const slug = slugify(name)
    const { error } = await supabase.from('tribes').insert({ name: name.trim(), slug, status: 'planned', sort_order: 50 })
    if (error) toast(error.message, 'error'); else { toast(`${name} added as a planned tribe`); load() }
  }
  async function review(id, approve) {
    const { error } = await supabase.rpc('review_tribe_move', { request_id: id, approve })
    if (error) toast(error.message, 'error'); else { toast(approve ? 'Move approved' : 'Move declined'); load() }
  }
  async function sendRecommend() {
    const to = tribes.find(t => t.id === recommend.to) || (await supabase.from('tribes').select('slug').eq('id', recommend.to).single()).data
    const { error } = await supabase.rpc('request_tribe_move', { target: recommend.member.id, to_slug: to.slug, why: recommend.why })
    if (error) toast(error.message, 'error'); else { toast('Recommendation sent for review'); setRecommend(null); load() }
  }

  if (!tribes) return <div className="loading-center"><div className="spinner" /></div>
  if (!tribes.length) return <p style={{ color: 'var(--muted)' }}>You aren't assigned to a tribe yet. Ask an admin to set your home tribe.</p>
  const fresh = d => Date.now() - new Date(d).getTime() < 14 * 864e5
  const myMoves = moves.filter(m => isAdminLevel(me) || m.to?.id === me.tribe_id || m.from_tribe === me.tribe_id)

  return (
    <div>
      {myMoves.length > 0 && (
        <div style={{ ...card, borderLeft: '4px solid var(--brand-orange)', padding: 20, marginBottom: 24 }}>
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 8 }}>Tribe move requests ({myMoves.length})</div>
          {myMoves.map(m => (
            <div key={m.id} style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', padding: '10px 0', borderTop: '1px solid var(--border)' }}>
              <div style={{ flex: 1, minWidth: 220 }}>
                <div style={{ fontWeight: 600 }}>{m.who?.first_name} · {m.from?.name || 'No tribe'} → {m.to?.name}</div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>{m.requested_by === m.member_id ? 'Asked by the member' : 'Recommended by a chief'}{m.reason ? ` · "${m.reason}"` : ''} · {fmtDate(m.created_at)}</div>
              </div>
              {(isAdminLevel(me) || m.to?.id === me.tribe_id) && m.member_id !== me.id && <>
                <button className="btn btn-primary btn-sm" onClick={() => review(m.id, true)}>Approve</button>
                <button className="btn btn-secondary btn-sm" onClick={() => review(m.id, false)}>Decline</button>
              </>}
            </div>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20, alignItems: 'center' }}>
        {tribes.map(t => (
          <button key={t.id} className="btn btn-sm" onClick={() => setSel(t.id)}
            style={pill(sel === t.id)}>
            {t.name}{t.status !== 'live' ? ' (planned)' : ''}
          </button>
        ))}
        {isAdminLevel(me) && <button className="btn btn-secondary btn-sm" onClick={addTribe}>+ Add tribe</button>}
      </div>

      {form && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20, alignItems: 'start' }}>
          <div style={{ ...card, padding: 20 }}>
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 12 }}>Tribe page</div>
            {isAdminLevel(me) && (
              <Row>
                <Field label="Name"><input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></Field>
                <Field label="Region" hint="Shown on cards, e.g. Coastal California"><input className="form-input" value={form.region || ''} onChange={e => setForm(f => ({ ...f, region: e.target.value }))} /></Field>
                <Field label="State / province" hint="Used for the tribe filter"><input className="form-input" maxLength={60} value={form.state || ''} onChange={e => setForm(f => ({ ...f, state: e.target.value }))} /></Field>
                <Field label="Country"><input className="form-input" maxLength={60} value={form.country || 'United States'} onChange={e => setForm(f => ({ ...f, country: e.target.value }))} /></Field>
                <Field label="Status"><select className="form-select" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}><option value="live">Live</option><option value="planned">Planned (waitlist)</option></select></Field>
              </Row>
            )}
            <Field label="Tagline" hint="One line under the tribe name"><input className="form-input" maxLength={160} value={form.tagline || ''} onChange={e => setForm(f => ({ ...f, tagline: e.target.value }))} /></Field>
            <Field label="About the tribe"><textarea className="form-input" rows={5} maxLength={4000} value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Where you meet, what you like to do, what a first Saturday looks like." /></Field>
            <CoverPhotoInput value={form.cover_url || ''} onChange={v => setForm(f => ({ ...f, cover_url: v }))} folder="tribes" />
            <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 12 }}>The cover is where local flavor lives: your coastline, your skyline, your park.</div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-primary" onClick={save}>Save</button>
              <Link to={`/tribes/${form.slug}`} className="btn btn-secondary">View page</Link>
            </div>
          </div>

          <div style={{ ...card, padding: 20 }}>
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>Members ({people.length})</div>
            <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 12 }}>Newest first. "New" means joined in the last 14 days.</div>
            {people.length === 0 ? <p style={{ fontSize: 14, color: 'var(--muted)' }}>No members yet.</p> : people.map(p => (
              <div key={p.id} style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', padding: '10px 0', borderTop: '1px solid var(--border)' }}>
                <div style={{ flex: 1, minWidth: 180 }}>
                  <div style={{ fontWeight: 600 }}>{p.first_name} {fresh(p.created_at) && <span className="badge badge-amber">New</span>} {p.role !== 'member' && <span className="badge badge-navy">{ROLE_INFO[p.role]?.label}</span>}</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>{p.email} · {p.city} · joined {fmtDate(p.created_at, false)}</div>
                </div>
                {p.id !== me.id && <button className="btn btn-secondary btn-sm" onClick={() => setRecommend({ member: p, to: '', why: '' })}>{isAdminLevel(me) ? 'Move' : 'Recommend move'}</button>}
              </div>
            ))}
          </div>

          {isAdminLevel(me) && (
            <div style={{ ...card, padding: 20 }}>
              <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>Waitlists ({waitlist.length})</div>
              <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 12 }}>People asking for planned tribes or new cities. "Lead" means they offered to be chief.</div>
              {waitlist.length === 0 ? <p style={{ fontSize: 14, color: 'var(--muted)' }}>No one yet.</p> : waitlist.map(w => (
                <div key={w.id} style={{ padding: '8px 0', borderTop: '1px solid var(--border)', fontSize: 14 }}>
                  <strong>{w.tribe?.name || w.city}</strong> · {w.email} {w.wants_to_lead && <span className="badge badge-green">Lead</span>}
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>{fmtDate(w.created_at)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {recommend && (
        <EditorModal title={isAdminLevel(me) ? `Move ${recommend.member.first_name}` : `Recommend a move for ${recommend.member.first_name}`} onClose={() => setRecommend(null)}>
          <Field label="To tribe">
            <select className="form-select" value={recommend.to} onChange={e => setRecommend(r => ({ ...r, to: e.target.value }))}>
              <option value="">Choose a live tribe</option>
              {isAdminLevel(me)
                ? tribes.filter(t => t.status === 'live' && t.id !== sel).map(t => <option key={t.id} value={t.id}>{t.name}</option>)
                : <LiveTribeOptions exclude={sel} />}
            </select>
          </Field>
          <Field label="Reason"><input className="form-input" maxLength={300} value={recommend.why} onChange={e => setRecommend(r => ({ ...r, why: e.target.value }))} placeholder="Moved to Austin" /></Field>
          <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 16 }}>{isAdminLevel(me) ? 'Admins can move members directly; this is recorded in their history.' : 'An admin or the other tribe\'s chief reviews it. It\'s recorded in the member\'s history.'}</p>
          <button className="btn btn-primary btn-full" disabled={!recommend.to} onClick={async () => {
            if (isAdminLevel(me)) {
              const { data: t } = await supabase.from('tribes').select('slug').eq('id', recommend.to).single()
              const { error } = await supabase.rpc('admin_set_member_tribe', { target: recommend.member.id, tribe_slug: t.slug })
              if (error) toast(error.message, 'error'); else { toast('Member moved'); setRecommend(null); load() }
            } else sendRecommend()
          }}>{isAdminLevel(me) ? 'Move member' : 'Send recommendation'}</button>
        </EditorModal>
      )}
    </div>
  )
}

function LiveTribeOptions({ exclude }) {
  const [list, setList] = useState([])
  useEffect(() => { supabase.from('tribes').select('id, name').eq('status', 'live').then(({ data }) => setList((data || []).filter(t => t.id !== exclude))) }, [exclude])
  return list.map(t => <option key={t.id} value={t.id}>{t.name}</option>)
}

function MemberHistory({ person, onClose }) {
  const [rows, setRows] = useState(null)
  useEffect(() => {
    supabase.from('member_audit').select('*').eq('member_id', person.id).order('created_at', { ascending: false }).limit(500).then(({ data }) => setRows(data || []))
  }, [person.id])
  const LABEL = { joined: 'Joined', tribe_changed: 'Tribe changed', role_changed: 'Role changed', rsvp: 'RSVP', rsvp_cancelled: 'Cancelled RSVP', rsvp_removed_by_host: 'RSVP removed by host',
    hosted_event: 'Hosted an event', waitlist_joined: 'Joined a waitlist', reported: 'Was reported', messages_reviewed: 'Messages reviewed (report)', suspended: 'Suspended', unsuspended: 'Unsuspended', blocked_member: 'Blocked a member', messaged_attendees: 'Messaged attendees', attended: 'Checked in at event', attendance_cleared: 'Check-in removed', event_approved: 'Event approved', event_declined: 'Event declined', event_pending: 'Event pending',
    move_requested: 'Asked to move', move_recommended: 'Move recommended', move_approved: 'Move approved', move_declined: 'Move declined' }
  const describe = r => {
    const d = r.detail || {}
    if (r.action === 'joined') return [d.tribe && `Tribe: ${d.tribe}`, d.city && `City: ${d.city}`].filter(Boolean).join(' · ')
    if (r.action === 'tribe_changed') return `${d.from || 'None'} → ${d.to || 'None'}`
    if (r.action === 'role_changed') return `${d.from} → ${d.to}`
    if (d.event) return d.event + (d.kids != null ? ` · ${d.kids} kid${d.kids === 1 ? '' : 's'}` : '')
    if (d.to) return `To ${d.to}${d.reason ? ` · "${d.reason}"` : ''}`
    return ''
  }
  return (
    <EditorModal wide title={`History: ${person.first_name}`} onClose={onClose}>
      <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: -8, marginBottom: 12 }}>Recorded automatically and can't be edited. Visible to admins only. Attendance shows RSVPs until check-in is added.</p>
      {rows === null ? <div className="loading-center"><div className="spinner" /></div> : rows.length === 0 ? <p>No history yet.</p> : rows.map(r => (
        <div key={r.id} style={{ display: 'grid', gridTemplateColumns: '150px 160px 1fr', gap: 12, padding: '10px 0', borderTop: '1px solid var(--border)', fontSize: 14 }}>
          <div style={{ color: 'var(--muted)' }}>{fmtDate(r.created_at)}</div>
          <div style={{ fontWeight: 600 }}>{LABEL[r.action] || r.action}</div>
          <div>{describe(r)}{r.detail?.backfilled ? <span style={{ color: 'var(--muted)' }}> (from before tracking)</span> : ''}</div>
        </div>
      ))}
    </EditorModal>
  )
}

// ---------- Members ----------

function MembersAdmin({ toast }) {
  const { member: me } = useAuth()
  const [rows, setRows] = useState(null)
  const [query, setQuery] = useState('')
  const [pending, setPending] = useState(null) // { id, role }
  const [history, setHistory] = useState(null)
  const [att, setAtt] = useState({})

  const load = useCallback(async () => {
    const { data } = await supabase.from('members').select('id, first_name, email, city, role, created_at, suspended_at, suspended_reason, kids(id), tribe:tribes(name)').order('created_at', { ascending: false })
    setRows(data || [])
    const { data: a } = await supabase.rpc('member_attendance')
    setAtt(Object.fromEntries((a || []).map(x => [x.member_id, x])))
  }, [])
  useEffect(() => { load() }, [load])

  async function applyRole() {
    const { error } = await supabase.rpc('set_member_role', { target: pending.id, new_role: pending.role })
    if (error) toast(error.message, 'error'); else { toast('Role updated'); load() }
    setPending(null)
  }

  if (!rows) return <div className="loading-center"><div className="spinner"  /></div>
  const q = query.trim().toLowerCase()
  async function suspend(r, on) {
    let reason = null
    if (on) {
      reason = window.prompt(`Suspend ${r.first_name}? They won't be able to RSVP, host or message, and their upcoming RSVPs are removed.\n\nReason (only organizers see this):`)
      if (reason === null) return
    }
    const { error } = await supabase.rpc('set_suspension', { target: r.id, p_suspend: on, p_reason: reason })
    if (error) toast(error.message, 'error'); else { toast(on ? `${r.first_name} is suspended` : `${r.first_name} is active again`); load() }
  }
  const list = q ? rows.filter(r => [r.first_name, r.email, r.city, r.role].some(v => (v || '').toLowerCase().includes(q))) : rows
  const counts = rows.reduce((m, r) => ({ ...m, [r.role]: (m[r.role] || 0) + 1 }), {})

  return (
    <div>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginBottom: 16 }}>
        <input className="form-input" style={{ maxWidth: 320 }} placeholder="Search name, email, city or role" value={query} onChange={e => setQuery(e.target.value)} aria-label="Search members" />
        <div style={{ fontSize: 13, color: 'var(--muted)' }}>{rows.length} members · {ROLES.filter(r => counts[r]).map(r => `${counts[r]} ${ROLE_INFO[r].label.toLowerCase()}${counts[r] > 1 ? 's' : ''}`).join(' · ')}</div>
      </div>
      {!isOwner(me) && <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 12 }}>Only an owner can change roles.</p>}
      {list.map(r => (
        <div key={r.id} style={{ ...card, display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 220 }}>
            <div style={{ fontWeight: 600, color: 'var(--navy)' }}><Link to={`/members/${r.id}`} style={{ color: 'inherit' }}>{r.first_name}</Link>{r.id === me.id ? ' (you)' : ''}{r.suspended_at && <span className="badge badge-red" style={{ marginLeft: 8 }} title={r.suspended_reason || ''}>Suspended</span>}</div>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>{r.tribe?.name || 'No tribe'} · {r.email} · {r.city} · {r.kids?.length || 0} kid{(r.kids?.length || 0) === 1 ? '' : 's'} · joined {fmtDate(r.created_at, false)}</div>
            {att[r.id] && (Number(att[r.id].attended) > 0 || Number(att[r.id].no_shows) > 0) && (
              <div style={{ fontSize: 12, marginTop: 4, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <span className="badge badge-green">Showed up {att[r.id].attended}</span>
                {Number(att[r.id].no_shows) > 0 && <span className={`badge ${Number(att[r.id].no_shows) >= 2 ? 'badge-red' : 'badge-amber'}`}>No-show {att[r.id].no_shows}</span>}
              </div>
            )}
          </div>
          <button className="btn btn-secondary btn-sm" onClick={() => setHistory(r)}>History</button>
          {isAdminLevel(me) && r.role !== 'owner' && r.id !== me.id && (r.suspended_at
            ? <button className="btn btn-secondary btn-sm" onClick={() => suspend(r, false)}>Unsuspend</button>
            : <button className="btn btn-sm" style={{ border: '1px solid var(--error)', color: 'var(--error)', background: 'transparent' }} onClick={() => suspend(r, true)}>Suspend</button>)}
          {isOwner(me) ? (
            <select className="form-select" style={{ width: 150 }} value={r.role} aria-label={`Role for ${r.first_name}`}
              onChange={e => setPending({ id: r.id, name: r.first_name, role: e.target.value, from: r.role })}>
              {ROLES.map(x => <option key={x} value={x}>{ROLE_INFO[x].label}</option>)}
            </select>
          ) : <span className="badge badge-navy">{ROLE_INFO[r.role]?.label || r.role}</span>}
        </div>
      ))}
      {history && <MemberHistory person={history} onClose={() => setHistory(null)} />}
      {pending && (
        <EditorModal title="Change role?" onClose={() => setPending(null)}>
          <p style={{ fontSize: 15, lineHeight: 1.6, marginBottom: 8 }}>
            Make <strong>{pending.name}</strong> a <strong>{ROLE_INFO[pending.role].label}</strong> (currently {ROLE_INFO[pending.from].label})?
          </p>
          <p style={{ fontSize: 14, color: 'var(--muted)', marginBottom: 20 }}>{ROLE_INFO[pending.role].desc}.</p>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-secondary btn-lg" style={{ flex: 1 }} onClick={() => setPending(null)}>Cancel</button>
            <button className="btn btn-primary btn-lg" style={{ flex: 1 }} onClick={applyRole}>Yes, change role</button>
          </div>
        </EditorModal>
      )}
    </div>
  )
}

// ---------- Stats ----------

const EMAIL_LABEL = {
  rsvp_confirmed: 'RSVP confirmation', new_message: 'New message', report_new: 'Report alert', noshow_member: 'We missed you', noshow_alert: 'No-show alert', waitlist_promoted: 'Moved up from waitlist', weekly_digest: 'Weekly digest', event_reminder: 'Day-before reminder', rsvp_cancelled: 'RSVP cancelled', rsvp_removed: 'RSVP removed by host',
  host_rsvp: 'New RSVP (to host)', host_cancel: 'Cancellation (to host)', host_message: 'Host message', event_changed: 'Event changed',
  event_cancelled: 'Event cancelled', event_pending: 'Event to review', event_approved: 'Event approved', event_declined: 'Event declined',
  welcome: 'Welcome', new_member: 'New member alert', tribe_changed: 'Tribe changed', move_request: 'Move request', move_declined: 'Move declined', contact: 'Contact form'
}

const REPORT_LABEL = { safety: 'Safety concern', harassment: 'Harassment', inappropriate: 'Inappropriate', spam: 'Spam or fake', photo: 'Photo takedown', other: 'Other' }

function ReportsAdmin({ toast }) {
  const { member: me } = useAuth()
  const [rows, setRows] = useState(null)
  const [show, setShow] = useState('open')
  const [notes, setNotes] = useState({})
  const [thread, setThread] = useState(null)
  async function readThread(r) {
    const { data, error } = await supabase.rpc('report_thread', { p_report: r.id })
    if (error) toast(error.message, 'error'); else setThread({ report: r, msgs: data || [] })
  }
  const load = useCallback(async () => {
    const { data, error } = await supabase.from('reports')
      .select('*, member:members!reports_member_id_fkey(id, first_name, suspended_at), event:events(id, title, is_active), reporter:members!reports_reporter_id_fkey(id, first_name)')
      .order('created_at', { ascending: false }).limit(200)
    if (error) toast(error.message, 'error')
    setRows(data || [])
  }, [toast])
  useEffect(() => { load() }, [load])

  async function close(r, status) {
    const { error } = await supabase.from('reports').update({ status, resolution: (notes[r.id] || '').trim().slice(0, 1000) || null, resolved_by: me.id, resolved_at: new Date().toISOString() }).eq('id', r.id)
    if (error) toast(error.message, 'error'); else { toast(status === 'resolved' ? 'Marked resolved' : 'Dismissed'); load() }
  }
  async function suspend(r) {
    const reason = window.prompt(`Suspend ${r.member.first_name}? They won't be able to RSVP, host or message, and their upcoming RSVPs are removed.\n\nReason (only organizers see this):`, REPORT_LABEL[r.category])
    if (reason === null) return
    const { error } = await supabase.rpc('set_suspension', { target: r.member.id, p_suspend: true, p_reason: reason })
    if (error) toast(error.message, 'error'); else { toast(`${r.member.first_name} is suspended`); load() }
  }
  async function hideEvent(r) {
    const { error } = await supabase.from('events').update({ is_active: false }).eq('id', r.event.id)
    if (error) toast(error.message, 'error'); else { toast('Event hidden'); load() }
  }

  if (rows === null) return <div className="loading-center"><div className="spinner" /></div>
  const open = rows.filter(r => r.status === 'open')
  const list = show === 'open' ? open : rows.filter(r => r.status !== 'open')
  return (
    <div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        <button className="btn btn-sm" style={pill(show === 'open')} onClick={() => setShow('open')}>Open ({open.length})</button>
        <button className="btn btn-sm" style={pill(show === 'closed')} onClick={() => setShow('closed')}>Closed</button>
      </div>
      {thread && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setThread(null)}>
          <div className="modal" role="dialog" aria-modal="true" style={{ maxWidth: 560 }}>
            <button className="modal-close" onClick={() => setThread(null)} aria-label="Close">×</button>
            <div className="modal-title">Messages: {thread.report.reporter?.first_name} and {thread.report.member?.first_name}</div>
            <div className="modal-sub">Shown because of this report. Viewing is recorded in {thread.report.member?.first_name}'s history.</div>
            {thread.msgs.length === 0 ? <p style={{ color: 'var(--muted)' }}>They haven't messaged each other.</p>
              : <div style={{ maxHeight: '55vh', overflowY: 'auto' }}>{thread.msgs.map((m, i) => (
                <div key={i} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}><strong style={{ color: 'var(--navy)' }}>{m.sender_name}</strong> · {fmtDate(m.created_at)}</div>
                  <div style={{ fontSize: 15, whiteSpace: 'pre-wrap' }}>{m.body}</div>
                </div>))}</div>}
          </div>
        </div>
      )}
      {list.length === 0 ? <div style={{ ...card, color: 'var(--muted)' }}>{show === 'open' ? 'No open reports. Good.' : 'Nothing closed yet.'}</div>
        : list.map(r => (
          <div key={r.id} style={{ ...card, borderLeft: `4px solid ${r.category === 'safety' ? 'var(--error)' : 'var(--brand-orange)'}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <span className={`badge ${r.category === 'safety' ? 'badge-red' : 'badge-amber'}`}>{REPORT_LABEL[r.category]}</span>
                <span style={{ marginLeft: 8, fontWeight: 700 }}>
                  {r.member ? <Link to={`/members/${r.member.id}`} style={{ color: 'inherit' }}>{r.member.first_name}</Link> : null}
                  {r.member && r.event ? ' at ' : ''}
                  {r.event ? <Link to={`/events/${r.event.id}`} style={{ color: 'inherit' }}>{r.event.title}</Link> : null}
                </span>
                {r.member?.suspended_at && <span className="badge badge-red" style={{ marginLeft: 8 }}>Suspended</span>}
                {r.event && !r.event.is_active && <span className="badge" style={{ marginLeft: 8 }}>Event hidden</span>}
              </div>
              <div style={{ fontSize: 13, color: 'var(--muted)' }}>{r.auto ? 'From the automatic filter' : `From ${r.reporter?.first_name || 'a member'}`} · {fmtDate(r.created_at)}</div>
            </div>
            {r.details && <p style={{ fontSize: 15, marginTop: 8, whiteSpace: 'pre-line' }}>{r.details}</p>}
            {r.photo_id && r.event && <p style={{ fontSize: 14, marginTop: 4 }}>The photo was hidden automatically. <Link to={`/events/${r.event.id}#photos`} style={{ color: 'var(--accent-text)', fontWeight: 600 }}>Review it in the album</Link> (hidden photos are marked), then delete it or put it back.</p>}
            {r.status === 'open' ? (
              <div style={{ marginTop: 12 }}>
                <input className="form-input" placeholder="What you did (optional, only organizers see this)" maxLength={1000} value={notes[r.id] || ''} onChange={e => setNotes(n => ({ ...n, [r.id]: e.target.value }))} style={{ marginBottom: 8 }} />
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button className="btn btn-primary btn-sm" onClick={() => close(r, 'resolved')}>Mark resolved</button>
                  <button className="btn btn-secondary btn-sm" onClick={() => close(r, 'dismissed')}>Dismiss</button>
                  {isAdminLevel(me) && r.member && !r.member.suspended_at && <button className="btn btn-sm" style={{ border: '1px solid var(--error)', color: 'var(--error)', background: 'transparent' }} onClick={() => suspend(r)}>Suspend {r.member.first_name}</button>}
                  {isAdminLevel(me) && r.member && r.reporter && <button className="btn btn-secondary btn-sm" onClick={() => readThread(r)}>Read their messages</button>}
                  {isAdminLevel(me) && r.event?.is_active && <button className="btn btn-sm" style={{ border: '1px solid var(--error)', color: 'var(--error)', background: 'transparent' }} onClick={() => hideEvent(r)}>Hide event</button>}
                </div>
              </div>
            ) : (
              <p style={{ fontSize: 14, color: 'var(--muted)', marginTop: 8 }}>{r.status === 'resolved' ? 'Resolved' : 'Dismissed'} {fmtDate(r.resolved_at)}{r.resolution ? `: ${r.resolution}` : ''}</p>
            )}
          </div>
        ))}
    </div>
  )
}

const SETTINGS = [
  ['noshow_member_email', 'Email members who miss an event',
    'The morning after an event, a friendly "We missed you" email goes to anyone who RSVP\'d but wasn\'t checked in. Only sent when the host used check-in at that event.'],
  ['noshow_chief_alert', 'Alert organizers about repeat no-shows',
    'When a member misses 2 events within 90 days, their tribe\'s chief and the admins get a private heads-up email. The member doesn\'t see it.'],
  ['filter_swearing', 'Block swear words in messages',
    'Sexual language and slurs are always blocked in direct messages, host messages and photo captions, and organizers get a report. Turn this on to also block everyday swearing (the F-word and similar). The sender just sees a note to edit the message; no report is made.']
]

function SettingsAdmin({ toast }) {
  const { member: me } = useAuth()
  const [vals, setVals] = useState(null)
  useEffect(() => {
    supabase.from('app_settings').select('key, value, updated_at').then(({ data }) => setVals(Object.fromEntries((data || []).map(r => [r.key, r]))))
  }, [])
  async function flip(key, on) {
    setVals(v => ({ ...v, [key]: { ...v[key], value: on } }))
    const { error } = await supabase.from('app_settings').update({ value: on, updated_by: me.id, updated_at: new Date().toISOString() }).eq('key', key)
    if (error) { toast(error.message, 'error'); setVals(v => ({ ...v, [key]: { ...v[key], value: !on } })) }
    else toast(on ? 'Turned on' : 'Turned off')
  }
  if (!vals) return <div className="loading-center"><div className="spinner" /></div>
  return (
    <div style={{ maxWidth: 720 }}>
      <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 4 }}>Club settings</div>
      <p style={{ fontSize: 14, color: 'var(--muted)', marginBottom: 16 }}>Switches for features that affect every tribe. Changes take effect right away.</p>
      {SETTINGS.map(([key, title, desc]) => {
        const on = vals[key]?.value === true
        return (
          <label key={key} style={{ ...card, display: 'flex', gap: 16, alignItems: 'flex-start', cursor: 'pointer', padding: 20 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 16 }}>{title}</div>
              <p style={{ fontSize: 14, color: 'var(--muted)', marginTop: 4 }}>{desc}</p>
            </div>
            <span className={`switch ${on ? 'on' : ''}`} aria-hidden="true"><span /></span>
            <input type="checkbox" className="sr-only" checked={on} onChange={e => flip(key, e.target.checked)} aria-label={title} />
          </label>
        )
      })}
    </div>
  )
}

function EmailsAdmin() {
  const [emails, setEmails] = useState(null)
  const [messages, setMessages] = useState(null)
  useEffect(() => {
    supabase.from('email_outbox').select('id, to_email, kind, created_at, sent_at, attempts, last_error, data').order('id', { ascending: false }).limit(100)
      .then(({ data }) => setEmails(data || []))
    supabase.from('contact_messages').select('*').order('id', { ascending: false }).limit(50).then(({ data }) => setMessages(data || []))
  }, [])
  const status = e => e.sent_at ? ['Sent', 'badge-green'] : e.attempts >= 5 || e.attempts === 99 ? ['Failed', 'badge-red'] : e.last_error ? ['Retrying', 'badge-amber'] : ['Queued', 'badge-amber']
  const queued = (emails || []).filter(e => !e.sent_at).length
  return (
    <div>
      <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 4 }}>Contact form messages</div>
      <p style={{ fontSize: 14, color: 'var(--muted)', marginBottom: 12 }}>These also land in daddurdayfunclub@gmail.com. Reply from there.</p>
      {messages === null ? <div className="spinner" /> : messages.length === 0 ? <div style={{ ...card, color: 'var(--muted)' }}>No messages yet.</div>
        : messages.map(m => (
          <div key={m.id} style={card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <div style={{ fontWeight: 600 }}>{m.name} <span style={{ fontWeight: 400, color: 'var(--muted)' }}>&lt;{m.email}&gt;</span></div>
              <div style={{ fontSize: 13, color: 'var(--muted)' }}>{m.topic} · {fmtDate(m.created_at)}</div>
            </div>
            <p style={{ fontSize: 15, marginTop: 6, whiteSpace: 'pre-line' }}>{m.message}</p>
          </div>
        ))}

      <div style={{ fontWeight: 700, fontSize: 18, margin: '32px 0 4px' }}>Emails the site sent</div>
      <p style={{ fontSize: 14, color: 'var(--muted)', marginBottom: 12 }}>Last 100. {queued > 0 ? `${queued} waiting to send. If this number keeps growing, the Resend key may be missing or expired.` : 'Nothing waiting.'}</p>
      {emails === null ? <div className="spinner" /> : emails.length === 0 ? <div style={{ ...card, color: 'var(--muted)' }}>No emails yet.</div> : (
        <div style={{ ...card, padding: 0, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead><tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)' }}>{['When', 'Type', 'To', 'About', 'Status'].map(h => <th key={h} style={{ padding: '10px 12px', whiteSpace: 'nowrap' }}>{h}</th>)}</tr></thead>
            <tbody>{emails.map(e => {
              const [label, cls] = status(e)
              return (
                <tr key={e.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '8px 12px', whiteSpace: 'nowrap', color: 'var(--muted)' }}>{fmtDate(e.created_at)}</td>
                  <td style={{ padding: '8px 12px', whiteSpace: 'nowrap' }}>{EMAIL_LABEL[e.kind] || e.kind}</td>
                  <td style={{ padding: '8px 12px' }}>{e.to_email}</td>
                  <td style={{ padding: '8px 12px', color: 'var(--muted)' }}>{e.data?.title || e.data?.tribe || e.data?.name || ''}</td>
                  <td style={{ padding: '8px 12px' }}><span className={`badge ${cls}`} title={e.last_error || ''}>{label}</span></td>
                </tr>
              )
            })}</tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function StatsAdmin() {
  const [days, setDays] = useState(7)
  const [data, setData] = useState(null)
  const [view, setView] = useState('visitors') // which detail list is open
  const [filter, setFilter] = useState(null)   // { kind: 'page'|'source', value }

  useEffect(() => {
    async function load() {
      setData(null)
      const since = new Date(Date.now() - days * 864e5).toISOString()
      const [{ data: ev }, { data: newMembers }, { count: membersTotal }, { data: rsvpRows }] = await Promise.all([
        supabase.from('site_events').select('event, path, referrer, session_id, created_at, meta, member_id, members(first_name)')
          .gte('created_at', since).order('created_at', { ascending: true }).limit(20000),
        supabase.from('members').select('id, first_name, email, city, how_heard, created_at, kids(id)').gte('created_at', since).order('created_at', { ascending: false }),
        supabase.from('members').select('id', { count: 'exact', head: true }),
        supabase.from('rsvps').select('id, created_at, kid_count, members(first_name, email), events(title, event_date)').gte('created_at', since).order('created_at', { ascending: false })
      ])
      const rows = ev || []
      const host = ref => { try { return new URL(ref).hostname.replace(/^www\./, '') } catch { return null } }
      const sourceOf = r => r.meta?.utm_source || host(r.referrer) || 'Direct or text message'

      // One entry per browser session
      const sessions = {}
      for (const r of rows) {
        const id = r.session_id || `anon-${r.created_at}`
        const s = sessions[id] || (sessions[id] = { id, start: r.created_at, end: r.created_at, pages: [], events: [], source: null, who: null })
        s.end = r.created_at
        if (r.event === 'page_view') { s.pages.push(r.path); if (!s.source) s.source = sourceOf(r) }
        else s.events.push(r.event)
        if (r.members?.first_name) s.who = r.members.first_name
      }
      const sessionList = Object.values(sessions).filter(s => s.pages.length).sort((a, b) => b.start.localeCompare(a.start))
      sessionList.forEach(s => { if (!s.source) s.source = 'Direct or text message' })

      // Daily trend
      const dayKey = iso => { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
      const daily = []
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date(Date.now() - i * 864e5)
        daily.push({ key: dayKey(d.toISOString()), label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), visitors: 0, signups: 0 })
      }
      const byKey = Object.fromEntries(daily.map(d => [d.key, d]))
      sessionList.forEach(s => { const d = byKey[dayKey(s.start)]; if (d) d.visitors += 1 })
      ;(newMembers || []).forEach(m => { const d = byKey[dayKey(m.created_at)]; if (d) d.signups += 1 })

      const tally = list => Object.entries(list.reduce((m, k) => { m[k] = (m[k] || 0) + 1; return m }, {})).sort((a, b) => b[1] - a[1]).slice(0, 10)
      const opened = sessionList.filter(s => s.events.includes('signup_open'))
      setData({
        sessions: sessionList,
        views: rows.filter(r => r.event === 'page_view').length,
        opened,
        submitted: rows.filter(r => r.event === 'signup_submit'),
        abandoned: opened.filter(s => !s.events.includes('signup_submit')),
        logins: rows.filter(r => r.event === 'login').reverse(),
        newMembers: newMembers || [],
        membersTotal: membersTotal || 0,
        rsvps: rsvpRows || [],
        daily,
        pages: tally(sessionList.flatMap(s => [...new Set(s.pages)])),
        sources: tally(sessionList.map(s => s.source))
      })
    }
    load()
  }, [days])

  const when = iso => new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
  const pick = v => { setView(v); setFilter(null) }

  const Tile = ({ id, label, value, sub }) => (
    <button onClick={() => pick(id)} aria-pressed={view === id}
      style={{ background: 'var(--surface-white)', border: '1px solid', borderColor: view === id ? 'var(--brand-navy)' : 'var(--border-subtle)', boxShadow: view === id ? 'inset 0 -3px 0 var(--brand-orange)' : 'none', borderRadius: 'var(--radius)', padding: 16, textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', color: 'var(--brand-navy)' }}>
      <div className="display" style={{ fontSize: 36, lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>{label}</div>
      {sub && <div style={{ fontSize: 11, color: 'var(--amber-dark)', marginTop: 2 }}>{sub}</div>}
    </button>
  )
  const Rank = ({ title, items, kind, empty }) => (
    <div style={{ ...card, padding: 18 }}>
      <div style={{ fontWeight: 600, color: 'var(--navy)', marginBottom: 10 }}>{title}</div>
      {items.length === 0 ? <div style={{ fontSize: 13, color: 'var(--muted)' }}>{empty}</div> : items.map(([k, v]) => (
        <button key={k} onClick={() => { setView('visitors'); setFilter({ kind, value: k }) }}
          style={{ display: 'flex', width: '100%', justifyContent: 'space-between', gap: 12, fontSize: 13, padding: '8px 0', border: 'none', borderBottom: '1px solid var(--border)', background: filter?.value === k ? 'var(--amber-light)' : 'transparent', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left' }}>
          <span style={{ color: '#444', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{k}</span><span style={{ fontWeight: 600 }}>{v}</span>
        </button>
      ))}
    </div>
  )
  const Line = ({ main, sub, right }) => (
    <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--navy)' }}>{main}</div>
        {sub && <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2, overflowWrap: 'anywhere' }}>{sub}</div>}
      </div>
      {right && <div style={{ fontSize: 12, color: 'var(--muted)', whiteSpace: 'nowrap' }}>{right}</div>}
    </div>
  )

  function Detail() {
    if (view === 'visitors' || view === 'abandoned' || view === 'opened') {
      let list = view === 'abandoned' ? data.abandoned : view === 'opened' ? data.opened : data.sessions
      if (filter?.kind === 'page') list = list.filter(s => s.pages.includes(filter.value))
      if (filter?.kind === 'source') list = list.filter(s => s.source === filter.value)
      const title = view === 'abandoned' ? 'Started signup but did not finish' : view === 'opened' ? 'Opened the signup form' : 'Visits'
      return (
        <>
          <DetailHead title={title} count={list.length} />
          {filter && <div style={{ fontSize: 13, marginBottom: 8 }}>Showing visits {filter.kind === 'page' ? 'that viewed' : 'from'} <strong>{filter.value}</strong> · <button className="link-btn" onClick={() => setFilter(null)}>clear</button></div>}
          {list.length === 0 ? <Empty /> : list.slice(0, 200).map(s => (
            <Line key={s.id} main={`${s.who ? s.who : 'Visitor'} · ${s.pages.length} page${s.pages.length === 1 ? '' : 's'}`}
              sub={`From ${s.source} · ${s.pages.join(' → ')}${s.events.length ? ` · did: ${[...new Set(s.events)].join(', ').replace(/_/g, ' ')}` : ''}`}
              right={when(s.start)} />
          ))}
        </>
      )
    }
    if (view === 'members') return (
      <>
        <DetailHead title="New members" count={data.newMembers.length} />
        {data.newMembers.length === 0 ? <Empty /> : data.newMembers.map(m => (
          <Line key={m.id} main={`${m.first_name} · ${m.city}`} sub={`${m.email} · ${m.kids?.length || 0} kid${(m.kids?.length || 0) === 1 ? '' : 's'}${m.how_heard ? ` · heard via ${m.how_heard}` : ''}`} right={when(m.created_at)} />
        ))}
      </>
    )
    if (view === 'rsvps') return (
      <>
        <DetailHead title="RSVPs" count={data.rsvps.length} />
        {data.rsvps.length === 0 ? <Empty /> : data.rsvps.map(r => (
          <Line key={r.id} main={`${r.members?.first_name || 'Member'} → ${r.events?.title || 'Event'}`} sub={`${r.kid_count} kid${r.kid_count === 1 ? '' : 's'} · event on ${r.events ? fmtDate(r.events.event_date, false) : ''}`} right={when(r.created_at)} />
        ))}
      </>
    )
    if (view === 'logins') return (
      <>
        <DetailHead title="Logins" count={data.logins.length} />
        {data.logins.length === 0 ? <Empty /> : data.logins.map((l, i) => <Line key={i} main={l.members?.first_name || 'Member'} right={when(l.created_at)} />)}
      </>
    )
    return null
  }
  const DetailHead = ({ title, count }) => <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}><div style={{ fontWeight: 700, color: 'var(--navy)', fontSize: 16 }}>{title}</div><div style={{ fontSize: 13, color: 'var(--muted)' }}>{count} in the last {days} days{count > 200 ? ' (showing 200)' : ''}</div></div>
  const Empty = () => <div style={{ fontSize: 13, color: 'var(--muted)', padding: '12px 0' }}>Nothing yet for this period.</div>

  const maxDay = data ? Math.max(1, ...data.daily.map(d => d.visitors)) : 1
  return (
    <div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        {[[7, 'Last 7 days'], [30, 'Last 30 days'], [90, 'Last 90 days']].map(([d, l]) => (
          <button key={d} className="btn btn-sm" onClick={() => setDays(d)}
            style={pill(days === d)}>{l}</button>
        ))}
      </div>
      {!data ? <div className="loading-center"><div className="spinner"  /></div> : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(140px,1fr))', gap: 10, marginBottom: 16 }}>
            <Tile id="visitors" label="Visitors" value={data.sessions.length} sub={`${data.views} page views`} />
            <Tile id="opened" label="Opened signup" value={data.opened.length} />
            <Tile id="abandoned" label="Didn't finish signup" value={data.abandoned.length} sub={data.opened.length ? `${Math.round(100 * data.abandoned.length / data.opened.length)}% of opens` : null} />
            <Tile id="members" label="New members" value={data.newMembers.length} sub={`${data.membersTotal} total`} />
            <Tile id="rsvps" label="RSVPs made" value={data.rsvps.length} />
            <Tile id="logins" label="Logins" value={data.logins.length} />
          </div>

          <div style={{ ...card, padding: 18, marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
              <div style={{ fontWeight: 600, color: 'var(--navy)' }}>Visitors per day</div>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>Amber dot = a new member joined that day</div>
            </div>
            <div role="img" aria-label="Visitors per day" style={{ display: 'flex', alignItems: 'flex-end', gap: days > 30 ? 1 : 4, height: 140, borderBottom: '1px solid var(--border)' }}>
              {data.daily.map(d => (
                <div key={d.key} title={`${d.label}: ${d.visitors} visitor${d.visitors === 1 ? '' : 's'}${d.signups ? `, ${d.signups} new member${d.signups === 1 ? '' : 's'}` : ''}`}
                  style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
                  {d.signups > 0 && <div style={{ width: 8, height: 8, borderRadius: 4, background: 'var(--amber)', marginBottom: 3 }} />}
                  <div style={{ width: '100%', maxWidth: 28, height: `${(d.visitors / maxDay) * 100}%`, minHeight: d.visitors ? 2 : 0, background: 'var(--navy)', borderRadius: '2px 2px 0 0' }} />
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--muted)', marginTop: 6 }}>
              <span>{data.daily[0].label}</span><span>Peak: {maxDay} visitor{maxDay === 1 ? '' : 's'}</span><span>{data.daily[data.daily.length - 1].label}</span>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 12, alignItems: 'start' }}>
            <div style={{ ...card, padding: 18, gridColumn: '1 / -1' }}><Detail /></div>
            <Rank title="Top pages (click to see those visits)" items={data.pages} kind="page" empty="No visits yet." />
            <Rank title="Where visitors came from" items={data.sources} kind="source" empty="No visits yet." />
          </div>
          <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 12 }}>Tracking started Dec 2, 2026. A visit is one browser session. Links opened from texts usually show as "Direct or text message"; add ?utm_source=instagram to links you post to see the source.</p>
        </>
      )}
    </div>
  )
}

// ---------- Page ----------

export default function Admin() {
  const { user, member, loading } = useAuth()
  const [params] = useSearchParams()
  const [tab, setTab] = useState(params.get('tab') || 'events')
  const [toastMsg, setToastMsg] = useState(null)
  const toast = (msg, kind = 'success') => { setToastMsg({ msg, kind }); setTimeout(() => setToastMsg(null), 3000) }

  if (loading) return <div className="loading-center"><div className="spinner"  /></div>
  if (!user) return <Navigate to="/" replace />
  if (!isStaff(member)) return (
    <div style={{ textAlign: 'center', padding: '80px 20px' }}>
      <Lock size={40} strokeWidth={1.5} style={{ marginBottom: 12 }} />
      <div className="display" style={{ fontSize: 32 }}>Organizers only</div>
      <Link to="/dashboard" className="btn btn-primary" style={{ marginTop: 20, display: 'inline-flex' }}>Back to my dashboard</Link>
    </div>
  )

  return (
    <div style={{ minHeight: '100vh' }}>
      <div className="section" style={{ paddingBottom: 0 }}>
        <div className="section-inner">
          <div className="eyebrow slash-eyebrow">Admin · {ROLE_INFO[roleOf(member)].label}</div>
          <h1 className="display" style={{ fontSize: 'clamp(40px,6vw,64px)', lineHeight: 1, margin: '12px 0 8px' }}>{isChief(member) ? 'Chief tools.' : 'Club headquarters.'}</h1>
          <div style={{ color: 'var(--brand-slate)', fontSize: 15 }}>Signed in as {ROLE_INFO[roleOf(member)].label}{isChief(member) ? '. Your events go live right away. Journal posts and activity guides go to an admin for approval.' : ''}</div>
          <div className="dash-tabs" role="tablist">
            {TABS.filter(t => t.staff || isAdminLevel(member)).map(t => (
              <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>{t.label}</button>
            ))}
          </div>
        </div>
      </div>
      <div className="section" style={{ paddingTop: 32 }}><div className="section-inner">
        {tab === 'events' && <EventsAdmin toast={toast} />}
        {tab === 'blog' && <BlogAdmin toast={toast} defaultAuthor={member?.first_name || ''} />}
        {tab === 'activities' && <ActivitiesAdmin toast={toast} />}
        {tab === 'tribes' && <TribesAdmin toast={toast} />}
        {tab === 'members' && isAdminLevel(member) && <MembersAdmin toast={toast} />}
        {tab === 'stats' && isAdminLevel(member) && <StatsAdmin />}
        {tab === 'emails' && isAdminLevel(member) && <EmailsAdmin />}
        {tab === 'settings' && isAdminLevel(member) && <SettingsAdmin toast={toast} />}
        {tab === 'reports' && <ReportsAdmin toast={toast} />}
      </div></div>
      {toastMsg && <div className={`toast ${toastMsg.kind}`}>{toastMsg.msg}</div>}
    </div>
  )
}
