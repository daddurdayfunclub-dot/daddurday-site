// Google Places address lookup. Turned on by the REACT_APP_GOOGLE_MAPS_KEY setting in Netlify
// (a browser key locked to daddurday.com). Without a key, address boxes are plain text boxes.
const KEY = process.env.REACT_APP_GOOGLE_MAPS_KEY
export const placesEnabled = !!KEY

let lib = null
export function loadPlaces() {
  if (!KEY) return Promise.resolve(null)
  if (!lib) {
    lib = new Promise((resolve, reject) => {
      if (window.google?.maps?.importLibrary) return resolve()
      window.__ddMapsReady = () => resolve()
      const s = document.createElement('script')
      s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(KEY)}&v=weekly&loading=async&callback=__ddMapsReady`
      s.async = true
      s.onerror = () => { lib = null; reject(new Error('Google Maps did not load')) }
      document.head.appendChild(s)
    }).then(() => window.google.maps.importLibrary('places'))
  }
  return lib
}

// Suggestions as you type. One session token per lookup keeps typing free; only the final pick is billed.
export async function suggest(input, token) {
  const places = await loadPlaces()
  if (!places || input.trim().length < 3) return []
  const { suggestions } = await places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
    input, sessionToken: token, includedRegionCodes: ['us']
  })
  return (suggestions || []).filter(s => s.placePrediction).slice(0, 5).map(s => ({
    id: s.placePrediction.placeId,
    main: s.placePrediction.mainText?.text || s.placePrediction.text?.text || '',
    secondary: s.placePrediction.secondaryText?.text || '',
    prediction: s.placePrediction
  }))
}

export async function newSessionToken() {
  const places = await loadPlaces()
  return places ? new places.AutocompleteSessionToken() : null
}

// The verified address for a picked suggestion (Essentials fields only)
export async function pickPlace(s) {
  const place = s.prediction.toPlace()
  await place.fetchFields({ fields: ['formattedAddress', 'location'] })
  return { name: s.main, address: (place.formattedAddress || '').replace(/, USA$/, ''), placeId: s.id,
    lat: place.location ? place.location.lat() : null, lng: place.location ? place.location.lng() : null }
}

// Map libraries (dynamic map + classic markers)
export async function loadMaps() {
  await loadPlaces()
  if (!window.google?.maps?.importLibrary) return null
  const [{ Map, InfoWindow }, { Marker }] = await Promise.all([
    window.google.maps.importLibrary('maps'), window.google.maps.importLibrary('marker')])
  return { Map, InfoWindow, Marker, LatLngBounds: window.google.maps.LatLngBounds }
}

// Venue position for one event: from its Google place, or by looking up the address
async function locate(ev) {
  const places = await loadPlaces()
  if (!places) return null
  if (ev.place_id) {
    const place = new places.Place({ id: ev.place_id })
    await place.fetchFields({ fields: ['location'] })
    if (place.location) return { lat: place.location.lat(), lng: place.location.lng() }
  }
  const q = [ev.location, ev.address].filter(Boolean).join(', ')
  if (!q) return null
  const { Geocoder } = await window.google.maps.importLibrary('geocoding')
  const { results } = await new Geocoder().geocode({ address: q, region: 'us' })
  const loc = results?.[0]?.geometry?.location
  return loc ? { lat: loc.lat(), lng: loc.lng() } : null
}

// Fill in missing or stale (25+ days) positions, a few at a time, and save them for everyone
const STALE = 25 * 86400e3
export async function ensureCoords(events, { save = null, max = 8 } = {}) {
  if (!placesEnabled) return {}
  const need = events.filter(e => e.lat == null || !e.coords_at || Date.now() - new Date(e.coords_at).getTime() > STALE).slice(0, max)
  const out = {}
  for (const ev of need) {
    try {
      const c = await locate(ev)
      if (c) { out[ev.id] = c; if (save) save(ev.id, c) }
    } catch { /* skip this one */ }
  }
  return out
}

