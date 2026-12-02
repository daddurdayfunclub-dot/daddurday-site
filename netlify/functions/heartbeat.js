// netlify/functions/heartbeat.js
//
// Purpose: keep the Supabase free-tier project from auto-pausing due to
// inactivity. Does one tiny, read-only query against a public table and
// returns { ok: true }. Never inserts/updates/deletes anything.
//
// Uses environment variables set in the Netlify dashboard (Site settings
// > Environment variables) — NOT hardcoded, and NOT the service-role key.
// Only the anon/publishable key is used here, same as the website itself
// uses in the browser, so nothing more sensitive is exposed than already is.

const { createClient } = require('@supabase/supabase-js')

exports.handler = async function () {
  try {
    const supabaseUrl = process.env.SUPABASE_URL
    const supabaseAnonKey = process.env.SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
      return {
        statusCode: 500,
        body: JSON.stringify({ ok: false, error: 'Missing Supabase environment variables' })
      }
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey)

    // One small, harmless read — at most 1 row, from a public table.
    // 'events' is readable by anyone (public select policy already in place).
    const { error } = await supabase
      .from('events')
      .select('id')
      .limit(1)

    if (error) {
      return {
        statusCode: 500,
        body: JSON.stringify({ ok: false, error: error.message })
      }
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: true })
    }
  } catch (e) {
    return {
      statusCode: 500,
      body: JSON.stringify({ ok: false, error: e.message })
    }
  }
}
