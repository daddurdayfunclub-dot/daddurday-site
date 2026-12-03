import { useState } from 'react'
import { X, ArrowRight, ArrowLeft, MailCheck, CheckCircle2, Plus } from 'lucide-react'
import mark from '../brand/mark-primary.svg'
import { useAuth } from '../lib/AuthContext'
import { track } from '../lib/track'
import { MONTHS, birthYearOptions } from '../lib/kids'
import { useEffect } from 'react'
import { loadTribes } from '../lib/tribes'

function Steps({ step }) {
  return (
    <div className="eyebrow" style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
      <span>Step {step} of 2</span>
      <span aria-hidden="true" style={{ display: 'flex', gap: 4 }}>
        {[1, 2].map(n => <span key={n} style={{ width: 24, height: 3, background: n <= step ? 'var(--brand-orange)' : 'var(--border-subtle)' }} />)}
      </span>
    </div>
  )
}

export function SignupModal({ onClose, onSwitchToLogin }) {
  const { signUp } = useAuth()
  const [tribes, setTribes] = useState([])
  useEffect(() => { loadTribes().then(setTribes) }, [])
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    firstName: '', email: '', password: '', city: '',
    howHeard: '', favoriteActivity: '',
    kids: [{ name: '', birthMonth: '', birthYear: '' }],
    agreed: false,
    tribe: '', waitlistCity: '', wantsToLead: false
  })

  const update = (field, value) => setForm(f => ({ ...f, [field]: value }))
  const updateKid = (i, field, value) => {
    setForm(f => ({ ...f, kids: f.kids.map((k, idx) => idx === i ? { ...k, [field]: value } : k) }))
  }
  const addKid = () => setForm(f => ({ ...f, kids: [...f.kids, { name: '', birthMonth: '', birthYear: '' }] }))
  const removeKid = (i) => setForm(f => ({ ...f, kids: f.kids.filter((_, idx) => idx !== i) }))

  async function handleSubmit() {
    if (!form.kids.some(k => k.birthYear)) { setError('Add at least one kid with a birth year.'); return }
    if (form.kids.some(k => (k.name || k.birthMonth) && !k.birthYear)) { setError('Each kid needs a birth year.'); return }
    if (!form.agreed) { setError('Please agree to the Code of Conduct and Terms to join.'); return }
    setLoading(true); setError('')
    try {
      const result = await signUp({
        email: form.email, password: form.password,
        firstName: form.firstName, city: form.city,
        howHeard: form.howHeard, favoriteActivity: form.favoriteActivity,
        kidsData: form.kids,
        agreedTerms: form.agreed,
        tribe: tribes.find(t => t.slug === form.tribe) || null,
        waitlistCity: form.tribe === '__other' ? form.waitlistCity : '',
        wantsToLead: form.wantsToLead
      })
      track('signup_submit', { kids: form.kids.filter(k => k.birthYear).length, how_heard: form.howHeard || null })
      if (!result.session) {
        setStep(3)
      } else {
        onClose()
      }
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <button className="modal-close" onClick={onClose} aria-label="Close"><X size={22} strokeWidth={2} /></button>
        {step === 1 && (
          <>
            <Steps step={1} />
            <div className="modal-title">Join the club.</div>
            <div className="modal-sub">Free. Takes about a minute.</div>
            <div className="form-group">
              <label className="form-label" htmlFor="su-name">Your first name *</label>
              <input id="su-name" autoComplete="given-name" maxLength={60} className="form-input" placeholder="Ben" value={form.firstName} onChange={e => update('firstName', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="su-email">Email address *</label>
              <input id="su-email" autoComplete="email" className="form-input" type="email" placeholder="ben@email.com" value={form.email} onChange={e => update('email', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="su-pw">Password *</label>
              <input id="su-pw" autoComplete="new-password" className="form-input" type="password" placeholder="At least 8 characters" value={form.password} onChange={e => update('password', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="su-city">City or neighborhood *</label>
              <input id="su-city" autoComplete="address-level2" maxLength={80} className="form-input" placeholder="Dana Point" value={form.city} onChange={e => update('city', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="su-tribe">Your tribe *</label>
              <select id="su-tribe" className="form-select" value={form.tribe} onChange={e => update('tribe', e.target.value)}>
                <option value="">Choose your local tribe</option>
                {tribes.filter(t => t.status === 'live').map(t => <option key={t.slug} value={t.slug}>{t.name} · {t.region}</option>)}
                {tribes.filter(t => t.status !== 'live').map(t => <option key={t.slug} value={t.slug}>{t.name} (coming soon, join the waitlist)</option>)}
                <option value="__other">My city isn't listed</option>
              </select>
              <div className="form-hint">Your home tribe is where you'll see local Saturdays. Changing it later goes through an organizer.</div>
            </div>
            {(form.tribe === '__other' || tribes.some(t => t.slug === form.tribe && t.status !== 'live')) && (
              <div style={{ background: 'var(--brand-sand)', padding: 16, borderLeft: '3px solid var(--brand-orange)', marginBottom: 16 }}>
                {form.tribe === '__other' && (
                  <div className="form-group"><label className="form-label" htmlFor="su-wcity">Which city?</label>
                    <input id="su-wcity" className="form-input" maxLength={80} value={form.waitlistCity} onChange={e => update('waitlistCity', e.target.value)} placeholder="Oklahoma City" /></div>
                )}
                <label style={{ display: 'flex', gap: 10, alignItems: 'center', minHeight: 44, cursor: 'pointer', fontSize: 14 }}>
                  <input type="checkbox" checked={form.wantsToLead} onChange={e => update('wantsToLead', e.target.checked)} style={{ width: 20, height: 20, accentColor: 'var(--brand-navy)' }} />
                  I'd like to help start it as chief
                </label>
                <div className="form-hint">You'll join the club now and we'll tell you when your tribe launches.</div>
              </div>
            )}
            <button className="btn btn-primary btn-full btn-lg"
              onClick={() => {
                if (!(form.firstName && form.email && form.password && form.city && form.tribe)) setError('Please fill out all required fields, including your tribe.')
                else if (form.tribe === '__other' && !form.waitlistCity.trim()) setError('Tell us which city.')
                else if (form.password.length < 8) setError('Password needs at least 8 characters.')
                else { setError(''); setStep(2) }
              }}>
              Continue <ArrowRight size={18} strokeWidth={2} />
            </button>
            {error && <p className="form-error" style={{marginTop:8}}>{error}</p>}
            <p style={{textAlign:'center', marginTop:16, fontSize:14, color:'var(--brand-slate)'}}>
              Already a member? <button type="button" className="link-btn" onClick={onSwitchToLogin}>Log in</button>
            </p>
          </>
        )}
        {step === 2 && (
          <>
            <Steps step={2} />
            <div className="modal-title">Your crew.</div>
            <div className="modal-sub">Tell us about the crew. We use birth month and year so ages stay right, and we never show kids' names publicly.</div>
            {form.kids.map((kid, i) => (
              <div key={i} style={{display:'grid', gridTemplateColumns:'minmax(0,1.3fr) minmax(0,1fr) minmax(0,1fr) 44px', gap:8, marginBottom:10, alignItems:'end'}}>
                <div className="form-group" style={{marginBottom:0}}>
                  {i === 0 && <label className="form-label">Name (optional)</label>}
                  <input className="form-input" placeholder="First name" aria-label={`Kid ${i + 1} name`} value={kid.name} maxLength={40} onChange={e => updateKid(i, 'name', e.target.value)} />
                </div>
                <div className="form-group" style={{marginBottom:0}}>
                  {i === 0 && <label className="form-label">Birth month</label>}
                  <select className="form-select" aria-label={`Kid ${i + 1} birth month`} value={kid.birthMonth} onChange={e => updateKid(i, 'birthMonth', e.target.value)}>
                    <option value="">Month</option>
                    {MONTHS.map((m, idx) => <option key={m} value={idx + 1}>{m}</option>)}
                  </select>
                </div>
                <div className="form-group" style={{marginBottom:0}}>
                  {i === 0 && <label className="form-label">Birth year *</label>}
                  <select className="form-select" aria-label={`Kid ${i + 1} birth year`} value={kid.birthYear} onChange={e => updateKid(i, 'birthYear', e.target.value)}>
                    <option value="">Year</option>
                    {birthYearOptions().map(y => <option key={y} value={y}>{y}</option>)}
                  </select>
                </div>
                {i > 0 ? <button onClick={() => removeKid(i)} aria-label={`Remove kid ${i + 1}`} style={{background:'transparent', color:'var(--error)', border:'1px solid var(--border-subtle)', borderRadius:'var(--radius)', cursor:'pointer', height:48, display:'flex', alignItems:'center', justifyContent:'center'}}><X size={18} strokeWidth={2} /></button> : <span />}
              </div>
            ))}
            <button onClick={addKid} className="btn btn-secondary btn-sm" style={{marginBottom:20}}><Plus size={18} strokeWidth={2} /> Add another kid</button>
            <div className="form-group">
              <label className="form-label" htmlFor="su-fav">Favorite thing to do together</label>
              <input id="su-fav" maxLength={120} className="form-input" placeholder="Hiking, building things, cooking..." value={form.favoriteActivity} onChange={e => update('favoriteActivity', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="su-heard">How did you hear about Daddurday?</label>
              <select id="su-heard" className="form-select" value={form.howHeard} onChange={e => update('howHeard', e.target.value)}>
                <option value="">Select one...</option>
                <option>A friend</option><option>Instagram</option><option>Google search</option><option>At an event</option><option>Other</option>
              </select>
            </div>
            <label style={{display:'flex', gap:10, alignItems:'flex-start', fontSize:14, lineHeight:1.5, color:'var(--brand-navy)', marginBottom:16, cursor:'pointer'}}>
              <input type="checkbox" checked={form.agreed} onChange={e => update('agreed', e.target.checked)} style={{marginTop:2, width:20, height:20, accentColor:'var(--brand-navy)', flexShrink:0}} />
              <span>I'm 18+ and agree to the <a href="/code-of-conduct" target="_blank" rel="noreferrer">Code of Conduct</a> and <a href="/terms" target="_blank" rel="noreferrer">Terms</a>, and I've read the <a href="/privacy" target="_blank" rel="noreferrer">Privacy Policy</a>.</span>
            </label>
            <div style={{display:'flex', gap:10}}>
              <button className="btn btn-secondary btn-lg" style={{flex:1}} onClick={() => setStep(1)}><ArrowLeft size={18} strokeWidth={2} /> Back</button>
              <button className="btn btn-primary btn-lg" style={{flex:2}} onClick={handleSubmit} disabled={loading}>
                {loading ? <span className="spinner"/> : <>Join the club <ArrowRight size={18} strokeWidth={2} /></>}
              </button>
            </div>
            {error && <p className="form-error" style={{marginTop:8}}>{error}</p>}
          </>
        )}
        {step === 3 && (
          <div style={{textAlign:'center', padding:'12px 0'}}>
            <MailCheck size={48} strokeWidth={1.5} color="var(--accent-text)" style={{marginBottom:16}} />
            <div className="modal-title" style={{paddingRight:0}}>Check your email.</div>
            <div className="modal-sub" style={{marginBottom:0}}>
              We sent a confirmation link to <strong>{form.email}</strong>. Click it to activate your account, then come back and log in.
            </div>
            <button className="btn btn-primary btn-full btn-lg" style={{marginTop:24}} onClick={onClose}>Got it</button>
          </div>
        )}
      </div>
    </div>
  )
}

export function LoginModal({ onClose, onSwitchToSignup }) {
  const { signIn, requestPasswordReset } = useAuth()
  const [form, setForm] = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [mode, setMode] = useState('login') // 'login' | 'forgot' | 'sent'

  async function handleReset() {
    if (!form.email) { setError('Enter your email address first.'); return }
    setLoading(true); setError('')
    try {
      await requestPasswordReset(form.email.trim())
      setMode('sent')
    } catch (e) {
      setError(e.message || 'Could not send the reset email. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (mode !== 'login') {
    return (
      <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
        <div className="modal">
          <button className="modal-close" onClick={onClose} aria-label="Close"><X size={22} strokeWidth={2} /></button>
          {mode === 'forgot' ? (
            <>
              <div className="modal-title">Reset your password</div>
              <div className="modal-sub">Enter the email you signed up with and we'll send you a link to choose a new password.</div>
              <div className="form-group" style={{marginBottom:24}}>
                <label className="form-label" htmlFor="fp-email">Email address</label>
                <input id="fp-email" className="form-input" type="email" autoComplete="email" placeholder="you@email.com" value={form.email}
                  onChange={e => setForm(f => ({...f, email: e.target.value}))}
                  onKeyDown={e => e.key === 'Enter' && handleReset()} />
              </div>
              <button className="btn btn-primary btn-full btn-lg" onClick={handleReset} disabled={loading}>
                {loading ? <span className="spinner"/> : 'Send reset link'}
              </button>
              {error && <p className="form-error" style={{marginTop:8}}>{error}</p>}
              <p style={{textAlign:'center', marginTop:16, fontSize:13, color:'var(--muted)'}}>
                <button type="button" className="link-btn" style={{minHeight:44, display:'inline-flex', alignItems:'center', gap:6}} onClick={() => { setMode('login'); setError('') }}><ArrowLeft size={16} strokeWidth={2} /> Back to log in</button>
              </p>
            </>
          ) : (
            <div style={{textAlign:'center', padding:'12px 0'}}>
              <MailCheck size={48} strokeWidth={1.5} color="var(--accent-text)" style={{marginBottom:16}} />
              <div className="modal-title" style={{paddingRight:0}}>Check your email.</div>
              <div className="modal-sub" style={{marginBottom:0}}>
                If an account exists for <strong>{form.email}</strong>, a reset link is on its way. Click it to choose a new password.
              </div>
              <button className="btn btn-primary btn-full btn-lg" style={{marginTop:24}} onClick={onClose}>Got it</button>
            </div>
          )}
        </div>
      </div>
    )
  }

  async function handleLogin() {
    setLoading(true); setError('')
    try {
      await signIn(form)
      track('login')
      onClose()
    } catch (e) {
      setError('Invalid email or password. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <button className="modal-close" onClick={onClose} aria-label="Close"><X size={22} strokeWidth={2} /></button>
        <img src={mark} alt="" width="56" height="30" style={{ width: 56, height: 'auto', marginBottom: 16 }} />
        <div className="modal-title">Welcome back.</div>
        <div className="modal-sub">Log in to see your Saturdays.</div>
        <div className="form-group">
          <label className="form-label" htmlFor="li-email">Email address</label>
          <input id="li-email" autoComplete="email" className="form-input" type="email" placeholder="ben@email.com" value={form.email} onChange={e => setForm(f => ({...f, email: e.target.value}))} />
        </div>
        <div className="form-group" style={{marginBottom:24}}>
          <label className="form-label" htmlFor="li-pw">Password</label>
          <input id="li-pw" autoComplete="current-password" className="form-input" type="password" placeholder="Your password" value={form.password} onChange={e => setForm(f => ({...f, password: e.target.value}))}
            onKeyDown={e => e.key === 'Enter' && handleLogin()} />
        </div>
        <button className="btn btn-primary btn-full btn-lg" onClick={handleLogin} disabled={loading}>
          {loading ? <span className="spinner"/> : 'Log in'}
        </button>
        {error && <p className="form-error" style={{marginTop:8}}>{error}</p>}
        <p style={{textAlign:'center', marginTop:12, fontSize:13}}>
          <button type="button" onClick={() => { setMode('forgot'); setError('') }} className="link-btn" style={{minHeight:44, color:'var(--brand-slate)', textDecoration:'underline', fontWeight:500, fontSize:14}}>Forgot your password?</button>
        </p>
        <p style={{textAlign:'center', marginTop:4, fontSize:14, color:'var(--brand-slate)'}}>
          Not a member yet? <button type="button" className="link-btn" onClick={onSwitchToSignup}>Join free</button>
        </p>
      </div>
    </div>
  )
}

export function ResetPasswordModal() {
  const { updatePassword, setRecovering } = useAuth()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  async function handleSave() {
    if (password.length < 8) { setError('Use at least 8 characters.'); return }
    if (password !== confirm) { setError("Passwords don't match."); return }
    setLoading(true); setError('')
    try {
      await updatePassword(password)
      setDone(true)
    } catch (e) {
      setError(e.message || 'Could not update your password. Try the reset link again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-overlay">
      <div className="modal">
        {done ? (
          <div style={{textAlign:'center', padding:'12px 0'}}>
            <CheckCircle2 size={48} strokeWidth={1.5} color="var(--success)" style={{marginBottom:16}} />
            <div className="modal-title" style={{paddingRight:0}}>Password updated.</div>
            <div className="modal-sub" style={{marginBottom:0}}>You're logged in. See you Saturday.</div>
            <button className="btn btn-primary btn-full btn-lg" style={{marginTop:24}} onClick={() => setRecovering(false)}>Let's go</button>
          </div>
        ) : (
          <>
            <div className="modal-title">Choose a new password.</div>
            <div className="modal-sub">At least 8 characters.</div>
            <div className="form-group">
              <label className="form-label" htmlFor="rp-pw">New password</label>
              <input id="rp-pw" className="form-input" type="password" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} />
            </div>
            <div className="form-group" style={{marginBottom:24}}>
              <label className="form-label" htmlFor="rp-pw2">Confirm new password</label>
              <input id="rp-pw2" className="form-input" type="password" autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSave()} />
            </div>
            <button className="btn btn-primary btn-full btn-lg" onClick={handleSave} disabled={loading}>
              {loading ? <span className="spinner"/> : 'Save new password'}
            </button>
            {error && <p className="form-error" style={{marginTop:8}}>{error}</p>}
          </>
        )}
      </div>
    </div>
  )
}
