import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { periodKind, type Period } from '../api/periods'
import { moneyReader } from './amounts'
import { ChartPlot } from './chart-plot'
import { chartPlace, chartScale } from './chart-scale'
import { SteadyText } from './steady-text'
import { usePeriodName } from './use-period-name'

/** One bar for each month, quarter or year. The text above shows the amount of the chosen one. */
export function PeriodBars({
  label,
  amount,
  bars,
}: {
  label: string
  /** What the amounts are. */
  amount: string
  bars: (Period & { usd: string })[]
}) {
  const { i18n } = useTranslation()
  const name = usePeriodName()
  const count = bars.length
  const newest = bars.map((bar) => Number(bar.usd) !== 0).lastIndexOf(true)
  const rest = newest < 0 ? count - 1 : newest
  const [at, setAt] = useState(rest)
  const money = moneyReader(i18n.resolvedLanguage)
  const scale = chartScale([0, ...bars.map((bar) => Number(bar.usd))])
  const zero = scale.top(0)
  const left = (index: number) => chartPlace(index, count, true)
  const oneYear = bars[0]!.from.slice(0, 4) === bars.at(-1)!.from.slice(0, 4)
  const month = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
    month: 'short',
    year: oneYear ? undefined : 'numeric',
    timeZone: 'UTC',
  })
  const short = (period: Period) =>
    periodKind(period) === 'month'
      ? month.format(new Date(period.from)).replace(/\s[рг]\.$/, '')
      : name(period)
  const narrow = oneYear || periodKind(bars[0]!) === 'year'
  const step = Math.ceil(count / (narrow ? 12 : 5))
  const chosen = name(bars[at]!)
  const values = bars.map((bar) => money(bar.usd) + ' USD')
  const value = values[at]!
  return (
    <figure className="chart">
      <figcaption>
        <strong>
          <SteadyText sizes={bars.map(name)}>{chosen}</SteadyText>
        </strong>
        <ul>
          <li>
            {amount}{' '}
            <b>
              <SteadyText sizes={values}>{value}</SteadyText>
            </b>
          </li>
        </ul>
      </figcaption>
      <ChartPlot
        bars
        label={label}
        text={chosen + '. ' + amount + ': ' + value}
        count={count}
        at={at}
        onAt={setAt}
        rest={rest}
        scale={scale}
        stops={bars
          .map((bar, i) => ({ at: i, text: short(bar) }))
          .filter((_, i) => i % step === 0)}
      >
        {bars.map((bar, i) => {
          const end = scale.top(Number(bar.usd))
          return (
            <span
              key={bar.from}
              className={
                'chart-bar' +
                (end > zero ? ' below' : '') +
                (i === at ? ' chosen' : '')
              }
              style={{
                left: left(i) + '%',
                width: 100 / count + '%',
                top: Math.min(end, zero) + '%',
                height: Math.abs(end - zero) + '%',
              }}
            />
          )
        })}
      </ChartPlot>
    </figure>
  )
}
