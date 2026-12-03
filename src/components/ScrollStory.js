// Homepage scroll story (Latitude 1.0, section 8): six scenes in normal page flow.
// Motion is transform/opacity only, triggered by IntersectionObserver; no scroll
// hijacking. With reduced motion (or no IntersectionObserver) everything simply shows.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, MapPin, Lock } from 'lucide-react'
import { CATEGORY_LIST } from '../lib/categories'
import { sortTribes } from '../lib/tribes'
import CategoryIcon from './CategoryIcon'
import EventRow from './EventRow'
import markReverse from '../brand/mark-reverse.svg'

function useReveal() {
  const ref = useRef(null)
  useEffect(() => {
    const root = ref.current
    if (!root) return
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduce || !('IntersectionObserver' in window)) return
    // Attributes (not classes) so React re-renders never undo them
    root.setAttribute('data-anim', '')
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { e.target.setAttribute('data-in', ''); io.unobserve(e.target) }
    }), { rootMargin: '0px 0px -10% 0px', threshold: 0.1 })
    const watch = () => root.querySelectorAll('[data-reveal]:not([data-in]):not([data-watched])').forEach(el => { el.setAttribute('data-watched', ''); io.observe(el) })
    watch()
    // Tribes and events arrive after first paint: watch those too
    const mo = new MutationObserver(watch)
    mo.observe(root, { childList: true, subtree: true })
    return () => { io.disconnect(); mo.disconnect() }
  }, [])
  return ref
}

const PLAN_STEPS = [
  ['Find a Saturday.', 'Browse what dads near you are doing this week. Filter by activity.'],
  ['RSVP in a tap.', 'Pick which kids are coming. Their names stay private to you and the host.'],
  ['Show up. Have fun.', 'You get a confirmation, a calendar invite and a reminder the day before.']
]

function PhoneScreen({ step }) {
  return (
    <div className="phone" aria-hidden="true">
      <div className="phone-notch" />
      <div className={`phone-screen ${step === 0 ? 'on' : ''}`}>
        <div className="ph-eyebrow">This Saturday</div>
        <div className="ph-title">Make a plan.</div>
        {[['Build', 'Birdhouse build', '9:00 AM'], ['Ride', 'Beach bike loop', '10:30 AM'], ['Cook', 'Pancake morning', '8:00 AM']].map(([c, t, time]) => (
          <div className="ph-row" key={t}><span className="ph-ico"><CategoryIcon category={c} size={16} /></span><span><b>{t}</b><small>{time} · Free</small></span></div>
        ))}
      </div>
      <div className={`phone-screen ${step === 1 ? 'on' : ''}`}>
        <div className="ph-eyebrow">RSVP</div>
        <div className="ph-title">Who's coming?</div>
        {[['Kid, age 9', true], ['Kid, age 7', true], ['Kid, age 3', false]].map(([k, on]) => (
          <div className="ph-check" key={k}><span className={`ph-box ${on ? 'on' : ''}`}>{on && <Check size={12} strokeWidth={3} />}</span>{k}</div>
        ))}
        <div className="ph-private"><Lock size={12} strokeWidth={2} /> Names stay private</div>
        <div className="ph-btn">RSVP free</div>
      </div>
      <div className={`phone-screen ${step === 2 ? 'on' : ''}`}>
        <div className="ph-done"><Check size={28} strokeWidth={3} /></div>
        <div className="ph-title" style={{ textAlign: 'center' }}>You're in.</div>
        <div style={{ textAlign: 'center', fontSize: 11, color: 'var(--brand-slate)' }}>Sat · 9:00 AM · 2 kids</div>
        <div className="ph-btn ph-btn-2">Add to calendar</div>
      </div>
    </div>
  )
}

