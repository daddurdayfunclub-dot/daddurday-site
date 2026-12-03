// The event's photo album. Private to the families who went, the event's tribe and
// organizers. Photos are served through short-lived signed links, never public URLs.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Camera, ChevronLeft, ChevronRight, X, Trash2, EyeOff, Eye, Flag, Info } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { uploadPhoto, signedUrls } from '../lib/photos'
import { track } from '../lib/track'

const MAX_BATCH = 20

export default function EventAlbum({ ev }) {
  const { user } = useAuth()
  const [access, setAccess] = useState(null)
  const [photos, setPhotos] = useState(null)
  const [urls, setUrls] = useState({})
  const [optouts, setOptouts] = useState([])
  const [progress, setProgress] = useState(null)   // { done, total }
  const [error, setError] = useState('')
  const [open, setOpen] = useState(null)            // index in visible list
  const fileRef = useRef(null)

  const load = useCallback(async () => {
    const [{ data: acc }, { data: rows }] = await Promise.all([
      supabase.rpc('event_album_access', { p_event: ev.id }),
      supabase.rpc('event_album', { p_event: ev.id })
    ])
    const a = (acc || [])[0] || { can_view: false }
    setAccess(a)
    const list = rows || []
    setPhotos(list)
    if (list.length) setUrls(await signedUrls(list.map(p => p.thumb_path)))
    if (a.can_add || a.can_moderate) {
      const { data: o } = await supabase.rpc('event_photo_optouts', { p_event: ev.id })
      setOptouts(o || [])
    }
  }, [ev.id])
  useEffect(() => { if (user) load() }, [user, load])
  // Arriving from a "Photos" link: scroll here once the album has loaded
  useEffect(() => { if (photos !== null && window.location.hash === '#photos') document.getElementById('photos')?.scrollIntoView({ block: 'start' }) }, [photos !== null]) // eslint-disable-line

  async function onFiles(e) {
    const files = Array.from(e.target.files || []).filter(f => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name))
    e.target.value = ''
    if (!files.length) return
    const batch = files.slice(0, MAX_BATCH)
    setError(files.length > MAX_BATCH ? `Adding the first ${MAX_BATCH}. Add the rest in another batch.` : '')
    setProgress({ done: 0, total: batch.length })
    let ok = 0
    for (const f of batch) {
      try { await uploadPhoto(ev.id, user.id, f); ok++ } catch (err) { setError(err.message); if (/40 photos|album is full/.test(err.message)) break }
      setProgress(p => ({ ...p, done: p.done + 1 }))
    }
    if (ok) track('photo_upload', { event_id: ev.id, count: ok })
    setProgress(null)
    await load()
  }

  if (!user || !access || !access.can_view) return null
  const visible = photos || []
  if (!visible.length && !access.can_add) return null

  return (
    <section className="event-section" id="photos" style={{ scrollMarginTop: 90 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 12 }}>
        <h2 style={{ margin: 0 }}>Photos{visible.length ? ` (${visible.filter(p => !p.hidden_at).length})` : ''}</h2>
        {access.can_add && (
          <>
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={onFiles} />
            <button className="btn btn-primary btn-sm" onClick={() => fileRef.current?.click()} disabled={!!progress}>
              <Camera size={18} strokeWidth={2} /> {progress ? `Adding ${progress.done} of ${progress.total}` : 'Add photos'}
            </button>
          </>
        )}
      </div>

      {access.can_add && (
        <div className="album-note">
          <Info size={18} strokeWidth={1.75} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            {optouts.length > 0
              ? <><strong>{optouts.length} famil{optouts.length === 1 ? 'y' : 'ies'} asked to keep their kids out of shared photos:</strong> {optouts.map(o => o.display_name).join(', ').replace(/\.$/, '')}. Only add photos where their kids can't be recognized, or ask them first.</>
              : <>Everyone going OK'd photos. Keep it to shots you'd be glad to see of your own kids.</>}
            {' '}Photos are private to the families who went, the tribe and organizers. Location data is stripped before upload.
          </div>
        </div>
      )}

      {error && <p className="form-error" role="alert" style={{ marginBottom: 12 }}>{error}</p>}

      {photos === null ? <div className="loading-center" style={{ minHeight: 120 }}><div className="spinner" /></div>
        : visible.length === 0
          ? <button className="album-empty" onClick={() => fileRef.current?.click()}>
              <Camera size={28} strokeWidth={1.5} />
              <span style={{ fontWeight: 700 }}>No photos yet.</span>
              <span style={{ fontSize: 14, color: 'var(--brand-slate)' }}>Add the first ones from your phone.</span>
            </button>
          : <div className="album-grid">
              {visible.map((p, i) => (
                <button key={p.id} className="album-tile" onClick={() => setOpen(i)} aria-label={`Open photo ${i + 1}${p.caption ? `: ${p.caption}` : ''}`}>
                  {urls[p.thumb_path] ? <img src={urls[p.thumb_path]} alt="" loading="lazy" /> : <span className="album-ph" />}
                  {p.hidden_at && <span className="album-hidden"><EyeOff size={16} strokeWidth={2} /> Hidden</span>}
                </button>
              ))}
            </div>}

      {open !== null && visible[open] && (
        <Lightbox photos={visible} index={open} setIndex={setOpen} thumbs={urls} access={access} me={user.id} onChanged={load} />
      )}
    </section>
  )
}

