// netlify/functions/heartbeat.js
//
// Keeps the Supabase free-tier project from auto-pausing after a week of
// inactivity. Netlify runs this automatically once a day (see `config` below).
// It does one tiny read-only query against the public events table.
//
// The URL and publishable key are the same public values the website already
// ships to every browser, so nothing secret is stored here. Environment
// variables override them if they are ever set in Netlify.

const { createClient } = require('@supabase/supabase-js')

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://zptrfhiigxubruldlzan.supabase.co'
const SUPABASE_KEY = process.env.SUPABASE_ANON_KEY || 'sb_publishable_-wkAdNp-bJ10jNa8u_PHXw_oZAuugpO'

exports.handler = async function () {
  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)
    const { error } = await supabase.from('events').select('id').limit(1)
    if (error) {
      console.error('Heartbeat failed:', error.message)
      return { statusCode: 500, body: JSON.stringify({ ok: false, error: error.message }) }
    }
    console.log('Heartbeat ok', new Date().toISOString())
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: true, at: new Date().toISOString() })
    }
  } catch (e) {
    console.error('Heartbeat crashed:', e.message)
    return { statusCode: 500, body: JSON.stringify({ ok: false, error: e.message }) }
  }
}
