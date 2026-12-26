import { useGroupT } from '../lib/i18n-group'
import { reminderUrl } from '../lib/reminder'
import type { RemindPlace } from '../lib/reminder'
import { track } from '../lib/source'

/**
 * "Remind me in a week": one quiet line where a visitor would otherwise leave
 * for good, after a finished trip and under a wallet with trades. The tap opens
 * their own calendar on a filled-in event (lib/reminder.ts), and is counted as
 * remind:<from>; coming back through it is counted as visit:r.
 */
export default function RemindMe({ from, className = '' }: { from: RemindPlace; className?: string }) {
  const { tg, lang } = useGroupT()
  const url = reminderUrl(lang, from)
  // Google Calendar opens beside the page; an Apple calendar file opens over it
  const beside = url.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {}
  return (
    <div className={className}>
      <a href={url} {...beside} onClick={() => track('remind', from)} className="alt py-3">
        {tg('remind')}
      </a>
      <p className="text-[13.5px] text-muted">{tg('remindSub')}</p>
    </div>
  )
}
