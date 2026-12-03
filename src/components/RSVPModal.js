// RSVP form: pick which kids are coming (privately), accept the waiver,
// optional photo consent. The database enforces capacity, waiver and ownership.
import { useState } from 'react'
import { X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { track } from '../lib/track'
import { ageLabel } from '../lib/kids'
import { fmt, timeRange } from '../lib/events'

const checkRow = { display: 'flex', gap: 12, alignItems: 'flex-start', fontSize: 14, lineHeight: 1.5, cursor: 'pointer' }
const box = { marginTop: 2, width: 20, height: 20, accentColor: 'var(--brand-navy)', flexShrink: 0 }

export default function RSVPModal({ event, onClose, onSuccess, waitlist = false }) {
  const { user, member, kids } = useAuth()
  const [form, setForm] = useState({ adultCount: 1, kidCount: 1, selectedKids: kids.map(k => k.id), waiver: false, photoOk: false })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const toggleKid = id => setForm(f => ({ ...f, selectedKids: f.selectedKids.includes(id) ? f.selectedKids.filter(x => x !== id) : [...f.selectedKids, id] }))

  async function handleRSVP() {
    if (!form.waiver) { setError('Please accept the event waiver to RSVP.'); return }
    setLoading(true); setError('')
    try {
      const { error } = await supabase.from(waitlist ? 'event_waitlist' : 'rsvps').insert({
        event_id: event.id, member_id: user.id,
        adult_count: parseInt(form.adultCount, 10) || 1,
        kid_count: kids.length > 0 ? form.selectedKids.length : (parseInt(form.kidCount, 10) || 0),
        kid_ids: kids.length > 0 ? form.selectedKids : [],
        waiver_accepted_at: new Date().toISOString(),
        photo_ok: form.photoOk
      })
      if (error) throw error
      track(waitlist ? 'waitlist_join' : 'rsvp', { event_id: event.id })
      onSuccess()
    } catch (e) {
      setError(/unique|duplicate/.test(e.message) ? (waitlist ? "You're already on the waitlist." : "You're already going to this one.") : e.message)
    } finally { setLoading(false) }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="rsvp-title">
        <button className="modal-close" onClick={onClose} aria-label="Close"><X size={22} /></button>
        <div className="eyebrow" style={{ marginBottom: 8 }}>{fmt.full(event.event_date)} · {timeRange(event)}</div>
        <div className="modal-title" id="rsvp-title">{event.title}</div>
        <div className="modal-sub">{event.location} · {event.price || 'Free'}{firstName(member) ? ` · Hi, ${firstName(member)}` : ''}</div>
        {waitlist && <div style={{ borderLeft: '3px solid var(--brand-orange)', background: 'var(--brand-sand)', padding: '12px 14px', marginBottom: 20, fontSize: 14, lineHeight: 1.5 }}>
          <strong>This one's full.</strong> Join the waitlist and if a spot opens, you're in automatically and we'll email you. Leave the waitlist anytime.
        </div>}

        <div className="form-group">
          <label className="form-label" htmlFor="rsvp-adults">Adults coming</label>
          <select id="rsvp-adults" className="form-select" value={form.adultCount} onChange={e => setForm(f => ({ ...f, adultCount: e.target.value }))}>
            {[1, 2, 3, 4].map(n => <option key={n} value={n}>{n} adult{n > 1 ? 's' : ''}</option>)}
          </select>
        </div>
        {kids.length > 0 ? (
          <fieldset className="form-group" style={{ border: 'none' }}>
            <legend className="form-label" style={{ marginBottom: 6 }}>Kids coming</legend>
            <div style={{ fontSize: 13, color: 'var(--brand-slate)', marginBottom: 8 }}>Only the host sees names. Everyone else sees ages.</div>
            {kids.map(kid => (
              <label key={kid.id} style={{ ...checkRow, alignItems: 'center', minHeight: 48, padding: '0 14px', border: '1px solid', borderColor: form.selectedKids.includes(kid.id) ? 'var(--brand-navy)' : 'var(--border-subtle)', borderRadius: 'var(--radius)', background: '#fff', marginBottom: 8 }}>
                <input type="checkbox" checked={form.selectedKids.includes(kid.id)} onChange={() => toggleKid(kid.id)} style={{ ...box, marginTop: 0 }} />
                <span style={{ fontWeight: 600 }}>{kid.name || 'Your kid'} <span style={{ color: 'var(--brand-slate)', fontWeight: 400 }}>· {ageLabel(kid)}</span></span>
              </label>
            ))}
          </fieldset>
        ) : (
          <div className="form-group">
            <label className="form-label" htmlFor="rsvp-kids">Kids coming</label>
            <select id="rsvp-kids" className="form-select" value={form.kidCount} onChange={e => setForm(f => ({ ...f, kidCount: e.target.value }))}>
              {[0, 1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n} kid{n !== 1 ? 's' : ''}</option>)}
            </select>
            <div className="form-hint">Add your kids to your profile to pick them next time.</div>
          </div>
        )}

        <div style={{ background: 'var(--brand-sand)', borderRadius: 'var(--radius)', padding: 16, margin: '4px 0 16px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <label style={checkRow}>
            <input type="checkbox" checked={form.waiver} onChange={e => setForm(f => ({ ...f, waiver: e.target.checked }))} style={box} />
            <span>I accept the <a href="/terms#waiver" target="_blank" rel="noreferrer">event waiver</a>. I'm the parent or guardian of the kids I'm bringing and will supervise them the whole time.</span>
          </label>
          <label style={checkRow}>
            <input type="checkbox" checked={form.photoOk} onChange={e => setForm(f => ({ ...f, photoOk: e.target.checked }))} style={box} />
            <span>Photos OK. Group photos that include my kids may be shared by the club, never with names. Optional.</span>
          </label>
        </div>
        <button className="btn btn-primary btn-full btn-lg" onClick={handleRSVP} disabled={loading} aria-busy={loading}>
          {loading ? <span className="spinner" /> : waitlist ? 'Join the waitlist' : 'Confirm RSVP'}
        </button>
        {error && <p className="form-error" role="alert" style={{ marginTop: 10 }}>{error}</p>}
      </div>
    </div>
  )
}

const firstName = m => (m?.first_name || '').split(' ')[0]