function Lightbox({ photos, index, setIndex, thumbs, access, me, onChanged }) {
  const p = photos[index]
  const [full, setFull] = useState({})
  const [mode, setMode] = useState(null)     // 'caption' | 'takedown' | 'delete' | 'hide'
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const touch = useRef(null)
  const close = () => setIndex(null)
  const go = d => { setMode(null); setMsg(''); setIndex(i => Math.max(0, Math.min(photos.length - 1, i + d))) }

  useEffect(() => {
    if (full[p.path]) return
    signedUrls([p.path]).then(u => setFull(f => ({ ...f, ...u })))
  }, [p.path, full])
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') close(); if (mode) return; if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1) }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  })

  const mine = p.uploader_id === me
  async function run(fn, done) {
    setBusy(true); setMsg('')
    const { error } = await fn()
    setBusy(false)
    if (error) { setMsg(error.message); return }
    setMode(null); setText('')
    if (done) done()
    await onChanged()
  }
  const saveCaption = () => run(() => supabase.from('event_photos').update({ caption: text.trim() || null }).eq('id', p.id))
  const takedown = () => run(() => supabase.rpc('request_photo_removal', { p_photo: p.id, p_details: text.trim() || null }), () => { setMsg('Taken down. The organizers have been told.'); if (photos.length <= 1) close() })
  const hide = hidden => run(() => supabase.rpc('hide_event_photo', { p_photo: p.id, p_hide: hidden, p_reason: text.trim() || null }))
  const del = () => run(async () => {
    const r = await supabase.from('event_photos').delete().eq('id', p.id)
    if (!r.error) await supabase.storage.from('event-photos').remove([p.path, p.thumb_path])
    return r
  }, () => { if (photos.length <= 1) close(); else if (index >= photos.length - 1) setIndex(index - 1) })

  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label="Photo"
      onTouchStart={e => { touch.current = e.touches[0].clientX }}
      onTouchEnd={e => { if (touch.current === null || mode) return; const dx = e.changedTouches[0].clientX - touch.current; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); touch.current = null }}>
      <div className="lightbox-top">
        <span>{index + 1} of {photos.length}</span>
        <button onClick={close} aria-label="Close" className="lightbox-btn"><X size={24} strokeWidth={2} /></button>
      </div>
      <div className="lightbox-stage">
        {index > 0 && <button className="lightbox-btn lightbox-prev" onClick={() => go(-1)} aria-label="Previous photo"><ChevronLeft size={28} strokeWidth={2} /></button>}
        <img src={full[p.path] || thumbs[p.thumb_path]} alt={p.caption || `Photo from ${p.uploader_name}`} />
        {index < photos.length - 1 && <button className="lightbox-btn lightbox-next" onClick={() => go(1)} aria-label="Next photo"><ChevronRight size={28} strokeWidth={2} /></button>}
      </div>
      <div className="lightbox-bottom">
        {p.hidden_at && <div className="lightbox-flag"><EyeOff size={16} strokeWidth={2} /> Hidden from the album{p.hidden_reason ? `: ${p.hidden_reason}` : ''}. Only you{mine ? '' : ', the uploader'} and the organizers can see it.</div>}
        {mode === 'caption' ? (
          <div className="lightbox-form">
            <input value={text} onChange={e => setText(e.target.value)} maxLength={200} placeholder="Add a caption (no kids' names)" aria-label="Caption" autoFocus />
            <button className="btn btn-primary btn-sm" onClick={saveCaption} disabled={busy}>Save</button>
            <button className="lightbox-link" onClick={() => setMode(null)}>Cancel</button>
          </div>
        ) : mode === 'takedown' ? (
          <div className="lightbox-form" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
            <p style={{ margin: 0 }}>Take this photo down? It disappears from the album right away and the organizers are told. Use this if your kid is in it and you didn't OK photos, or something else is wrong.</p>
            <input value={text} onChange={e => setText(e.target.value)} maxLength={500} placeholder="Anything we should know? (optional)" aria-label="Note" />
            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn btn-primary btn-sm" onClick={takedown} disabled={busy}>Take it down</button>
              <button className="lightbox-link" onClick={() => setMode(null)}>Cancel</button>
            </div>
          </div>
        ) : mode === 'delete' ? (
          <div className="lightbox-form">
            <span>Delete this photo for good?</span>
            <button className="btn btn-primary btn-sm" onClick={del} disabled={busy}>Delete</button>
            <button className="lightbox-link" onClick={() => setMode(null)}>Cancel</button>
          </div>
        ) : mode === 'hide' ? (
          <div className="lightbox-form">
            <input value={text} onChange={e => setText(e.target.value)} maxLength={300} placeholder="Why? (the uploader sees this)" aria-label="Reason" autoFocus />
            <button className="btn btn-primary btn-sm" onClick={() => hide(true)} disabled={busy}>Hide</button>
            <button className="lightbox-link" onClick={() => setMode(null)}>Cancel</button>
          </div>
        ) : (
          <>
            {p.caption && <div style={{ fontSize: 16, fontWeight: 600 }}>{p.caption}</div>}
            <div style={{ fontSize: 14, opacity: 0.8 }}>Added by <Link to={`/members/${p.uploader_id}`} style={{ color: 'inherit' }}>{p.uploader_name}</Link> · {new Date(p.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</div>
            <div className="lightbox-actions">
              {mine && <button className="lightbox-link" onClick={() => { setText(p.caption || ''); setMode('caption') }}>{p.caption ? 'Edit caption' : 'Add caption'}</button>}
              {access.can_moderate && !p.hidden_at && !mine && <button className="lightbox-link" onClick={() => { setText(''); setMode('hide') }}><EyeOff size={16} strokeWidth={2} /> Hide</button>}
              {access.can_moderate && p.hidden_at && <button className="lightbox-link" onClick={() => hide(false)} disabled={busy}><Eye size={16} strokeWidth={2} /> Put back</button>}
              {(mine || access.can_moderate) && <button className="lightbox-link" onClick={() => setMode('delete')}><Trash2 size={16} strokeWidth={2} /> Delete</button>}
              {!mine && !p.hidden_at && <button className="lightbox-link" onClick={() => { setText(''); setMode('takedown') }}><Flag size={16} strokeWidth={2} /> My kid is in this / take down</button>}
            </div>
          </>
        )}
        {msg && <div role="status" style={{ fontSize: 14, marginTop: 8 }}>{msg}</div>}
      </div>
    </div>
  )
}
