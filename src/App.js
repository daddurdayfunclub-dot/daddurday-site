import { useState, useEffect, useLayoutEffect, useRef, lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigationType } from 'react-router-dom'
import { track } from './lib/track'
import { AuthProvider, useAuth } from './lib/AuthContext'
import Nav from './components/Nav'
import Footer from './components/Footer'
import ErrorBoundary from './components/ErrorBoundary'
import { SignupModal, LoginModal, ResetPasswordModal } from './components/AuthModals'
import Home from './pages/Home'
import Events from './pages/Events'
import EventDetail from './pages/EventDetail'
const HostEvent = lazy(() => import('./pages/HostEvent'))
const BlogIndex = lazy(() => import('./pages/Blog').then(m => ({ default: m.BlogIndex })))
const BlogPost = lazy(() => import('./pages/Blog').then(m => ({ default: m.BlogPost })))
const BlogRedirect = lazy(() => import('./pages/Blog').then(m => ({ default: m.BlogRedirect })))
const Contact = lazy(() => import('./pages/Contact'))
const MemberProfile = lazy(() => import('./pages/MemberProfile'))
const CheckIn = lazy(() => import('./pages/CheckIn'))
const Messages = lazy(() => import('./pages/Messages'))
const Activities = lazy(() => import('./pages/Activities'))
const ActivityGuide = lazy(() => import('./pages/ActivityGuide'))
const About = lazy(() => import('./pages/About'))
const Tribes = lazy(() => import('./pages/Tribes'))
const TribePage = lazy(() => import('./pages/TribePage'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const CodeOfConduct = lazy(() => import('./pages/Legal').then(m => ({ default: m.CodeOfConduct })))
const Privacy = lazy(() => import('./pages/Legal').then(m => ({ default: m.Privacy })))
const Terms = lazy(() => import('./pages/Legal').then(m => ({ default: m.Terms })))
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

// On every page change: set the tab title, start at the top (or at a #section),
// and record a page view. Going Back returns to where you were on the previous page.
// Filter changes on the same page (like ?category=) keep your place.
const scrollMemory = {}
function jumpTo(y) {
  const root = document.documentElement
  const prev = root.style.scrollBehavior
  root.style.scrollBehavior = 'auto' // the site scrolls smoothly for in-page links; page changes should jump
  window.scrollTo(0, y)
  root.style.scrollBehavior = prev
}
function RouteEffects() {
  const { pathname, hash, key } = useLocation()
  const navType = useNavigationType()
  const keyRef = useRef(key)
  const prevPath = useRef(null)

  useEffect(() => {
    try { window.history.scrollRestoration = 'manual' } catch { /* older browsers */ }
    const onScroll = () => { scrollMemory[keyRef.current] = window.scrollY }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useLayoutEffect(() => {
    keyRef.current = key
    const newPage = prevPath.current !== pathname
    prevPath.current = pathname
    if (TITLES[pathname]) document.title = TITLES[pathname]
    if (hash) { document.getElementById(hash.slice(1))?.scrollIntoView(); return }
    const saved = scrollMemory[key]
    if (navType === 'POP' && saved != null) {
      // Wait for the page to be tall enough (events load in), then restore
      const until = Date.now() + 1500
      const restore = () => {
        if (document.documentElement.scrollHeight >= saved + window.innerHeight || Date.now() > until) jumpTo(saved)
        else requestAnimationFrame(restore)
      }
      restore()
      return
    }
    if (newPage) jumpTo(0)
  }, [key]) // eslint-disable-line

  useEffect(() => { track('page_view') }, [pathname])
  return null
}

function AppContent() {
  const [showSignup, setShowSignup] = useState(false)
  const [showLogin, setShowLogin] = useState(false)
  const { recovering } = useAuth()
  const { pathname } = useLocation()
  const openSignup = () => { setShowLogin(false); setShowSignup(true); track('signup_open') }
  const openLogin = () => { setShowSignup(false); setShowLogin(true) }

  return (
    <>
      <RouteEffects />
      <Nav onSignupClick={openSignup} onLoginClick={openLogin} />
      <ErrorBoundary resetKey={pathname}>
      <Suspense fallback={<div className="loading-center"><div className="spinner" /></div>}>
      <Routes>
        <Route path="/" element={<Home onSignupClick={openSignup} />} />
        <Route path="/events" element={<Events onSignupClick={openSignup} />} />
        <Route path="/events/new" element={<HostEvent onSignupClick={openSignup} onLoginClick={openLogin} />} />
        <Route path="/events/:id/checkin" element={<CheckIn />} />
        <Route path="/events/:id" element={<EventDetail onSignupClick={openSignup} onLoginClick={openLogin} />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/messages" element={<Messages />} />
        <Route path="/messages/:memberId" element={<Messages />} />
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
      </Suspense>
      </ErrorBoundary>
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
