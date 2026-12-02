import { Link } from 'react-router-dom'
import { ArrowRight, Plus } from 'lucide-react'
import { TRIBES } from '../lib/events'
import mark from '../brand/mark-primary.svg'

export default function Tribes({ onSignupClick }) {
  return (
    <div>
      <section className="section" style={{ paddingBottom: 32 }}>
        <div className="section-inner">
          <div className="eyebrow slash-eyebrow">One club / many tribes</div>
          <h1 className="display" style={{ fontSize: 'var(--fs-h1)', lineHeight: 'var(--lh-h1)', margin: '12px 0' }}>Local by design.</h1>
          <p style={{ fontSize: 19, color: 'var(--brand-slate)', maxWidth: 620 }}>
            A tribe is a local Daddurday crew led by a chief. Same club, same values. Every tribe picks the Saturdays that fit its city.
          </p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="section-inner">
          <div className="tribe-cards">
            {TRIBES.map(t => (
              <div key={t.name} className="tribe-card">
                <img src={mark} alt="" width="56" height="30" style={{ width: 56, height: 'auto' }} />
                <div>
                  <div className="eyebrow">{t.status === 'founding' ? 'Founding tribe · live' : 'Planned tribe'}</div>
                  <div className="display" style={{ fontSize: 26, textTransform: 'none', letterSpacing: '-0.02em', marginTop: 2 }}>{t.name}</div>
                  <div style={{ fontSize: 14, color: 'var(--brand-slate)' }}>{t.region}</div>
                  {t.status === 'founding' && <Link to="/events" className="link-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minHeight: 44 }}>See events <ArrowRight size={16} strokeWidth={2} /></Link>}
                </div>
              </div>
            ))}
            <a href="mailto:daddurdayfunclub@gmail.com?subject=Start%20a%20tribe&body=City%3A%0AI%27d%20like%20to%20lead%20it%20as%20chief%3A%20yes%2Fno%0A" className="tribe-card"
              style={{ background: 'var(--brand-navy)', color: 'var(--brand-sand)', textDecoration: 'none', borderTopColor: 'var(--brand-orange)' }}>
              <div style={{ width: 56, height: 56, border: '2px dashed var(--brand-orange)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Plus size={28} strokeWidth={2} color="var(--brand-orange)" /></div>
              <div>
                <div className="eyebrow eyebrow-dark">Your city?</div>
                <div className="display" style={{ fontSize: 26, textTransform: 'none', letterSpacing: '-0.02em', marginTop: 2 }}>Start a tribe</div>
                <div style={{ fontSize: 14, color: 'rgba(246,241,232,0.8)' }}>Bring Daddurday to your town, or lead it as chief.</div>
              </div>
            </a>
          </div>
        </div>
      </section>
      <section className="section section-dark">
        <div className="section-inner" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
          <div>
            <div className="eyebrow eyebrow-dark">How tribes start</div>
            <h2 className="section-title section-title-white" style={{ marginTop: 8, marginBottom: 6 }}>It takes one dad.</h2>
            <p style={{ color: 'rgba(246,241,232,0.85)', maxWidth: 560 }}>One dad hosts a Saturday, a few families show up, and a tribe starts. Tell us your city and we'll help you get the first one on the calendar.</p>
          </div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <a className="btn btn-primary" href="mailto:daddurdayfunclub@gmail.com?subject=Start%20a%20tribe">Start a tribe <ArrowRight size={18} strokeWidth={2} /></a>
            <button className="btn" style={{ border: '1px solid var(--brand-sand)', color: 'var(--brand-sand)', background: 'transparent' }} onClick={onSignupClick}>Join free</button>
          </div>
        </div>
      </section>
    </div>
  )
}
