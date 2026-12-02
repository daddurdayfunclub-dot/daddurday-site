import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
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
          </div>
        </div>
      </section>
      <section className="section section-dark">
        <div className="section-inner" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
          <div>
            <div className="eyebrow eyebrow-dark">Start a tribe</div>
            <h2 className="section-title section-title-white" style={{ marginTop: 8, marginBottom: 6 }}>Don't see your city?</h2>
            <p style={{ color: 'rgba(246,241,232,0.85)', maxWidth: 520 }}>Tell us where you are. If you'd like to lead a tribe as its chief, say so.</p>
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
