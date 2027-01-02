import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { describe, expect, it, vi } from 'vitest'
import {
  readPendingCount,
  readPendingRatesStep,
  type PendingRatesStep,
} from '../../api/pending-rates'
import { createAppI18n } from '../../i18n'
import { MissingRates } from './missing-rates'

const portfolioId = '019a0000-0000-7000-8000-000000000011'
const path = '/api/portfolios/' + portfolioId + '/trades/exchange-rates'
const step = (change: Partial<PendingRatesStep> = {}) => ({
  resolved: 2,
  pending: 0,
  nextAfter: null,
  missingDates: [],
  ...change,
})
const name = 'Get NBU rates for all trades'

function start(
  pending: number,
  ...replies: (() => Response | Promise<Response>)[]
) {
  const bodies: unknown[] = []
  const onChange = vi.fn()
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith('/csrf')) return Response.json({ token: 'fresh' })
      if (url === path + '/pending') return Response.json({ pending })
      expect(url).toBe(path + '/resolve-pending')
      bodies.push(JSON.parse(init!.body as string))
      return replies.shift()!()
    }),
  )
  const view = render(
    <I18nextProvider i18n={createAppI18n('en')}>
      <MissingRates portfolioId={portfolioId} onChange={onChange} />
    </I18nextProvider>,
  )
  return { bodies, onChange, view }
}
const json = (value: unknown) => () => Response.json(value)

describe('missing NBU rates', () => {
  it('repeats the request until every date is done and shows the progress', async () => {
    let finish: (reply: Response) => void = () => {}
    const { bodies, onChange } = start(
      5,
      json(step({ pending: 3, nextAfter: '2025-01-10' })),
      () => new Promise<Response>((resolve) => (finish = resolve)),
    )
    expect(
      await screen.findByText(/^Trades without an NBU rate: 5\./),
    ).toBeVisible()
    expect(bodies).toEqual([])
    await userEvent.click(screen.getByRole('button', { name }))
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        'Rates added: 2 of 5',
      ),
    )
    expect(screen.getByRole('button', { name: /Getting rates/ })).toBeDisabled()
    await waitFor(() => expect(bodies).toHaveLength(2))
    finish(Response.json(step({ resolved: 3 })))
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('Rates added: 5.'),
    )
    await waitFor(() => expect(screen.getByRole('status')).toHaveFocus())
    expect(bodies).toEqual([{ after: null }, { after: '2025-01-10' }])
    expect(screen.queryByRole('button')).toBeNull()
    expect(onChange).toHaveBeenCalledTimes(1)
  })
  it('names the dates and trades that stay without a rate', async () => {
    start(
      4,
      json(
        step({
          pending: 2,
          nextAfter: '2025-01-10',
          missingDates: ['2025-01-09'],
        }),
      ),
      json(step({ resolved: 0, pending: 2, missingDates: ['2025-02-01'] })),
    )
    await userEvent.click(await screen.findByRole('button', { name }))
    expect(
      await screen.findByText(
        'NBU gave no usable rate for: Jan 9, 2025; Feb 1, 2025',
      ),
    ).toBeVisible()
    expect(screen.getByText(/^Trades still without a rate: 2\./)).toBeVisible()
  })
  it('keeps the added rates after an outage and can be started again', async () => {
    const { bodies, onChange } = start(
      4,
      json(step({ pending: 2, nextAfter: '2025-01-10' })),
      () => Response.json({ code: 'UpstreamUnavailable' }, { status: 503 }),
      json(step()),
    )
    await userEvent.click(await screen.findByRole('button', { name }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Try again later',
    )
    expect(screen.getByRole('status')).toHaveTextContent('Rates added: 2.')
    expect(screen.getByText(/^Trades without an NBU rate: 2\./)).toBeVisible()
    expect(onChange).toHaveBeenCalledTimes(1)
    await userEvent.click(screen.getByRole('button', { name }))
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('Rates added: 4.'),
    )
    expect(screen.queryByRole('alert')).toBeNull()
    expect(bodies[2]).toEqual({ after: null })
  })
  it('stops if the server does not move to later dates', async () => {
    const same = step({ resolved: 0, pending: 4, nextAfter: '2025-01-10' })
    const { bodies } = start(4, json(same), json(same))
    await userEvent.click(await screen.findByRole('button', { name }))
    expect(await screen.findByRole('alert')).toBeVisible()
    expect(bodies).toHaveLength(2)
  })
  it('shows nothing when no rate is missing', async () => {
    const { view } = start(0)
    await waitFor(() => expect(fetch).toHaveBeenCalled())
    await waitFor(() => expect(view.container).toBeEmptyDOMElement())
  })
  it('refuses malformed responses', () => {
    for (const raw of [null, {}, { pending: -1 }, { pending: '5' }])
      expect(() => readPendingCount(raw)).toThrow()
    for (const change of [
      { resolved: 1.5 },
      { nextAfter: 'later' },
      { nextAfter: undefined },
      { missingDates: ['2025-13-01'] },
    ])
      expect(() => readPendingRatesStep({ ...step(), ...change })).toThrow()
    expect(readPendingRatesStep(step()).resolved).toBe(2)
  })
})
