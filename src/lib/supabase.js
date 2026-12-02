// src/lib/supabase.js
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://zptrfhiigxubruldlzan.supabase.co'
const SUPABASE_ANON_KEY = 'sb_publishable_-wkAdNp-bJ10jNa8u_PHXw_oZAuugpO'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
