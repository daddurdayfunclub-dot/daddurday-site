// Direct messages: inbox + one conversation. Private between two members;
// blocks and suspensions are enforced by the database.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Send, Flag, Ban, MessageCircle, Plus, Search, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { fmtWhen } from '../lib/messages'
import ReportModal from '../components/ReportModal'

function Avatar({ name, size = 44 }) {
  const initials = (name || '?').split(' ').map(x => x[0]).join('').slice(0, 2)
  return <span style={{ width: size, height: size, borderRadius: '50%', background: 'var(--brand-navy)', color: 'var(--brand-sand)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: size * 0.36, flexShrink: 0 }}>{initials}</span>
}

function Inbox({ convs, activeId }) {
  if (convs === null) return <div className="loading-center"><div className="spinner" /></div>
  if (convs.length === 0) return (
    <div style={{ padding: 24, color: 'var(--brand-slate)' }}>
      <MessageCircle size={32} strokeWidth={1.5} />
      <p style={{ fontWeight: 700, color: 'var(--brand-navy)', margin: '8px 0 4px' }}>No messages yet.</p>
      <p style={{ fontSize: 14 }}>Tap <strong>New message</strong> to write to your chief, a dad in your tribe, or the host of an event you're going to.</p>
    </div>
  )
  return (
    <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
      {convs.map(c => (
        <li key={c.conversation_id}>
          <Link to={`/messages/${c.other_id}`} className={`dm-row ${activeId === c.other_id ? 'active' : ''}`}>
            <Avatar name={c.other_name} />
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <strong style={{ fontSize: 15 }}>{c.other_name}</strong>
                <span style={{ fontSize: 12, color: 'var(--brand-slate)', whiteSpace: 'nowrap' }}>{fmtWhen(c.last_at)}</span>
              </span>
              <span style={{ display: 'block', fontSize: 14, color: c.unread > 0 ? 'var(--brand-navy)' : 'var(--brand-slate)', fontWeight: c.unread > 0 ? 700 : 400, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {c.last_from_me ? 'You: ' : ''}{c.last_body}
              </span>
            </span>
            {c.unread > 0 && <span className="dm-badge">{c.unread}</span>}
          </Link>
        </li>
      ))}
    </ul>
  )
}

const GROUPS = [['chief', 'Your chief'], ['host', "Hosts of events you're going to"], ['attendee', 'Families coming to your events'], ['tribe', 'Dads in your tribe']]

function NewMessage({ onClose }) {
  const navigate = useNavigate()
  const [list, setList] = useState(null)
  const [q, setQ] = useState('')
  useEffect(() => { supabase.rpc('message_contacts').then(({ data }) => setList(data || [])) }, [])
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  const term = q.trim().toLowerCase()
  const shown = (list || []).filter(c => !term || c.display_name.toLowerCase().includes(term) || (c.detail || '').toLowerCase().includes(term))
  const pick = id => { onClose(); navigate(`/messages/${id}`) }
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal dm-new" role="dialog" aria-modal="true" aria-labelledby="dm-new-title">
        <button className="modal-close" onClick={onClose} aria-label="Close"><X size={20} strokeWidth={2} /></button>
        <div className="modal-title" id="dm-new-title">New message</div>
        <div className="modal-sub">Message your chief, a dad in your tribe, or the host of an event you're going to. One person at a time.</div>
        {(list || []).length > 6 && (
          <label className="dm-search">
            <Search size={18} strokeWidth={2} aria-hidden="true" />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search by name" aria-label="Search by name" autoFocus />
          </label>
        )}
        <div className="dm-new-list">
          {list === null ? <div className="loading-center" style={{ minHeight: 120 }}><div className="spinner" /></div>
            : list.length === 0 ? <p style={{ color: 'var(--brand-slate)' }}>No one to message yet. Join a tribe or RSVP to an event, and the host and your tribe show up here.</p>
            : shown.length === 0 ? <p style={{ color: 'var(--brand-slate)' }}>No one by that name.</p>
            : GROUPS.map(([g, label]) => {
              const rows = shown.filter(c => c.grp === g).sort((a, b) => a.display_name.localeCompare(b.display_name))
              if (!rows.length) return null
              return (
                <div key={g}>
                  <div className="eyebrow" style={{ margin: '16px 0 4px' }}>{label}</div>
                  {rows.map(c => {
                    const ages = (c.kid_ages || []).filter(a => a !== null)
                    return (
                      <button key={c.member_id} className="dm-row dm-pick" onClick={() => pick(c.member_id)}>
                        <Avatar name={c.display_name} size={40} />
                        <span style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                          <strong style={{ display: 'block', fontSize: 15 }}>{c.display_name}</strong>
                          <span style={{ display: 'block', fontSize: 13, color: 'var(--brand-slate)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {c.detail || (ages.length ? `Kids ${ages.join(', ')}` : g === 'chief' ? 'Tribe chief' : '')}
                          </span>
                        </span>
                      </button>
                    )
                  })}
                </div>
              )
            })}
        </div>
      </div>
    </div>
  )
}

function Thread({ otherId, conv, onSent }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [other, setOther] = useState(null)
  const [msgs, setMsgs] = useState(null)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [reporting, setReporting] = useState(false)
  const [blockAsk, setBlockAsk] = useState(false)
  const endRef = useRef(null)

  useEffect(() => {
    setOther(null); setMsgs(null); setError('')
    supabase.rpc('member_profile', { p_id: otherId }).then(({ data }) => setOther((data || [])[0] || { id: otherId, display_name: conv?.other_name || 'Member' }))
  }, [otherId])

  const load = useCallback(async () => {
    if (!conv) { setMsgs([]); return }
    const { data } = await supabase.from('messages').select('id, sender_id, body, created_at, read_at').eq('conversation_id', conv.conversation_id).order('created_at')
    setMsgs(data || [])
    if ((data || []).some(m => m.sender_id !== user.id && !m.read_at)) {
      await supabase.rpc('mark_conversation_read', { p_conv: conv.conversation_id })
      window.dispatchEvent(new Event('dd:messages-read'))
    }
  }, [conv?.conversation_id, user.id])
  useEffect(() => { load(); const t = setInterval(() => { if (document.visibilityState === 'visible') load() }, 8000); return () => clearInterval(t) }, [load])
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }) }, [msgs?.length])

  async function send(e) {
    e.preventDefault()
    const body = text.trim()
    if (!body) return
    setBusy(true); setError('')
    const { data, error } = await supabase.rpc('send_message', { p_to: otherId, p_body: body })
    setBusy(false)
    if (error) { setError(error.message); return }
    if (!data) { setError("That message wasn't sent. It looks like it breaks the code of conduct (no sexual language or slurs). Edit it and try again."); return }
    setText('')
    await onSent()
  }
  async function block() {
    await supabase.from('member_blocks').insert({ blocker_id: user.id, blocked_id: otherId })
    await onSent(); navigate('/messages')
  }

  const [allowed, setAllowed] = useState(null)
  useEffect(() => {
    if (conv) { setAllowed(true); return }
    supabase.rpc('can_message', { p_other: otherId }).then(({ data }) => setAllowed(!!data))
  }, [otherId, conv])

  const name = other?.display_name || conv?.other_name || 'Member'
  const canReply = conv ? conv.can_reply : allowed
  return (
    <div className="dm-thread">
      <div className="dm-thread-head">
        <Link to="/messages" className="dm-back" aria-label="Back to messages"><ArrowLeft size={20} strokeWidth={2} /></Link>
        <Avatar name={name} size={40} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <Link to={`/members/${otherId}`} style={{ fontWeight: 700, color: 'var(--brand-navy)' }}>{name}</Link>
          {other?.tribe && <div style={{ fontSize: 13, color: 'var(--brand-slate)' }}>{other.tribe} tribe</div>}
        </div>
        <button className="link-btn" onClick={() => setReporting(true)} title="Report" style={{ minHeight: 44, display: 'inline-flex', alignItems: 'center', gap: 6 }}><Flag size={16} strokeWidth={1.75} /> Report</button>
        {!blockAsk ? <button className="link-btn" onClick={() => setBlockAsk(true)} style={{ minHeight: 44, display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--brand-slate)' }}><Ban size={16} strokeWidth={1.75} /> Block</button>
          : <span style={{ display: 'inline-flex', gap: 6 }}><button className="btn btn-secondary btn-sm" onClick={block}>Block {name.split(' ')[0]}</button><button className="link-btn" onClick={() => setBlockAsk(false)}>Cancel</button></span>}
      </div>
      <div className="dm-scroll">
        {msgs === null ? <div className="loading-center"><div className="spinner" /></div>
          : msgs.length === 0 && canReply ? <p style={{ textAlign: 'center', color: 'var(--brand-slate)', marginTop: 40 }}>Say hi to {name.split(' ')[0]}. Keep it friendly. The <Link to="/code-of-conduct" style={{ color: 'var(--accent-text)' }}>code of conduct</Link> applies here too.</p>
          : msgs.length === 0 ? null
          : msgs.map((m, i) => {
            const mine = m.sender_id === user.id
            const showTime = i === 0 || new Date(m.created_at) - new Date(msgs[i - 1].created_at) > 30 * 60e3
            return (
              <div key={m.id}>
                {showTime && <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--brand-slate)', margin: '16px 0 8px' }}>{new Date(m.created_at).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</div>}
                <div className={`dm-bubble ${mine ? 'mine' : ''}`}>{m.body}</div>
                {mine && i === msgs.length - 1 && m.read_at && <div style={{ textAlign: 'right', fontSize: 12, color: 'var(--brand-slate)', marginTop: 2 }}>Seen</div>}
              </div>
            )
          })}
        <div ref={endRef} />
      </div>
      {canReply ? (
        <form onSubmit={send} className="dm-compose">
          <label htmlFor="dm-text" className="sr-only">Message</label>
          <textarea id="dm-text" rows={1} maxLength={2000} value={text} placeholder={`Message ${name.split(' ')[0]}`}
            onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && window.innerWidth > 760) { e.preventDefault(); send(e) } }} />
          <button className="btn btn-primary" type="submit" disabled={busy || !text.trim()} aria-label="Send"><Send size={18} strokeWidth={2} /></button>
        </form>
      ) : canReply === null ? null
        : <p style={{ padding: 16, color: 'var(--brand-slate)', borderTop: '1px solid var(--border-subtle)' }}>{conv ? "You can't reply to this conversation." : `You can message your chief, dads in your tribe, and the host of an event you're going to. ${name.split(' ')[0]} isn't one of them yet.`}</p>}
      {error && <p className="form-error" role="alert" style={{ padding: '0 16px 12px' }}>{error}</p>}
      {reporting && <ReportModal memberId={otherId} name={name} onClose={() => setReporting(false)} />}
    </div>
  )
}

