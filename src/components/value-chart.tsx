import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { moneyReader } from './amounts'
import { ChartPlot } from './chart-plot'
import { chartPlace, chartScale, chartStops } from './chart-scale'
import { SteadyText } from './steady-text'

/** One line for each amount. A missing value leaves a gap. The line above shows the amounts of the chosen day. They are in USD,
 * like the results above it. Without the currency the line fits every language. */
export function ValueChart({
  label,
  days,
  lines,
}: {
  label: string
  days: string[]
  lines: { label: string; values: (string | null)[] }[]
}) {
  const { i18n } = useTranslation()
  const last = days.length - 1
  const [at, setAt] = useState(last)
  const language = i18n.resolvedLanguage
  const money = moneyReader(language)
  const date = (options: Intl.DateTimeFormatOptions, day: string) =>
    new Intl.DateTimeFormat(language, { ...options, timeZone: 'UTC' })
      .format(new Date(day))
      .replace(/\s[рг]\.$/, '')
  const values = lines
    .flatMap((line) => line.values)
    .filter((value) => value !== null)
    .map(Number)
  const scale = chartScale(values.length ? values : [0])
  const { top } = scale
  const left = (index: number) => chartPlace(index, days.length)
  const long = Date.parse(days[last]!) - Date.parse(days[0]!) > 330 * 864e5
  const amount = (value: string | null) => (value === null ? '—' : money(value))
  const day = date({ dateStyle: 'medium' }, days[at]!)
  // The digits of this font have one width, so the longest amount is the widest one.
  const widest = (line: (string | null)[]) =>
    line.map(amount).reduce((a, b) => (b.length > a.length ? b : a))
  const months = Array.from({ length: 12 }, (_, i) =>
    date(
      { dateStyle: 'medium' },
      new Date(Date.UTC(2000, i, 28)).toISOString(),
    ),
  )
  const path = (line: (string | null)[]) =>
    line
      .map((value, i) => {
        if (value === null) return ''
        const connected = i > 0 && line[i - 1] !== null
        // A single point between two gaps is a dot.
        return `${connected ? 'L' : 'M'}${left(i)} ${top(Number(value))}${connected ? '' : 'l0 0'}`
      })
      .join('')
  return (
    <figure className="chart">
      <figcaption>
        <strong>
          <SteadyText sizes={months}>{day}</SteadyText>
        </strong>
        <ul>
          {lines.map((line, i) => (
            <li key={line.label}>
              <span className={'chart-key chart-' + i} aria-hidden="true" />
              {line.label}{' '}
              <b>
                <SteadyText sizes={[widest(line.values)]}>
                  {amount(line.values[at]!)}
                </SteadyText>
              </b>
            </li>
          ))}
        </ul>
      </figcaption>
      <ChartPlot
        label={label}
        text={[
          day,
          ...lines.map(
            ({ label: name, values: line }) =>
              name +
              ': ' +
              amount(line[at]!) +
              (line[at] === null ? '' : ' USD'),
          ),
        ].join('. ')}
        count={days.length}
        at={at}
        onAt={setAt}
        rest={last}
        scale={scale}
        stops={chartStops(days.length).map((stop) => ({
          at: stop,
          text: date(
            long
              ? { month: 'short', year: 'numeric' }
              : { day: 'numeric', month: 'short' },
            days[stop]!,
          ),
        }))}
      >
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {/* The own portfolio is on top. */}
          {lines
            .map((line, i) => (
              <path key={i} className={'chart-' + i} d={path(line.values)} />
            ))
            .reverse()}
        </svg>
        <span className="chart-cursor" style={{ left: left(at) + '%' }} />
        {lines
          .map(
            ({ values: line }, i) =>
              line[at] != null && (
                <span
                  key={i}
                  className={'chart-dot chart-' + i}
                  style={{
                    left: left(at) + '%',
                    top: top(Number(line[at])) + '%',
                  }}
                />
              ),
          )
          .reverse()}
      </ChartPlot>
    </figure>
  )
}
