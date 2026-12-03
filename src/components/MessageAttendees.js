// Host / organizer: email everyone going to an event. Replies go to the sender.
import { useState } from 'react'
import { Mail, Check } from 'lucide-react'
import { supabase } from '../lib/supabase'

export default function MessageAttendees({ eventId, count }) {
  const [open, setOpen] = useState(false)
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState('')
  const [error, setError] = useState('')

  async function send(e) {
    e.preventDefault(); setError('')
    setBusy(true)
    const { data, error } = await supabase.rpc('message_attendees', { p_event: eventId, p_subject: subject, p_body: body })
    setBusy(false)
    if (error) { setError(error.message); return }
    setResult(`Sent to ${data} famil${data === 1 ? 'y' : 'ies'}.`)
    setOpen(false); setSubject(''); setBody('')
  }

  if (!count) return null
  if (!open) return (
    <div>
      <button className="btn btn-secondary btn-sm" style={{ marginTop: 12 }} onClick={() => { setOpen(true); setResult('') }}><Mail size={18} strokeWidth={2} /> Message everyone going</button>
      {result && <p role="status" style={{ fontSize: 14, fontWeight: 600, color: 'var(--success)', marginTop: 8, display: 'flex', gap: 6, alignItems: 'center' }}><Check size={18} strokeWidth={2.5} /> {result}</p>}
    </div>
  )
  return (
    <form onSubmit={send} style={{ marginTop: 12, padding: 16, border: '1px solid var(--brand-navy)', borderRadius: 'var(--radius)', background: 'var(--surface-white)' }}>
      <div className="form-group"><label className="form-label" htmlFor="ma-subj">Subject</label>
        <input id="ma-subj" className="form-input" maxLength={120} value={subject} onChange={e => setSubject(e.target.value)} placeholder="Parking update" /></div>
      <div className="form-group"><label className="form-label" htmlFor="ma-body">Message</label>
        <textarea id="ma-body" className="form-input" rows={5} maxLength={4000} required value={body} onChange={e => setBody(e.target.value)} placeholder="Meet at the north lot. Bring water and sunscreen." /></div>
      <p className="form-hint" style={{ marginBottom: 12 }}>Goes to {count} famil{count === 1 ? 'y' : 'ies'} by email. Replies come to your email address.</p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button className="btn btn-primary btn-sm" type="submit" disabled={busy}>{busy ? 'Sending...' : 'Send'}</button>
        <button className="btn btn-secondary btn-sm" type="button" onClick={() => setOpen(false)}>Cancel</button>
      </div>
      {error && <p className="form-error" style={{ marginTop: 8 }}>{error}</p>}
    </form>
  )
}
