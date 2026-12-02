// src/lib/track.js
//
// Tiny first-party analytics. Records page views and key actions in the
// Supabase `site_events` table (only admins can read it). No cookies, no
// third-party scripts. Failures are ignored so tracking can never break a page.

import { supabase } from './supabase'

const SESSION_KEY = 'daddurday_session'

function sessionId() {
  try {
    let id = sessionStorage.getItem(SESSION_KEY)
    if (!id) {
      id = Math.random().toString(36).slice(2) + Date.now().toString(36)
      sessionStorage.setItem(SESSION_KEY, id)
    }
    return id
  } catch {
    return null
  }
}

export async function track(event, meta = null) {
  try {
    const { data } = await supabase.auth.getSession()
    const memberId = data?.session?.user?.id ?? null
    const ref = document.referrer && !document.referrer.startsWith(window.location.origin)
      ? document.referrer.slice(0, 500)
      : null
    const params = new URLSearchParams(window.location.search)
    const utm = ['utm_source', 'utm_medium', 'utm_campaign']
      .filter(k => params.get(k))
      .reduce((o, k) => ({ ...o, [k]: params.get(k).slice(0, 100) }), {})
    const fullMeta = { ...(meta || {}), ...utm }

    // A member row may not exist yet right after signup; fall back to anonymous.
    let { error } = await supabase.from('site_events').insert({
      event,
      path: window.location.pathname.slice(0, 300),
      referrer: ref,
      session_id: sessionId(),
      member_id: memberId,
      meta: Object.keys(fullMeta).length ? fullMeta : null
    })
    if (error && memberId) {
      await supabase.from('site_events').insert({
        event,
        path: window.location.pathname.slice(0, 300),
        referrer: ref,
        session_id: sessionId(),
        meta: Object.keys(fullMeta).length ? fullMeta : null
      })
    }
  } catch {
    // never let analytics break the site
  }
}
