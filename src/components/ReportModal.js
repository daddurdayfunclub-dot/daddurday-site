// Report a member or an event to the organizers. Safety reports are flagged urgent.
import { useState } from 'react'
import { X, Check } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'

const CATEGORIES = [
  ['safety', 'Safety concern', 'Something put a child or family at risk.'],
  ['harassment', 'Harassment', 'Unwanted contact, threats or bullying.'],
  ['inappropriate', 'Inappropriate behavior', 'Language, photos or conduct that breaks the code of conduct.'],
  ['spam', 'Spam or fake', 'Selling, scams or a fake account or event.'],
  ['other', 'Something else', '']
]

export default function ReportModal({ memberId, eventId, name, onClose }) {
  const { user } = useAuth()
  const [category, setCategory] = useState('')
  const [details, setDetails] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    if (!category) { setError('Pick what this is about.'); return }
    setBusy(true); setError('')
    const { error } = await supabase.from('reports').insert({ reporter_id: user.id, member_id: memberId || null, event_id: eventId || null, category, details: details.trim().slice(0, 2000) || null })
    setBusy(false)
    if (error) setError(error.message); else setDone(true)
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="report-title">
        <button className="modal-close" onClick={onClose} aria-label="Close"><X size={22} strokeWidth={2} /></button>
        {done ? (
          <div style={{ textAlign: 'center', padding: '12px 0' }}>
            <Check size={44} strokeWidth={2} color="var(--success)" />
            <div className="modal-title" style={{ paddingRight: 0, marginTop: 8 }}>Thanks. We've got it.</div>
            <p className="modal-sub">An organizer will review it. Reports are private: {name || 'they'} won't see who sent it.</p>
            {category === 'safety' && <p style={{ fontWeight: 700, marginBottom: 16 }}>If a child is in danger right now, call 911.</p>}
            <button className="btn btn-primary btn-full" onClick={onClose}>Done</button>
          </div>
        ) : (
          <form onSubmit={submit}>
            <div className="modal-title" id="report-title">Report {name || 'this'}</div>
            <div className="modal-sub">Private. Only organizers see it, and {memberId ? 'the member' : 'the host'} won't know who sent it.</div>
            <fieldset style={{ border: 'none', padding: 0, margin: '0 0 16px' }}>
              <legend className="form-label">What's this about?</legend>
              {CATEGORIES.map(([k, label, hint]) => (
                <label key={k} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '10px 12px', marginTop: 6, cursor: 'pointer', minHeight: 44,
                  border: `1px solid ${category === k ? 'var(--brand-navy)' : 'var(--border-subtle)'}`, borderRadius: 'var(--radius)', background: category === k ? 'var(--brand-sand)' : 'transparent' }}>
                  <input type="radio" name="report-cat" value={k} checked={category === k} onChange={() => setCategory(k)} style={{ marginTop: 3, accentColor: 'var(--brand-navy)', width: 18, height: 18 }} />
                  <span><strong>{label}</strong>{hint && <span style={{ display: 'block', fontSize: 14, color: 'var(--brand-slate)' }}>{hint}</span>}</span>
                </label>
              ))}
            </fieldset>
            <div className="form-group">
              <label className="form-label" htmlFor="report-details">What happened? (optional)</label>
              <textarea id="report-details" className="form-input" rows={4} maxLength={2000} value={details} onChange={e => setDetails(e.target.value)} />
            </div>
            {category === 'safety' && <p style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>If a child is in danger right now, call 911 first.</p>}
            <button className="btn btn-primary btn-full" type="submit" disabled={busy}>{busy ? 'Sending...' : 'Send report'}</button>
            {error && <p className="form-error" style={{ marginTop: 8 }}>{error}</p>}
          </form>
        )}
      </div>
    </div>
  )
}
