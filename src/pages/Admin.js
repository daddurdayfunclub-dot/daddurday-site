// src/pages/Admin.js
//
// Admin panel: manage events, blog posts and activities, see attendees, and
// view simple stats. Only members with is_admin = true can use it; the
// database enforces the same rule, so hiding the page is not the only lock.

import { useState, useEffect, useCallback } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { ageOf } from '../lib/kids'
import { ROLES, ROLE_INFO, roleOf, isOwner, isAdminLevel, isChief, isStaff } from '../lib/roles'
import RichEditor from '../components/RichEditor'
import CoverPhotoInput from '../components/CoverPhotoInput'
import { looksLikeHtml, legacyTextToHtml, sectionsToHtml } from '../lib/richText'

const EVENT_CATEGORIES = ['Outdoors', 'Build', 'Cooking', 'Camping']
const ACTIVITY_CATEGORIES = ['Camping', 'Building', 'Scavenger Hunt', 'Cooking', 'Art']
const TABS = [
  { id: 'events', label: 'Events', staff: true },
  { id: 'blog', label: 'Blog', staff: true },
  { id: 'activities', label: 'Activities', staff: true },
  { id: 'members', label: 'Members', staff: false },
  { id: 'stats', label: 'Stats', staff: false },
]

// ---------- small helpers ----------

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

const card = { background: '#fff', border: '1px solid var(--border)', borderRadius: 12, padding: '14px 18px', marginBottom: 10 }

// ---------- Events ----------

const EMPTY_EVENT = {
  title: '', category: 'Outdoors', event_date: '', location: '', address: '', description: '',
  max_spots: '', age_min: 0, age_max: 18, image_emoji: '🏕️', is_active: true
}

