import { useTranslation } from 'react-i18next'
import { displayDecimal } from '../api/trading'
import { readMoment, zones } from '../api/zone-time'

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
  const tenth = number(1, { minimumFractionDigits: 1 })
  const price = number(8)
  const quantity = number(12, { minimumFractionDigits: 0 })
  const rate = number(10, { minimumFractionDigits: 4 })
  // Ukrainian and Russian dates end with "р." or "г.", which would give
  // two full stops at the end of a sentence.
  const day = (value: string) =>
    date.format(new Date(value)).replace(/\s[рг]\.$/, '')
  const zone = (value: string) =>
    zones.some((known) => known === value)
      ? t('tr.zone.' + value)
      : 'UTC' + value
  return {
    t,
    language,
    day,
    zone,
    // With the seconds and the time zone, for one trade.
    recorded: (value: string) => {
      const moment = readMoment(value)
      return moment
        ? `${day(moment.day)} ${moment.time} (${zone(moment.zone)})`
        : value
    },
    // The date and time stay as they were recorded, in any time zone.
    moment: (value: string) =>
      day(value.slice(0, 10)) + ' ' + value.slice(11, 16),
    usd: (value: string) => money.format(Number(value)),
    change: (value: string) => signed.format(Number(value)),
    level: (value: string) => level.format(Number(value)),
    price: (value: string) => price.format(Number(value)),
    quantity: (value: string) => quantity.format(Number(value)),
    rate: (value: string) => rate.format(Number(value)),
    // A part of the whole.
    share: (value: string | null) =>
      value === null ? '—' : tenth.format(Number(value)) + '%',
    percent: (value: string | null) =>
      value === null ? '—' : displayDecimal(value, language) + '%',
  }
}
