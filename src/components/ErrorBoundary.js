// Safety net: if a page crashes, show a friendly message instead of a blank screen.
// After a new version goes live, an open tab may ask for files that no longer exist;
// in that case reload once to pick up the new version.
import { Component } from 'react'

export default class ErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { failed: false } }
  static getDerivedStateFromError() { return { failed: true } }
  // Once the page has loaded fine for a few seconds, allow a future one-time reload again
  componentDidMount() { this.t = setTimeout(() => { try { sessionStorage.removeItem('dd_reloaded') } catch { /* ignore */ } }, 8000) }
  componentWillUnmount() { clearTimeout(this.t) }
  componentDidCatch(error) {
    const stale = /ChunkLoadError|Loading chunk|Loading CSS chunk|dynamically imported module/i.test(String(error?.message || error))
    let reloaded = false
    try { reloaded = sessionStorage.getItem('dd_reloaded') === '1' } catch { /* ignore */ }
    if (stale && !reloaded) {
      try { sessionStorage.setItem('dd_reloaded', '1') } catch { /* ignore */ }
      window.location.reload()
    }
  }
  componentDidUpdate(prev) { if (prev.resetKey !== this.props.resetKey && this.state.failed) this.setState({ failed: false }) }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="section"><div className="section-inner" style={{ maxWidth: 640 }}>
        <div className="eyebrow slash-eyebrow">Something went wrong</div>
        <h1 className="display" style={{ fontSize: 'clamp(40px,6vw,64px)', lineHeight: 1, margin: '12px 0' }}>Flat tire.</h1>
        <p style={{ fontSize: 18, color: 'var(--brand-slate)', marginBottom: 24 }}>This page hit a snag. Reloading usually fixes it. If it keeps happening, let us know.</p>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={() => window.location.reload()}>Reload</button>
          <a className="btn btn-secondary" href="/contact">Contact us</a>
        </div>
      </div></div>
    )
  }
}
