// Groups: a trainer's class, counted without names.
//
// The class opens qirat.tn/g/<name> (lib/source.ts reads it). This browser then
// remembers the group for 90 days and reports each step once, as one more
// anonymous daily total (server/stats.py, GROUP_STEPS):
//   open    the group's link was opened
//   start   a Time machine trip was started
//   done    a trip was played to the end
//   trade   a trade was made in the practice wallet
//   day2    something real was done on a later day
//   week2   and again 7 days or more after joining
// "Something real" is what lib/returning.ts calls active. Nothing else leaves
// the browser: no name, no result, no list of who did what.
//
// The trainer has a second, private link, qirat.tn/#group-<name>-<key>. The key
// is taken out of the address as soon as it is read, like a "keep my wallet"
// link, and goes to our server in a request body only (server/groups.py).

import { GROUPS, arrive, isOwner, track } from './source'

const KEY = 'qirat.group'
const LEAD_KEY = 'qirat.group.lead'
const LEAD_LINK = /^#group-([a-z0-9]+)-([A-Za-z0-9_-]{16,64})$/
const LASTS_DAYS = 90

export const STEPS = ['open', 'start', 'done', 'trade', 'day2', 'week2'] as const
export type GroupStep = (typeof STEPS)[number]

interface Mine {
  group: string
  /** the local day this browser joined, like 2027-01-09 */
  since: string
  sent: GroupStep[]
}

export interface Lead {
  group: string
  key: string
}

const isGroup = (name: unknown): name is string => typeof name === 'string' && Object.keys(GROUPS).includes(name)

const dayOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Whole days between a stored day and now, by the calendar (not by hours). */
function daysSince(day: string, now: Date): number {
  return Math.round((Date.parse(`${dayOf(now)}T00:00:00Z`) - Date.parse(`${day}T00:00:00Z`)) / 86_400_000)
}

function store(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

function load(key: string): Record<string, unknown> | null {
  try {
    const r = JSON.parse(localStorage.getItem(key) ?? 'null') as unknown
    return r && typeof r === 'object' ? (r as Record<string, unknown>) : null
  } catch {
    return null
  }
}

function mine(now: Date): Mine | null {
  const r = load(KEY)
  if (!r || !isGroup(r.group) || typeof r.since !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(r.since)) return null
  const age = daysSince(r.since, now)
  if (!(age >= 0 && age <= LASTS_DAYS)) return null
  return { group: r.group, since: r.since, sent: Array.isArray(r.sent) ? STEPS.filter((s) => (r.sent as unknown[]).includes(s)) : [] }
}

/** The group this browser plays with, or null. */
export function myGroup(now: Date = new Date()): string | null {
  return mine(now)?.group ?? null
}

/** Report a step, the first time this browser reaches it in its group. */
export function groupStep(step: GroupStep, now: Date = new Date()): void {
  const m = mine(now)
  // the trainer's own browser, and ours, are not part of the class
  if (!m || m.sent.includes(step) || isOwner() || lead()?.group === m.group) return
  // a browser that cannot remember would be counted every time: count nothing
  if (store(KEY, { ...m, sent: [...m.sent, step] })) track('group', `${m.group}:${step}`)
}

/** Call when the visitor does something real: a later day, or a later week, is a return. */
export function groupReturn(now: Date = new Date()): void {
  const m = mine(now)
  if (!m) return
  const age = daysSince(m.since, now)
  if (age >= 1) groupStep('day2', now)
  if (age >= 7) groupStep('week2', now)
}

/** Join the group whose link opened this visit, if one did. Opening it again changes nothing. */
export function joinGroup(now: Date = new Date()): void {
  const { group } = arrive()
  if (!group) return
  if (mine(now)?.group !== group && !store(KEY, { group, since: dayOf(now), sent: [] } satisfies Mine)) return
  groupStep('open', now)
}

// ── the trainer's side ──────────────────────────────────────────────────────

let held: Lead | null = null

/** The group this browser leads, or null. */
export function lead(): Lead | null {
  if (held) return held
  const r = load(LEAD_KEY)
  return r && isGroup(r.group) && typeof r.key === 'string' ? { group: r.group, key: r.key } : null
}

/** Take a trainer's link out of the address, if it holds one. The key leaves the
 *  address before the page-view counter or a copied address can carry it. */
export function takeLeadLink(): boolean {
  const found = LEAD_LINK.exec(window.location.hash)
  if (!found) return false
  held = { group: found[1], key: found[2] }
  store(LEAD_KEY, held)
  window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#group`)
  return true
}

/** The address the trainer gives to the class. */
export const groupLink = (group: string): string => `${window.location.origin}/g/${group}`

export type Totals = Record<GroupStep, number>

/** Throws 'unknown' when the link is not right, anything else when it could not be read now. */
export async function fetchTotals(who: Lead): Promise<Totals> {
  const res = await fetch('/api/group/totals', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(who),
  })
  const data = (await res.json().catch(() => null)) as { ok?: boolean; steps?: Totals } | null
  if (res.status === 404 || res.status === 422) throw new Error('unknown')
  if (!res.ok || !data?.ok || !data.steps) throw new Error('unavailable')
  return data.steps
}
