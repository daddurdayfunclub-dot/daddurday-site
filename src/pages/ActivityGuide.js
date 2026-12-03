import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Bookmark, CalendarPlus, Users, Clock, DollarSign, Gauge } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { sanitizeHtml, sectionsToHtml } from '../lib/richText'
import { loadSaved, toggleSaved } from '../lib/activities'
import ActivityCard, { ActivityCover } from '../components/ActivityCard'
import CategoryIcon from '../components/CategoryIcon'

function Fact({ icon: Icon, label, value }) {
  if (!value) return null
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
      <Icon size={20} strokeWidth={1.75} style={{ color: 'var(--brand-slate)', marginTop: 2 }} aria-hidden="true" />
      <div><div style={{ fontSize: 13, color: 'var(--brand-slate)' }}>{label}</div><div style={{ fontWeight: 700 }}>{value}</div></div>
    </div>
  )
}

export default function ActivityGuide({ onSignupClick }) {
  const { id } = useParams()
  const { user } = useAuth()
  const [a, setA] = useState(undefined)
  const [related, setRelated] = useState([])
  const [saved, setSaved] = useState([])

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from('activities').select('*').eq('id', id).maybeSingle()
      setA(data || null)
      if (data) {
        document.title = `${data.title} | Daddurday Fun Club`
        const { data: rel } = await supabase.from('activities').select('*').eq('published', true).eq('category', data.category).neq('id', id).limit(3)
        setRelated(rel || [])
      }
    })()
  }, [id])
  useEffect(() => { loadSaved(user?.id).then(setSaved) }, [user])

  async function onToggleSave(item) {
    if (!user) { onSignupClick(); return }
    const now = await toggleSaved(user.id, item.id, saved.includes(item.id))
    setSaved(s => now ? [...new Set([...s, item.id])] : s.filter(x => x !== item.id))
  }

  if (a === undefined) return <div className="loading-center"><div className="spinner" /></div>
  if (a === null) return (
    <div className="section"><div className="section-inner">
      <h1 className="section-title">Guide not found.</h1>
      <Link to="/activities" className="btn btn-primary">Back to the library</Link>
    </div></div>
  )

  const html = sanitizeHtml(a.content?.body_html || sectionsToHtml(a.content || {}))
  const isSaved = saved.includes(a.id)
  const ages = a.age_min != null && a.age_max != null ? `${a.age_min}–${a.age_max}` : null

  return (
    <div>
      <div style={{ maxWidth: 'var(--content-max)', margin: '0 auto', padding: '24px var(--page-gutter) 0' }}>
        <Link to={`/activities?category=${a.category}`} className="link-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minHeight: 44, color: 'var(--brand-navy)' }}>
          <ArrowLeft size={18} strokeWidth={2} /> {a.category} guides
        </Link>
      </div>
      <article style={{ maxWidth: 880, margin: '0 auto', padding: '12px var(--page-gutter) 64px' }}>
        {!a.published && <div role="status" className="badge badge-amber" style={{ marginBottom: 12 }}>Draft · not public yet</div>}
        <div style={{ borderRadius: 'var(--radius)', overflow: 'hidden' }}><ActivityCover activity={a} ratio="16 / 8" iconSize={120} /></div>
        <div className="eyebrow" style={{ marginTop: 28, display: 'flex', alignItems: 'center', gap: 6 }}><CategoryIcon category={a.category} size={16} /> {a.category} guide</div>
        <h1 className="display" style={{ fontSize: 'clamp(45px,5vw,64px)', lineHeight: 1, margin: '8px 0 14px' }}>{a.title}</h1>
        {a.description && <p style={{ fontSize: 19, lineHeight: 1.5, maxWidth: '65ch' }}>{a.description}</p>}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 20, padding: '24px 0', margin: '24px 0', borderTop: '1px solid var(--border-subtle)', borderBottom: '1px solid var(--border-subtle)' }}>
          <Fact icon={Users} label="Ages" value={ages} />
          <Fact icon={Clock} label="Time" value={a.duration} />
          <Fact icon={DollarSign} label="Cost" value={a.cost_estimate} />
          <Fact icon={Gauge} label="Difficulty" value={a.difficulty} />
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 32 }}>
          <button className={`btn ${isSaved ? 'btn-dark' : 'btn-secondary'}`} onClick={() => onToggleSave(a)} aria-pressed={isSaved}>
            <Bookmark size={18} strokeWidth={2} fill={isSaved ? 'currentColor' : 'none'} /> {isSaved ? 'Saved' : 'Save guide'}
          </button>
          <Link to={`/events/new?category=${a.category}`} className="btn btn-primary"><CalendarPlus size={18} strokeWidth={2} /> Host this as an event</Link>
        </div>

        <div className="rich-content" style={{ maxWidth: '70ch' }} dangerouslySetInnerHTML={{ __html: html }} />
      </article>

      {related.length > 0 && (
        <section className="section section-alt">
          <div className="section-inner">
            <div className="eyebrow">More {a.category.toLowerCase()} plans</div>
            <h2 className="section-title" style={{ marginTop: 8, marginBottom: 24 }}>Keep going.</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 20 }}>
              {related.map(r => <ActivityCard key={r.id} activity={r} saved={saved.includes(r.id)} onToggleSave={onToggleSave} />)}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
