// Our story: the founding moment, what the club is for, the founding family.
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import markReverse from '../brand/mark-reverse.svg'

const WHY = [
  ['Dads and kids, together', 'Time that is about them. Not a screen, not an errand. A Saturday they remember.'],
  ['Dads meeting dads', 'Most dads lose their crew somewhere between diapers and soccer practice. This is how you find a new one.'],
  ['Kids meeting kids', 'New friends, new things to try, and a few more good men in their corner.']
]

const FAMILY = [
  ['Ben', 'Founder · Dana Point, CA', 'Dana Point dad who decided the most important thing he could build was memories with his daughters.'],
  ['Emerson', 'Co-founder · Chief activity officer', 'The one who asked the question that started it all.'],
  ['Olivia', 'Co-founder · Chief wisdom officer', 'The one who said eight words that changed everything.']
]

export default function About({ onSignupClick }) {
  return (
    <div>
      <section className="section section-dark">
        <div className="section-inner split-2">
          <div>
            <div className="eyebrow eyebrow-dark">Our story</div>
            <h1 className="display" style={{ fontSize: 'clamp(44px,7vw,84px)', lineHeight: 0.95, margin: '16px 0 20px', color: 'var(--brand-sand)' }}>
              We could though.<br /><span style={{ color: 'var(--brand-orange)' }}>We just have to decide to.</span>
            </h1>
            <p style={{ fontSize: 19, color: 'rgba(246,241,232,0.85)', maxWidth: 520 }}>Eight words from a seven-year-old on a trail in Texas. That's where all of this started.</p>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <img src={markReverse} alt="" width="320" height="171" style={{ width: '100%', maxWidth: 320, height: 'auto' }} />
          </div>
        </div>
      </section>

      <section className="section">
        <div style={{ maxWidth: 760, margin: '0 auto', padding: '0 var(--page-gutter)' }}>
          <div className="eyebrow slash-eyebrow">How it started</div>
          <h2 className="section-title" style={{ marginTop: 12 }}>A book, a hike and two daughters.</h2>
          <div className="rich-content">
            <p>This story starts with a book we didn't read.</p>
            <p>My daughters Emerson and Olivia's cousin had been reading this book about kids who spend every Saturday on adventures with their dads.</p>
            <p>The right moment came on a hike in Texas. We were somewhere in the hill country when Emerson, nine at the time, said, "Dad, why don't we do stuff like this every Saturday?"</p>
            <p>Olivia looked up at me and said, "But we could though. We just have to decide to."</p>
          </div>
          <figure style={{ margin: '40px 0', padding: '28px 0 28px 28px', borderLeft: '4px solid var(--brand-orange)' }}>
            <blockquote className="display" style={{ fontSize: 'clamp(30px,4.5vw,44px)', lineHeight: 1.05, textTransform: 'none', letterSpacing: '-0.02em' }}>"We could though. We just have to decide to."</blockquote>
            <figcaption style={{ marginTop: 12, fontSize: 15, color: 'var(--brand-slate)' }}>Olivia, age 7, somewhere in the Texas Hill Country</figcaption>
          </figure>
          <div className="rich-content">
            <p>That's the entire founding document of the Daddurday Fun Club. We started small, and pretty soon Saturday had a name.</p>
          </div>
          <p className="display" style={{ fontSize: 40, marginTop: 24 }}>Daddurday<span style={{ color: 'var(--brand-orange)' }}>.</span></p>
        </div>
      </section>

      <section className="section section-alt">
        <div className="section-inner">
          <div className="eyebrow">Why the club exists</div>
          <h2 className="section-title" style={{ marginTop: 8, marginBottom: 32 }}>Any activity. Anywhere. Together.</h2>
          <div className="about-why">
            {WHY.map(([t, b], i) => (
              <div key={t}>
                <div className="display" style={{ fontSize: 20, color: 'var(--accent-text)' }}>0{i + 1}</div>
                <h3 className="display" style={{ fontSize: 28, textTransform: 'none', letterSpacing: '-0.02em', margin: '8px 0' }}>{t}</h3>
                <p style={{ fontSize: 16, color: 'var(--brand-slate)' }}>{b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-inner">
          <div className="eyebrow">The crew</div>
          <h2 className="section-title" style={{ marginTop: 8, marginBottom: 24 }}>The founding family.</h2>
          <div className="about-why">
            {FAMILY.map(([name, role, bio]) => (
              <div key={name} style={{ borderTop: '3px solid var(--brand-orange)', paddingTop: 20 }}>
                <div className="display" style={{ fontSize: 32, textTransform: 'none' }}>{name}</div>
                <div className="eyebrow" style={{ margin: '6px 0 10px' }}>{role}</div>
                <p style={{ fontSize: 16, color: 'var(--brand-slate)' }}>{bio}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-dark">
        <div className="section-inner" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
          <div>
            <div className="eyebrow eyebrow-dark">Ready to decide?</div>
            <h2 className="section-title section-title-white" style={{ marginTop: 8, marginBottom: 4 }}>Make this Saturday the first.</h2>
            <p style={{ color: 'rgba(246,241,232,0.85)' }}>Free to join. Takes about a minute.</p>
          </div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={onSignupClick}>Join free <ArrowRight size={18} strokeWidth={2} /></button>
            <Link to="/events" className="btn" style={{ border: '1px solid var(--brand-sand)', color: 'var(--brand-sand)', background: 'transparent' }}>See upcoming events</Link>
          </div>
        </div>
      </section>
    </div>
  )
}
