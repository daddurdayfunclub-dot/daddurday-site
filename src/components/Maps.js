// Google maps for events: all events on one map, one event's map, and the meeting-spot picker.
// Only used when the Google key is set up (placesEnabled).
import { useEffect, useRef, useState } from 'react'
import { loadMaps } from '../lib/places'
import { fmt } from '../lib/events'

const ORANGE = '#FF6A00', NAVY = '#0B1F33', SAND = '#F6F1E8'
const svg = s => ({ url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(s) })
const venuePin = (label = '') => ({
  ...svg(`<svg xmlns="http://www.w3.org/2000/svg" width="36" height="46" viewBox="0 0 36 46"><path d="M18 45c0 0 16-15.6 16-27A16 16 0 0 0 2 18c0 11.4 16 27 16 27z" fill="${ORANGE}" stroke="${NAVY}" stroke-width="2.5"/><circle cx="18" cy="18" r="${label ? 9 : 6}" fill="${NAVY}"/>${label ? `<text x="18" y="22" font-family="Arial" font-weight="700" font-size="11" fill="${SAND}" text-anchor="middle">${label}</text>` : ''}</svg>`),
  scaledSize: new window.google.maps.Size(36, 46), anchor: new window.google.maps.Point(18, 45)
})
const meetPin = () => ({
  ...svg(`<svg xmlns="http://www.w3.org/2000/svg" width="30" height="38" viewBox="0 0 30 38"><path d="M15 37c0 0 13-12.6 13-22A13 13 0 0 0 2 15c0 9.4 13 22 13 22z" fill="${NAVY}" stroke="${SAND}" stroke-width="2.5"/><path d="M10 15l3.5 3.5L20 12" stroke="${ORANGE}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  scaledSize: new window.google.maps.Size(30, 38), anchor: new window.google.maps.Point(15, 37)
})
// Quieter base map: hide shops and other businesses so our pins stand out
const STYLES = [{ featureType: 'poi.business', stylers: [{ visibility: 'off' }] }, { featureType: 'transit', stylers: [{ visibility: 'off' }] }]
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

function useGoogle() {
  const [g, setG] = useState(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => { let on = true; loadMaps().then(x => on && (x ? setG(x) : setFailed(true))).catch(() => on && setFailed(true)); return () => { on = false } }, [])
  return [g, failed]
}

// ---------- All events on one map ----------
export function EventsMap({ events, height = 520 }) {
  const el = useRef(null)
  const map = useRef(null)
  const layer = useRef([])
  const [g, failed] = useGoogle()

  useEffect(() => {
    if (!g || !el.current) return
    if (!map.current) map.current = new g.Map(el.current, { center: { lat: 33.47, lng: -117.7 }, zoom: 10, styles: STYLES, mapTypeControl: false, streetViewControl: false, fullscreenControl: false, clickableIcons: false })
    layer.current.forEach(m => m.setMap(null)); layer.current = []
    const info = new g.InfoWindow()
    // Events at the same spot share one pin
    const spots = {}
    events.filter(e => e.lat != null).forEach(e => { const k = `${e.lat.toFixed(4)},${e.lng.toFixed(4)}`; (spots[k] = spots[k] || []).push(e) })
    const bounds = new g.LatLngBounds()
    Object.values(spots).forEach(list => {
      const pos = { lat: list[0].lat, lng: list[0].lng }
      const m = new g.Marker({ map: map.current, position: pos, icon: venuePin(list.length > 1 ? String(list.length) : ''), title: list.map(e => e.title).join(', ') })
      m.addListener('click', () => {
        info.setContent(`<div class="map-card">${list.map(e => `
          <a href="/events/${esc(e.id)}" data-link="/events/${esc(e.id)}">
            <span class="map-card-when">${esc(fmt.long(e.event_date))} · ${esc(fmt.time(e.event_date))}</span>
            <strong>${esc(e.title)}</strong>
            <span>${esc(e.location)} · ${esc(e.price || 'Free')}${e.isFull ? ' · Full' : ''}</span>
          </a>`).join('')}</div>`)
        info.open({ map: map.current, anchor: m })
      })
      layer.current.push(m); bounds.extend(pos)
    })
    if (layer.current.length === 1) { map.current.setCenter(bounds.getCenter()); map.current.setZoom(13) }
    else if (layer.current.length > 1) map.current.fitBounds(bounds, 48)
  }, [g, events])

  // Links inside the pop-up go through the app's router instead of reloading the page
  useEffect(() => {
    const node = el.current
    if (!node) return
    const onClick = e => {
      const a = e.target.closest && e.target.closest('a[data-link]')
      if (!a) return
      e.preventDefault()
      window.history.pushState({}, '', a.getAttribute('data-link'))
      window.dispatchEvent(new PopStateEvent('popstate'))
    }
    node.addEventListener('click', onClick)
    return () => node.removeEventListener('click', onClick)
  }, [])

  if (failed) return <p style={{ padding: 24, color: 'var(--brand-slate)' }}>The map couldn't load right now. Switch back to the list.</p>
  return <div ref={el} className="events-map" style={{ height }} role="region" aria-label="Map of events" />
}

// ---------- One event: venue + optional meeting spot ----------
export function EventMap({ ev, height = 300 }) {
  const el = useRef(null)
  const [g, failed] = useGoogle()
  useEffect(() => {
    if (!g || !el.current || ev.lat == null) return
    const venue = { lat: ev.lat, lng: ev.lng }
    const map = new g.Map(el.current, { center: venue, zoom: 15, styles: STYLES, mapTypeControl: false, streetViewControl: false, fullscreenControl: true, clickableIcons: false })
    new g.Marker({ map, position: venue, icon: venuePin(), title: ev.location })
    if (ev.meet_lat != null) {
      const meet = { lat: ev.meet_lat, lng: ev.meet_lng }
      new g.Marker({ map, position: meet, icon: meetPin(), title: ev.meet_note ? `Meet here: ${ev.meet_note}` : 'Meet here' })
      const b = new g.LatLngBounds(); b.extend(venue); b.extend(meet)
      if (Math.abs(venue.lat - meet.lat) + Math.abs(venue.lng - meet.lng) > 0.0005) map.fitBounds(b, 60)
    }
  }, [g, ev.lat, ev.lng, ev.meet_lat, ev.meet_lng, ev.meet_note, ev.location])
  if (failed || ev.lat == null) return null
  return <div ref={el} className="event-map" style={{ height }} role="img" aria-label={`Map of ${ev.location}`} />
}

// ---------- Host drops a meeting-spot pin ----------
export function MeetingSpotPicker({ center, value, onChange }) {
  const el = useRef(null)
  const marker = useRef(null)
  const [g, failed] = useGoogle()
  const valueRef = useRef(value)
  valueRef.current = value
  useEffect(() => {
    if (!g || !el.current || !center) return
    const map = new g.Map(el.current, { center: value?.lat != null ? { lat: value.lat, lng: value.lng } : center, zoom: 17, styles: STYLES, mapTypeControl: false, streetViewControl: false, fullscreenControl: false, clickableIcons: false, mapTypeId: 'hybrid' })
    new g.Marker({ map, position: center, icon: venuePin(), clickable: false })
    const place = latLng => {
      const pos = { lat: latLng.lat(), lng: latLng.lng() }
      if (!marker.current) {
        marker.current = new g.Marker({ map, position: pos, icon: meetPin(), draggable: true })
        marker.current.addListener('dragend', e => onChange({ ...valueRef.current, lat: e.latLng.lat(), lng: e.latLng.lng() }))
      } else marker.current.setPosition(pos)
      onChange({ ...valueRef.current, ...pos })
    }
    if (value?.lat != null) { marker.current = new g.Marker({ map, position: { lat: value.lat, lng: value.lng }, icon: meetPin(), draggable: true }); marker.current.addListener('dragend', e => onChange({ ...valueRef.current, lat: e.latLng.lat(), lng: e.latLng.lng() })) }
    map.addListener('click', e => place(e.latLng))
    return () => { marker.current = null }
  }, [g, center?.lat, center?.lng]) // eslint-disable-line
  if (failed || !center) return null
  return <div ref={el} className="meet-map" role="application" aria-label="Tap the map to drop the meeting spot" />
}
