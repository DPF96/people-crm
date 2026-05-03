import type { Contact, Interaction, InteractionType } from './types'

const MS_PER_DAY = 86_400_000

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** Calendar days from dateStr (YYYY-MM-DD) to today, inclusive of "today" as end. */
export function daysSinceDate(dateStr: string, now = new Date()): number {
  const start = parseLocalDate(dateStr)
  start.setHours(0, 0, 0, 0)
  const end = new Date(now)
  end.setHours(0, 0, 0, 0)
  return Math.floor((end.getTime() - start.getTime()) / MS_PER_DAY)
}

export function lastInteractionDateForContact(
  contactId: string,
  interactions: Interaction[],
): string | null {
  const forContact = interactions.filter((i) => i.contactId === contactId)
  if (forContact.length === 0) return null
  return forContact.reduce((best, i) => (i.date > best ? i.date : best), forContact[0].date)
}

export type Health = 'green' | 'yellow' | 'red'

export function healthFromDaysSince(days: number | null): Health {
  if (days === null) return 'red'
  if (days < 30) return 'green'
  if (days <= 90) return 'yellow'
  return 'red'
}

export function sortContactsByStalestFirst(
  contacts: Contact[],
  interactions: Interaction[],
): Contact[] {
  const lastById = new Map<string, string | null>()
  for (const c of contacts) {
    lastById.set(c.id, lastInteractionDateForContact(c.id, interactions))
  }
  return [...contacts].sort((a, b) => {
    const da = lastById.get(a.id) ?? null
    const db = lastById.get(b.id) ?? null
    if (da === null && db === null) return a.name.localeCompare(b.name)
    if (da === null) return -1
    if (db === null) return 1
    if (da !== db) return da < db ? -1 : 1
    return a.name.localeCompare(b.name)
  })
}

export function formatInteractionType(t: InteractionType): string {
  const labels: Record<InteractionType, string> = {
    meeting: 'Meeting',
    call: 'Call',
    email: 'Email',
    conference: 'Conference',
  }
  return labels[t]
}

export function todayISODate(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** Normalize pasted LinkedIn URL for use in href */
export function linkedInHref(url: string): string {
  const t = url.trim()
  if (!t) return '#'
  if (/^https?:\/\//i.test(t)) return t
  return `https://${t.replace(/^\/+/, '')}`
}
