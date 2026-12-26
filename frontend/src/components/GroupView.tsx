import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { STEPS, fetchTotals, groupLink, lead } from '../lib/group'
import { useGroupT } from '../lib/i18n-group'
import Caption from './brand/Caption'
import Ticket from './Ticket'

/**
 * The page of the person who leads a group (qirat.tn/#group-<name>-<key>, see
 * lib/group.ts): the class's totals as one ticket, and the link to give out.
 * Totals only. The numbers are read when the page opens, when it is looked at
 * again and on a tap, never on a timer: a page left open must cost nothing.
 */
export default function GroupView() {
  const { tg } = useGroupT()
  const [who] = useState(lead)
  const [copied, setCopied] = useState(false)
  const totals = useQuery({
    queryKey: ['group-totals', who?.group, who?.key],
    queryFn: () => fetchTotals(who!),
    enabled: who !== null,
    retry: false,
    refetchOnWindowFocus: true,
  })

  const wrong = totals.isError && (totals.error as Error).message === 'unknown'
  if (!who || wrong) {
    return (
      <section className="max-w-md space-y-4 py-4">
        <Caption as="h1" text={tg('title')} className="text-[2.6rem]" />
        <p className="text-[17px]">{tg(who ? 'wrongLink' : 'noLink')}</p>
      </section>
    )
  }

  const url = groupLink(who.group)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      window.prompt(tg('copy'), url) // some in-app browsers block the clipboard
    }
  }

  return (
    // the gutters are part of the scene: a tilted ticket may reach into them
    <section className="-mx-4 space-y-9 overflow-x-clip px-4 pb-2 md:-mx-6 md:px-6 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-14 lg:space-y-0">
      <div>
        <Caption as="h1" text={tg('title')} className="text-[clamp(2.3rem,10.8vw,2.9rem)] lg:text-[3.5rem]" />
        <Ticket className="mx-1.5 mt-7 max-w-md lg:mx-0" tilt={-0.8}>
          <p className="flex items-baseline justify-between gap-3">
            <span className="font-medium text-muted">{tg('people')}</span>
            <bdi dir="ltr" className="poster text-[24px] leading-none">
              {who.group}
            </bdi>
          </p>
          <dl className="ticket-rule mt-4 grid grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-3 pt-4 font-medium" aria-live="polite">
            {STEPS.map((step) => (
              <div key={step} className="contents">
                <dt>{tg(`step.${step}`)}</dt>
                <dd dir="ltr" className="poster justify-self-end text-[26px] leading-none">
                  {totals.data ? totals.data[step] : '--'}
                </dd>
              </div>
            ))}
          </dl>
        </Ticket>
        {totals.isError && (
          <p role="status" className="mt-6 max-w-md font-medium text-down">
            {tg('failed')}
          </p>
        )}
        <button
          type="button"
          disabled={totals.isFetching}
          onClick={() => void totals.refetch()}
          className="go go-sm mt-7 px-7 disabled:pointer-events-none disabled:opacity-50"
        >
          {tg(totals.isFetching ? 'loading' : 'refresh')}
        </button>
      </div>

      <div className="max-w-md lg:mt-3">
        <Caption text={tg('linkTitle')} className="text-[1.9rem]" />
        {/* shown whole, so it can be read out or copied onto a board */}
        <p dir="ltr" className="num mt-3 rounded-xl border-2 border-dashed border-text/25 px-3 py-3 text-center text-[19px] font-semibold break-all select-all">
          {url.replace(/^https?:\/\//, '')}
        </p>
        <button type="button" onClick={() => void copy()} className="alt mt-2 py-3">
          {tg(copied ? 'copied' : 'copy')}
        </button>
        <p className="mt-4 text-[14px] leading-relaxed text-muted">{tg('how')}</p>
      </div>
    </section>
  )
}
