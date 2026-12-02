import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext'
import { isStaff } from '../lib/roles'

export default function Nav({ onSignupClick, onLoginClick }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { user, member, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const isActive = (path) => location.pathname === path ? 'active' : ''

  async function handleSignOut() {
    await signOut()
    navigate('/')
    setMenuOpen(false)
  }

  return (
    <>
      <nav className="nav">
        <Link to="/" className="nav-logo">
          <div className="nav-logo-icon">🏕️</div>
          <div className="nav-logo-text"><span>Daddurday</span> Fun Club</div>
        </Link>
        <div className="nav-links">
          <Link to="/events" className={isActive('/events')}>Events</Link>
          <Link to="/activities" className={isActive('/activities')}>Activities</Link>
          <Link to="/blog" className={isActive('/blog')}>Blog</Link>
          <Link to="/about" className={isActive('/about')}>About</Link>
        </div>
        <div className="nav-right">
          {user ? (
            <>
              {isStaff(member) && (
                <Link to="/admin" className="btn btn-sm nav-admin" style={{color:'var(--amber)', border:'1.5px solid rgba(245,166,35,0.5)', background:'transparent'}}>Admin</Link>
              )}
              <Link to="/dashboard" className="btn btn-secondary btn-sm" style={{color:'rgba(255,255,255,0.8)', borderColor:'rgba(255,255,255,0.2)'}}>
                👋 {member?.first_name || 'Dashboard'}
              </Link>
              <button onClick={handleSignOut} className="btn btn-primary btn-sm">Sign out</button>
            </>
          ) : (
            <>
              <button onClick={onLoginClick} className="btn btn-sm" style={{color:'rgba(255,255,255,0.7)', background:'transparent', border:'none'}}>Log in</button>
              <button onClick={onSignupClick} className="btn btn-primary btn-sm">Join Free</button>
            </>
          )}
          <button className={`hamburger${menuOpen ? ' open' : ''}`} onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen}>
            <span/><span/><span/>
          </button>
        </div>
      </nav>
      <div className={`mobile-menu${menuOpen ? ' open' : ''}`}>
        <Link to="/events" onClick={() => setMenuOpen(false)}>Events</Link>
        <Link to="/activities" onClick={() => setMenuOpen(false)}>Activities</Link>
        <Link to="/blog" onClick={() => setMenuOpen(false)}>Blog</Link>
        <Link to="/about" onClick={() => setMenuOpen(false)}>About Us</Link>
        {user ? (
          <>
            <Link to="/dashboard" onClick={() => setMenuOpen(false)}>My Dashboard</Link>
            {isStaff(member) && <Link to="/admin" onClick={() => setMenuOpen(false)} style={{color:'var(--amber)'}}>Admin</Link>}
            <button onClick={handleSignOut} style={{color:'var(--amber)'}}>Sign Out</button>
          </>
        ) : (
          <>
            <button onClick={() => { onLoginClick(); setMenuOpen(false); }}>Log In</button>
            <button onClick={() => { onSignupClick(); setMenuOpen(false); }} style={{color:'var(--amber)', fontWeight:600}}>Join Free →</button>
          </>
        )}
      </div>
    </>
  )
}
