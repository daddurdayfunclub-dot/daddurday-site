import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { track } from './lib/track'
import { AuthProvider, useAuth } from './lib/AuthContext'
import Nav from './components/Nav'
import Footer from './components/Footer'
import { SignupModal, LoginModal, ResetPasswordModal } from './components/AuthModals'
import Home from './pages/Home'
import Events from './pages/Events'
import { BlogIndex, BlogPost } from './pages/Blog'
import Activities from './pages/Activities'
import About from './pages/About'
import Dashboard from './pages/Dashboard'
import Admin from './pages/Admin'
import './styles/global.css'

// On every page change: jump to the top and record a page view.
function RouteEffects() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
    track('page_view')
  }, [pathname])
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
        <Route path="/blog" element={<BlogIndex />} />
        <Route path="/blog/:slug" element={<BlogPost />} />
        <Route path="/activities" element={<Activities onSignupClick={openSignup} />} />
        <Route path="/about" element={<About onSignupClick={openSignup} />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="*" element={<div style={{textAlign:'center', padding:'80px 20px'}}><div style={{fontSize:64, marginBottom:16}}>🏕️</div><div style={{fontSize:24, fontWeight:600, marginBottom:8}}>Page not found</div><a href="/" className="btn btn-primary" style={{display:'inline-flex', marginTop:16}}>Back to home</a></div>} />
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
