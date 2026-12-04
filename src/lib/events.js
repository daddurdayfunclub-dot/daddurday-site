// src/lib/events.js
// Shared event formatting, data loading and calendar export.

import { supabase } from './supabase'

export const LIVE_TRIBE = 'Orange County' // fallback label only

export const fmt = {
  dow: d => new Date(d).toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase(),
  day: d => String(new Date(d).getDate()).padStart(2, '0'),
  mon: d => new Date(d).toLocaleDateString('en-US', { month: 'short' }).toUpperCase(),
  time: d => new Date(d).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
  long: d => new Date(d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
  full: d => new Date(d).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }),
  dateKey: d => new Date(d).toLocaleDateString('en-CA')
}

export function timeRange(ev) {
  const start = fmt.time(ev.event_date)
  return ev.end_date ? `${start}–${fmt.time(ev.end_date)}` : start
}

export function ageRange(ev) {
  const min = ev.age_min ?? 0, max = ev.age_max ?? 18
  if (min <= 0 && max >= 18) return 'All ages'
  if (max >= 18) return `Ages ${min}+`
  return `Ages ${min}–${max}`
}

export function duration(ev) {
  if (!ev.end_date) return null
  const mins = Math.round((new Date(ev.end_date) - new Date(ev.event_date)) / 60000)
  if (mins < 60) return `${mins} min`
  const h = mins / 60
  return `${Number.isInteger(h) ? h : h.toFixed(1)} hour${h === 1 ? '' : 's'}`
}

// The next Saturday (today if it's Saturday)
export function nextSaturday() {
  const d = new Date()
  d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7))
  return d
}

// Upcoming active events plus public RSVP totals and host names
export async function loadEvents({ upcoming = true, tribeId = null } = {}) {
  let q = supabase.from('events').select('*, tribe:tribes(name, slug)').eq('is_active', true).eq('approval_status', 'approved').order('event_date', { ascending: true })
  if (upcoming) q = q.gte('event_date', new Date().toISOString())
  if (tribeId) q = q.eq('tribe_id', tribeId)
  const [{ data: events }, { data: counts }, { data: hosts }] = await Promise.all([
    q, supabase.rpc('event_rsvp_counts'), supabase.rpc('event_hosts')
  ])
  const c = Object.fromEntries((counts || []).map(r => [r.event_id, r]))
  const h = Object.fromEntries((hosts || []).map(r => [r.event_id, r]))
  return (events || []).map(e => decorate(e, c[e.id], h[e.id]))
}

export function decorate(ev, count, host) {
  const families = Number(count?.families || 0)
  const kids = Number(count?.kids || 0)
  const used = ev.capacity_unit === 'kids' ? kids : families
  const spotsLeft = ev.max_spots ? Math.max(ev.max_spots - used, 0) : null
  return { ...ev, families, kids, used, spotsLeft, isFull: spotsLeft === 0, isPast: new Date(ev.event_date) < new Date(), host }
}

// "3 spots left" (families) or "3 kid spots left"
export const spotsLabel = (ev, n = ev.spotsLeft) => `${n} ${ev.capacity_unit === 'kids' ? 'kid ' : ''}spot${n === 1 ? '' : 's'} left`

// .ics calendar file with real start/end in UTC and the visible venue
export function downloadIcs(ev) {
  const stamp = d => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const end = ev.end_date || new Date(new Date(ev.event_date).getTime() + 2 * 3600000).toISOString()
  const esc = s => String(s || '').replace(/\\/g, '\\\\').replace(/[,;]/g, m => '\\' + m).replace(/\n/g, '\\n')
  const url = `${window.location.origin}/events/${ev.id}`
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Daddurday Fun Club//Events//EN', 'BEGIN:VEVENT',
    `UID:${ev.id}@daddurday.com`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(ev.event_date)}`, `DTEND:${stamp(end)}`,
    `SUMMARY:${esc(ev.title)}`, `LOCATION:${esc([ev.location, ev.address].filter(Boolean).join(', '))}`,
    `DESCRIPTION:${esc((ev.description || '').slice(0, 500) + '\n\n' + url)}`, `URL:${url}`,
    'END:VEVENT', 'END:VCALENDAR'
  ].join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }))
  a.download = `${ev.title.replace(/[^\w]+/g, '-').toLowerCase()}.ics`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

export async function shareEvent(ev) {
  const url = `${window.location.origin}/events/${ev.id}`
  const data = { title: ev.title, text: `${ev.title} · ${fmt.long(ev.event_date)} with Daddurday Fun Club`, url }
  if (navigator.share) { try { await navigator.share(data); return 'shared' } catch { return null } }
  try { await navigator.clipboard.writeText(url); return 'copied' } catch { return null }
}

// Dates for a repeating event, as YYYY-MM-DD strings (local calendar days).
// weekly / biweekly step by 7 / 14 days; monthly keeps the same weekday slot
// ("2nd Saturday", or "last Saturday" when the first date is the month's last one).
export const REPEAT_LABEL = { weekly: 'Every week', biweekly: 'Every 2 weeks', monthly: 'Every month' }
export function repeatDates(dateStr, rule, count) {
  const [y, m, d] = dateStr.split('-').map(Number)
  const first = new Date(y, m - 1, d)
  const pad = n => String(n).padStart(2, '0')
  const iso = dt => `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`
  if (!rule) return [dateStr]
  const out = []
  const weekday = first.getDay(), nth = Math.ceil(d / 7)
  const daysIn = (yy, mm) => new Date(yy, mm + 1, 0).getDate()
  const isLast = d + 7 > daysIn(y, m - 1)
  for (let i = 0; i < count; i++) {
    if (i === 0) { out.push(dateStr); continue }
    if (rule === 'monthly') {
      const firstOfMonth = new Date(y, m - 1 + i, 1)
      const yy = firstOfMonth.getFullYear(), mm = firstOfMonth.getMonth()
      const offset = (weekday - firstOfMonth.getDay() + 7) % 7
      let day = 1 + offset + (Math.min(nth, 4) - 1) * 7
      if (isLast) while (day + 7 <= daysIn(yy, mm)) day += 7
      out.push(iso(new Date(yy, mm, day)))
    } else {
      out.push(iso(new Date(y, m - 1, d + i * (rule === 'biweekly' ? 14 : 7))))
    }
  }
  return out
}

// "$10", "$5 per kid" count as paid; "Free", "$0", empty do not
export const isPaidPrice = p => !!p && /[1-9]/.test(p) && !/^\s*free/i.test(p)

// Structured cost: price_amount + price_per. The price text ("$10 per family") is kept in sync for display.
export const PRICE_PER = { family: 'per family', kid: 'per kid', person: 'per person' }
export const money = n => `$${Number(n) % 1 ? Number(n).toFixed(2) : Number(n)}`
export const priceText = (amount, per) => (Number(amount) > 0 ? `${money(amount)} ${PRICE_PER[per] || PRICE_PER.family}` : 'Free')
export const isPaidEvent = ev => Number(ev?.price_amount) > 0 || isPaidPrice(ev?.price)
// What one RSVP owes at the door
export function amountOwed(ev, r) {
  const a = Number(ev?.price_amount)
  if (!(a > 0)) return null
  const kids = Number(r.kid_count) || 0, adults = Number(r.adult_count) || 1
  return ev.price_per === 'kid' ? a * kids : ev.price_per === 'person' ? a * (kids + adults) : a
}
