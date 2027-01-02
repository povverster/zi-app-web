import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import {
  ArrowLeft,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  periodKind,
  periodKinds,
  recentPeriods,
  samePeriod,
  today,
  validPeriod,
  type Period,
  type PeriodKind,
} from '../api/periods'
import { Button } from './ui/button'

type View = 'main' | PeriodKind | 'dates'

function usePeriodName() {
  const { t, i18n } = useTranslation()
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(i18n.resolvedLanguage, {
      ...options,
      timeZone: 'UTC',
    })
  const month = format({ month: 'long', year: 'numeric' })
  const date = format({ dateStyle: 'medium' })
  // Ukrainian and Russian dates end with "р." or "г.".
  const short = (text: string) => text.replace(/\s[рг]\.$/, '')
  return (period: Period) => {
    const [from, to] = [new Date(period.from), new Date(period.to)]
    const kind = periodKind(period)
    const year = period.from.slice(0, 4)
    if (kind === 'year') return year
    if (kind === 'quarter')
      return t('pd.quarterOf', {
        quarter: Math.ceil((from.getUTCMonth() + 1) / 3),
        year,
      })
    if (kind === 'month') {
      const name = short(month.format(from))
      return name[0]!.toUpperCase() + name.slice(1)
    }
    const recent = recentPeriods(today())
    for (const name of ['week', 'today', 'yesterday'] as const)
      if (samePeriod(period, recent[name])) return t('pd.' + name)
    return short(date.formatRange(from, to))
  }
}

function Item({
  chosen,
  more,
  focus,
  onClick,
  children,
}: {
  chosen?: boolean
  /** Opens a list instead of choosing a period. */
  more?: boolean
  focus?: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <li>
      <button
        type="button"
        autoFocus={focus}
        aria-current={chosen || undefined}
        onClick={onClick}
      >
        {chosen && <Check size={16} aria-hidden="true" />}
        <span>{children}</span>
        {more && <ChevronRight size={16} aria-hidden="true" />}
      </button>
    </li>
  )
}

function OwnDates({
  value,
  onApply,
  onCancel,
}: {
  value: Period | null
  onApply: (period: Period) => void
  onCancel: () => void
}) {
  const { t } = useTranslation()
  const now = today()
  const [dates, setDates] = useState(
    value ?? { from: now.slice(0, 4) + '-01-01', to: now },
  )
  const [error, setError] = useState('')
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        const period = validPeriod(dates.from, dates.to)
        if (period) onApply(period)
        else setError('pd.error')
      }}
    >
      <div className="period-dates">
        {(['from', 'to'] as const).map((side) => (
          <label className="field" key={side}>
            <span>{t('rp.' + side)}</span>
            <input
              type="date"
              min="2000-01-01"
              max={now}
              value={dates[side]}
              onChange={({ target }) =>
                setDates({ ...dates, [side]: target.value })
              }
            />
          </label>
        ))}
      </div>
      {error && <p role="alert">{t(error)}</p>}
      <div className="portfolio-actions">
        <Button type="submit">{t('pd.apply')}</Button>
        <Button variant="secondary" onClick={onCancel}>
          {t('pf.cancel')}
        </Button>
      </div>
    </form>
  )
}

/** A period from a list, or any two days. No value means all time. */
export function PeriodMenu({
  value,
  periods,
  recent,
  onChange,
}: {
  value: Period | null
  /** The calendar months, quarters and years that have something to show. */
  periods: Period[]
  /** Offers the last days too, and both months even when they are empty. */
  recent?: boolean
  onChange: (period: Period | null) => void
}) {
  const { t } = useTranslation()
  const name = usePeriodName()
  const id = useId()
  const box = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const [view, setView] = useState<View | null>(null)
  // The list that was open before, so that going back keeps the place.
  const [left, setLeft] = useState<View | null>(null)
  const open = view !== null
  const show = (next: View | null) => {
    setLeft(view)
    setView(next)
  }
  const close = () => {
    show(null)
    toggle.current?.focus()
  }
  const choose = (period: Period | null) => {
    close()
    if (!samePeriod(period, value)) onChange(period)
  }

  useEffect(() => {
    if (!open) return
    const leave = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setView(null)
    }
    document.addEventListener('pointerdown', leave)
    return () => document.removeEventListener('pointerdown', leave)
  }, [open])

  const days = Object.entries(recentPeriods(today())).filter(
    ([, period]) =>
      recent || periods.some((other) => samePeriod(other, period)),
  )
  const inList = days.some(([, period]) => samePeriod(period, value))
  const kind = value && !inList ? (periodKind(value) ?? 'dates') : null
  return (
    <div
      className="period-menu"
      ref={box}
      onKeyDown={(event) => {
        if (open && event.key === 'Escape') close()
      }}
      onBlur={({ relatedTarget }) => {
        // Safari does not focus a clicked button, so a missing target says nothing.
        if (relatedTarget && !box.current?.contains(relatedTarget))
          setView(null)
      }}
    >
      <div className="field">
        <span id={id + 'label'}>{t('rp.period')}</span>
        <button
          type="button"
          ref={toggle}
          aria-labelledby={id + 'label ' + id + 'value'}
          aria-expanded={open}
          onClick={() => show(open ? null : 'main')}
        >
          <CalendarDays size={18} aria-hidden="true" />
          <span id={id + 'value'}>{value ? name(value) : t('pd.all')}</span>
          <ChevronDown size={16} aria-hidden="true" />
        </button>
      </div>
      {open && (
        <div
          className="period-list"
          role="group"
          aria-labelledby={id + 'label'}
          key={view}
        >
          {view === 'main' ? (
            <ul>
              <Item
                chosen={!value}
                focus={left === null}
                onClick={() => choose(null)}
              >
                {t('pd.all')}
              </Item>
              {days.map(([key, period]) => (
                <Item
                  key={key}
                  chosen={samePeriod(period, value)}
                  onClick={() => choose(period)}
                >
                  {t('pd.' + key)}
                </Item>
              ))}
              {periodKinds
                .filter((item) => periods.some((p) => periodKind(p) === item))
                .map((item) => (
                  <Item
                    key={item}
                    more
                    chosen={kind === item}
                    focus={left === item}
                    onClick={() => show(item)}
                  >
                    {t('pd.' + item)}
                  </Item>
                ))}
              <Item
                more
                chosen={kind === 'dates'}
                focus={left === 'dates'}
                onClick={() => show('dates')}
              >
                {t('pd.dates')}
              </Item>
            </ul>
          ) : (
            <>
              <button
                type="button"
                className="period-back"
                autoFocus
                aria-label={t('pd.back', { title: t('pd.' + view) })}
                onClick={() => show('main')}
              >
                <ArrowLeft size={16} aria-hidden="true" />
                {t('pd.' + view)}
              </button>
              {view === 'dates' ? (
                <OwnDates value={value} onApply={choose} onCancel={close} />
              ) : (
                <ul>
                  {periods
                    .filter((period) => periodKind(period) === view)
                    .map((period) => (
                      <Item
                        key={period.from}
                        chosen={samePeriod(period, value)}
                        onClick={() => choose(period)}
                      >
                        {name(period)}
                      </Item>
                    ))}
                </ul>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
