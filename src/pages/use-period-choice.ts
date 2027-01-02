import { useSearchParams } from 'react-router'
import { validPeriod, type Period } from '../api/periods'

export type PeriodChoice = {
  period: Period | null
  onPeriod: (period: Period | null) => void
}
/** The period is in the address, so the portfolio and the details show the same one. */
export function usePeriodChoice() {
  const [params, setParams] = useSearchParams()
  const period = validPeriod(params.get('from') ?? '', params.get('to') ?? '')
  return {
    period,
    onPeriod: (next: Period | null) => setParams(next ?? {}, { replace: true }),
    query: period ? '?' + new URLSearchParams(period).toString() : '',
  }
}
