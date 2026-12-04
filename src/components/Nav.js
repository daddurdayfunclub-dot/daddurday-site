import { useState, useEffect, useRef } from 'react'
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { Menu, X, MessageCircle } from 'lucide-react'
import { useUnreadCount } from '../lib/messages'
import { useAuth } from '../lib/AuthContext'
import { isStaff } from '../lib/roles'
import logo from '../brand/horizontal-primary.svg'

const LINKS = [['/events', 'Events'], ['/activities', 'Activities'], ['/tribes', 'Tribes'], ['/our-story', 'Our story']]

export default function Nav({ onSignupClick, onLoginClick }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { user, member, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const trigger = useRef(null)

  // Close the drawer on navigation and on Escape; return focus to the button
  useEffect(() => { setMenuOpen(false) }, [location.pathname])
  useEffect(() => {
    if (!menuOpen) return
    const onKey = e => { if (e.key === 'Escape') { setMenuOpen(false); trigger.current?.focus() } }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [menuOpen])

  async function handleSignOut() {
    setMenuOpen(false)
    await signOut()
    navigate('/')
  }
  const firstName = (member?.first_name || '').split(' ')[0]
  const unread = useUnreadCount(user)

  return (
    <>
      <header className="nav">
        <div className="nav-inner">
          <Link to="/" className="nav-logo" aria-label="Daddurday Fun Club home">
            <img src={logo} alt="Daddurday Fun Club" width="166" height="38" />
          </Link>
          <nav className="nav-links" aria-label="Main">
            {LINKS.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
            {member?.tribe && <NavLink to={`/tribes/${member.tribe.slug}`}>My tribe</NavLink>}
          </nav>
          <div className="nav-right">
            {user ? (
              <>
                {isStaff(member) && <Link to="/admin" className="nav-login nav-hide-mobile">Admin</Link>}
                <Link to="/messages" className="nav-dm" aria-label={unread ? `Messages, ${unread} unread` : 'Messages'}>
                  <MessageCircle size={22} strokeWidth={2} />{unread > 0 && <span className="dm-badge">{unread > 9 ? '9+' : unread}</span>}
                </Link>
                <Link to="/dashboard" className="btn btn-secondary btn-sm">{firstName ? `Hi, ${firstName}` : 'My dashboard'}</Link>
                <button onClick={handleSignOut} className="nav-login nav-hide-mobile">Sign out</button>
              </>
            ) : (
              <>
                <button onClick={onLoginClick} className="nav-login nav-hide-mobile">Log in</button>
                <button onClick={onSignupClick} className="btn btn-primary btn-sm">Join free</button>
              </>
            )}
            <button ref={trigger} className="hamburger" onClick={() => setMenuOpen(o => !o)}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} aria-controls="mobile-menu">
              {menuOpen ? <X size={26} strokeWidth={2} /> : <Menu size={26} strokeWidth={2} />}
            </button>
          </div>
        </div>
      </header>
      {menuOpen && (
        <nav id="mobile-menu" className="mobile-menu" aria-label="Menu">
          {member?.tribe && <Link to={`/tribes/${member.tribe.slug}`}>My tribe · {member.tribe.name}</Link>}
          {LINKS.map(([to, label]) => <Link key={to} to={to}>{label}</Link>)}
          <Link to="/journal">Journal</Link>
          {user ? (
            <>
              <Link to="/dashboard">My dashboard</Link>
              <Link to="/messages">Messages{unread > 0 ? ` (${unread})` : ''}</Link>
              {isStaff(member) && <Link to="/admin">Admin</Link>}
              <button onClick={handleSignOut}>Sign out</button>
            </>
          ) : (
            <>
              <button onClick={() => { setMenuOpen(false); onLoginClick() }}>Log in</button>
              <button onClick={() => { setMenuOpen(false); onSignupClick() }} style={{ color: 'var(--accent-text)' }}>Join free</button>
            </>
          )}
        </nav>
      )}
    </>
  )
}
