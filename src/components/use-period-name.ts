import { useTranslation } from 'react-i18next'
import {
  periodKind,
  recentPeriods,
  samePeriod,
  today,
  type Period,
} from '../api/periods'

/** Names a period like the menu: "2025", "Q2 2025", "June 2025", "Today" or two dates. */
export function usePeriodName() {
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
