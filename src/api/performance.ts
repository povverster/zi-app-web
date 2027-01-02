import {
  amount,
  invalid,
  list,
  optional,
  optionalId,
  record,
  text,
} from './ledger-values'
import { brokerInstant, validAmount } from './trading'
import { inZone } from './zone-time'

function instant(v: unknown) {
  const s = text(v)
  if (!brokerInstant.test(s) || !Number.isFinite(Date.parse(s))) invalid()
  return s
}
// The API keeps only the moment of these times, so they return in Kyiv time.
const kyiv = (v: unknown) => inZone('Europe/Kyiv', instant(v))
function revision(v: unknown) {
  if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0) invalid()
  return v
}
export const kinds = ['Deposit', 'Withdrawal', 'NetDividend', 'Fee'] as const
export type Movement = {
  kind: (typeof kinds)[number]
  amountUsd: string
  effectiveAt: string
  instrumentId: string | null
  /** A deposit fee or withheld tax that the amount no longer contains. */
  deductedUsd?: string
  /** Set by an import. Such a movement goes back to the API unchanged. */
  brokerOperationIds?: string | null
  symbol?: string | null
}
export type Statement = {
  expectedRevision: number
  openingAt: string
  openingUsd: string
  flowsConfirmedThrough: string
  dividendsConfirmedThrough: string
  movements: Movement[]
}
export function readCash(v: unknown): Statement {
  const r = record(v)
  const expectedRevision = revision(r.revision)
  const movements = list(r.movements, (raw) => {
    const item = record(raw)
    const kind = kinds.find((k) => k === item.kind) ?? invalid()
    const instrumentId = optionalId(item.instrumentId)
    const amountUsd = amount(item.amountUsd)
    const brokerOperationIds = optional(item.brokerOperationIds ?? null)
    if (
      (!brokerOperationIds && !validAmount(amountUsd)) ||
      (instrumentId && kind !== 'NetDividend')
    )
      invalid()
    return {
      kind,
      amountUsd,
      instrumentId,
      effectiveAt: instant(item.effectiveAtOriginal),
      deductedUsd: amount(item.deductedUsd ?? '0'),
      brokerOperationIds,
      symbol: optional(item.symbol ?? null),
    }
  })
  if (
    !expectedRevision &&
    (r.openingUsd !== null ||
      r.openingAtUtc !== null ||
      movements.length ||
      r.flowsConfirmedThroughUtc !== null ||
      r.dividendsConfirmedThroughUtc !== null)
  )
    invalid()
  if (expectedRevision && !validAmount(amount(r.openingUsd), true)) invalid()
  return {
    expectedRevision,
    openingAt: expectedRevision ? kyiv(r.openingAtUtc) : '',
    openingUsd: expectedRevision ? amount(r.openingUsd) : '',
    flowsConfirmedThrough:
      r.flowsConfirmedThroughUtc === null
        ? ''
        : kyiv(r.flowsConfirmedThroughUtc),
    dividendsConfirmedThrough:
      r.dividendsConfirmedThroughUtc === null
        ? ''
        : kyiv(r.dividendsConfirmedThroughUtc),
    movements,
  }
}
