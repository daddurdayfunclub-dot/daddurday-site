import { useState, useEffect, lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { track } from './lib/track'
import { AuthProvider, useAuth } from './lib/AuthContext'
import Nav from './components/Nav'
import Footer from './components/Footer'
import { SignupModal, LoginModal, ResetPasswordModal } from './components/AuthModals'
import Home from './pages/Home'
import Events from './pages/Events'
import EventDetail from './pages/EventDetail'
import HostEvent from './pages/HostEvent'
import { BlogIndex, BlogPost, BlogRedirect } from './pages/Blog'
import Contact from './pages/Contact'
import MemberProfile from './pages/MemberProfile'
import CheckIn from './pages/CheckIn'
import Activities from './pages/Activities'
import ActivityGuide from './pages/ActivityGuide'
import About from './pages/About'
import Tribes from './pages/Tribes'
import TribePage from './pages/TribePage'
import Dashboard from './pages/Dashboard'
import { CodeOfConduct, Privacy, Terms } from './pages/Legal'
import './styles/global.css'

// Admin (and its editor) loads only when an admin opens it, keeping the site fast for everyone else
const Admin = lazy(() => import('./pages/Admin'))

const TITLES = {
  '/': 'Daddurday Fun Club | Saturdays are Daddurdays',
  '/events': 'Upcoming Events | Daddurday Fun Club',
  '/events/new': 'Host an Event | Daddurday Fun Club',
  '/activities': 'Activity Guides | Daddurday Fun Club',
  '/journal': 'Journal | Daddurday Fun Club',
  '/contact': 'Contact | Daddurday Fun Club',
  '/our-story': 'Our Story | Daddurday Fun Club',
  '/tribes': 'Tribes | Daddurday Fun Club',
  '/dashboard': 'My Dashboard | Daddurday Fun Club',
  '/admin': 'Admin | Daddurday Fun Club',
  '/code-of-conduct': 'Code of Conduct | Daddurday Fun Club',
  '/privacy': 'Privacy Policy | Daddurday Fun Club',
  '/terms': 'Terms and Event Waiver | Daddurday Fun Club'
}

// On every page change: set the tab title, jump to the top (unless it's a
// #section link), and record a page view.
function RouteEffects() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (TITLES[pathname]) document.title = TITLES[pathname]
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
    else window.scrollTo(0, 0)
    track('page_view')
  }, [pathname, hash])
  return null
}

function AppContent() {
  const [showSignup, setShowSignup] = useState(false)
  const [showLogin, setShowLogin] = useState(false)
  const { recovering } = useAuth()
  const openSignup = () => { setShowLogin(false); setShowSignup(true); track('signup_open') }
  const openLogin = () => { setShowSignup(false); setShowLogin(true) }

  return (
    <>
      <RouteEffects />
      <Nav onSignupClick={openSignup} onLoginClick={openLogin} />
      <Routes>
        <Route path="/" element={<Home onSignupClick={openSignup} />} />
        <Route path="/events" element={<Events onSignupClick={openSignup} />} />
        <Route path="/events/new" element={<HostEvent onSignupClick={openSignup} onLoginClick={openLogin} />} />
        <Route path="/events/:id/checkin" element={<CheckIn />} />
        <Route path="/events/:id" element={<EventDetail onSignupClick={openSignup} onLoginClick={openLogin} />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/members/:id" element={<MemberProfile onSignupClick={() => setShowSignup(true)} onLoginClick={() => setShowLogin(true)} />} />
        <Route path="/journal" element={<BlogIndex />} />
        <Route path="/journal/:slug" element={<BlogPost />} />
        <Route path="/blog" element={<BlogRedirect />} />
        <Route path="/blog/:slug" element={<BlogRedirect />} />
        <Route path="/activities" element={<Activities onSignupClick={openSignup} />} />
        <Route path="/activities/:id" element={<ActivityGuide onSignupClick={openSignup} />} />
        <Route path="/our-story" element={<About onSignupClick={openSignup} />} />
        <Route path="/about" element={<Navigate to="/our-story" replace />} />
        <Route path="/tribes" element={<Tribes onSignupClick={openSignup} />} />
        <Route path="/tribes/:slug" element={<TribePage onSignupClick={openSignup} />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/code-of-conduct" element={<CodeOfConduct />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/admin" element={<Suspense fallback={<div className="loading-center"><div className="spinner" style={{borderTopColor:'var(--navy)'}}/></div>}><Admin /></Suspense>} />
        <Route path="*" element={<div className="section"><div className="section-inner"><div className="eyebrow slash-eyebrow">404</div><h1 className="display" style={{ fontSize: 'var(--fs-h1)', lineHeight: 'var(--lh-h1)', margin: '12px 0' }}>Wrong trail.</h1><p style={{ fontSize: 19, color: 'var(--brand-slate)', marginBottom: 24 }}>That page doesn't exist. Let's get you back to Saturday.</p><a href="/" className="btn btn-primary">Back to home</a></div></div>} />
      </Routes>
      <Footer onSignupClick={openSignup} />
      {showSignup && <SignupModal onClose={() => setShowSignup(false)} onSwitchToLogin={openLogin} />}
      {recovering && <ResetPasswordModal />}
      {showLogin && <LoginModal onClose={() => setShowLogin(false)} onSwitchToSignup={openSignup} />}
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </BrowserRouter>
  )
}
