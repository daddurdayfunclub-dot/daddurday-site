import { useState, useEffect } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'

export default function Dashboard() {
  const { user, member, kids, loading } = useAuth()
  const [rsvps, setRsvps] = useState([])
  const [savedActivities, setSavedActivities] = useState([])
  const [activeTab, setActiveTab] = useState('overview')

  useEffect(() => { if (user) loadDashboardData() }, [user])

  async function loadDashboardData() {
    const { data: rsvpData } = await supabase.from('rsvps').select('*, events(*)').eq('member_id', user.id).order('created_at', { ascending: false })
    setRsvps(rsvpData || [])
    const { data: savedData } = await supabase.from('saved_activities').select('*, activities(*)').eq('member_id', user.id)
    setSavedActivities(savedData || [])
  }

  if (loading) return <div className="loading-center"><div className="spinner" style={{borderTopColor:'var(--navy)'}}/></div>
  if (!user) return <Navigate to="/" replace />

  const upcomingRsvps = rsvps.filter(r => r.events && new Date(r.events.event_date) > new Date())
  const pastRsvps = rsvps.filter(r => r.events && new Date(r.events.event_date) <= new Date())
  const TABS = ['overview', 'events', 'activities', 'profile']

  return (
    <div style={{background:'var(--gray)', minHeight:'100vh'}}>
      <div style={{background:'var(--navy)', padding:'clamp(28px,5vw,48px) 1.5rem'}}>
        <div style={{maxWidth:1080, margin:'0 auto', display:'flex', alignItems:'center', gap:16, flexWrap:'wrap'}}>
          <div style={{width:56, height:56, background:'var(--amber)', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:24}}>👨</div>
          <div>
            <div className="bebas" style={{fontSize:'clamp(22px,5vw,32px)', color:'#fff'}}>Hey {member?.first_name || 'Dad'}! 👋</div>
            <div style={{color:'rgba(255,255,255,0.5)', fontSize:14}}>{member?.city} · {kids.length} kid{kids.length !== 1 ? 's' : ''}</div>
          </div>
        </div>
        <div style={{maxWidth:1080, margin:'20px auto 0', display:'flex', gap:4, overflowX:'auto'}}>
          {TABS.map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)} style={{padding:'8px 18px', borderRadius:8, border:'none', cursor:'pointer', fontFamily:'inherit', fontSize:13, fontWeight:600, textTransform:'capitalize', whiteSpace:'nowrap', background: activeTab === tab ? 'var(--amber)' : 'rgba(255,255,255,0.08)', color: activeTab === tab ? 'var(--navy)' : 'rgba(255,255,255,0.6)'}}>
              {tab === 'overview' ? '🏠 Overview' : tab === 'events' ? '📅 My Events' : tab === 'activities' ? '★ Saved' : '👤 Profile'}
            </button>
          ))}
        </div>
      </div>
      <div style={{maxWidth:1080, margin:'0 auto', padding:'clamp(20px,4vw,36px) 1.5rem'}}>
        {activeTab === 'overview' && (
          <div>
            <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))', gap:12, marginBottom:24}}>
              {[{icon:'📅', val: upcomingRsvps.length, label:'Upcoming events', tab:'events'}, {icon:'🏕️', val: pastRsvps.length, label:'Events attended', tab:'events'}, {icon:'★', val: savedActivities.length, label:'Saved activities', tab:'activities'}, {icon:'👧', val: kids.length, label: `Kid${kids.length !== 1 ? 's' : ''} registered`, tab:'profile'}].map(stat => (
                <button key={stat.label} onClick={() => setActiveTab(stat.tab)}
                  style={{background:'#fff', borderRadius:12, padding:'16px', border:'1px solid var(--border)', textAlign:'center', cursor:'pointer', fontFamily:'inherit', transition:'all 0.15s'}}
                  onMouseEnter={e => { e.currentTarget.style.borderColor='var(--amber)'; e.currentTarget.style.transform='translateY(-2px)' }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor='var(--border)'; e.currentTarget.style.transform='none' }}>
                  <div style={{fontSize:24, marginBottom:6}}>{stat.icon}</div>
                  <div className="bebas" style={{fontSize:32, color:'var(--navy)', lineHeight:1}}>{stat.val}</div>
                  <div style={{fontSize:11, color:'var(--muted)', marginTop:4}}>{stat.label}</div>
                </button>
              ))}
            </div>
            <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))', gap:12}}>
              {[{icon:'📅', title:'Browse events', link:'/events', color:'var(--navy)'}, {icon:'🏕️', title:'Activity library', link:'/activities', color:'#2a5c3f'}, {icon:'📖', title:'Dad blog', link:'/blog', color:'#5340C0'}].map(item => (
                <Link key={item.link} to={item.link} style={{textDecoration:'none', background:item.color, borderRadius:12, padding:'18px', display:'block'}}>
                  <div style={{fontSize:28, marginBottom:8}}>{item.icon}</div>
                  <div style={{fontWeight:600, fontSize:14, color:'#fff'}}>{item.title}</div>
                </Link>
              ))}
            </div>
          </div>
        )}
        {activeTab === 'events' && (
          <div>
            {upcomingRsvps.length === 0 && pastRsvps.length === 0 ? (
              <div style={{background:'#fff', borderRadius:14, border:'1px solid var(--border)', padding:'48px 20px', textAlign:'center'}}>
                <div style={{fontSize:48, marginBottom:16}}>📅</div><div style={{fontSize:18, fontWeight:600, color:'var(--navy)', marginBottom:8}}>No events yet</div>
                <Link to="/events" className="btn btn-primary">Browse events</Link>
              </div>
            ) : upcomingRsvps.map(rsvp => {
              const date = new Date(rsvp.events.event_date)
              return (
                <div key={rsvp.id} style={{background:'#fff', border:'1px solid var(--border)', borderRadius:12, padding:'16px 20px', marginBottom:10, display:'flex', gap:14, alignItems:'center', flexWrap:'wrap'}}>
                  <div style={{minWidth:50, textAlign:'center', background:'var(--navy)', borderRadius:9, padding:'8px 6px'}}>
                    <div style={{fontSize:9, color:'var(--amber)', fontWeight:600}}>{date.toLocaleString('en-US',{month:'short'}).toUpperCase()}</div>
                    <div className="bebas" style={{fontSize:24, color:'#fff'}}>{date.getDate()}</div>
                  </div>
                  <div style={{flex:1}}><div style={{fontWeight:600, fontSize:14, color:'var(--navy)'}}>{rsvp.events.title}</div><div style={{fontSize:12, color:'var(--muted)'}}>{rsvp.events.location}</div></div>
                  <span className="badge badge-green">✓ Going</span>
                </div>
              )
            })}
          </div>
        )}
        {activeTab === 'activities' && (
          <div>
            {savedActivities.length === 0 ? (
              <div style={{background:'#fff', borderRadius:14, border:'1px solid var(--border)', padding:'48px 20px', textAlign:'center'}}>
                <div style={{fontSize:48, marginBottom:16}}>★</div><div style={{fontSize:18, fontWeight:600, color:'var(--navy)', marginBottom:8}}>No saved activities yet</div>
                <Link to="/activities" className="btn btn-primary">Browse activities</Link>
              </div>
            ) : (
              <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(240px,1fr))', gap:14}}>
                {savedActivities.map(saved => saved.activities && (
                  <div key={saved.id} style={{background:'#fff', border:'1px solid var(--border)', borderRadius:12, padding:18}}>
                    <div style={{fontWeight:600, fontSize:14, color:'var(--navy)', marginBottom:6}}>{saved.activities.title}</div>
                    <Link to="/activities" className="btn btn-secondary btn-sm btn-full">View guide →</Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        {activeTab === 'profile' && (
          <div style={{maxWidth:600}}>
            <div style={{background:'#fff', borderRadius:14, border:'1px solid var(--border)', padding:24, marginBottom:14}}>
              <div style={{fontWeight:600, fontSize:16, color:'var(--navy)', marginBottom:16}}>Your profile</div>
              {[{label:'Name', val: member?.first_name}, {label:'Email', val: user?.email}, {label:'City', val: member?.city}].map(item => (
                <div key={item.label} style={{display:'grid', gridTemplateColumns:'120px 1fr', gap:8, padding:'10px 0', borderBottom:'1px solid var(--border)'}}>
                  <div style={{fontSize:12, fontWeight:600, color:'var(--muted)'}}>{item.label}</div><div style={{fontSize:14, color:'var(--navy)'}}>{item.val}</div>
                </div>
              ))}
            </div>
            <div style={{background:'#fff', borderRadius:14, border:'1px solid var(--border)', padding:24}}>
              <div style={{fontWeight:600, fontSize:16, color:'var(--navy)', marginBottom:16}}>Your kids</div>
              {kids.map(kid => (
                <div key={kid.id} style={{display:'flex', alignItems:'center', gap:12, padding:'10px 14px', background:'var(--gray)', borderRadius:9, marginBottom:8}}>
                  <div style={{width:36, height:36, background:'var(--amber)', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:18}}>👧</div>
                  <div><div style={{fontWeight:600, fontSize:14, color:'var(--navy)'}}>{kid.name || 'Kid'}</div><div style={{fontSize:12, color:'var(--muted)'}}>Age {kid.age}</div></div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
