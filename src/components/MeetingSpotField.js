// Optional "meeting spot" for event forms: tap the map to drop a pin, add a short note.
import { useState } from 'react'
import { Navigation } from 'lucide-react'
import { MeetingSpotPicker } from './Maps'
import { placesEnabled } from '../lib/places'

export default function MeetingSpotField({ venue, value, onChange }) {
  const [open, setOpen] = useState(value?.lat != null)
  if (!placesEnabled) return null
  const has = value?.lat != null
  return (
    <div className="form-group">
      <div className="form-label">Meeting spot <span style={{ fontWeight: 400, color: 'var(--brand-slate)' }}>(optional)</span></div>
      {!venue ? (
        <div className="form-hint">Pick the place from the suggestions above, then you can pin the exact spot to meet (like a parking lot or picnic table).</div>
      ) : !open ? (
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOpen(true)}><Navigation size={16} strokeWidth={2} /> Pin the exact spot to meet</button>
      ) : (
        <>
          <div className="form-hint" style={{ marginBottom: 8 }}>Tap the map where families should meet. Drag the pin to adjust.</div>
          <MeetingSpotPicker center={venue} value={value} onChange={onChange} />
          <input className="form-input" style={{ marginTop: 8 }} maxLength={200} value={value?.note || ''} placeholder="North lot, by the lifeguard tower"
            onChange={e => onChange({ ...value, note: e.target.value })} aria-label="Meeting spot note" />
          <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginTop: 6 }}>
            <span className="form-hint" style={{ margin: 0 }}>{has ? 'Pin dropped. Directions will go here.' : 'No pin yet.'}</span>
            {(has || value?.note) && <button type="button" className="link-btn" style={{ minHeight: 44 }} onClick={() => { onChange({ lat: null, lng: null, note: '' }); setOpen(false) }}>Remove</button>}
          </div>
        </>
      )}
    </div>
  )
}
