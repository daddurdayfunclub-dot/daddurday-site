import { useEffect, useState } from 'react'
import { useAuth } from '../lib/AuthContext'
import { supabase } from '../lib/supabase'
import { loadEvents } from '../lib/events'
import { loadTribes } from '../lib/tribes'
import ScrollStory from '../components/ScrollStory'

export default function Home({ onSignupClick }) {
  const { user, member } = useAuth()
  const [events, setEvents] = useState(null)
  const [tribes, setTribes] = useState([])
  const [mine, setMine] = useState([])

  useEffect(() => { loadTribes().then(setTribes) }, [])
  // Logged-in dads see their own tribe's Saturdays first
  useEffect(() => { loadEvents({ tribeId: member?.tribe_id || null }).then(list => setEvents(list.slice(0, 5))) }, [member?.tribe_id])
  useEffect(() => {
    if (!user) { setMine([]); return }
    supabase.from('rsvps').select('event_id').eq('member_id', user.id).then(({ data }) => setMine((data || []).map(r => r.event_id)))
  }, [user])

  return (
    <ScrollStory tribes={tribes} events={events} mine={mine} myTribeId={member?.tribe_id} myTribeName={member?.tribe?.name}
      user={user} onSignupClick={onSignupClick} />
  )
}
