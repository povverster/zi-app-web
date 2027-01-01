import { useTranslation } from 'react-i18next'
import { displayDecimal } from '../api/trading'

export function useBalanceFormat() {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage
  const date = new Intl.DateTimeFormat(language, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  })
  const number = (digits: number, options?: Intl.NumberFormatOptions) =>
    new Intl.NumberFormat(language, {
      minimumFractionDigits: 2,
      maximumFractionDigits: digits,
      ...options,
    })
  const money = number(2)
  const signed = number(2, { signDisplay: 'exceptZero' })
  const level = number(4)
  const rate = number(10, { minimumFractionDigits: 4 })
  return {
    t,
    language,
    // Ukrainian and Russian dates end with "р." or "г.", which would give
    // two full stops at the end of a sentence.
    day: (value: string) =>
      date.format(new Date(value)).replace(/\s[рг]\.$/, ''),
    usd: (value: string) => money.format(Number(value)),
    change: (value: string) => signed.format(Number(value)),
    level: (value: string) => level.format(Number(value)),
    rate: (value: string) => rate.format(Number(value)),
    percent: (value: string | null) =>
      value === null ? '—' : displayDecimal(value, language) + '%',
  }
}
