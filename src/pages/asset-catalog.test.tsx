import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { App } from '../app/app'
import { AuthProvider } from '../auth/provider'
import { createAppI18n } from '../i18n'
import { testAccount, testAdmin } from '../test/accounts'

const asset = (n: number, symbol: string, isUsed = false, splits = 0) => ({
  id: '019a0000-0000-7000-8000-00000000000' + n,
  symbol,
  name: symbol + ' Fund',
  isUsed,
  splits,
})
const rows = [
  asset(1, 'AAA'),
  asset(2, 'BBB', false, 2),
  asset(3, 'CCC', true),
  asset(4, 'DDD'),
]
function start(
  remove: () => Response = () =>
    Response.json({ added: [], renamed: 0, deleted: 2 }),
  account: typeof testAdmin | typeof testAccount = testAdmin,
) {
  const lists = [rows, rows.slice(2)]
  const sent: unknown[] = []
  const urls: string[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      urls.push(url)
      if (url.endsWith('/me')) return Response.json(account)
      if (url.endsWith('/csrf')) return Response.json({ token: 'fresh' })
      if (url === '/api/instruments/delete') {
        sent.push(JSON.parse(String(init!.body)))
        return remove()
      }
      if (url === '/api/instruments/usage') return Response.json(lists.shift())
      return Response.json({ items: [], page: 1, pageSize: 20, totalCount: 0 })
    }),
  )
  render(
    <I18nextProvider i18n={createAppI18n('en')}>
      <MemoryRouter initialEntries={['/instruments']}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>
    </I18nextProvider>,
  )
  return { sent, urls }
}
const box = (symbol: string) =>
  screen.getByRole('checkbox', { name: 'Select ' + symbol })
const remove = (total: number) =>
  screen.getByRole('button', { name: 'Delete selected assets: ' + total })
async function confirm(total: number) {
  await userEvent.click(remove(total))
  expect(remove(total)).toBeDisabled()
  await userEvent.type(
    screen.getByLabelText('Type “delete assets” to confirm'),
    'delete assets',
  )
  await userEvent.click(remove(total))
}

describe('asset list', () => {
  it('deletes only the selected assets after a typed confirmation', async () => {
    const { sent } = start()
    await screen.findByRole('heading', { name: 'Assets: 4' })
    expect(remove(0)).toBeDisabled()
    await userEvent.click(box('AAA'))
    // A selected asset stays selected while the search hides it.
    await userEvent.type(screen.getByLabelText('Symbol or name'), 'bbb')
    expect(screen.queryByRole('link', { name: 'AAA AAA Fund' })).toBeNull()
    await userEvent.click(box('BBB'))
    await userEvent.click(remove(2))
    const zone = within(screen.getByRole('region', { name: 'Danger zone' }))
    expect(
      zone.getAllByRole('listitem').map((item) => item.textContent),
    ).toEqual([
      'AAA · AAA Fund',
      'BBB · BBB FundRecorded splits that will be deleted: 2',
    ])
    expect(box('BBB')).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(sent).toEqual([])
    await confirm(2)
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Assets deleted: 2.',
    )
    expect(sent).toEqual([{ ids: [rows[0]!.id, rows[1]!.id] }])
    await userEvent.clear(screen.getByLabelText('Symbol or name'))
    expect(screen.getByRole('heading', { name: 'Assets: 2' })).toBeVisible()
    expect(remove(0)).toBeDisabled()
  })
  it('never selects an asset in use', async () => {
    const { sent } = start()
    expect(await screen.findByText('In use')).toBeVisible()
    expect(box('CCC')).toBeDisabled()
    const all = screen.getByRole('checkbox', { name: /^Select all unused/ })
    await userEvent.click(all)
    expect(box('CCC')).not.toBeChecked()
    await userEvent.click(box('DDD'))
    expect(all).not.toBeChecked()
    await userEvent.click(all)
    await userEvent.click(all)
    expect(remove(0)).toBeDisabled()
    await userEvent.click(all)
    await confirm(3)
    expect(sent).toEqual([{ ids: [rows[0]!.id, rows[1]!.id, rows[3]!.id] }])
  })
  it.each([
    [
      { code: 'InUse', subject: 'AAA, BBB' },
      409,
      'Trades or dividends already use AAA, BBB. Nothing was changed.',
    ],
    [{ code: 'Changed' }, 409, 'Nothing was deleted. Check your selection'],
    [{}, 500, 'The request could not be confirmed. Check the list'],
  ])('explains %o and reloads the list', async (problem, status, message) => {
    start(() => Response.json(problem, { status }))
    await userEvent.click(await screen.findByLabelText('Select AAA'))
    await userEvent.click(box('DDD'))
    await confirm(2)
    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    // Only what is still in the refreshed list stays selected.
    expect(
      await screen.findByRole('heading', { name: 'Assets: 2' }),
    ).toBeVisible()
    expect(box('DDD')).toBeChecked()
    expect(remove(1)).toBeEnabled()
  })
  it('opens an asset and adds a new one', async () => {
    start()
    expect(
      await screen.findByRole('link', { name: 'AAA AAA Fund' }),
    ).toHaveAttribute('href', '/instruments/' + rows[0]!.id + '/splits')
    await userEvent.click(
      screen.getByRole('button', { name: 'Add catalog instrument' }),
    )
    expect(screen.getByLabelText('Symbol')).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(await screen.findByLabelText('Select DDD')).toBeVisible()
  })
  it('gives regular users the search without any of these actions', async () => {
    const { urls } = start(undefined, testAccount)
    expect(await screen.findByText(/No matching instruments/)).toBeVisible()
    expect(urls).not.toContain('/api/instruments/usage')
    expect(screen.queryByRole('checkbox')).toBeNull()
    expect(screen.queryByRole('region', { name: 'Danger zone' })).toBeNull()
    expect(
      screen.queryByRole('button', { name: 'Add catalog instrument' }),
    ).toBeNull()
  })
})
