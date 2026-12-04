// Straight-line distance and the visitor's own location (only when they tap "Near me").
import { useCallback, useState } from 'react'

export function milesBetween(a, b) {
  if (!a || !b || a.lat == null || b.lat == null) return null
  const R = 3958.8, toRad = d => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat), dLng = toRad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}
export const milesLabel = m => (m == null ? null : m < 1 ? 'Under 1 mi' : `${m < 10 ? m.toFixed(1).replace(/\.0$/, '') : Math.round(m)} mi`)

const KEY = 'dd_my_location'
function remembered() {
  try { const v = JSON.parse(sessionStorage.getItem(KEY) || 'null'); return v && v.lat != null ? v : null } catch { return null }
}

export function useMyLocation() {
  const [loc, setLoc] = useState(remembered)
  const [status, setStatus] = useState(loc ? 'ok' : 'idle') // idle | asking | ok | denied | unavailable
  const ask = useCallback(() => {
    if (!navigator.geolocation) { setStatus('unavailable'); return }
    setStatus('asking')
    navigator.geolocation.getCurrentPosition(p => {
      const v = { lat: p.coords.latitude, lng: p.coords.longitude }
      setLoc(v); setStatus('ok')
      try { sessionStorage.setItem(KEY, JSON.stringify(v)) } catch { /* private mode */ }
    }, err => setStatus(err.code === 1 ? 'denied' : 'unavailable'), { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 })
  }, [])
  const clear = useCallback(() => { setLoc(null); setStatus('idle'); try { sessionStorage.removeItem(KEY) } catch { /* ignore */ } }, [])
  return { loc, status, ask, clear }
}
