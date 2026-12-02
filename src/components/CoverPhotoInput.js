// src/components/CoverPhotoInput.js
// Upload, replace or remove a cover photo. Stores the public URL.

import { useRef, useState } from 'react'
import { uploadImage } from '../lib/media'

export default function CoverPhotoInput({ value, onChange, folder = 'covers' }) {
  const input = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function onFile(e) {
    const file = e.target.files?.[0]; e.target.value = ''
    if (!file) return
    setBusy(true); setError('')
    try { onChange(await uploadImage(file, folder)) } catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  return (
    <div className="form-group">
      <label className="form-label">Cover photo</label>
      {value ? (
        <div style={{ position: 'relative' }}>
          <img src={value} alt="Cover" style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', borderRadius: 6, display: 'block' }} />
          <div style={{ position: 'absolute', right: 10, bottom: 10, display: 'flex', gap: 6 }}>
            <button type="button" className="btn btn-sm" style={{ background: '#fff', color: 'var(--navy)' }} onClick={() => input.current?.click()} disabled={busy}>{busy ? 'Uploading...' : 'Replace'}</button>
            <button type="button" className="btn btn-sm" style={{ background: '#fff', color: 'var(--red)' }} onClick={() => onChange('')}>Remove</button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => input.current?.click()} disabled={busy}
          style={{ width: '100%', aspectRatio: '16 / 5', border: '1.5px dashed var(--border)', borderRadius: 6, background: 'var(--gray)', cursor: 'pointer', fontFamily: 'inherit', fontSize: 14, fontWeight: 600, color: 'var(--muted)' }}>
          {busy ? 'Uploading...' : '+ Add a cover photo'}
        </button>
      )}
      <div className="form-hint">Landscape works best. Big photos are shrunk automatically.</div>
      {error && <div className="form-error">{error}</div>}
      <input ref={input} type="file" accept="image/*" hidden onChange={onFile} />
    </div>
  )
}
