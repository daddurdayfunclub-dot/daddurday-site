import { Link } from 'react-router-dom'
import logo from '../brand/horizontal-reverse.svg'

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <Link to="/" aria-label="Daddurday Fun Club home"><img src={logo} alt="Daddurday Fun Club" width="166" height="38" style={{ height: 38, width: 'auto', display: 'block' }} /></Link>
        <div>
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>Saturdays are Daddurdays.</div>
          <div style={{ fontSize: 15, color: 'rgba(246,241,232,0.8)' }}>More time together. More things to do. A local community for dads and kids.</div>
        </div>
        <nav aria-label="Footer" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Link to="/events">Events</Link>
          <Link to="/activities">Activities</Link>
          <Link to="/journal">Journal</Link>
          <Link to="/code-of-conduct">Code of conduct</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms and waiver</Link>
          <a href="mailto:daddurdayfunclub@gmail.com">Contact</a>
        </nav>
      </div>
      <div style={{ maxWidth: 'var(--content-max)', margin: '40px auto 0', fontSize: 13, color: 'rgba(246,241,232,0.6)' }}>
        © {new Date().getFullYear()} Daddurday Fun Club
      </div>
    </footer>
  )
}
