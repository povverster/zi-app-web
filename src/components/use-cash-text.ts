import { useTranslation } from 'react-i18next'
import type { ImportedMovement } from '../api/cash-import'
import { displayDecimal } from '../api/trading'

export function useCashText() {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage
  const number = (value: string) => displayDecimal(value, language)
  const usd = (value: string) => number(value) + ' USD'
  return {
    t,
    number,
    usd,
    date: (value: string, time = false) =>
      new Intl.DateTimeFormat(language, {
        dateStyle: 'medium',
        timeStyle: time ? 'medium' : undefined,
        timeZone: 'UTC',
      }).format(new Date(value)),
    kind: ({ kind, amountUsd, deductedUsd }: ImportedMovement) =>
      // The broker can cancel a dividend, or pay its tax back later.
      amountUsd.startsWith('-')
        ? t('ci.cancelled')
        : deductedUsd === '-' + amountUsd
          ? t('ci.refund')
          : t('perf.' + kind),
    deducted: ({ kind, deductedUsd }: ImportedMovement) =>
      deductedUsd === '0'
        ? ''
        : t(
            kind === 'Deposit'
              ? 'ci.fee'
              : deductedUsd.startsWith('-')
                ? 'ci.taxBack'
                : 'ci.tax',
            { amount: usd(deductedUsd.replace('-', '')) },
          ),
  }
}
