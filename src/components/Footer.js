import { Link } from 'react-router-dom'

export default function Footer({ onSignupClick }) {
  return (
    <footer style={{background:'#0f0f1e', padding:'clamp(32px,5vw,48px) 1.5rem', textAlign:'center'}}>
      <div style={{fontFamily:"'Bebas Neue', sans-serif", fontSize:22, color:'var(--amber)', letterSpacing:1, marginBottom:6}}>
        Daddurday Fun Club
      </div>
      <div style={{color:'rgba(255,255,255,0.3)', fontSize:13, marginBottom:20}}>
        Saturdays are Daddurdays.
      </div>
      <div style={{display:'flex', gap:'1.5rem', justifyContent:'center', flexWrap:'wrap', marginBottom:20}}>
        {[['/', 'Home'], ['/events', 'Events'], ['/activities', 'Activities'], ['/blog', 'Blog'], ['/about', 'About']].map(([path, label]) => (
          <Link key={path} to={path} style={{color:'rgba(255,255,255,0.35)', textDecoration:'none', fontSize:13}}>{label}</Link>
        ))}
      </div>
      <button onClick={onSignupClick} className="btn btn-primary btn-sm" style={{marginBottom:24}}>
        Join the Club — Free
      </button>
      <div style={{display:'flex', gap:'1.25rem', justifyContent:'center', flexWrap:'wrap', marginBottom:14}}>
        {[['/code-of-conduct', 'Code of Conduct'], ['/privacy', 'Privacy'], ['/terms', 'Terms and Waiver']].map(([path, label]) => (
          <Link key={path} to={path} style={{color:'rgba(255,255,255,0.45)', textDecoration:'none', fontSize:12}}>{label}</Link>
        ))}
      </div>
      <div style={{color:'rgba(255,255,255,0.35)', fontSize:11}}>
        © 2026 Daddurday Fun Club. All rights reserved.
      </div>
    </footer>
  )
}
