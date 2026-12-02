import { Link } from 'react-router-dom'

export default function About({ onSignupClick }) {
  return (
    <div>
      <section style={{background:'var(--navy)', padding:'clamp(60px,10vw,100px) 1.5rem', textAlign:'center'}}>
        <div style={{maxWidth:700, margin:'0 auto'}}>
          <div className="section-tag section-tag-dark" style={{marginBottom:20}}>Our Story</div>
          <h1 className="bebas" style={{fontSize:'clamp(40px,10vw,80px)', color:'#fff', lineHeight:0.95, marginBottom:16}}>
            We Could Though.<br/><span style={{color:'var(--amber)'}}>We Just Have to Decide To.</span>
          </h1>
          <p style={{fontSize:'clamp(15px,3.5vw,18px)', color:'rgba(255,255,255,0.65)', lineHeight:1.7}}>Eight words from a seven-year-old on a trail in Texas. That's where all of this started.</p>
        </div>
      </section>
      <section className="section">
        <div className="section-inner" style={{maxWidth:760}}>
          <div className="section-tag">How it started</div>
          <div className="section-title">A book, a hike, and two daughters</div>
          <div style={{fontSize:15, lineHeight:1.85, color:'#444', display:'flex', flexDirection:'column', gap:18}}>
            <p>This story starts with a book we didn't read.</p>
            <p>My daughters Emerson and Olivia's cousin had been reading this book about kids who spend every Saturday on adventures with their dads.</p>
            <p>The right moment came on a hike in Texas. We were somewhere in the hill country when Emerson — nine at the time — said, "Dad, why don't we do stuff like this every Saturday?"</p>
            <p>Olivia looked up at me and said, "But we could though. We just have to decide to."</p>
            <div style={{background:'var(--amber)', borderRadius:14, padding:'24px 28px', margin:'8px 0'}}>
              <p style={{fontFamily:"'Bebas Neue', sans-serif", fontSize:'clamp(22px,5vw,32px)', color:'var(--navy)', lineHeight:1.2}}>"We could though. We just have to decide to."</p>
              <p style={{fontSize:13, color:'rgba(26,26,46,0.65)', marginTop:8}}>— Olivia, age 7, somewhere in the Texas Hill Country</p>
            </div>
            <p>That's the entire founding document of the Daddurday Fun Club. We started small, and pretty soon Saturday had a name and a vibe.</p>
            <p style={{fontFamily:"'Bebas Neue', sans-serif", fontSize:'clamp(20px,4vw,28px)', color:'var(--navy)'}}>Daddurday.</p>
          </div>
        </div>
      </section>
      <section className="section section-alt">
        <div className="section-inner">
          <div className="section-tag">The crew</div>
          <div className="section-title">The founding family</div>
          <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(240px,1fr))', gap:20, marginTop:8}}>
            <div style={{background:'#fff', borderRadius:14, padding:24, border:'1px solid var(--border)'}}>
              <div style={{width:64, height:64, background:'var(--navy)', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:28, marginBottom:16}}>👨</div>
              <div style={{fontSize:18, fontWeight:600, color:'var(--navy)', marginBottom:4}}>Ben</div>
              <div style={{fontSize:12, color:'var(--amber)', fontWeight:600, marginBottom:10}}>FOUNDER · DANA POINT, CA</div>
              <p style={{fontSize:13, color:'var(--muted)', lineHeight:1.6}}>Dana Point dad who decided the most important thing he could build was memories with his daughters.</p>
            </div>
            <div style={{background:'#fff', borderRadius:14, padding:24, border:'1px solid var(--border)'}}>
              <div style={{width:64, height:64, background:'var(--amber)', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:28, marginBottom:16}}>👧</div>
              <div style={{fontSize:18, fontWeight:600, color:'var(--navy)', marginBottom:4}}>Emerson</div>
              <div style={{fontSize:12, color:'var(--amber)', fontWeight:600, marginBottom:10}}>CO-FOUNDER · CHIEF ACTIVITY OFFICER</div>
              <p style={{fontSize:13, color:'var(--muted)', lineHeight:1.6}}>The one who asked the question that started it all.</p>
            </div>
            <div style={{background:'#fff', borderRadius:14, padding:24, border:'1px solid var(--border)'}}>
              <div style={{width:64, height:64, background:'#E8F8F0', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:28, marginBottom:16}}>👧</div>
              <div style={{fontSize:18, fontWeight:600, color:'var(--navy)', marginBottom:4}}>Olivia</div>
              <div style={{fontSize:12, color:'var(--amber)', fontWeight:600, marginBottom:10}}>CO-FOUNDER · CHIEF WISDOM OFFICER</div>
              <p style={{fontSize:13, color:'var(--muted)', lineHeight:1.6}}>The one who said eight words that changed everything.</p>
            </div>
          </div>
        </div>
      </section>
      <div style={{padding:'0 1.5rem clamp(48px,8vw,80px)'}}>
        <div style={{maxWidth:1080, margin:'0 auto', background:'var(--navy)', borderRadius:18, padding:'clamp(36px,7vw,64px) clamp(20px,5vw,48px)', textAlign:'center'}}>
          <div style={{fontSize:40, marginBottom:16}}>🏕️</div>
          <div className="bebas" style={{fontSize:'clamp(28px,8vw,52px)', color:'#fff', marginBottom:12}}>Ready to decide?</div>
          <p style={{color:'rgba(255,255,255,0.55)', fontSize:'clamp(14px,3.5vw,16px)', marginBottom:32, maxWidth:440, margin:'0 auto 32px'}}>Join the Daddurday Fun Club and make this Saturday the first of many great ones.</p>
          <div style={{display:'flex', gap:12, justifyContent:'center', flexWrap:'wrap'}}>
            <button className="btn btn-primary btn-lg" onClick={onSignupClick}>Join Free — It Takes 2 Minutes</button>
            <Link to="/events" className="btn btn-lg" style={{background:'transparent', color:'#fff', border:'1.5px solid rgba(255,255,255,0.25)'}}>See upcoming events</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
