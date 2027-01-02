import { useSearchParams } from 'react-router'
import { validPeriod, type Period } from '../api/periods'

export type PeriodChoice = {
  period: Period | null
  onPeriod: (period: Period | null) => void
}
/**
 * The period is in the address, so the portfolio and the details show the same one.
 * @param initial The period of an address without one. All time is then "?period=all".
 */
export function usePeriodChoice(initial: Period | null = null) {
  const [params, setParams] = useSearchParams()
  const asked = validPeriod(params.get('from') ?? '', params.get('to') ?? '')
  const chosen = asked !== null || params.get('period') === 'all'
  const period = chosen ? asked : initial
  return {
    /** False while the address has no period. */
    chosen,
    period,
    onPeriod: (next: Period | null) =>
      setParams(next ?? (initial ? { period: 'all' } : {}), { replace: true }),
    query: period ? '?' + new URLSearchParams(period).toString() : '',
  }
}
