// "Remind me in a week": a reminder in the visitor's own calendar.
//
// Qirat never writes to anyone, so the reminder is the visitor's: Google
// Calendar opens on a filled-in event, and Apple devices open a calendar file
// (server/reminder.py). No e-mail, no account with us, nothing stored. The event
// holds only qirat.tn/r, which is how a visit from it is counted; never the
// private link of a kept wallet, which must not sit in an address or a calendar.

import type { Lang } from './i18n'

export type RemindPlace = 'replay' | 'practice'

// the same two lines are in server/reminder.py
export const EVENT = {
  title: {
    en: 'Qirat: 4 minutes of practice',
    fr: 'Qirat : 4 minutes d’entraînement',
    ar: 'قيراط: 4 دقائق من التدريب',
  },
  note: {
    en: 'Pretend money, real prices. Nothing here is advice.',
    fr: 'Argent fictif, vrais prix. Rien ici n’est un conseil.',
    ar: 'مال تجريبي وأسعار حقيقية. لا شيء هنا نصيحة.',
  },
} satisfies Record<string, Record<Lang, string>>

const HOUR = 19

/** iPhone, iPad and Mac: they open a calendar file with their own Calendar. */
function isApple(): boolean {
  return /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent)
}

/** A week from now, as 2027-01-09, by the visitor's own calendar. */
export function nextWeek(now: Date = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function reminderUrl(lang: Lang, place: RemindPlace, now: Date = new Date(), apple: boolean = isApple()): string {
  const day = nextWeek(now)
  if (apple) return `/api/reminder.ics?${new URLSearchParams({ day, lang, place }).toString()}`
  const d = day.replaceAll('-', '')
  const q = new URLSearchParams({
    action: 'TEMPLATE',
    text: EVENT.title[lang],
    dates: `${d}T${HOUR}0000/${d}T${HOUR}1500`,
    details: `https://qirat.tn/r?lang=${lang}#${place}\n${EVENT.note[lang]}`,
  })
  return `https://calendar.google.com/calendar/render?${q.toString()}`
}
