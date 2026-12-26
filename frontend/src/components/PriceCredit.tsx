import { useGroupT } from '../lib/i18n-group'

const LICENCE = 'https://creativecommons.org/licenses/by-nc-sa/4.0/'

/** Where the prices come from and under which licence, as Binance's data terms
 *  ask: its name, a link to the licence, and what was changed. */
export default function PriceCredit() {
  const { tg } = useGroupT()
  const [before, after] = tg('prices').split('{licence}')
  return (
    <p>
      {before}
      <a href={LICENCE} target="_blank" rel="noreferrer license" className="underline underline-offset-2 hover:text-text">
        <bdi dir="ltr">CC BY-NC-SA 4.0</bdi>
      </a>
      {after}
    </p>
  )
}
