import { useState, useEffect, useMemo } from 'react'
import { Link, useSearchParams, Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { isStaff } from '../lib/roles'
import { CATEGORY_LIST, CATEGORY_INFO } from '../lib/categories'
import { loadSaved, toggleSaved } from '../lib/activities'
import CategoryIcon from '../components/CategoryIcon'
import ActivityCard from '../components/ActivityCard'

export default function Activities({ onSignupClick }) {
  const { user, member } = useAuth()
  const [params, setParams] = useSearchParams()
  const [items, setItems] = useState(null)
  const [saved, setSaved] = useState([])
  const category = params.get('category') || 'All'
  const setCategory = c => setParams(c === 'All' ? {} : { category: c })

  useEffect(() => {
    supabase.from('activities').select('*').eq('published', true).order('title').then(({ data }) => setItems(data || []))
  }, [])
  useEffect(() => { loadSaved(user?.id).then(setSaved) }, [user])

  const filtered = useMemo(() => (items || []).filter(a => category === 'All' || a.category === category), [items, category])

  // Old links like /activities?activity=<id> go to the guide page
  const legacy = params.get('activity')
  if (legacy) return <Navigate to={`/activities/${legacy}`} replace />

  async function onToggleSave(a) {
    if (!user) { onSignupClick(); return }
    const now = await toggleSaved(user.id, a.id, saved.includes(a.id))
    setSaved(s => now ? [...new Set([...s, a.id])] : s.filter(id => id !== a.id))
  }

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
          <div className="eyebrow slash-eyebrow">Activity library</div>
          <h1 className="display" style={{ fontSize: 'var(--fs-h1)', lineHeight: 'var(--lh-h1)', margin: '12px 0' }}>Saturday plans.</h1>
          <p style={{ fontSize: 19, color: 'var(--brand-slate)', maxWidth: 620 }}>
            {category !== 'All' ? CATEGORY_INFO[category] : "Step-by-step guides for things to do with your kids: what to bring, how it works, and what it should look like when you're done."}
          </p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="section-inner">
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 28 }} role="group" aria-label="Filter by activity">
            {['All', ...CATEGORY_LIST].map(c => (
              <button key={c} onClick={() => setCategory(c)} style={chip(category === c)} aria-pressed={category === c}>
                {c !== 'All' && <CategoryIcon category={c} size={18} />}{c}
              </button>
            ))}
          </div>
          {items === null ? <div className="loading-center"><div className="spinner" /></div>
            : filtered.length === 0 ? (
              <div style={{ padding: '40px 0', borderTop: '1px solid var(--border-subtle)' }}>
                <p style={{ fontSize: 17, fontWeight: 600, marginBottom: 6 }}>No {category === 'All' ? '' : category.toLowerCase() + ' '}guides yet.</p>
                <p style={{ color: 'var(--brand-slate)', marginBottom: 16 }}>Have a go-to {category === 'All' ? 'Saturday' : category.toLowerCase()} plan? Share it, or turn it into a meetup.</p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {isStaff(member)
                    ? <Link to="/admin" className="btn btn-primary btn-sm">Write a guide</Link>
                    : <a className="btn btn-primary btn-sm" href={`mailto:daddurdayfunclub@gmail.com?subject=${encodeURIComponent(`Activity idea${category !== 'All' ? ': ' + category : ''}`)}`}>Suggest a guide</a>}
                  <Link to={`/events/new${category !== 'All' ? `?category=${category}` : ''}`} className="btn btn-secondary btn-sm">Host it as an event</Link>
                </div>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 20 }}>
                {filtered.map(a => <ActivityCard key={a.id} activity={a} saved={saved.includes(a.id)} onToggleSave={onToggleSave} />)}
              </div>
            )}
        </div>
      </section>
      <section className="section section-alt">
        <div className="section-inner" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
          <div>
            <div className="eyebrow">Got a great Saturday idea?</div>
            <h2 className="section-title" style={{ marginTop: 8, marginBottom: 4 }}>Share it with the club.</h2>
            <p style={{ color: 'var(--brand-slate)' }}>Send us your plan, or host it as a meetup.</p>
          </div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <a className="btn btn-secondary" href="mailto:daddurdayfunclub@gmail.com?subject=Activity%20idea">Suggest a guide</a>
            <Link to="/events/new" className="btn btn-primary">Host an event</Link>
          </div>
        </div>
      </section>
    </div>
  )
}
