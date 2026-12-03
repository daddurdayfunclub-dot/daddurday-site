// Unread direct-message count for the nav badge. Polls gently while the tab is open.
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { supabase } from './supabase'

export function useUnreadCount(user) {
  const [count, setCount] = useState(0)
  const location = useLocation()
  useEffect(() => {
    if (!user) { setCount(0); return }
    let alive = true
    const load = () => { if (document.visibilityState === 'visible') supabase.rpc('my_unread_count').then(({ data }) => { if (alive) setCount(Number(data) || 0) }) }
    load()
    const t = setInterval(load, 60000)
    window.addEventListener('dd:messages-read', load)
    return () => { alive = false; clearInterval(t); window.removeEventListener('dd:messages-read', load) }
  }, [user, location.pathname])
  return count
}

export const fmtWhen = iso => {
  const d = new Date(iso), now = new Date()
  const sameDay = d.toDateString() === now.toDateString()
  return sameDay ? d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}
