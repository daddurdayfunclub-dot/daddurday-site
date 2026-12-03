// src/components/ProfileEditor.js
// Dashboard "Profile" tab: edit your details, manage kids, delete your account.

import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { MONTHS, birthYearOptions, ageLabel } from '../lib/kids'


function KidRow({ kid, onSaved, onDeleted }) {
  const [editing, setEditing] = useState(!kid.id)
  const [form, setForm] = useState({ name: kid.name || '', birth_month: kid.birth_month || '', birth_year: kid.birth_year || '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const { user } = useAuth()

  async function save() {
    if (!form.birth_year) { setError('Birth year is required.'); return }
    setBusy(true); setError('')
    const row = {
      name: form.name.trim() || null,
      birth_month: form.birth_month ? parseInt(form.birth_month, 10) : null,
      birth_year: parseInt(form.birth_year, 10),
      age: null
    }
    const { error } = kid.id
      ? await supabase.from('kids').update(row).eq('id', kid.id)
      : await supabase.from('kids').insert({ ...row, member_id: user.id })
    setBusy(false)
    if (error) setError(error.message)
    else { setEditing(false); onSaved() }
  }

  async function remove() {
    if (!kid.id) { onDeleted(); return }
    setBusy(true)
    const { error } = await supabase.from('kids').delete().eq('id', kid.id)
    setBusy(false)
    if (error) setError(error.message); else onDeleted()
  }

  if (!editing) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '1px solid var(--border-subtle)' }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 600, fontSize: 16 }}>{kid.name || 'Kid'}</div>
          <div style={{ fontSize: 14, color: 'var(--brand-slate)' }}>
            {ageLabel(kid)}{kid.birth_year ? ` · born ${kid.birth_month ? MONTHS[kid.birth_month - 1] + ' ' : ''}${kid.birth_year}` : ' · add a birth year so ages stay right'}
          </div>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={() => setEditing(true)}>Edit</button>
      </div>
    )
  }

  return (
    <div style={{ padding: 16, border: '1px solid var(--brand-navy)', borderRadius: 'var(--radius)', margin: '8px 0' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.4fr) minmax(0,1fr) minmax(0,1fr)', gap: 8 }}>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Name</label>
          <input className="form-input" maxLength={40} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Optional" />
        </div>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Birth month</label>
          <select className="form-select" value={form.birth_month} onChange={e => setForm(f => ({ ...f, birth_month: e.target.value }))}>
            <option value="">Month</option>
            {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
        </div>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Birth year *</label>
          <select className="form-select" value={form.birth_year} onChange={e => setForm(f => ({ ...f, birth_year: e.target.value }))}>
            <option value="">Year</option>
            {birthYearOptions().map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
        <button className="btn btn-primary btn-sm" onClick={save} disabled={busy}>{busy ? 'Saving...' : 'Save'}</button>
        <button className="btn btn-secondary btn-sm" onClick={() => (kid.id ? setEditing(false) : onDeleted())}>Cancel</button>
        <div style={{ flex: 1 }} />
        {kid.id && (
          <button className="btn btn-sm" onClick={() => (confirmDelete ? remove() : setConfirmDelete(true))}
            style={{ background: confirmDelete ? 'var(--error)' : 'transparent', color: confirmDelete ? '#fff' : 'var(--error)', border: '1px solid var(--error)' }}>
            {confirmDelete ? 'Confirm remove' : 'Remove'}
          </button>
        )}
      </div>
      {error && <p className="form-error" style={{ marginTop: 8 }}>{error}</p>}
    </div>
  )
}

export default function ProfileEditor() {
  const { user, member, kids, refreshMemberData, deleteAccount } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ first_name: member?.first_name || '', city: member?.city || '', favorite_activity: member?.favorite_activity || '', bio: member?.bio || '', email_alerts: member?.email_alerts !== false, weekly_digest: member?.weekly_digest !== false, show_profile: member?.show_profile !== false, message_emails: member?.message_emails !== false })
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')
  const [adding, setAdding] = useState(false)
  const [deleteStep, setDeleteStep] = useState(0)
  const [deleteText, setDeleteText] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [blocks, setBlocks] = useState([])
  useEffect(() => {
    if (!user) return
    supabase.rpc('my_blocks').then(({ data }) => setBlocks(data || []))
  }, [user])
  async function unblock(b) {
    const { error } = await supabase.from('member_blocks').delete().eq('blocker_id', user.id).eq('blocked_id', b.blocked_id)
    if (!error) setBlocks(list => list.filter(x => x.blocked_id !== b.blocked_id))
  }

  async function saveProfile() {
    if (!form.first_name.trim() || !form.city.trim()) { setMsg('Name and city are required.'); return }
    setSaving(true); setMsg('')
    const { error } = await supabase.from('members').update({
      first_name: form.first_name.trim().slice(0, 60),
      city: form.city.trim().slice(0, 80),
      favorite_activity: form.favorite_activity.trim().slice(0, 120) || null,
      email_alerts: form.email_alerts,
      weekly_digest: form.weekly_digest,
      message_emails: form.message_emails,
      bio: form.bio.trim().slice(0, 500) || null,
      show_profile: form.show_profile
    }).eq('id', user.id)
    setSaving(false)
    if (error) setMsg(error.message)
    else { setMsg('Saved'); refreshMemberData(); setTimeout(() => setMsg(''), 2500) }
  }

  async function handleDelete() {
    setDeleteError('')
    try {
      await deleteAccount()
      navigate('/')
    } catch (e) {
      setDeleteError(e.message || 'Could not delete your account. Please contact us.')
    }
  }

  return (
    <div style={{ maxWidth: 640 }}>
      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
          <div className="panel-title">Your profile</div>
          {user && <a href={`/members/${user.id}`} style={{ color: 'var(--accent-text)', fontWeight: 600, fontSize: 14 }}>See how others see you</a>}
        </div>
        <div className="form-group"><label className="form-label">First name</label>
          <input className="form-input" maxLength={60} value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} /></div>
        <div className="form-group"><label className="form-label">City / neighborhood</label>
          <input className="form-input" maxLength={80} value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} /></div>
        <div className="form-group"><label className="form-label">Favorite thing to do together</label>
          <input className="form-input" maxLength={120} value={form.favorite_activity} onChange={e => setForm(f => ({ ...f, favorite_activity: e.target.value }))} /></div>
        <div className="form-group"><label className="form-label" htmlFor="pe-bio">About you</label>
          <textarea id="pe-bio" className="form-input" rows={3} maxLength={500} value={form.bio} onChange={e => setForm(f => ({ ...f, bio: e.target.value }))}
            placeholder={['chief', 'owner'].includes(member?.role) ? "Shown on your profile and your tribe page. Who you are, your favorite Saturday." : "A line or two other dads will see. What you do, what your crew is into."} /></div>
        <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', minHeight: 44, cursor: 'pointer', marginBottom: 16, fontSize: 15 }}>
          <input type="checkbox" checked={form.show_profile} onChange={e => setForm(f => ({ ...f, show_profile: e.target.checked }))} style={{ width: 20, height: 20, marginTop: 2, accentColor: 'var(--brand-navy)', flexShrink: 0 }} />
          <span>Show my profile to other members.<span style={{ display: 'block', fontSize: 14, color: 'var(--brand-slate)' }}>Members see your first name and last initial, tribe, kids' ages (never names) and Saturdays. Off: you show as "A family" on who's-going lists.</span></span>
        </label>
        <div className="form-label" style={{ marginBottom: 8 }}>Email</div>
        <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', minHeight: 44, cursor: 'pointer', marginBottom: 8, fontSize: 15 }}>
          <input type="checkbox" checked={form.weekly_digest} onChange={e => setForm(f => ({ ...f, weekly_digest: e.target.checked }))} style={{ width: 20, height: 20, marginTop: 2, accentColor: 'var(--brand-navy)', flexShrink: 0 }} />
          <span>Thursday email: what's coming up in my tribe.</span>
        </label>
        <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', minHeight: 44, cursor: 'pointer', marginBottom: 8, fontSize: 15 }}>
          <input type="checkbox" checked={form.message_emails} onChange={e => setForm(f => ({ ...f, message_emails: e.target.checked }))} style={{ width: 20, height: 20, marginTop: 2, accentColor: 'var(--brand-navy)', flexShrink: 0 }} />
          <span>Email me when another dad sends me a message.</span>
        </label>
        <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', minHeight: 44, cursor: 'pointer', marginBottom: 16, fontSize: 15 }}>
          <input type="checkbox" checked={form.email_alerts} onChange={e => setForm(f => ({ ...f, email_alerts: e.target.checked }))} style={{ width: 20, height: 20, marginTop: 2, accentColor: 'var(--brand-navy)', flexShrink: 0 }} />
          <span>Email me when families RSVP to events I host{['chief', 'admin', 'owner'].includes(member?.role) ? ', and organizer alerts (new members, events to review, move requests)' : ''}.
            <span style={{ display: 'block', fontSize: 14, color: 'var(--brand-slate)' }}>RSVP confirmations, reminders and event changes always come through.</span></span>
        </label>
        <div className="form-group"><label className="form-label">Home tribe</label>
          <div style={{ fontSize: 15, padding: '4px 0' }}>{member?.tribe ? <a href={`/tribes/${member.tribe.slug}`} style={{ color: 'var(--accent-text)', fontWeight: 600 }}>{member.tribe.name}</a> : <a href="/tribes" style={{ color: 'var(--accent-text)' }}>None yet. Pick one</a>}<div style={{ color: 'var(--brand-slate)', fontSize: 14, marginTop: 2 }}>Moving? Open the other tribe's page and tap "Ask to move here."</div></div></div>
        <div className="form-group"><label className="form-label">Email</label>
          <div style={{ fontSize: 15, color: 'var(--brand-slate)', padding: '4px 0' }}>{user?.email}</div></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="btn btn-primary" onClick={saveProfile} disabled={saving}>{saving ? 'Saving...' : 'Save profile'}</button>
          {msg && <span role="status" style={{ fontSize: 14, fontWeight: 600, color: msg.startsWith('Saved') ? 'var(--success)' : 'var(--error)' }}>{msg}</span>}
        </div>
      </div>

      <div className="panel">
        <div className="panel-title">Your kids</div>
        <div className="panel-sub">Only you and club admins see names. Other dads see ages only.</div>
        {kids.map(k => <KidRow key={k.id} kid={k} onSaved={refreshMemberData} onDeleted={refreshMemberData} />)}
        {adding
          ? <KidRow kid={{}} onSaved={() => { setAdding(false); refreshMemberData() }} onDeleted={() => setAdding(false)} />
          : <button className="btn btn-secondary btn-sm" style={{ marginTop: 12 }} onClick={() => setAdding(true)}>Add a kid</button>}
      </div>

      {blocks.length > 0 && (
        <div className="panel">
          <div className="panel-title">Blocked members</div>
          <div className="panel-sub">You and these members don't see each other on profiles or who's-going lists.</div>
          {blocks.map(b => (
            <div key={b.blocked_id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border-subtle)' }}>
              <span style={{ fontWeight: 600 }}>{b.display_name}</span>
              <button className="btn btn-secondary btn-sm" onClick={() => unblock(b)}>Unblock</button>
            </div>
          ))}
        </div>
      )}

      <div className="panel">
        <div className="panel-title">Delete account</div>
        <div className="panel-sub">Permanently removes your profile, kids, RSVPs and saved activities. This can't be undone.</div>
        {deleteStep === 0 ? (
          <button className="btn btn-sm" style={{ background: 'transparent', color: 'var(--error)', border: '1px solid var(--error)' }} onClick={() => setDeleteStep(1)}>Delete my account</button>
        ) : (
          <div>
            <label className="form-label" htmlFor="confirm-delete">Type DELETE to confirm</label>
            <div style={{ display: 'flex', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
              <input id="confirm-delete" className="form-input" style={{ maxWidth: 200 }} value={deleteText} onChange={e => setDeleteText(e.target.value)} />
              <button className="btn btn-sm" disabled={deleteText !== 'DELETE'} onClick={handleDelete}
                style={{ background: 'var(--error)', color: '#fff', opacity: deleteText === 'DELETE' ? 1 : 0.4 }}>Permanently delete</button>
              <button className="btn btn-secondary btn-sm" onClick={() => { setDeleteStep(0); setDeleteText('') }}>Cancel</button>
            </div>
            {deleteError && <p className="form-error" style={{ marginTop: 8 }}>{deleteError}</p>}
          </div>
        )}
      </div>
    </div>
  )
}
