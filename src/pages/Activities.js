import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { ACTIVITIES } from '../data/seedData'
import { sanitizeHtml } from '../lib/richText'

const CATEGORIES = ['All', 'Camping', 'Building', 'Scavenger Hunt', 'Cooking', 'Art']
const CAT_META = {
  'Camping': { icon: '🏕️', color: '#FFF3DC', desc: 'Campsites, gear lists, recipes, and everything you need for an epic overnight with your kids.' },
  'Building': { icon: '🔨', color: '#E8F8F0', desc: 'Step-by-step build projects you can do in an afternoon with basic tools.' },
  'Scavenger Hunt': { icon: '🗺️', color: '#E6F1FB', desc: 'Ready-to-run scavenger hunts around Dana Point, Orange County, and beyond.' },
  'Cooking': { icon: '🍕', color: '#FFF3DC', desc: 'Recipes and cooking challenges that get kids involved in the kitchen.' },
  'Art': { icon: '🎨', color: '#F0EFFE', desc: 'Creative projects that end up looking way better than expected.' },
}

function ActivityDetail({ activity, onClose, onSave, isSaved }) {
  const [openSection, setOpenSection] = useState(null)
  const sections = activity.content?.sections || []
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{maxWidth: activity.content?.body_html ? 760 : 620}}>
        <button className="modal-close" onClick={onClose} aria-label="Close">✕</button>
        {activity.cover_url && <img src={activity.cover_url} alt="" style={{width:'calc(100% + 64px)', margin:'-32px -32px 20px', aspectRatio:'16 / 9', objectFit:'cover', display:'block', borderRadius:'18px 18px 0 0'}} />}
        <div style={{background: activity.cover_url ? 'transparent' : (CAT_META[activity.category]?.color || '#FFF3DC'), borderRadius:12, padding: activity.cover_url ? '0 0 8px' : 20, marginBottom:24, textAlign:'center'}}>
          {!activity.cover_url && <div style={{fontSize:48, marginBottom:8}}>{CAT_META[activity.category]?.icon || '🏕️'}</div>}
          <div style={{fontSize:11, fontWeight:600, color:'var(--amber-dark)', letterSpacing:1, marginBottom:6}}>{activity.category?.toUpperCase()}</div>
          <div className="modal-title" style={{marginBottom:6}}>{activity.title}</div>
          <div style={{display:'flex', justifyContent:'center', gap:8, flexWrap:'wrap'}}>
            <span className="badge badge-amber">⏱ {activity.duration}</span>
            <span className="badge badge-green">💰 {activity.cost_estimate}</span>
            <span className="badge badge-blue">Ages {activity.age_min}–{activity.age_max}</span>
            <span className="badge badge-navy">{activity.difficulty}</span>
          </div>
        </div>
        <p style={{fontSize:14, color:'var(--muted)', lineHeight:1.6, marginBottom:20}}>{activity.description}</p>
        {activity.content?.body_html && <div className="rich-content" style={{fontSize:16, marginBottom:20}} dangerouslySetInnerHTML={{__html: sanitizeHtml(activity.content.body_html)}} />}
        {!activity.content?.body_html && activity.content?.overview && <div style={{background:'var(--gray)', borderRadius:10, padding:'14px 16px', marginBottom:16, fontSize:14, color:'#444', lineHeight:1.6}}>{activity.content.overview}</div>}
        {!activity.content?.body_html && sections.map((section, i) => (
          <div key={i} style={{border:'1px solid var(--border)', borderRadius:10, marginBottom:10, overflow:'hidden'}}>
            <button onClick={() => setOpenSection(openSection === i ? null : i)} style={{width:'100%', padding:'14px 16px', background: openSection === i ? 'var(--navy)' : 'var(--gray)', border:'none', cursor:'pointer', display:'flex', justifyContent:'space-between', alignItems:'center', fontFamily:'inherit'}}>
              <span style={{fontWeight:600, fontSize:14, color: openSection === i ? '#fff' : 'var(--navy)'}}>{section.title}</span>
              <span style={{color: openSection === i ? 'var(--amber)' : 'var(--muted)', fontSize:18}}>{openSection === i ? '−' : '+'}</span>
            </button>
            {openSection === i && <div style={{padding:'14px 16px'}}><ul style={{paddingLeft:18}}>{section.items.map((item, j) => <li key={j} style={{fontSize:13, color:'#444', lineHeight:1.6, marginBottom:6}}>{item}</li>)}</ul></div>}
          </div>
        ))}
        <div style={{display:'flex', gap:10, marginTop:8}}>
          <button onClick={onSave} className={`btn btn-sm ${isSaved ? 'btn-secondary' : 'btn-dark'}`} style={{flex:1}}>{isSaved ? '★ Saved' : '☆ Save this activity'}</button>
          <button onClick={onClose} className="btn btn-secondary btn-sm" style={{flex:1}}>Close</button>
        </div>
      </div>
    </div>
  )
}