export default function Messages() {
  const { memberId } = useParams()
  const { user, loading } = useAuth()
  const [convs, setConvs] = useState(null)
  const [picking, setPicking] = useState(false)
  const load = useCallback(async () => {
    const { data } = await supabase.rpc('my_conversations')
    setConvs(data || [])
  }, [])
  useEffect(() => { if (user) { load(); const t = setInterval(load, 30000); return () => clearInterval(t) } }, [user, load])
  useEffect(() => { document.title = 'Messages | Daddurday Fun Club' }, [])

  if (loading) return <div className="loading-center"><div className="spinner" /></div>
  if (!user) return <Navigate to="/" replace />
  const conv = (convs || []).find(c => c.other_id === memberId)

  return (
    <div className="section" style={{ paddingTop: 24 }}>
      <div className="section-inner">
        <div className={`dm-head ${memberId ? 'has-thread' : ''}`}>
          <h1 className="display" style={{ fontSize: 'clamp(36px,5vw,56px)', lineHeight: 1, margin: 0 }}>Messages.</h1>
          <button className="btn btn-primary btn-sm" onClick={() => setPicking(true)}><Plus size={18} strokeWidth={2.5} /> New message</button>
        </div>
        <div className={`dm-layout ${memberId ? 'has-thread' : ''}`}>
          <aside className="dm-inbox"><Inbox convs={convs} activeId={memberId} /></aside>
          <section className="dm-main">
            {memberId ? (convs === null ? <div className="loading-center"><div className="spinner" /></div> : <Thread key={memberId} otherId={memberId} conv={conv} onSent={load} />)
              : <div style={{ padding: 40, color: 'var(--brand-slate)', textAlign: 'center' }}>
                  <p style={{ marginBottom: 16 }}>Pick a conversation, or start a new one.</p>
                  <button className="btn btn-secondary btn-sm" onClick={() => setPicking(true)}><Plus size={18} strokeWidth={2.5} /> New message</button>
                </div>}
          </section>
        </div>
      </div>
      {picking && <NewMessage onClose={() => setPicking(false)} />}
    </div>
  )
}