function EventEditor({ initial, onClose, onSaved }) {
  const [form, setForm] = useState(initial.id
    ? { ...initial, event_date: toLocalInput(initial.event_date), max_spots: initial.max_spots ?? '' }
    : EMPTY_EVENT)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  async function save() {
    if (!form.title || !form.event_date || !form.location) { setError('Title, date/time and location are required.'); return }
    setSaving(true); setError('')
    const row = {
      title: form.title.trim(),
      category: form.category,
      event_date: new Date(form.event_date).toISOString(),
      location: form.location.trim(),
      address: form.address?.trim() || null,
      description: form.description?.trim() || null,
      max_spots: form.max_spots === '' ? null : parseInt(form.max_spots, 10),
      age_min: parseInt(form.age_min, 10) || 0,
      age_max: parseInt(form.age_max, 10) || 18,
      image_emoji: form.image_emoji || '🏕️',
      cover_url: form.cover_url || null,
      is_active: !!form.is_active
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
      <Field label="Location name *" hint="Short name shown on the event card"><input className="form-input" value={form.location} onChange={e => set('location', e.target.value)} placeholder="Doheny State Beach" /></Field>
      <Field label="Street address" hint="Used for the map and directions"><input className="form-input" value={form.address || ''} onChange={e => set('address', e.target.value)} placeholder="25300 Dana Point Harbor Dr, Dana Point, CA 92629" /></Field>
      <CoverPhotoInput value={form.cover_url || ''} onChange={v => set('cover_url', v)} folder="events" />
      <Field label="Description"><textarea className="form-input" rows={5} value={form.description || ''} onChange={e => set('description', e.target.value)} placeholder="What we're doing, what to bring, where to meet" /></Field>
      <Row>
        <Field label="Max spots" hint="Families. Blank = no limit"><input className="form-input" type="number" min="1" value={form.max_spots} onChange={e => set('max_spots', e.target.value)} /></Field>
        <Field label="Kids' ages from"><input className="form-input" type="number" min="0" max="18" value={form.age_min} onChange={e => set('age_min', e.target.value)} /></Field>
        <Field label="to"><input className="form-input" type="number" min="0" max="18" value={form.age_max} onChange={e => set('age_max', e.target.value)} /></Field>
        <Field label="Emoji"><input className="form-input" value={form.image_emoji} onChange={e => set('image_emoji', e.target.value)} maxLength={4} /></Field>
      </Row>
      <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, marginBottom: 20, cursor: 'pointer' }}>
        <input type="checkbox" checked={!!form.is_active} onChange={e => set('is_active', e.target.checked)} style={{ accentColor: 'var(--amber)', width: 18, height: 18 }} />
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
      {rows === null ? <div className="loading-center"><div className="spinner" style={{ borderTopColor: 'var(--navy)' }} /></div> : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8, marginBottom: 16 }}>
            {[['Families', totals.families + (event.max_spots ? ` / ${event.max_spots}` : '')], ['Adults', totals.adults], ['Kids', totals.kids]].map(([l, v]) => (
              <div key={l} style={{ background: 'var(--gray)', borderRadius: 10, padding: 12, textAlign: 'center' }}>
                <div className="bebas" style={{ fontSize: 26, color: 'var(--navy)' }}>{v}</div>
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

  const load = useCallback(async () => {
    let q = supabase.from('events').select('*').order('event_date', { ascending: true })
    if (!isAdminLevel(me)) q = q.eq('created_by', me.id)
    const { data } = await q
    setEvents(data || [])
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
  async function remove(ev) {
    const { error } = await supabase.from('events').delete().eq('id', ev.id)
    if (error) toast(error.message, 'error'); else { toast('Event deleted'); load() }
  }

  if (!events) return <div className="loading-center"><div className="spinner" style={{ borderTopColor: 'var(--navy)' }} /></div>
  const now = new Date()
  const upcoming = events.filter(e => new Date(e.event_date) >= now)
  const past = events.filter(e => new Date(e.event_date) < now).reverse()
  const list = showPast ? past : upcoming

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 16 }}>
        <button className="btn btn-primary" onClick={() => setEditing({})}>+ New event</button>
        <div style={{ flex: 1 }} />
        {[['Upcoming', false, upcoming.length], ['Past', true, past.length]].map(([l, v, n]) => (
          <button key={l} className="btn btn-sm" onClick={() => setShowPast(v)}
            style={{ background: showPast === v ? 'var(--navy)' : '#fff', color: showPast === v ? 'var(--amber)' : 'var(--muted)', border: '1.5px solid', borderColor: showPast === v ? 'var(--navy)' : 'var(--border)' }}>{l} ({n})</button>
        ))}
      </div>
      {list.length === 0 && <div style={{ ...card, textAlign: 'center', color: 'var(--muted)', padding: 40 }}>{showPast ? 'No past events.' : 'No upcoming events. Create one!'}</div>}
      {list.map(ev => {
        const c = counts[ev.id] || { families: 0, kids: 0 }
        return (
          <div key={ev.id} style={{ ...card, display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap', opacity: ev.is_active ? 1 : 0.6 }}>
            <div style={{ fontSize: 28 }}>{ev.image_emoji}</div>
            <div style={{ flex: 1, minWidth: 200 }}>
              <div style={{ fontWeight: 600, color: 'var(--navy)' }}>
                {ev.title} {!ev.is_active && <span className="badge badge-red" style={{ marginLeft: 6 }}>Hidden</span>}
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>{fmtDate(ev.event_date)} · {ev.location}</div>
              <div style={{ fontSize: 12, color: 'var(--green)', fontWeight: 600, marginTop: 2 }}>
                {c.families} famil{c.families === 1 ? 'y' : 'ies'}{ev.max_spots ? ` of ${ev.max_spots}` : ''} · {c.kids} kid{c.kids !== 1 ? 's' : ''}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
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
      <Field label="Web address *" hint={`daddurday.com/blog/${form.slug || 'your-post'}`}><input className="form-input" value={form.slug} onChange={e => { setSlugTouched(true); set('slug', e.target.value) }} /></Field>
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

  if (!posts) return <div className="loading-center"><div className="spinner" style={{ borderTopColor: 'var(--navy)' }} /></div>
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
            <Link className="btn btn-secondary btn-sm" to={`/blog/${p.slug}`}>View</Link>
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

const EMPTY_ACTIVITY = { title: '', category: 'Camping', description: '', difficulty: 'Easy', age_min: 3, age_max: 16, duration: '', cost_estimate: '', cover_url: '', body: '', published: false }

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

  if (!items) return <div className="loading-center"><div className="spinner" style={{ borderTopColor: 'var(--navy)' }} /></div>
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

// ---------- Members ----------

function MembersAdmin({ toast }) {
  const { member: me } = useAuth()
  const [rows, setRows] = useState(null)
  const [query, setQuery] = useState('')
  const [pending, setPending] = useState(null) // { id, role }

  const load = useCallback(async () => {
    const { data } = await supabase.from('members').select('id, first_name, email, city, role, created_at, kids(id)').order('created_at', { ascending: false })
    setRows(data || [])
  }, [])
  useEffect(() => { load() }, [load])

  async function applyRole() {
    const { error } = await supabase.rpc('set_member_role', { target: pending.id, new_role: pending.role })
    if (error) toast(error.message, 'error'); else { toast('Role updated'); load() }
    setPending(null)
  }

  if (!rows) return <div className="loading-center"><div className="spinner" style={{ borderTopColor: 'var(--navy)' }} /></div>
  const q = query.trim().toLowerCase()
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
            <div style={{ fontWeight: 600, color: 'var(--navy)' }}>{r.first_name}{r.id === me.id ? ' (you)' : ''}</div>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>{r.email} · {r.city} · {r.kids?.length || 0} kid{(r.kids?.length || 0) === 1 ? '' : 's'} · joined {fmtDate(r.created_at, false)}</div>
          </div>
          {isOwner(me) ? (
            <select className="form-select" style={{ width: 150 }} value={r.role} aria-label={`Role for ${r.first_name}`}
              onChange={e => setPending({ id: r.id, name: r.first_name, role: e.target.value, from: r.role })}>
              {ROLES.map(x => <option key={x} value={x}>{ROLE_INFO[x].label}</option>)}
            </select>
          ) : <span className="badge badge-navy">{ROLE_INFO[r.role]?.label || r.role}</span>}
        </div>
      ))}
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

function StatsAdmin() {
  const [days, setDays] = useState(7)
  const [data, setData] = useState(null)

  useEffect(() => {
    async function load() {
      setData(null)
      const since = new Date(Date.now() - days * 864e5).toISOString()
      const [{ data: ev }, { count: membersTotal }, { count: membersNew }, { data: upcoming }] = await Promise.all([
        supabase.from('site_events').select('event, path, referrer, session_id, created_at').gte('created_at', since).order('created_at', { ascending: false }).limit(10000),
        supabase.from('members').select('id', { count: 'exact', head: true }),
        supabase.from('members').select('id', { count: 'exact', head: true }).gte('created_at', since),
        supabase.from('rsvps').select('id, events!inner(event_date)').gte('events.event_date', new Date().toISOString())
      ])
      const rows = ev || []
      const count = name => rows.filter(r => r.event === name).length
      const tally = (list, key) => Object.entries(list.reduce((m, r) => { const k = r[key]; if (k) m[k] = (m[k] || 0) + 1; return m }, {}))
        .sort((a, b) => b[1] - a[1]).slice(0, 8)
      const views = rows.filter(r => r.event === 'page_view')
      setData({
        visitors: new Set(views.map(r => r.session_id)).size,
        views: views.length,
        signupOpen: count('signup_open'),
        signupSubmit: count('signup_submit'),
        logins: count('login'),
        rsvps: count('rsvp'),
        membersTotal: membersTotal || 0,
        membersNew: membersNew || 0,
        upcomingRsvps: (upcoming || []).length,
        pages: tally(views, 'path'),
        referrers: tally(views.map(r => ({ host: (() => { try { return new URL(r.referrer).hostname.replace(/^www\./, '') } catch { return null } })() })), 'host')
      })
    }
    load()
  }, [days])

  const Stat = ({ label, value, sub }) => (
    <div style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 12, padding: 16, textAlign: 'center' }}>
      <div className="bebas" style={{ fontSize: 32, color: 'var(--navy)', lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>{label}</div>
      {sub && <div style={{ fontSize: 11, color: 'var(--amber-dark)', marginTop: 2 }}>{sub}</div>}
    </div>
  )
  const List = ({ title, items, empty }) => (
    <div style={{ ...card, padding: 18 }}>
      <div style={{ fontWeight: 600, color: 'var(--navy)', marginBottom: 10 }}>{title}</div>
      {items.length === 0 ? <div style={{ fontSize: 13, color: 'var(--muted)' }}>{empty}</div> : items.map(([k, v]) => (
        <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
          <span style={{ color: '#444', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginRight: 12 }}>{k}</span><span style={{ fontWeight: 600 }}>{v}</span>
        </div>
      ))}
    </div>
  )

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {[[7, 'Last 7 days'], [30, 'Last 30 days'], [90, 'Last 90 days']].map(([d, l]) => (
          <button key={d} className="btn btn-sm" onClick={() => setDays(d)}
            style={{ background: days === d ? 'var(--navy)' : '#fff', color: days === d ? 'var(--amber)' : 'var(--muted)', border: '1.5px solid', borderColor: days === d ? 'var(--navy)' : 'var(--border)' }}>{l}</button>
        ))}
      </div>
      {!data ? <div className="loading-center"><div className="spinner" style={{ borderTopColor: 'var(--navy)' }} /></div> : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(140px,1fr))', gap: 10, marginBottom: 16 }}>
            <Stat label="Visitors" value={data.visitors} sub={`${data.views} page views`} />
            <Stat label="Opened signup" value={data.signupOpen} />
            <Stat label="Submitted signup" value={data.signupSubmit} sub={data.signupOpen ? `${Math.round(100 * data.signupSubmit / data.signupOpen)}% of opens` : null} />
            <Stat label="New members" value={data.membersNew} sub={`${data.membersTotal} total`} />
            <Stat label="RSVPs made" value={data.rsvps} sub={`${data.upcomingRsvps} for upcoming events`} />
            <Stat label="Logins" value={data.logins} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 12 }}>
            <List title="Top pages" items={data.pages} empty="No visits yet." />
            <List title="Where visitors came from" items={data.referrers} empty="No outside referrals yet. Direct visits and texts don't show a source." />
          </div>
          <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 12 }}>Tracking started Dec 2, 2026. A visitor is one browser session.</p>
        </>
      )}
    </div>
  )
}

