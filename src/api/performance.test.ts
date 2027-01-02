import { expect, it } from 'vitest'
import { readCash } from './performance'

const date = '2025-02-03'
const movement = {
  kind: 'Deposit',
  amountUsd: '9007199254740993.000000000001',
  effectiveAtOriginal: '2025-02-04T21:30:00.123456-05:00',
  instrumentId: null,
}
const cash = {
  revision: 2,
  openingAtUtc: date + 'T21:00:00Z',
  openingUsd: '0',
  flowsConfirmedThroughUtc: null,
  dividendsConfirmedThroughUtc: null,
  movements: [movement],
}
it('retains the precise amount, original offset and revision for a replacement', () => {
  expect(readCash(cash)).toMatchObject({
    expectedRevision: 2,
    openingAt: date + 'T23:00:00+02:00',
    openingUsd: '0',
    flowsConfirmedThrough: '',
    movements: [
      {
        amountUsd: movement.amountUsd,
        effectiveAt: movement.effectiveAtOriginal,
      },
    ],
  })
})
it('rejects inconsistent cash statements before offering to replace them', () => {
  for (const patch of [
    { revision: 0 },
    { movements: [{ ...movement, amountUsd: 1 }] },
    {
      movements: [
        { ...movement, instrumentId: '01900000-0000-7000-8000-000000000002' },
      ],
    },
  ]) {
    expect(() => readCash({ ...cash, ...patch })).toThrow()
  }
})
