// Direct messages: inbox + one conversation. Private between two members;
// blocks and suspensions are enforced by the database.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Send, Flag, Ban, MessageCircle } from 'lucide-react'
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
      <p style={{ fontSize: 14 }}>Open any dad's profile from an event's "who's going" list and tap <strong>Message</strong>.</p>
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
    const { error } = await supabase.rpc('send_message', { p_to: otherId, p_body: body })
    setBusy(false)
    if (error) { setError(error.message); return }
    setText('')
    await onSent()
  }
  async function block() {
    await supabase.from('member_blocks').insert({ blocker_id: user.id, blocked_id: otherId })
    await onSent(); navigate('/messages')
  }

  const name = other?.display_name || conv?.other_name || 'Member'
  const canReply = conv ? conv.can_reply : true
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
          : msgs.length === 0 ? <p style={{ textAlign: 'center', color: 'var(--brand-slate)', marginTop: 40 }}>Say hi to {name.split(' ')[0]}. Keep it friendly. The <Link to="/code-of-conduct" style={{ color: 'var(--accent-text)' }}>code of conduct</Link> applies here too.</p>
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
      ) : <p style={{ padding: 16, color: 'var(--brand-slate)', borderTop: '1px solid var(--border-subtle)' }}>You can't reply to this conversation.</p>}
      {error && <p className="form-error" role="alert" style={{ padding: '0 16px 12px' }}>{error}</p>}
      {reporting && <ReportModal memberId={otherId} name={name} onClose={() => setReporting(false)} />}
    </div>
  )
}

export default function Messages() {
  const { memberId } = useParams()
  const { user, loading } = useAuth()
  const [convs, setConvs] = useState(null)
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
        <h1 className={`display dm-title ${memberId ? 'has-thread' : ''}`} style={{ fontSize: 'clamp(36px,5vw,56px)', lineHeight: 1, marginBottom: 20 }}>Messages.</h1>
        <div className={`dm-layout ${memberId ? 'has-thread' : ''}`}>
          <aside className="dm-inbox"><Inbox convs={convs} activeId={memberId} /></aside>
          <section className="dm-main">
            {memberId ? (convs === null ? <div className="loading-center"><div className="spinner" /></div> : <Thread key={memberId} otherId={memberId} conv={conv} onSent={load} />)
              : <div style={{ padding: 40, color: 'var(--brand-slate)', textAlign: 'center' }}>Pick a conversation.</div>}
          </section>
        </div>
      </div>
    </div>
  )
}
