import type { KeyboardEvent, PointerEvent, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { chartPlace, type ChartScale } from './chart-scale'
import './chart.css'

/** The grid, the axis texts and the choice of a day or bar with the mouse, a finger or the keyboard. */
export function ChartPlot({
  label,
  text,
  count,
  at,
  onAt,
  rest,
  bars = false,
  scale,
  stops,
  children,
}: {
  label: string
  /** Everything that the chosen place shows, for screen readers. */
  text: string
  count: number
  at: number
  onAt: (at: number) => void
  /** The place that is chosen again when the mouse leaves. */
  rest: number
  bars?: boolean
  scale: ChartScale
  stops: { at: number; text: string }[]
  children: ReactNode
}) {
  const { i18n } = useTranslation()
  const last = count - 1
  const { ticks, top } = scale
  const axis = new Intl.NumberFormat(i18n.resolvedLanguage, {
    notation: ticks.at(-1)! >= 1e6 ? 'compact' : 'standard',
    maximumFractionDigits: 2,
  })
  const choose = (index: number) => onAt(Math.max(0, Math.min(last, index)))

  function follow(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    if (!box.width) return
    const place = (event.clientX - box.left) / box.width
    choose(bars ? Math.floor(place * count) : Math.round(place * last))
  }
  function move(event: KeyboardEvent<HTMLDivElement>) {
    const page = bars ? 3 : 21
    const next = new Map([
      ['ArrowLeft', at - 1],
      ['ArrowDown', at - 1],
      ['ArrowRight', at + 1],
      ['ArrowUp', at + 1],
      ['PageDown', at - page],
      ['PageUp', at + page],
      ['Home', 0],
      ['End', last],
    ]).get(event.key)
    if (next === undefined) return
    event.preventDefault()
    choose(next)
  }
  return (
    <div
      className={'chart-plot' + (bars ? ' chart-bars' : '')}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={last}
      aria-valuenow={at}
      aria-valuetext={text}
      onKeyDown={move}
      onPointerMove={follow}
      onPointerDown={follow}
      onPointerLeave={({ pointerType }) => {
        if (pointerType === 'mouse') onAt(rest)
      }}
    >
      {ticks.map((tick) => (
        <span
          className={'chart-grid' + (bars && tick === 0 ? ' chart-zero' : '')}
          key={tick}
          style={{ top: top(tick) + '%' }}
        >
          <span>{axis.format(tick)}</span>
        </span>
      ))}
      {children}
      {stops.map((stop) => (
        <span
          className={
            'chart-day' +
            (!bars && last && stop.at === 0 ? ' first' : '') +
            (!bars && last && stop.at === last ? ' last' : '')
          }
          key={stop.at}
          style={{ left: chartPlace(stop.at, count, bars) + '%' }}
        >
          {stop.text}
        </span>
      ))}
    </div>
  )
}
