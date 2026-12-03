import { useState, useEffect, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { MapPin, Plus } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { CATEGORY_LIST } from '../lib/categories'
import { loadEvents, fmt, isPaidEvent } from '../lib/events'
import { loadTribes } from '../lib/tribes'
import CategoryIcon from '../components/CategoryIcon'
import EventRow from '../components/EventRow'

export default function Events() {
  const { user, member } = useAuth()
  const [tribes, setTribes] = useState([])
  const [events, setEvents] = useState(null)
  const [mine, setMine] = useState([])
  const [past, setPast] = useState(null)
  const [photoCounts, setPhotoCounts] = useState({})
  const [params, setParams] = useSearchParams()
  const category = params.get('category') || 'All'
  const tribeSlug = params.get('tribe') || member?.tribe?.slug || 'all'
  const setCategory = c => { const p = Object.fromEntries(params); if (c === 'All') delete p.category; else p.category = c; setParams(p) }
  const setTribe = t => { const p = Object.fromEntries(params); p.tribe = t; setParams(p) }
  const when = params.get('when') === 'past' ? 'past' : 'upcoming'
  const cost = ['free', 'paid'].includes(params.get('cost')) ? params.get('cost') : 'any'
  const setCost = c => { const p = Object.fromEntries(params); if (c === 'any') delete p.cost; else p.cost = c; setParams(p) }
  const setWhen = w => { const p = Object.fromEntries(params); if (w === 'past') p.when = 'past'; else delete p.when; setParams(p) }

  useEffect(() => { loadEvents().then(setEvents); loadTribes().then(all => setTribes(all.filter(t => t.status === 'live'))) }, [])
  useEffect(() => {
    if (!user) { setMine([]); return }
    supabase.from('rsvps').select('event_id').eq('member_id', user.id).then(({ data }) => setMine((data || []).map(r => r.event_id)))
  }, [user])

  // Past events, newest first, with photo counts for members
  useEffect(() => {
    if (when !== 'past' || past !== null) return
    loadEvents({ upcoming: false }).then(async all => {
      const list = all.filter(e => new Date(e.end_date || e.event_date) < new Date()).reverse()
      setPast(list)
      if (user && list.length) {
        const { data } = await supabase.rpc('event_photo_counts', { p_events: list.map(e => e.id) })
        setPhotoCounts(Object.fromEntries((data || []).map(r => [r.event_id, r.photos])))
      }
    })
  }, [when, past, user])

  const source = when === 'past' ? past : events
  const filtered = useMemo(() => (source || []).filter(e => (category === 'All' || e.category === category) && (tribeSlug === 'all' || e.tribe?.slug === tribeSlug)
    && (cost === 'any' || (cost === 'paid') === isPaidEvent(e))), [source, category, tribeSlug, cost])
  // Group by local date
  const groups = useMemo(() => {
    const g = []
    for (const ev of filtered) {
      const key = fmt.dateKey(ev.event_date)
      if (!g.length || g[g.length - 1].key !== key) g.push({ key, date: ev.event_date, items: [] })
      g[g.length - 1].items.push(ev)
    }
    return g
  }, [filtered])

  const chip = active => ({
    minHeight: 44, padding: '0 14px', display: 'inline-flex', alignItems: 'center', gap: 8, borderRadius: 'var(--radius)', cursor: 'pointer',
    fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600,
    border: `1px solid ${active ? 'var(--brand-navy)' : 'var(--border-subtle)'}`,
    background: active ? 'var(--brand-navy)' : 'transparent', color: active ? 'var(--brand-sand)' : 'var(--brand-navy)'
  })

  return (
    <div>
      <section className="section" style={{ paddingBottom: 24 }}>
        <div className="section-inner">
          <div className="eyebrow slash-eyebrow">{tribeSlug === 'all' ? 'All tribes' : `${tribes.find(t => t.slug === tribeSlug)?.name || ''} tribe`}</div>
          <h1 className="display" style={{ fontSize: 'var(--fs-h1)', lineHeight: 'var(--lh-h1)', margin: '12px 0 12px' }}>Events.</h1>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, flexWrap: 'wrap' }}>
            <p style={{ fontSize: 19, color: 'var(--brand-slate)', maxWidth: 560 }}>Real meetups for dads and kids. Pick a Saturday, bring the crew, or host your own.</p>
            <Link to={`/events/new${category !== 'All' ? `?category=${category}` : ''}`} className="btn btn-primary"><Plus size={18} strokeWidth={2} /> Host an event</Link>
          </div>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="section-inner">
          <div className="when-toggle" role="group" aria-label="Which events" style={{ marginBottom: 16 }}>
            <button aria-pressed={when === 'upcoming'} onClick={() => setWhen('upcoming')}>Coming up</button>
            <button aria-pressed={when === 'past'} onClick={() => setWhen('past')}>Past events</button>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 24 }} role="group" aria-label="Filter by activity">
            <label style={{ ...chip(false), paddingRight: 4 }}>
              <MapPin size={18} strokeWidth={1.75} aria-hidden="true" />
              <span className="sr-only">Tribe</span>
              <select value={tribeSlug} onChange={e => setTribe(e.target.value)} style={{ border: 'none', background: 'transparent', font: 'inherit', fontWeight: 600, color: 'inherit', cursor: 'pointer', minHeight: 40 }}>
                <option value="all">All tribes</option>
                {tribes.map(t => <option key={t.slug} value={t.slug}>{t.name}</option>)}
              </select>
            </label>
            <label style={{ ...chip(cost !== 'any'), paddingRight: 4 }}>
              <span className="sr-only">Cost</span>
              <select value={cost} onChange={e => setCost(e.target.value)} style={{ border: 'none', background: 'transparent', font: 'inherit', fontWeight: 600, color: 'inherit', cursor: 'pointer', minHeight: 40 }}>
                <option value="any">Free or paid</option>
                <option value="free">Free only</option>
                <option value="paid">Paid only</option>
              </select>
            </label>
            {['All', ...CATEGORY_LIST].map(c => (
              <button key={c} onClick={() => setCategory(c)} style={chip(category === c)} aria-pressed={category === c}>
                {c !== 'All' && <CategoryIcon category={c} size={18} />}{c}
              </button>
            ))}
            {category !== 'All' && <button className="link-btn" style={{ minHeight: 44, padding: '0 8px' }} onClick={() => setCategory('All')}>Clear</button>}
          </div>

          {source === null ? <div className="loading-center"><div className="spinner" /></div>
            : filtered.length === 0 && when === 'past' ? (
              <div style={{ padding: '40px 0', borderTop: '1px solid var(--border-subtle)' }}>
                <p style={{ fontSize: 17, fontWeight: 600, marginBottom: 6 }}>No past events {category === 'All' ? 'here' : `in ${category}`} yet.</p>
                <p style={{ color: 'var(--brand-slate)' }}>Once Saturdays happen, they show up here with their photo albums.</p>
              </div>
            ) : filtered.length === 0 ? (
              <div style={{ padding: '40px 0', borderTop: '1px solid var(--border-subtle)' }}>
                <p style={{ fontSize: 17, fontWeight: 600, marginBottom: 6 }}>{category === 'All' ? 'Nothing scheduled near you yet.' : `No ${category} events scheduled yet.`}</p>
                <p style={{ color: 'var(--brand-slate)', marginBottom: 16 }}>{category === 'All' ? 'Be the first. Any member can host a meetup.' : `Be the first. Any member can host a ${category.toLowerCase()} meetup.`}</p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <Link to={`/events/new${category !== 'All' ? `?category=${category}` : ''}`} className="btn btn-primary btn-sm"><Plus size={18} strokeWidth={2} /> Host one</Link>
                  <Link to={`/activities${category !== 'All' ? `?category=${category}` : ''}`} className="btn btn-secondary btn-sm">Get ideas from the activity library</Link>
                </div>
              </div>
            ) : groups.map(g => (
              <div key={g.key} style={{ marginBottom: 32 }}>
                <h2 className="eyebrow" style={{ color: 'var(--brand-navy)', marginBottom: 8 }}>{fmt.full(g.date)}</h2>
                <div className="event-list">{g.items.map(ev => <EventRow key={ev.id} ev={ev} going={mine.includes(ev.id)}
                  badges={when === 'past' ? [...(mine.includes(ev.id) ? [{ label: "You RSVP'd", tone: 'green' }] : []), ...(photoCounts[ev.id] ? [{ label: `${photoCounts[ev.id]} photo${photoCounts[ev.id] === 1 ? '' : 's'}` }] : [])] : []} />)}</div>
              </div>
            ))}
        </div>
      </section>
    </div>
  )
}