// ---------- Page ----------

export default function Admin() {
  const { user, member, loading } = useAuth()
  const [tab, setTab] = useState('events')
  const [toastMsg, setToastMsg] = useState(null)
  const toast = (msg, kind = 'success') => { setToastMsg({ msg, kind }); setTimeout(() => setToastMsg(null), 3000) }

  if (loading) return <div className="loading-center"><div className="spinner" style={{ borderTopColor: 'var(--navy)' }} /></div>
  if (!user) return <Navigate to="/" replace />
  if (!isStaff(member)) return (
    <div style={{ textAlign: 'center', padding: '80px 20px' }}>
      <div style={{ fontSize: 48, marginBottom: 12 }}>🔒</div>
      <div style={{ fontSize: 20, fontWeight: 600, color: 'var(--navy)' }}>Admins only</div>
      <Link to="/dashboard" className="btn btn-primary" style={{ marginTop: 20, display: 'inline-flex' }}>Back to my dashboard</Link>
    </div>
  )

  return (
    <div style={{ background: 'var(--gray)', minHeight: '100vh' }}>
      <div style={{ background: 'var(--navy)', padding: 'clamp(24px,4vw,40px) 1.5rem 0' }}>
        <div style={{ maxWidth: 1080, margin: '0 auto' }}>
          <div className="section-tag section-tag-dark">Admin</div>
          <h1 className="bebas" style={{ fontSize: 'clamp(28px,5vw,40px)', color: '#fff' }}>{isChief(member) ? 'Chief tools' : 'Club headquarters'}</h1>
          <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: 14 }}>Signed in as {ROLE_INFO[roleOf(member)].label}{isChief(member) ? '. Your events go live right away; blog posts and guides go to the owner for approval.' : ''}</div>
          <div style={{ display: 'flex', gap: 4, overflowX: 'auto', marginTop: 16 }}>
            {TABS.filter(t => t.staff || isAdminLevel(member)).map(t => (
              <button key={t.id} onClick={() => setTab(t.id)} style={{ padding: '10px 18px', borderRadius: '8px 8px 0 0', border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 14, fontWeight: 600, whiteSpace: 'nowrap', background: tab === t.id ? 'var(--gray)' : 'rgba(255,255,255,0.08)', color: tab === t.id ? 'var(--navy)' : 'rgba(255,255,255,0.7)' }}>{t.label}</button>
            ))}
          </div>
        </div>
      </div>
      <div style={{ maxWidth: 1080, margin: '0 auto', padding: 'clamp(20px,4vw,32px) 1.5rem' }}>
        {tab === 'events' && <EventsAdmin toast={toast} />}
        {tab === 'blog' && <BlogAdmin toast={toast} defaultAuthor={member?.first_name || ''} />}
        {tab === 'activities' && <ActivitiesAdmin toast={toast} />}
        {tab === 'members' && isAdminLevel(member) && <MembersAdmin toast={toast} />}
        {tab === 'stats' && isAdminLevel(member) && <StatsAdmin />}
      </div>
      {toastMsg && <div className={`toast ${toastMsg.kind}`}>{toastMsg.msg}</div>}
    </div>
  )
}
