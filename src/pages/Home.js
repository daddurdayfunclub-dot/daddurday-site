import { Link } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext'

const CATEGORIES = [
  { icon: '🏕️', name: 'Camping trips', tag: 'Outdoors', desc: 'Group overnight adventures in the wild with fellow dads and kids.', slug: 'Camping' },
  { icon: '🔨', name: 'Build together', tag: 'Build', desc: 'Birdhouses, go-karts, rockets — build something real with your hands.', slug: 'Building' },
  { icon: '🗺️', name: 'Scavenger hunts', tag: 'Explore', desc: 'Epic city-wide and park adventures with clues, challenges, and prizes.', slug: 'Scavenger Hunt' },
  { icon: '🍕', name: 'Cooking battles', tag: 'Cook', desc: 'Dad-and-kid cook-off competitions. Warning: very messy, very fun.', slug: 'Cooking' },
  { icon: '🎨', name: 'Art projects', tag: 'Create', desc: 'Concrete planters, murals, tie-dye — get your hands dirty.', slug: 'Art' },
]

export default function Home({ onSignupClick }) {
  const { user } = useAuth()
  return (
    <div>
      <section style={{background:'var(--navy)', padding:'clamp(70px,11vw,110px) 1.5rem clamp(80px,12vw,120px)', textAlign:'center', position:'relative', overflow:'hidden'}}>
        <div style={{display:'inline-block', background:'rgba(245,166,35,0.15)', color:'var(--amber)', border:'1px solid rgba(245,166,35,0.3)', borderRadius:20, padding:'5px 18px', fontSize:13, marginBottom:24}}>
          🎉 A community for dads and their kids
        </div>
        <h1 className="bebas" style={{fontSize:'clamp(52px,14vw,96px)', color:'#fff', lineHeight:0.95, marginBottom:10}}>
          <span style={{color:'var(--amber)'}}>Saturdays</span> are<br/>Daddurdays
        </h1>
        <div className="bebas" style={{fontSize:'clamp(14px,4vw,26px)', color:'rgba(255,255,255,0.45)', letterSpacing:4, marginBottom:20}}>
          Every Saturday is an Adventure
        </div>
        <p style={{fontSize:'clamp(15px,3.5vw,18px)', color:'rgba(255,255,255,0.65)', maxWidth:540, margin:'0 auto 40px', lineHeight:1.65}}>
          Join the Daddurday Fun Club — where dads and kids make memories that last forever.
        </p>
        <div style={{display:'flex', gap:12, justifyContent:'center', flexWrap:'wrap'}}>
          {user ? (
            <Link to="/dashboard" className="btn btn-primary btn-lg">Go to my dashboard →</Link>
          ) : (
            <>
              <button className="btn btn-primary btn-lg" onClick={onSignupClick}>Join the Club — It's Free</button>
              <Link to="/activities" className="btn btn-lg" style={{background:'transparent', color:'#fff', border:'1.5px solid rgba(255,255,255,0.25)'}}>Explore Activities</Link>
            </>
          )}
        </div>
      </section>

      <div style={{background:'var(--amber)', padding:'24px 1.5rem', display:'grid', gridTemplateColumns:'repeat(2,1fr)', gap:16}}>
        {[['240+','Dads & kids'],['18','Monthly meetups'],['50+','Activity ideas'],['3','Cities & growing']].map(([num, label]) => (
          <div key={label} style={{textAlign:'center'}}>
            <div className="bebas" style={{fontSize:'clamp(28px,7vw,38px)', color:'var(--navy)'}}>{num}</div>
            <div style={{fontSize:11, color:'rgba(26,26,46,0.65)', marginTop:2, fontWeight:500}}>{label}</div>
          </div>
        ))}
      </div>

      <section className="section" id="activities">
        <div className="section-inner">
          <div className="section-tag">What we do</div>
          <div className="section-title">Pick your adventure</div>
          <div className="section-sub">From building birdhouses to hiking trails — there's always something epic to do with your kid this Daddurday.</div>
          <div style={{display:'grid', gridTemplateColumns:'repeat(2,1fr)', gap:14}}>
            {CATEGORIES.map(cat => (
              <Link key={cat.slug} to={`/activities?category=${cat.slug}`} className="card" style={{borderRadius:14, padding:'18px 16px', cursor:'pointer', background:'#fff', textDecoration:'none', display:'block', position:'relative', border:'1.5px solid var(--border)'}}>
                <div style={{position:'absolute', top:12, right:12, background:'var(--amber-light)', color:'var(--amber-dark)', borderRadius:4, padding:'2px 8px', fontSize:10, fontWeight:500}}>{cat.tag}</div>
                <div style={{fontSize:'clamp(26px,6vw,34px)', marginBottom:10}}>{cat.icon}</div>
                <div style={{fontSize:'clamp(13px,3vw,15px)', fontWeight:600, color:'var(--navy)', marginBottom:5}}>{cat.name}</div>
                <div style={{fontSize:12, color:'var(--muted)', lineHeight:1.45}}>{cat.desc}</div>
              </Link>
            ))}
            <Link to="/activities" className="card" style={{borderRadius:14, padding:'18px 16px', cursor:'pointer', background:'var(--navy)', border:'1.5px solid var(--navy)', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', textAlign:'center', textDecoration:'none'}}>
              <div style={{fontSize:28, marginBottom:8}}>✨</div>
              <div style={{fontSize:13, fontWeight:600, color:'var(--amber)', marginBottom:4}}>See all activities</div>
            </Link>
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="section-inner">
          <div style={{display:'flex', alignItems:'flex-end', justifyContent:'space-between', flexWrap:'wrap', gap:12, marginBottom:32}}>
            <div><div className="section-tag">Upcoming meetups</div><div className="section-title" style={{marginBottom:0}}>Save the date, Dad</div></div>
            <Link to="/events" className="btn btn-secondary btn-sm">View all events →</Link>
          </div>
          <div style={{background:'var(--navy)', borderRadius:16, padding:'clamp(28px,5vw,40px)', textAlign:'center'}}>
            <div style={{fontSize:40, marginBottom:16}}>📅</div>
            <div className="bebas" style={{fontSize:'clamp(22px,5vw,32px)', color:'#fff', marginBottom:8}}>Real Daddurday meetups</div>
            <p style={{color:'rgba(255,255,255,0.55)', fontSize:15, marginBottom:24, maxWidth:420, margin:'0 auto 24px'}}>Browse upcoming events and grab your spot.</p>
            <Link to="/events" className="btn btn-primary">See upcoming events</Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-inner">
          <div style={{display:'flex', alignItems:'flex-end', justifyContent:'space-between', flexWrap:'wrap', gap:12, marginBottom:32}}>
            <div><div className="section-tag">Dad blog</div><div className="section-title" style={{marginBottom:0}}>Tips, stories & ideas</div></div>
            <Link to="/blog" className="btn btn-secondary btn-sm">Read all posts →</Link>
          </div>
          <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(280px,1fr))', gap:20}}>
            {[
              {emoji:'🌄', bg:'#F0EFFE', cat:'OUR STORY', title:'How a Book, a Hike in Texas, and Two Daughters Created Daddurday', slug:'how-daddurday-started'},
              {emoji:'🏕️', bg:'#FFF3DC', cat:'CAMPING', title:'We Tried Every Campsite Within 30 Miles of Dana Point', slug:'best-campsites-dana-point'},
              {emoji:'🔨', bg:'#E8F8F0', cat:'BUILD TOGETHER', title:"The Day We Built a Birdhouse and Almost Lost a Finger", slug:'birdhouse-build-day'},
            ].map(post => (
              <Link key={post.slug} to={`/blog/${post.slug}`} style={{textDecoration:'none'}} className="card">
                <div style={{height:140, background:post.bg, display:'flex', alignItems:'center', justifyContent:'center', fontSize:46}}>{post.emoji}</div>
                <div style={{padding:18}}>
                  <div style={{fontSize:10, fontWeight:600, color:'var(--amber)', letterSpacing:1, marginBottom:7}}>{post.cat}</div>
                  <div style={{fontSize:14, fontWeight:600, color:'var(--navy)', lineHeight:1.4, marginBottom:8}}>{post.title}</div>
                  <div style={{fontSize:12, color:'var(--amber)', fontWeight:600}}>Read more →</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {!user && (
        <div style={{padding:'0 1.5rem clamp(48px,8vw,80px)'}}>
          <div style={{maxWidth:1080, margin:'0 auto', background:'var(--navy)', borderRadius:18, padding:'clamp(36px,7vw,64px) clamp(20px,5vw,48px)', textAlign:'center'}}>
            <div className="bebas" style={{fontSize:'clamp(28px,8vw,52px)', color:'#fff', marginBottom:12}}>
              Ready to join the<br/><span style={{color:'var(--amber)'}}>Daddurday Fun Club?</span>
            </div>
            <p style={{color:'rgba(255,255,255,0.55)', fontSize:'clamp(14px,3.5vw,16px)', marginBottom:32}}>Free to join. Real community. Epic Saturdays.</p>
            <button className="btn btn-primary btn-lg" onClick={onSignupClick}>Join Free — Takes 2 Minutes</button>
          </div>
        </div>
      )}
    </div>
  )
}