function PlanScene() {
  const [step, setStep] = useState(0)
  const stepsRef = useRef([])
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) setStep(Number(e.target.dataset.step))
    }), { rootMargin: '-45% 0px -45% 0px' })
    stepsRef.current.forEach(el => el && io.observe(el))
    return () => io.disconnect()
  }, [])
  return (
    <section className="story-scene story-plan">
      <div className="section-inner story-plan-grid">
        <div className="story-plan-phone"><PhoneScreen step={step} /></div>
        <div>
          <div className="eyebrow" data-reveal>03 / The plan</div>
          {PLAN_STEPS.map(([t, b], i) => (
            <div key={t} className={`story-step ${step === i ? 'active' : ''}`} data-step={i} ref={el => (stepsRef.current[i] = el)} data-reveal>
              <div className="story-step-num">0{i + 1}</div>
              <h3 className="display">{t}</h3>
              <p>{b}</p>
              <div className="story-step-phone"><PhoneScreen step={i} /></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default function ScrollStory({ tribes, events, myTribeId, user, onSignupClick }) {
  const ref = useReveal()
  // From Dana Point outward: your tribe, then live tribes, then coming soon, A to Z within each
  const sorted = sortTribes(tribes || [], myTribeId).sort((a, b) => (b.id === myTribeId) - (a.id === myTribeId) || (b.status === 'live') - (a.status === 'live'))
  const words = ['Saturdays', 'are', 'Daddurdays.']
  return (
    <div ref={ref} className="story">
      {/* 1. The decision */}
      <section className="story-scene story-decision section-dark">
        <div className="section-inner" style={{ textAlign: 'center' }}>
          <div className="eyebrow eyebrow-dark" data-reveal>01 / The decision</div>
          <div className="story-mark" data-reveal><img src={markReverse} alt="" width="280" height="150" /></div>
          <h2 className="display story-tagline">
            {words.map((w, i) => <span key={w} data-reveal style={{ '--d': `${150 + i * 140}ms` }}>{w}</span>)}
          </h2>
          <p className="story-lede" data-reveal style={{ '--d': '600ms' }}>It starts with one dad deciding this Saturday is going to be different.</p>
        </div>
      </section>

      {/* 2. The possibilities */}
      <section className="story-scene section">
        <div className="section-inner">
          <div className="eyebrow" data-reveal>02 / The possibilities</div>
          <h2 className="section-title" data-reveal style={{ marginTop: 8 }}>Any activity. Anywhere.</h2>
          <p className="section-sub" data-reveal>Build it, ride it, cook it, swim it. Outside or in. The point is doing it together.</p>
          <div className="story-icons">
            {CATEGORY_LIST.map((c, i) => (
              <Link key={c} to={`/activities?category=${c}`} className="story-icon" data-reveal style={{ '--d': `${i * 70}ms` }}>
                <CategoryIcon category={c} size={36} strokeWidth={1.5} /><span>{c}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 3. The plan */}
      <PlanScene />

      {/* 4. The tribes */}
      <section className="story-scene section">
        <div className="section-inner split-2" style={{ alignItems: 'start' }}>
          <div>
            <div className="eyebrow" data-reveal>04 / The tribes</div>
            <h2 className="section-title" data-reveal style={{ marginTop: 8 }}>Local by design.</h2>
            <p className="section-sub" data-reveal>It started in Dana Point. Every city gets its own tribe, led by a local chief. Same club everywhere.</p>
            <Link to="/tribes" className="btn btn-secondary" data-reveal>See all tribes <ArrowRight size={18} strokeWidth={2} /></Link>
          </div>
          <ol className="story-route">
            {sorted.map((t, i) => (
              <li key={t.id} data-reveal style={{ '--d': `${i * 120}ms` }}>
                <span className={`story-dot ${t.status === 'live' ? 'live' : ''}`} />
                <Link to={`/tribes/${t.slug}`}>
                  <b>{t.name}</b>
                  <small><MapPin size={14} strokeWidth={2} /> {[t.state, t.country !== 'United States' && t.country].filter(Boolean).join(', ') || t.region}</small>
                </Link>
                <span className={`badge ${t.status === 'live' ? 'badge-green' : 'badge-amber'}`}>{t.id === myTribeId ? 'Your tribe' : t.status === 'live' ? 'Live' : 'Coming soon'}</span>
              </li>
            ))}
            <li data-reveal style={{ '--d': `${sorted.length * 120}ms` }}>
              <span className="story-dot story-dot-open" />
              <Link to="/tribes#start"><b>Your city?</b><small>It takes one dad to start a tribe.</small></Link>
            </li>
          </ol>
        </div>
      </section>

      {/* 5. The quote */}
      <section className="story-scene section-dark story-quote">
        <div className="section-inner">
          <div className="eyebrow eyebrow-dark" data-reveal>05 / Why we started</div>
          <blockquote className="display" data-reveal>“We could though. <span>We just have to decide to.”</span></blockquote>
          <p data-reveal style={{ '--d': '200ms' }}>Olivia, age 7, on a trail in Texas. <Link to="/our-story">Read our story</Link></p>
        </div>
      </section>

      {/* 6. Your Saturday */}
      <section className="story-scene section section-alt">
        <div className="section-inner">
          <div className="eyebrow" data-reveal>06 / Your Saturday</div>
          <h2 className="section-title" data-reveal style={{ marginTop: 8 }}>The next one is yours.</h2>
          {events && events.length > 0 && <div className="event-list" data-reveal style={{ marginTop: 16 }}>{events.slice(0, 3).map(ev => <EventRow key={ev.id} ev={ev} />)}</div>}
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 24 }} data-reveal>
            {user ? <Link to="/events" className="btn btn-primary">Find an event <ArrowRight size={18} strokeWidth={2} /></Link>
              : <button className="btn btn-primary" onClick={onSignupClick}>Join free <ArrowRight size={18} strokeWidth={2} /></button>}
            <Link to="/events/new" className="btn btn-secondary">Host one</Link>
          </div>
        </div>
      </section>
    </div>
  )
}
