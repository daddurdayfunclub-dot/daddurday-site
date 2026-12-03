// Check-in screen for hosts, admins and the tribe's chief. Big rows: tap a dad to mark him here.
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Search, DollarSign } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { fmt, timeRange, isPaidEvent, amountOwed, money } from '../lib/events'

export default function CheckIn() {
  const { id } = useParams()
  const { user, loading } = useAuth()
  const [ev, setEv] = useState(null)
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')

  const load = useCallback(async () => {
    const { data: e } = await supabase.from('events').select('id, title, event_date, end_date, location, price, price_amount, price_per').eq('id', id).maybeSingle()
    setEv(e)
    const { data, error } = await supabase.rpc('checkin_list', { p_event: id })
    if (error) { setError(error.message); setRows([]) } else setRows(data || [])
  }, [id])
  useEffect(() => { if (user) load() }, [user, load])
  useEffect(() => { document.title = 'Check-in | Daddurday Fun Club' }, [])

  async function toggle(r) {
    const present = !r.checked_in_at
    setRows(list => list.map(x => x.rsvp_id === r.rsvp_id ? { ...x, checked_in_at: present ? new Date().toISOString() : null } : x))
    const { error } = await supabase.rpc('set_checkin', { p_rsvp: r.rsvp_id, p_present: present })
    if (error) { setError(error.message); setRows(list => list.map(x => x.rsvp_id === r.rsvp_id ? r : x)) } else setError('')
  }

  async function togglePaid(r) {
    const paid = !r.paid_at
    setRows(list => list.map(x => x.rsvp_id === r.rsvp_id ? { ...x, paid_at: paid ? new Date().toISOString() : null } : x))
    const { error } = await supabase.rpc('set_paid', { p_rsvp: r.rsvp_id, p_paid: paid })
    if (error) { setError(error.message); setRows(list => list.map(x => x.rsvp_id === r.rsvp_id ? r : x)) } else setError('')
  }

  if (loading || (user && rows === null)) return <div className="loading-center"><div className="spinner" /></div>
  if (!user) return <div className="section"><div className="section-inner"><h1 className="section-title">Log in to check families in.</h1></div></div>

  const start = ev ? new Date(ev.event_date).getTime() : 0
  const end = ev ? new Date(ev.end_date || ev.event_date).getTime() : 0
  const notYet = Date.now() < start - 2 * 3600e3
  const closed = Date.now() > end + 3 * 86400e3
  const here = rows.filter(r => r.checked_in_at).length
  const paidEvent = isPaidEvent(ev)
  const owed = r => amountOwed(ev, r)
  const totalDue = rows.reduce((t, r) => t + (owed(r) || 0), 0), totalPaid = rows.filter(r => r.paid_at).reduce((t, r) => t + (owed(r) || 0), 0)
  const paidCount = rows.filter(r => r.paid_at).length
  const payClosed = Date.now() > end + 30 * 86400e3
  const shown = q.trim() ? rows.filter(r => r.member_name.toLowerCase().includes(q.trim().toLowerCase())) : rows

  return (
    <div className="section" style={{ paddingTop: 24 }}>
      <div style={{ maxWidth: 640, margin: '0 auto' }}>
        <Link to={`/events/${id}`} className="link-btn" style={{ display: 'flex', width: 'fit-content', alignItems: 'center', gap: 6, minHeight: 44, color: 'var(--brand-navy)' }}><ArrowLeft size={18} strokeWidth={2} /> Back to event</Link>
        <div className="eyebrow slash-eyebrow" style={{ marginTop: 12 }}>Check-in</div>
        <h1 className="display" style={{ fontSize: 'clamp(32px,6vw,48px)', lineHeight: 1.02, margin: '8px 0 4px' }}>{ev?.title || 'Event'}</h1>
        {ev && <p style={{ color: 'var(--brand-slate)', fontSize: 15 }}>{fmt.long(ev.event_date)} · {timeRange(ev)} · {ev.location}</p>}

        {error && <p className="form-error" role="alert" style={{ marginTop: 16 }}>{error}</p>}

        {!error && <>
          <div style={{ background: 'var(--brand-navy)', color: 'var(--brand-sand)', padding: '20px 20px 16px', marginTop: 20, borderRadius: 'var(--radius)', position: 'sticky', top: 72, zIndex: 5 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <div className="display" style={{ fontSize: 40, lineHeight: 1 }}>{here} <span style={{ color: 'var(--brand-orange)' }}>of {rows.length}</span></div>
              <div style={{ fontWeight: 700 }}>families here</div>
            </div>
            {paidEvent && <div style={{ marginTop: 6, fontWeight: 600, fontSize: 15 }}>{paidCount} of {rows.length} paid{totalDue ? ` · ${money(totalPaid)} of ${money(totalDue)} collected` : ` · ${ev.price}`}</div>}
            <div style={{ height: 6, background: 'rgba(246,241,232,.2)', marginTop: 12 }}><div style={{ height: '100%', width: `${rows.length ? 100 * here / rows.length : 0}%`, background: 'var(--brand-orange)', transition: 'width .3s' }} /></div>
          </div>
          {notYet && <p style={{ marginTop: 16, padding: 14, background: 'var(--surface-muted)', fontWeight: 600 }}>Check-in opens 2 hours before the start. You can see the list now{paidEvent ? ' and mark who has paid' : ''}.</p>}
          {paidEvent && <p style={{ marginTop: 16, fontSize: 14, color: 'var(--brand-slate)' }}>This event costs {ev.price}. Collect the amount shown on each row in cash or Venmo, then tap <strong>Paid</strong>. It's just a checklist for you; nothing is charged through the site.</p>}
          {closed && <p style={{ marginTop: 16, padding: 14, background: 'var(--surface-muted)', fontWeight: 600 }}>Check-in closed 3 days after the event.</p>}

          {rows.length > 8 && (
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 16, border: '1px solid var(--border-control)', background: 'var(--surface-white)', padding: '0 12px', borderRadius: 'var(--radius)' }}>
              <Search size={18} strokeWidth={2} aria-hidden="true" />
              <input value={q} onChange={e => setQ(e.target.value)} placeholder="Find a dad" aria-label="Find a dad" style={{ border: 'none', outline: 'none', flex: 1, minHeight: 48, font: 'inherit', background: 'transparent' }} />
            </label>
          )}

          {rows.length === 0 ? <p style={{ marginTop: 24, color: 'var(--brand-slate)' }}>No RSVPs yet.</p> : (
            <ul style={{ listStyle: 'none', padding: 0, margin: '16px 0 0' }}>
              {shown.map(r => {
                const on = !!r.checked_in_at
                const kidsLine = <span style={{ display: 'block', fontSize: 14, color: 'var(--brand-slate)', marginTop: 2 }}>
                  {r.kids || (r.kid_count ? `${r.kid_count} kid${r.kid_count > 1 ? 's' : ''}` : 'No kids listed')}{r.adult_count > 1 ? ` · ${r.adult_count} adults` : ''}
                </span>
                if (paidEvent) return (
                  <li key={r.rsvp_id} className="checkin-row checkin-row-paid" style={{ borderColor: on ? 'var(--success)' : 'var(--border-subtle)', background: on ? 'var(--green-bg)' : 'var(--surface-white)' }}>
                    <span style={{ flex: 1, minWidth: 140 }}>
                      <span style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontWeight: 700, fontSize: 18 }}>{r.member_name}{owed(r) !== null && <span style={{ color: r.paid_at ? 'var(--success)' : 'var(--accent-text)' }}>{r.paid_at ? 'Paid ' : 'Owes '}{money(owed(r))}</span>}</span>{kidsLine}
                    </span>
                    <span style={{ display: 'flex', gap: 8 }}>
                      <button className={`checkin-mark ${r.paid_at ? 'paid' : ''}`} aria-pressed={!!r.paid_at} disabled={payClosed} onClick={() => togglePaid(r)}>
                        {r.paid_at ? <><Check size={18} strokeWidth={3} /> Paid</> : <><DollarSign size={16} strokeWidth={2.5} /> Paid?</>}
                      </button>
                      <button className={`checkin-mark ${on ? 'on' : ''}`} aria-pressed={on} disabled={notYet || closed} onClick={() => toggle(r)}>
                        {on ? <><Check size={18} strokeWidth={3} /> Here</> : 'Here?'}
                      </button>
                    </span>
                  </li>
                )
                return (
                  <li key={r.rsvp_id}>
                    <button className="checkin-row" aria-pressed={on} disabled={notYet || closed} onClick={() => toggle(r)}
                      style={{ borderColor: on ? 'var(--success)' : 'var(--border-subtle)', background: on ? 'var(--green-bg)' : 'var(--surface-white)' }}>
                      <span style={{ flex: 1, textAlign: 'left' }}>
                        <span style={{ display: 'block', fontWeight: 700, fontSize: 18 }}>{r.member_name}</span>
                        <span style={{ display: 'block', fontSize: 14, color: 'var(--brand-slate)', marginTop: 2 }}>
                          {r.kids || (r.kid_count ? `${r.kid_count} kid${r.kid_count > 1 ? 's' : ''}` : 'No kids listed')}{r.adult_count > 1 ? ` · ${r.adult_count} adults` : ''}
                        </span>
                      </span>
                      <span className={`checkin-mark ${on ? 'on' : ''}`}>{on ? <><Check size={20} strokeWidth={3} /> Here</> : 'Tap when here'}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
          <p style={{ marginTop: 20, fontSize: 14, color: 'var(--brand-slate)' }}>Tapped the wrong dad? Tap again to undo. Check-in stays open for 3 days after the event{paidEvent ? ', and you can mark payments for 30 days' : ''}.</p>
        </>}
      </div>
    </div>
  )
}
