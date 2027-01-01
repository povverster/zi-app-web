export type PendingRatesStep = {
  resolved: number
  pending: number
  nextAfter: string | null
  missingDates: string[]
}
const isCount = (value: unknown) =>
  Number.isSafeInteger(value) && (value as number) >= 0
const isDate = (value: unknown) =>
  typeof value === 'string' &&
  /^\d{4}-\d\d-\d\d$/.test(value) &&
  !Number.isNaN(Date.parse(value))

export function readPendingCount(raw: unknown) {
  const r = raw as { pending: number } | null
  if (!r || !isCount(r.pending)) throw new Error('Invalid pending rate count')
  return r.pending
}
export function readPendingRatesStep(raw: unknown): PendingRatesStep {
  const r = raw as PendingRatesStep | null
  if (
    !r ||
    ![r.resolved, r.pending].every(isCount) ||
    !(r.nextAfter === null || isDate(r.nextAfter)) ||
    !Array.isArray(r.missingDates) ||
    !r.missingDates.every(isDate)
  )
    throw new Error('Invalid pending rates')
  return r
}
