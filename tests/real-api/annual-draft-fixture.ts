import { expect, type Page } from '@playwright/test'
import { post } from './portfolio-fixture'

export async function draftFor(
  page: Page,
  instrumentId: string,
  name: string,
  buy: string,
  sell: string,
) {
  const pf = await post(page, '/portfolios', { name })
  expect(pf.status).toBe(201)
  const base = '/portfolios/' + pf.data.id
  let saleId = ''
  for (const [side, price, hour] of [
    ['Buy', buy, '10'],
    ['Sell', sell, '11'],
  ]) {
    const tr = await post(page, base + '/trades', {
      instrumentId,
      side,
      executedAt: '2025-01-01T' + hour + ':00:00+02:00',
      quantity: '1',
      unitPriceUsd: price,
      feeUsd: '0',
    })
    expect(tr.status).toBe(201)
    if (side === 'Sell') saleId = tr.data.id
    expect(
      (
        await post(
          page,
          base + '/trades/' + tr.data.id + '/exchange-rate/resolve',
        )
      ).status,
    ).toBe(200)
  }
  const draft = await post(page, base + '/tax-reports', { taxYear: 2025 })
  expect(draft.status).toBe(201)
  return {
    base,
    portfolioId: pf.data.id as string,
    saleId,
    path: base + '/tax-reports/' + draft.data.id,
    id: draft.data.id,
  }
}
