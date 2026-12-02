// Shared helpers for activity guides (library cards, guide page, saves)
import { supabase } from './supabase'

export function activityFacts(a) {
  const ages = a.age_min != null && a.age_max != null ? `Ages ${a.age_min}–${a.age_max}` : null
  return [ages, a.duration, a.cost_estimate].filter(Boolean)
}

export async function loadSaved(userId) {
  if (!userId) return []
  const { data } = await supabase.from('saved_activities').select('activity_id').eq('member_id', userId)
  return (data || []).map(s => s.activity_id)
}

export async function toggleSaved(userId, activityId, isSaved) {
  if (!userId || !activityId) return isSaved
  if (isSaved) {
    const { error } = await supabase.from('saved_activities').delete().eq('member_id', userId).eq('activity_id', activityId)
    return error ? isSaved : false
  }
  const { error } = await supabase.from('saved_activities').insert({ member_id: userId, activity_id: activityId })
  return error ? isSaved : true
}
