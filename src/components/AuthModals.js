import { useState } from 'react'
import { useAuth } from '../lib/AuthContext'
import { track } from '../lib/track'

export function SignupModal({ onClose, onSwitchToLogin }) {
  const { signUp } = useAuth()
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    firstName: '', email: '', password: '', city: '',
    howHeard: '', favoriteActivity: '',
    kids: [{ name: '', age: '' }]
  })

  const update = (field, value) => setForm(f => ({ ...f, [field]: value }))
  const updateKid = (i, field, value) => {
    const kids = [...form.kids]
    kids[i][field] = value
    setForm(f => ({ ...f, kids }))
  }
  const addKid = () => setForm(f => ({ ...f, kids: [...f.kids, { name: '', age: '' }] }))
  const removeKid = (i) => setForm(f => ({ ...f, kids: f.kids.filter((_, idx) => idx !== i) }))

  async function handleSubmit() {
    setLoading(true); setError('')
    try {
      const result = await signUp({
        email: form.email, password: form.password,
        firstName: form.firstName, city: form.city,
        howHeard: form.howHeard, favoriteActivity: form.favoriteActivity,
        kidsData: form.kids
      })
      track('signup_submit', { kids: form.kids.length, how_heard: form.howHeard || null })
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
        <button className="modal-close" onClick={onClose}>✕</button>
        {step === 1 && (
          <>
            <div className="modal-title">Join the Club 🏕️</div>
            <div className="modal-sub">Create your free Daddurday account</div>
            <div className="form-group">
              <label className="form-label">Your first name *</label>
              <input className="form-input" placeholder="Ben" value={form.firstName} onChange={e => update('firstName', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Email address *</label>
              <input className="form-input" type="email" placeholder="ben@email.com" value={form.email} onChange={e => update('email', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Password *</label>
              <input className="form-input" type="password" placeholder="At least 8 characters" value={form.password} onChange={e => update('password', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">City / Neighborhood *</label>
              <input className="form-input" placeholder="Dana Point" value={form.city} onChange={e => update('city', e.target.value)} />
            </div>
            <button className="btn btn-primary btn-full btn-lg"
              onClick={() => { if (form.firstName && form.email && form.password && form.city) setStep(2); else setError('Please fill out all required fields.') }}>
              Continue →
            </button>
            {error && <p className="form-error" style={{marginTop:8}}>{error}</p>}
            <p style={{textAlign:'center', marginTop:16, fontSize:13, color:'var(--muted)'}}>
              Already a member? <a onClick={onSwitchToLogin} style={{color:'var(--amber)', cursor:'pointer', fontWeight:600}}>Log in</a>
            </p>
          </>
        )}
        {step === 2 && (
          <>
            <div className="modal-title">Your Kids 👧👦</div>
            <div className="modal-sub">Tell us about the crew (age is required, name is optional)</div>
            {form.kids.map((kid, i) => (
              <div key={i} style={{display:'grid', gridTemplateColumns:'1fr 80px 32px', gap:8, marginBottom:10, alignItems:'end'}}>
                <div className="form-group" style={{marginBottom:0}}>
                  {i === 0 && <label className="form-label">Kid's name (optional)</label>}
                  <input className="form-input" placeholder="Name" value={kid.name} onChange={e => updateKid(i, 'name', e.target.value)} />
                </div>
                <div className="form-group" style={{marginBottom:0}}>
                  {i === 0 && <label className="form-label">Age *</label>}
                  <input className="form-input" type="number" placeholder="Age" min="1" max="17" value={kid.age} onChange={e => updateKid(i, 'age', e.target.value)} />
                </div>
                {i > 0 && <button onClick={() => removeKid(i)} style={{background:'var(--red-bg)', color:'var(--red)', border:'none', borderRadius:8, cursor:'pointer', height:44, fontSize:16}}>✕</button>}
              </div>
            ))}
            <button onClick={addKid} className="btn btn-secondary btn-sm" style={{marginBottom:20}}>+ Add another kid</button>
            <div className="form-group">
              <label className="form-label">Favorite activity to do together</label>
              <input className="form-input" placeholder="Hiking, building things, cooking..." value={form.favoriteActivity} onChange={e => update('favoriteActivity', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">How did you hear about Daddurday?</label>
              <select className="form-select" value={form.howHeard} onChange={e => update('howHeard', e.target.value)}>
                <option value="">Select one...</option>
                <option>A friend</option><option>Instagram</option><option>Google search</option><option>At an event</option><option>Other</option>
              </select>
            </div>
            <div style={{display:'flex', gap:10}}>
              <button className="btn btn-secondary btn-lg" style={{flex:1}} onClick={() => setStep(1)}>← Back</button>
              <button className="btn btn-primary btn-lg" style={{flex:2}} onClick={handleSubmit} disabled={loading}>
                {loading ? <span className="spinner"/> : "Let's go! 🏕️"}
              </button>
            </div>
            {error && <p className="form-error" style={{marginTop:8}}>{error}</p>}
          </>
        )}
        {step === 3 && (
          <div style={{textAlign:'center', padding:'12px 0'}}>
            <div style={{fontSize:48, marginBottom:16}}>📬</div>
            <div className="modal-title">Check your email!</div>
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
          <button className="modal-close" onClick={onClose} aria-label="Close">✕</button>
          {mode === 'forgot' ? (
            <>
              <div className="modal-title">Reset your password</div>
              <div className="modal-sub">Enter the email you signed up with and we'll send you a link to choose a new password.</div>
              <div className="form-group" style={{marginBottom:24}}>
                <label className="form-label">Email address</label>
                <input className="form-input" type="email" autoComplete="email" placeholder="you@email.com" value={form.email}
                  onChange={e => setForm(f => ({...f, email: e.target.value}))}
                  onKeyDown={e => e.key === 'Enter' && handleReset()} />
              </div>
              <button className="btn btn-primary btn-full btn-lg" onClick={handleReset} disabled={loading}>
                {loading ? <span className="spinner"/> : 'Send reset link'}
              </button>
              {error && <p className="form-error" style={{marginTop:8}}>{error}</p>}
              <p style={{textAlign:'center', marginTop:16, fontSize:13, color:'var(--muted)'}}>
                <button type="button" onClick={() => { setMode('login'); setError('') }} style={{background:'none', border:'none', color:'var(--amber)', cursor:'pointer', fontWeight:600, fontFamily:'inherit', fontSize:13}}>← Back to log in</button>
              </p>
            </>
          ) : (
            <div style={{textAlign:'center', padding:'12px 0'}}>
              <div style={{fontSize:48, marginBottom:16}}>📬</div>
              <div className="modal-title">Check your email</div>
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
        <button className="modal-close" onClick={onClose}>✕</button>
        <div className="modal-title">Welcome back 👋</div>
        <div className="modal-sub">Log in to your Daddurday account</div>
        <div className="form-group">
          <label className="form-label">Email address</label>
          <input className="form-input" type="email" placeholder="ben@email.com" value={form.email} onChange={e => setForm(f => ({...f, email: e.target.value}))} />
        </div>
        <div className="form-group" style={{marginBottom:24}}>
          <label className="form-label">Password</label>
          <input className="form-input" type="password" placeholder="Your password" value={form.password} onChange={e => setForm(f => ({...f, password: e.target.value}))}
            onKeyDown={e => e.key === 'Enter' && handleLogin()} />
        </div>
        <button className="btn btn-primary btn-full btn-lg" onClick={handleLogin} disabled={loading}>
          {loading ? <span className="spinner"/> : 'Log in'}
        </button>
        {error && <p className="form-error" style={{marginTop:8}}>{error}</p>}
        <p style={{textAlign:'center', marginTop:12, fontSize:13}}>
          <button type="button" onClick={() => { setMode('forgot'); setError('') }} style={{background:'none', border:'none', color:'var(--muted)', cursor:'pointer', textDecoration:'underline', fontFamily:'inherit', fontSize:13}}>Forgot your password?</button>
        </p>
        <p style={{textAlign:'center', marginTop:8, fontSize:13, color:'var(--muted)'}}>
          Not a member yet? <a onClick={onSwitchToSignup} style={{color:'var(--amber)', cursor:'pointer', fontWeight:600}}>Join free</a>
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
            <div style={{fontSize:48, marginBottom:16}}>✅</div>
            <div className="modal-title">Password updated</div>
            <div className="modal-sub" style={{marginBottom:0}}>You're logged in. See you Saturday.</div>
            <button className="btn btn-primary btn-full btn-lg" style={{marginTop:24}} onClick={() => setRecovering(false)}>Let's go</button>
          </div>
        ) : (
          <>
            <div className="modal-title">Choose a new password</div>
            <div className="modal-sub">At least 8 characters.</div>
            <div className="form-group">
              <label className="form-label">New password</label>
              <input className="form-input" type="password" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} />
            </div>
            <div className="form-group" style={{marginBottom:24}}>
              <label className="form-label">Confirm new password</label>
              <input className="form-input" type="password" autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)}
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
