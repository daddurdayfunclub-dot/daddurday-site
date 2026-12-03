// A member's profile, visible to signed-in members. First name + last initial,
// tribe, kids' ages (never names), about, Saturdays attended and hosted.
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Flag, Ban, MessageCircle } from 'lucide-react'
import ReportModal from '../components/ReportModal'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'

const ROLE = { owner: 'Founder', admin: 'Organizer', chief: 'Chief', member: 'Member' }

export default function MemberProfile({ onSignupClick, onLoginClick }) {
  const { id } = useParams()
  const { user, loading } = useAuth()
  const [p, setP] = useState(undefined)
  const [reporting, setReporting] = useState(false)
  const [blockStep, setBlockStep] = useState(0)
  const [blocked, setBlocked] = useState(false)
  const [canMsg, setCanMsg] = useState(false)

  async function block() {
    const { error } = await supabase.from('member_blocks').insert({ blocker_id: user.id, blocked_id: id })
    if (!error || /duplicate|unique/.test(error.message)) setBlocked(true)
  }

  useEffect(() => {
    if (!user) return
    supabase.rpc('member_profile', { p_id: id }).then(({ data }) => {
      const row = (data || [])[0] || null
      setP(row)
      if (row) document.title = `${row.display_name} | Daddurday Fun Club`
    })
    if (user.id !== id) supabase.rpc('can_message', { p_other: id }).then(({ data }) => setCanMsg(!!data))
  }, [id, user])

  if (loading) return <div className="loading-center"><div className="spinner" /></div>
  if (!user) return (
    <div className="section"><div className="section-inner" style={{ maxWidth: 640 }}>
      <div className="eyebrow slash-eyebrow">Member profile</div>
      <h1 className="section-title" style={{ marginTop: 12 }}>Members only.</h1>
      <p style={{ fontSize: 17, color: 'var(--brand-slate)', marginBottom: 24 }}>Profiles are visible to signed-in members of the club.</p>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <button className="btn btn-primary" onClick={onSignupClick}>Join free</button>
        <button className="btn btn-secondary" onClick={onLoginClick}>Log in</button>
      </div>
    </div></div>
  )
  if (p === undefined) return <div className="loading-center"><div className="spinner" /></div>
  if (p === null) return (
    <div className="section"><div className="section-inner">
      <h1 className="section-title">Profile not available.</h1>
      <p style={{ color: 'var(--brand-slate)', marginBottom: 20 }}>This member keeps their profile private.</p>
      <Link to="/events" className="btn btn-primary">See events</Link>
    </div></div>
  )

  const initials = p.display_name.split(' ').map(x => x[0]).join('').slice(0, 2)
  const since = new Date(p.member_since).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  const ages = (p.kid_ages || []).filter(a => a !== null)
  const mine = user.id === p.id

  return (
    <div className="section">
      <div style={{ maxWidth: 760, margin: '0 auto' }}>
        <button onClick={() => window.history.back()} className="link-btn" style={{ display: 'flex', alignItems: 'center', gap: 6, minHeight: 44, color: 'var(--brand-navy)' }}><ArrowLeft size={18} strokeWidth={2} /> Back</button>
        <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap', marginTop: 16 }}>
          <div style={{ width: 96, height: 96, borderRadius: '50%', background: 'var(--brand-navy)', color: 'var(--brand-sand)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 36, flexShrink: 0 }}>{initials}</div>
          <div>
            <div className="eyebrow">{ROLE[p.role] || 'Member'}{p.tribe ? ` · ${p.tribe} tribe` : ''}</div>
            <h1 className="display" style={{ fontSize: 'clamp(40px,6vw,64px)', lineHeight: 1, margin: '6px 0' }}>{p.display_name}</h1>
            <div style={{ fontSize: 15, color: 'var(--brand-slate)' }}>Member since {since}</div>
          </div>
        </div>

        <div className="dash-stats" style={{ marginTop: 32, gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
          {[[p.saturdays, 'Saturdays'], [p.hosted, 'Hosted'], [ages.length, ages.length === 1 ? 'Kid' : 'Kids']].map(([n, l]) => (
            <div key={l} style={{ padding: '20px 16px', borderRight: '1px solid var(--border-subtle)' }}>
              <div className="display" style={{ fontSize: 44, lineHeight: 1 }}>{n}</div>
              <div style={{ fontSize: 14, color: 'var(--brand-slate)', marginTop: 4 }}>{l}</div>
            </div>
          ))}
        </div>

        {ages.length > 0 && (
          <section className="event-section">
            <h2>The crew</h2>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {ages.map((a, i) => <span key={i} className="badge" style={{ fontSize: 14, padding: '8px 12px' }}>Kid, age {a}</span>)}
            </div>
          </section>
        )}
        {(p.bio || p.favorite_activity) && (
          <section className="event-section">
            <h2>About</h2>
            {p.bio && <p style={{ fontSize: 17, lineHeight: 1.65, whiteSpace: 'pre-line', marginBottom: 12 }}>{p.bio}</p>}
            {p.favorite_activity && <p style={{ fontSize: 15 }}><strong>Favorite thing to do together:</strong> {p.favorite_activity}</p>}
          </section>
        )}
        {mine && (
          <p style={{ marginTop: 24, fontSize: 15, color: 'var(--brand-slate)' }}>
            This is how other members see you. <Link to="/dashboard?tab=profile" style={{ color: 'var(--accent-text)', fontWeight: 600 }}>Edit your profile</Link>
          </p>
        )}
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 24 }}>
          {!mine && !blocked && canMsg && <Link to={`/messages/${p.id}`} className="btn btn-primary"><MessageCircle size={18} strokeWidth={2} /> Message {p.display_name.split(' ')[0]}</Link>}
          {p.tribe_slug && <Link to={`/tribes/${p.tribe_slug}`} className="btn btn-secondary">See the {p.tribe} tribe</Link>}
        </div>
        {!mine && (
          <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', marginTop: 40, paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
            <button className="link-btn" onClick={() => setReporting(true)} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44 }}><Flag size={18} strokeWidth={1.75} /> Report {p.display_name}</button>
            {blocked ? <span style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, color: 'var(--brand-slate)' }}>Blocked. You won't see each other on profiles or who's-going lists. Undo it in your profile settings.</span>
              : blockStep === 0 ? <button className="link-btn" onClick={() => setBlockStep(1)} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44, color: 'var(--brand-slate)' }}><Ban size={18} strokeWidth={1.75} /> Block</button>
              : <span style={{ display: 'inline-flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 14 }}>Hide each other on profiles and who's-going lists?</span>
                  <button className="btn btn-secondary btn-sm" onClick={block}>Yes, block</button>
                  <button className="link-btn" style={{ minHeight: 44 }} onClick={() => setBlockStep(0)}>Cancel</button>
                </span>}
          </div>
        )}
        {reporting && <ReportModal memberId={p.id} name={p.display_name} onClose={() => setReporting(false)} />}
      </div>
    </div>
  )
}