export default function Activities({ onSignupClick }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [activities, setActivities] = useState([])
  const [saved, setSaved] = useState([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)
  const { user } = useAuth()
  const activeCategory = searchParams.get('category') || 'All'
  const setCategory = (cat) => setSearchParams(cat === 'All' ? {} : { category: cat })

  useEffect(() => {
    async function load() {
      const { data } = await supabase.from('activities').select('*').eq('published', true).order('category')
      const list = data?.length ? data : ACTIVITIES
      setActivities(list)
      const wanted = searchParams.get('activity')
      if (wanted) setSelected(list.find(a => a.id === wanted) || null)
      setLoading(false)
    }
    load()
  }, [])

  useEffect(() => {
    async function loadSaved() {
      if (!user) return
      const { data } = await supabase.from('saved_activities').select('activity_id').eq('member_id', user.id)
      setSaved(data?.map(s => s.activity_id) || [])
    }
    loadSaved()
  }, [user])

  async function toggleSave(activityId) {
    if (!user) { onSignupClick(); return }
    if (!activityId) return // sample content without a database id can't be saved
    if (saved.includes(activityId)) {
      const { error } = await supabase.from('saved_activities').delete().eq('member_id', user.id).eq('activity_id', activityId)
      if (!error) setSaved(s => s.filter(id => id !== activityId))
    } else {
      const { error } = await supabase.from('saved_activities').insert({ member_id: user.id, activity_id: activityId })
      if (!error) setSaved(s => [...s, activityId])
    }
  }

  const filtered = activeCategory === 'All' ? activities : activities.filter(a => a.category === activeCategory)

  return (
    <div>
      <section style={{background:'var(--navy)', padding:'clamp(48px,8vw,80px) 1.5rem clamp(56px,9vw,90px)'}}>
        <div style={{maxWidth:1080, margin:'0 auto'}}>
          <div className="section-tag section-tag-dark">Resource Library</div>
          <h1 className="bebas section-title section-title-white">Pick Your Adventure</h1>
          <p className="section-sub section-sub-white">Curated activity guides with gear lists, shopping lists, recipes, and step-by-step instructions.</p>
        </div>
      </section>
      <section style={{padding:'clamp(24px,5vw,48px) 1.5rem', background:'var(--gray)'}}>
        <div style={{maxWidth:1080, margin:'0 auto'}}>
          <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(160px,1fr))', gap:12}}>
            {CATEGORIES.map(cat => {
              const meta = CAT_META[cat] || {}
              const isActive = activeCategory === cat
              return (
                <button key={cat} onClick={() => setCategory(cat)} style={{border:`1.5px solid ${isActive ? 'var(--amber)' : 'var(--border)'}`, borderRadius:12, padding:'16px 14px', cursor:'pointer', background: isActive ? 'var(--amber-light)' : '#fff', textAlign:'left', fontFamily:'inherit'}}>
                  <div style={{fontSize:24, marginBottom:6}}>{meta.icon || '🏕️'}</div>
                  <div style={{fontSize:13, fontWeight:600, color: isActive ? 'var(--amber-dark)' : 'var(--navy)'}}>{cat}</div>
                </button>
              )
            })}
          </div>
        </div>
      </section>
      {activeCategory !== 'All' && CAT_META[activeCategory] && (
        <div style={{background: CAT_META[activeCategory].color, padding:'20px 1.5rem', borderBottom:'1px solid var(--border)'}}>
          <div style={{maxWidth:1080, margin:'0 auto', display:'flex', alignItems:'center', gap:12}}>
            <div style={{fontSize:32}}>{CAT_META[activeCategory].icon}</div>
            <p style={{fontSize:14, color:'var(--navy)', lineHeight:1.5}}>{CAT_META[activeCategory].desc}</p>
          </div>
        </div>
      )}
      <section className="section">
        <div className="section-inner">
          {loading ? <div className="loading-center"><div className="spinner" style={{borderTopColor:'var(--navy)'}}/></div> : filtered.length === 0 ? (
            <div style={{textAlign:'center', padding:'60px 20px'}}><div style={{fontSize:48, marginBottom:16}}>🔍</div><div style={{fontSize:18, fontWeight:600}}>No activities yet</div></div>
          ) : (
            <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))', gap:16}}>
              {filtered.map((activity, i) => {
                const isSaved = saved.includes(activity.id)
                return (
                  <div key={activity.id || i} style={{border:'1px solid var(--border)', borderRadius:14, overflow:'hidden', background:'#fff', display:'flex', flexDirection:'column'}}>
                    {activity.cover_url
                      ? <img src={activity.cover_url} alt="" loading="lazy" style={{height:140, width:'100%', objectFit:'cover', display:'block'}} />
                      : <div style={{height:100, background: CAT_META[activity.category]?.color || '#FFF3DC', display:'flex', alignItems:'center', justifyContent:'center', fontSize:40}}>{CAT_META[activity.category]?.icon || '🏕️'}</div>}
                    <div style={{padding:'16px', flex:1, display:'flex', flexDirection:'column'}}>
                      <div style={{fontSize:10, fontWeight:600, color:'var(--amber)', letterSpacing:1, marginBottom:6}}>{activity.category?.toUpperCase()}</div>
                      <div style={{fontSize:15, fontWeight:600, color:'var(--navy)', marginBottom:6, lineHeight:1.3}}>{activity.title}</div>
                      <div style={{fontSize:12, color:'var(--muted)', lineHeight:1.5, marginBottom:12}}>{activity.description}</div>
                      <div style={{display:'flex', gap:6, flexWrap:'wrap', marginBottom:14}}>
                        <span className="badge badge-amber" style={{fontSize:10}}>⏱ {activity.duration}</span>
                        <span className="badge badge-green" style={{fontSize:10}}>💰 {activity.cost_estimate}</span>
                      </div>
                      <div style={{display:'flex', gap:8, marginTop:'auto'}}>
                        <button className="btn btn-primary btn-sm" style={{flex:2}} onClick={() => setSelected(activity)}>View Guide →</button>
                        <button onClick={() => toggleSave(activity.id)} className="btn btn-sm" style={{flex:1, background: isSaved ? 'var(--amber-light)' : 'var(--gray)', color: isSaved ? 'var(--amber-dark)' : 'var(--muted)', border:'1.5px solid', borderColor: isSaved ? 'var(--amber)' : 'var(--border)'}}>{isSaved ? '★' : '☆'}</button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </section>
      <section className="section section-alt">
        <div className="section-inner" style={{textAlign:'center', maxWidth:600, margin:'0 auto'}}>
          <div style={{fontSize:40, marginBottom:16}}>💡</div>
          <div className="section-title">Have a great activity idea?</div>
          <p style={{color:'var(--muted)', fontSize:15, lineHeight:1.65, marginBottom:24}}>Share it with the community.</p>
          <a href="mailto:hello@daddurday.com?subject=Activity Suggestion" className="btn btn-primary btn-lg">Suggest an activity →</a>
        </div>
      </section>
      {selected && <ActivityDetail activity={selected} onClose={() => setSelected(null)} onSave={() => toggleSave(selected.id)} isSaved={saved.includes(selected.id)} />}
    </div>
  )
}
