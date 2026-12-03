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
  await place.fetchFields({ fields: ['formattedAddress'] })
  return { name: s.main, address: (place.formattedAddress || '').replace(/, USA$/, ''), placeId: s.id }
}
