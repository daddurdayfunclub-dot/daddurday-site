// A text box that suggests real places and addresses from Google as you type.
// Falls back to a plain text box when the Google key isn't set up.
import { useEffect, useRef, useState } from 'react'
import { MapPin } from 'lucide-react'
import { placesEnabled, suggest, newSessionToken, pickPlace } from '../lib/places'

export default function PlaceInput({ id, value, onChange, onPick, placeholder, maxLength = 200 }) {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState([])
  const [active, setActive] = useState(-1)
  const token = useRef(null)
  const typed = useRef(false)
  const timer = useRef(null)

  useEffect(() => {
    if (!placesEnabled || !typed.current) return
    clearTimeout(timer.current)
    if ((value || '').trim().length < 3) { setItems([]); return }
    timer.current = setTimeout(async () => {
      try {
        if (!token.current) token.current = await newSessionToken()
        const list = await suggest(value, token.current)
        setItems(list); setActive(-1); setOpen(true)
      } catch { setItems([]) }
    }, 250)
    return () => clearTimeout(timer.current)
  }, [value])

  async function choose(s) {
    setOpen(false); setItems([]); typed.current = false
    try {
      const picked = await pickPlace(s)
      onPick(picked)
    } catch { onPick({ name: s.main, address: s.secondary ? `${s.main}, ${s.secondary}` : s.main, placeId: null }) }
    token.current = null // next lookup starts a new session
  }

  if (!placesEnabled) {
    return <input id={id} className="form-input" maxLength={maxLength} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} />
  }
  const listId = `${id}-list`
  return (
    <div className="place-input">
      <input id={id} className="form-input" maxLength={maxLength} value={value} placeholder={placeholder} autoComplete="off"
        role="combobox" aria-expanded={open && items.length > 0} aria-controls={listId} aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        onChange={e => { typed.current = true; onChange(e.target.value) }}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onFocus={() => items.length && setOpen(true)}
        onKeyDown={e => {
          if (!open || !items.length) return
          if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => Math.min(items.length - 1, a + 1)) }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(0, a - 1)) }
          else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); choose(items[active]) }
          else if (e.key === 'Escape') setOpen(false)
        }} />
      {open && items.length > 0 && (
        <ul className="place-list" id={listId} role="listbox">
          {items.map((s, i) => (
            <li key={s.id} id={`${listId}-${i}`} role="option" aria-selected={i === active}
              className={i === active ? 'active' : ''} onMouseDown={e => { e.preventDefault(); choose(s) }}>
              <MapPin size={16} strokeWidth={2} aria-hidden="true" />
              <span><strong>{s.main}</strong>{s.secondary && <span>{s.secondary}</span>}</span>
            </li>
          ))}
          <li className="place-powered" aria-hidden="true">Powered by Google</li>
        </ul>
      )}
    </div>
  )
}
