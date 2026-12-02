// src/lib/kids.js
// Helpers for kids' ages. We store birth month + year (not a fixed age),
// so ages stay correct as time passes. Older records may only have `age`.

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function birthYearOptions() {
  const now = new Date().getFullYear()
  return Array.from({ length: 19 }, (_, i) => now - i) // this year back 18 years
}

export function ageOf(kid) {
  if (kid?.birth_year) {
    const now = new Date()
    let age = now.getFullYear() - kid.birth_year
    if (kid.birth_month && now.getMonth() + 1 < kid.birth_month) age -= 1
    return Math.max(age, 0)
  }
  return kid?.age ?? null
}

export function ageLabel(kid) {
  const a = ageOf(kid)
  if (a === null || a === undefined) return 'Age not set'
  if (a === 0) return 'Under 1'
  return `Age ${a}`
}

// Oldest first
export function sortKids(kids = []) {
  return [...kids].sort((a, b) => (ageOf(b) ?? -1) - (ageOf(a) ?? -1))
}
