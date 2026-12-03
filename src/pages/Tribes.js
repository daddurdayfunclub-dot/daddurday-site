import { useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { loadTribes, areaOf } from '../lib/tribes'
import TribeCards from '../components/TribeCards'

function StartTribe() {
  const { user } = useAuth()
  const [form, setForm] = useState({ city: '', email: user?.email || '', lead: false })
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  async function submit(e) {
    e.preventDefault(); setError('')
    if (!form.city.trim()) { setError('Tell us your city.'); return }
    const { error } = await supabase.from('tribe_interest').insert({ city: form.city.trim(), email: form.email.trim(), wants_to_lead: form.lead, member_id: user?.id || null })
    if (error) setError(error.message.includes('email') ? 'Check the email address.' : 'Something went wrong. Try again.')
    else setDone(true)
  }
  if (done) return <p style={{ fontSize: 17, fontWeight: 600, display: 'flex', gap: 8, alignItems: 'center' }}><Check size={22} strokeWidth={2.5} color="var(--brand-orange)" /> Got it. We'll be in touch about {form.city}.</p>
  return (
    <form onSubmit={submit} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, alignItems: 'end', maxWidth: 820 }}>
      <div className="form-group" style={{ marginBottom: 0 }}><label className="form-label" htmlFor="st-city" style={{ color: 'var(--brand-sand)' }}>Your city</label>
        <input id="st-city" className="form-input" value={form.city} maxLength={80} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} placeholder="Oklahoma City" /></div>
      <div className="form-group" style={{ marginBottom: 0 }}><label className="form-label" htmlFor="st-email" style={{ color: 'var(--brand-sand)' }}>Email</label>
        <input id="st-email" type="email" required className="form-input" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} autoComplete="email" /></div>
      <button className="btn btn-primary" type="submit">Start a tribe</button>
      <label style={{ display: 'flex', gap: 10, alignItems: 'center', minHeight: 44, cursor: 'pointer', gridColumn: '1 / -1' }}>
        <input type="checkbox" checked={form.lead} onChange={e => setForm(f => ({ ...f, lead: e.target.checked }))} style={{ width: 20, height: 20, accentColor: 'var(--brand-orange)' }} />
        I'd like to lead it as chief
      </label>
      {error && <p className="form-error" style={{ gridColumn: '1 / -1', color: '#FFB38A' }}>{error}</p>}
    </form>
  )
}

export default function Tribes() {
  const { member } = useAuth()
  const [tribes, setTribes] = useState(null)
  const [area, setArea] = useState('all')
  useEffect(() => { loadTribes().then(setTribes) }, [])
  const areas = [...new Set((tribes || []).map(areaOf))].sort((a, b) => a.localeCompare(b))
  const shown = (tribes || []).filter(t => area === 'all' || areaOf(t) === area || t.id === member?.tribe_id)

  return (
    <div>
      <section className="section" style={{ paddingBottom: 32 }}>
        <div className="section-inner">
          <div className="eyebrow slash-eyebrow">One club / many tribes</div>
          <h1 className="display" style={{ fontSize: 'var(--fs-h1)', lineHeight: 'var(--lh-h1)', margin: '12px 0' }}>Local by design.</h1>
          <p style={{ fontSize: 19, color: 'var(--brand-slate)', maxWidth: 620 }}>
            A tribe is a local Daddurday crew led by a chief. Same club, same values. Every tribe picks the Saturdays that fit its city.
          </p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="section-inner">
          {areas.length > 1 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
              <label className="form-label" htmlFor="tribe-area" style={{ margin: 0 }}>State or country</label>
              <select id="tribe-area" className="form-select" style={{ width: 'auto', minWidth: 220 }} value={area} onChange={e => setArea(e.target.value)}>
                <option value="all">All ({tribes.length} tribes)</option>
                {areas.map(a => <option key={a} value={a}>{a} ({tribes.filter(t => areaOf(t) === a).length})</option>)}
              </select>
            </div>
          )}
          {tribes === null ? <div className="loading-center"><div className="spinner" /></div> : <TribeCards tribes={shown} myTribeId={member?.tribe_id} hideStart={area !== 'all'} />}
        </div>
      </section>
      <section className="section section-dark" id="start">
        <div className="section-inner">
          <div className="eyebrow eyebrow-dark">How tribes start</div>
          <h2 className="section-title section-title-white" style={{ marginTop: 8, marginBottom: 6 }}>It takes one dad.</h2>
          <p style={{ color: 'rgba(246,241,232,0.85)', maxWidth: 620, marginBottom: 24 }}>One dad hosts a Saturday, a few families show up, and a tribe starts. Tell us your city and we'll help you put the first one on the calendar.</p>
          <StartTribe />
        </div>
      </section>
    </div>
  )
}
