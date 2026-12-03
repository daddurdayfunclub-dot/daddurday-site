// Contact form: messages land in the club inbox with reply-to set to the sender.
import { useState } from 'react'
import { Check } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { track } from '../lib/track'

const TOPICS = ['Question', 'Start a tribe', 'Partner or sponsor', 'Report a problem', 'Something else']

export default function Contact() {
  const { user, member } = useAuth()
  const [form, setForm] = useState({ name: member?.first_name || '', email: user?.email || '', topic: 'Question', message: '' })
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  async function submit(e) {
    e.preventDefault(); setError('')
    if (form.message.trim().length < 5) { setError('Add a little more detail.'); return }
    setBusy(true)
    const { error } = await supabase.from('contact_messages').insert({
      name: form.name.trim(), email: form.email.trim(), topic: form.topic, message: form.message.trim(), member_id: user?.id || null
    })
    setBusy(false)
    if (error) setError(error.message.includes('Too many') ? 'Too many messages from this email. Try again in an hour.' : error.message.includes('email') ? 'Check the email address.' : 'Something went wrong. Try again, or email daddurdayfunclub@gmail.com.')
    else { setDone(true); track('contact', { topic: form.topic }) }
  }

  return (
    <div className="section">
      <div style={{ maxWidth: 680, margin: '0 auto' }}>
        <div className="eyebrow slash-eyebrow">Contact</div>
        <h1 className="display" style={{ fontSize: 'var(--fs-h1)', lineHeight: 'var(--lh-h1)', margin: '12px 0' }}>Say hi.</h1>
        <p style={{ fontSize: 19, color: 'var(--brand-slate)', marginBottom: 32 }}>Questions, ideas, a tribe for your city, or something that isn't working. A real dad reads every message.</p>
        {done ? (
          <div role="status" style={{ borderLeft: '3px solid var(--success)', padding: '16px 20px', background: 'var(--surface-white)' }}>
            <p style={{ fontSize: 17, fontWeight: 700, display: 'flex', gap: 8, alignItems: 'center' }}><Check size={22} strokeWidth={2.5} color="var(--success)" /> Message sent.</p>
            <p style={{ color: 'var(--brand-slate)', marginTop: 4 }}>We'll reply to {form.email}, usually within a couple of days.</p>
          </div>
        ) : (
          <form onSubmit={submit} className="panel" style={{ padding: 28 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0 16px' }}>
              <div className="form-group"><label className="form-label" htmlFor="c-name">Your name</label>
                <input id="c-name" className="form-input" required maxLength={80} autoComplete="name" value={form.name} onChange={e => set('name', e.target.value)} /></div>
              <div className="form-group"><label className="form-label" htmlFor="c-email">Email</label>
                <input id="c-email" type="email" className="form-input" required maxLength={254} autoComplete="email" value={form.email} onChange={e => set('email', e.target.value)} /></div>
            </div>
            <div className="form-group"><label className="form-label" htmlFor="c-topic">What's it about?</label>
              <select id="c-topic" className="form-select" value={form.topic} onChange={e => set('topic', e.target.value)}>{TOPICS.map(t => <option key={t}>{t}</option>)}</select></div>
            <div className="form-group"><label className="form-label" htmlFor="c-msg">Message</label>
              <textarea id="c-msg" className="form-input" required rows={6} maxLength={4000} value={form.message} onChange={e => set('message', e.target.value)} /></div>
            <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? 'Sending...' : 'Send message'}</button>
            {error && <p className="form-error" style={{ marginTop: 10 }}>{error}</p>}
          </form>
        )}
        <p style={{ marginTop: 24, fontSize: 15, color: 'var(--brand-slate)' }}>Prefer email? <a href="mailto:daddurdayfunclub@gmail.com" style={{ color: 'var(--accent-text)' }}>daddurdayfunclub@gmail.com</a></p>
      </div>
    </div>
  )
}
