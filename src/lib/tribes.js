// Tribes: data loading and helpers. Tribes live in the database; chiefs are
// members with role 'chief' whose home tribe is that tribe.
import { supabase } from './supabase'

export const STATS_MIN_MEMBERS = 10 // public counts appear once a tribe is this big

export async function loadTribes() {
  const [{ data: tribes }, { data: stats }, { data: chiefs }] = await Promise.all([
    supabase.from('tribes').select('*').order('name'),
    supabase.rpc('tribe_stats'),
    supabase.rpc('tribe_chiefs')
  ])
  const s = Object.fromEntries((stats || []).map(r => [r.tribe_id, r]))
  return (tribes || []).map(t => ({
    ...t,
    stats: s[t.id] || null,
    chiefs: (chiefs || []).filter(c => c.tribe_id === t.id)
  }))
}

export async function loadTribe(slug) {
  const all = await loadTribes()
  return all.find(t => t.slug === slug) || null
}

export const isLive = t => t?.status === 'live'
export const showStats = t => Number(t?.stats?.members || 0) >= STATS_MIN_MEMBERS

// Where a tribe is, for filtering: the state for US tribes, the country elsewhere.
export const areaOf = t => (t.country && t.country !== 'United States') ? t.country : (t.state || t.region || 'Other')

// Your home tribe first, then everything else A to Z.
export function sortTribes(tribes, myTribeId) {
  return [...(tribes || [])].sort((a, b) =>
    (b.id === myTribeId) - (a.id === myTribeId) || a.name.localeCompare(b.name))
}

// "Ben F." or null. Chiefs and the founder both lead as chief on a tribe page.
export const chiefLine = t => t.chiefs?.length ? t.chiefs.map(c => c.chief_name).join(', ') : null
