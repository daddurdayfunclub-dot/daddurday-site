// "Add Daddurday to your home screen" tip. Phones only; hidden once installed or dismissed.
import { useEffect, useState } from 'react'
import { X, Share, PlusSquare } from 'lucide-react'
import mark from '../brand/mark-primary.svg'

const KEY = 'dd_install_tip_dismissed'
const isStandalone = () => window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent)
const isPhone = () => /android|iphone|ipad|ipod/i.test(navigator.userAgent)

export default function InstallTip() {
  const [show, setShow] = useState(false)
  const [prompt, setPrompt] = useState(null) // Android/Chrome install prompt

  useEffect(() => {
    let dismissed = false
    try { dismissed = localStorage.getItem(KEY) === '1' } catch {}
    if (dismissed || isStandalone() || !isPhone()) return
    setShow(true)
    const onPrompt = e => { e.preventDefault(); setPrompt(e) }
    window.addEventListener('beforeinstallprompt', onPrompt)
    return () => window.removeEventListener('beforeinstallprompt', onPrompt)
  }, [])

  function dismiss() { setShow(false); try { localStorage.setItem(KEY, '1') } catch {} }
  async function install() { prompt.prompt(); const r = await prompt.userChoice; if (r?.outcome === 'accepted') dismiss() }

  if (!show) return null
  return (
    <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', marginTop: 24, padding: '16px 16px 16px 14px', background: 'var(--surface-white)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius)', position: 'relative' }}>
      <img src={mark} alt="" width="44" height="24" style={{ width: 44, height: 'auto', marginTop: 4, flexShrink: 0 }} />
      <div style={{ flex: 1, paddingRight: 28 }}>
        <div style={{ fontWeight: 700, fontSize: 16 }}>Put Daddurday on your home screen</div>
        {prompt
          ? <><p style={{ fontSize: 14, color: 'var(--brand-slate)', margin: '4px 0 10px' }}>It opens like an app, one tap from your Saturday.</p>
              <button className="btn btn-primary btn-sm" onClick={install}>Add to home screen</button></>
          : isIOS()
            ? <p style={{ fontSize: 14, color: 'var(--brand-slate)', marginTop: 4, lineHeight: 1.6 }}>
                In Safari, tap <Share size={16} strokeWidth={2} style={{ verticalAlign: '-3px' }} aria-label="Share" /> <strong>Share</strong>, then <PlusSquare size={16} strokeWidth={2} style={{ verticalAlign: '-3px' }} aria-hidden="true" /> <strong>Add to Home Screen</strong>.
              </p>
            : <p style={{ fontSize: 14, color: 'var(--brand-slate)', marginTop: 4 }}>Open your browser menu and tap <strong>Add to Home screen</strong>.</p>}
      </div>
      <button onClick={dismiss} aria-label="Dismiss" style={{ position: 'absolute', top: 6, right: 6, width: 44, height: 44, border: 'none', background: 'none', cursor: 'pointer', color: 'var(--brand-slate)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={18} strokeWidth={2} /></button>
    </div>
  )
}
