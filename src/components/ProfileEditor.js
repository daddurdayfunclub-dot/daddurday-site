// src/components/ProfileEditor.js
// Dashboard "Profile" tab: edit your details, manage kids, delete your account.

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { MONTHS, birthYearOptions, ageLabel } from '../lib/kids'

const box = { background: '#fff', borderRadius: 14, border: '1px solid var(--border)', padding: 24, marginBottom: 14 }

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
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', background: 'var(--gray)', borderRadius: 9, marginBottom: 8 }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--navy)' }}>{kid.name || 'Kid'}</div>
          <div style={{ fontSize: 12, color: 'var(--muted)' }}>
            {ageLabel(kid)}{kid.birth_year ? ` · born ${kid.birth_month ? MONTHS[kid.birth_month - 1] + ' ' : ''}${kid.birth_year}` : ' · add a birth year so ages stay right'}
          </div>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={() => setEditing(true)}>Edit</button>
      </div>
    )
  }

  return (
    <div style={{ padding: 14, border: '1.5px solid var(--amber)', borderRadius: 9, marginBottom: 8 }}>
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
            style={{ background: confirmDelete ? 'var(--red)' : 'var(--red-bg)', color: confirmDelete ? '#fff' : 'var(--red)' }}>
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
  const [form, setForm] = useState({ first_name: member?.first_name || '', city: member?.city || '', favorite_activity: member?.favorite_activity || '', bio: member?.bio || '' })
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')
  const [adding, setAdding] = useState(false)
  const [deleteStep, setDeleteStep] = useState(0)
  const [deleteText, setDeleteText] = useState('')
  const [deleteError, setDeleteError] = useState('')

  async function saveProfile() {
    if (!form.first_name.trim() || !form.city.trim()) { setMsg('Name and city are required.'); return }
    setSaving(true); setMsg('')
    const { error } = await supabase.from('members').update({
      first_name: form.first_name.trim().slice(0, 60),
      city: form.city.trim().slice(0, 80),
      favorite_activity: form.favorite_activity.trim().slice(0, 120) || null,
      ...(['chief', 'owner'].includes(member?.role) ? { bio: form.bio.trim().slice(0, 500) || null } : {})
    }).eq('id', user.id)
    setSaving(false)
    if (error) setMsg(error.message)
    else { setMsg('Saved ✓'); refreshMemberData(); setTimeout(() => setMsg(''), 2500) }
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
      <div style={box}>
        <div style={{ fontWeight: 600, fontSize: 16, color: 'var(--navy)', marginBottom: 16 }}>Your profile</div>
        <div className="form-group"><label className="form-label">First name</label>
          <input className="form-input" maxLength={60} value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} /></div>
        <div className="form-group"><label className="form-label">City / neighborhood</label>
          <input className="form-input" maxLength={80} value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} /></div>
        <div className="form-group"><label className="form-label">Favorite thing to do together</label>
          <input className="form-input" maxLength={120} value={form.favorite_activity} onChange={e => setForm(f => ({ ...f, favorite_activity: e.target.value }))} /></div>
        {['chief', 'owner'].includes(member?.role) && (
          <div className="form-group"><label className="form-label">Leader bio</label>
            <textarea className="form-input" rows={3} maxLength={500} value={form.bio} onChange={e => setForm(f => ({ ...f, bio: e.target.value }))} placeholder="Shown on your tribe page. Who you are, your kids' ages, your favorite Saturday." /></div>
        )}
        <div className="form-group"><label className="form-label">Home tribe</label>
          <div style={{ fontSize: 14, padding: '4px 0' }}>{member?.tribe ? <a href={`/tribes/${member.tribe.slug}`}>{member.tribe.name}</a> : 'None yet. Pick one on the Tribes page.'} <span style={{ color: 'var(--muted)' }}>· To change it, use "Ask to move here" on the other tribe's page.</span></div></div>
        <div className="form-group"><label className="form-label">Email</label>
          <div style={{ fontSize: 14, color: 'var(--muted)', padding: '4px 0' }}>{user?.email}</div></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="btn btn-primary" onClick={saveProfile} disabled={saving}>{saving ? 'Saving...' : 'Save profile'}</button>
          {msg && <span style={{ fontSize: 13, color: msg.startsWith('Saved') ? 'var(--green)' : 'var(--red)' }}>{msg}</span>}
        </div>
      </div>

      <div style={box}>
        <div style={{ fontWeight: 600, fontSize: 16, color: 'var(--navy)', marginBottom: 4 }}>Your kids</div>
        <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 16 }}>Only you and club admins see names. Other dads see ages only.</div>
        {kids.map(k => <KidRow key={k.id} kid={k} onSaved={refreshMemberData} onDeleted={refreshMemberData} />)}
        {adding
          ? <KidRow kid={{}} onSaved={() => { setAdding(false); refreshMemberData() }} onDeleted={() => setAdding(false)} />
          : <button className="btn btn-secondary btn-sm" onClick={() => setAdding(true)}>+ Add a kid</button>}
      </div>

      <div style={{ ...box, borderColor: 'var(--red-bg)' }}>
        <div style={{ fontWeight: 600, fontSize: 16, color: 'var(--navy)', marginBottom: 4 }}>Delete account</div>
        <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 12 }}>Permanently removes your profile, kids, RSVPs and saved activities. This can't be undone.</div>
        {deleteStep === 0 ? (
          <button className="btn btn-sm" style={{ background: 'var(--red-bg)', color: 'var(--red)' }} onClick={() => setDeleteStep(1)}>Delete my account</button>
        ) : (
          <div>
            <label className="form-label" htmlFor="confirm-delete">Type DELETE to confirm</label>
            <div style={{ display: 'flex', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
              <input id="confirm-delete" className="form-input" style={{ maxWidth: 200 }} value={deleteText} onChange={e => setDeleteText(e.target.value)} />
              <button className="btn btn-sm" disabled={deleteText !== 'DELETE'} onClick={handleDelete}
                style={{ background: 'var(--red)', color: '#fff', opacity: deleteText === 'DELETE' ? 1 : 0.4 }}>Permanently delete</button>
              <button className="btn btn-secondary btn-sm" onClick={() => { setDeleteStep(0); setDeleteText('') }}>Cancel</button>
            </div>
            {deleteError && <p className="form-error" style={{ marginTop: 8 }}>{deleteError}</p>}
          </div>
        )}
      </div>
    </div>
  )
}
