import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { firstPage, pagingParams, readPaging, rowsOf } from '../api/paging'
import { createAppI18n } from '../i18n'
import { Pager } from './pager'

const scroll = vi.fn()
beforeEach(() => {
  Element.prototype.scrollIntoView = scroll
})
afterEach(() => vi.restoreAllMocks())

function List({
  total,
  start = firstPage,
}: {
  total: number
  start?: typeof firstPage
}) {
  const [paging, setPaging] = useState(start)
  const rows = rowsOf(
    Array.from({ length: total }, (_, i) => i + 1),
    paging,
  )
  return (
    <div className="portfolio-panel">
      <p>
        {rows[0]}–{rows.at(-1)}
      </p>
      <Pager {...paging} totalCount={total} onPaging={setPaging} />
    </div>
  )
}
const show = (total: number, start?: typeof firstPage) =>
  render(
    <I18nextProvider i18n={createAppI18n('en')}>
      <List total={total} start={start} />
    </I18nextProvider>,
  )

it('changes the page and starts again with another number of rows', async () => {
  show(120)
  expect(screen.getByText('1–20')).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: 'Next page' }))
  expect(screen.getByText('21–40')).toBeVisible()
  expect(screen.getByText('Page 2 of 6')).toBeVisible()
  await userEvent.selectOptions(screen.getByLabelText('Rows per page'), '100')
  expect(screen.getByText('1–100')).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: 'Next page' }))
  expect(screen.getByText('101–120')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled()
})

it('goes up to the start of a long list only when it is out of sight', async () => {
  show(60)
  await userEvent.click(screen.getByRole('button', { name: 'Next page' }))
  expect(scroll).not.toHaveBeenCalled()
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
    top: -300,
  } as DOMRect)
  await userEvent.click(screen.getByRole('button', { name: 'Next page' }))
  expect(scroll).toHaveBeenCalledTimes(1)
})

it('is not there for a short list and leads back from a page that does not exist', async () => {
  show(20).unmount()
  expect(screen.queryByLabelText('Rows per page')).toBeNull()
  // All rows are on one page, but the choice of fewer rows stays.
  const { unmount } = show(30, { page: 1, size: 50 })
  expect(screen.getByLabelText('Rows per page')).toHaveValue('50')
  expect(screen.queryByRole('button')).toBeNull()
  unmount()
  show(30, { page: 9, size: 20 })
  await userEvent.click(screen.getByRole('button', { name: 'First page' }))
  expect(screen.getByText('1–20')).toBeVisible()
})

it('keeps the page in the address', () => {
  const read = (query: string) => readPaging(new URLSearchParams(query))
  expect(read('page=3&size=50')).toEqual({ page: 3, size: 50 })
  for (const wrong of ['', 'page=0&size=30', 'page=1.5', 'page=x&size=1000'])
    expect(read(wrong)).toEqual(firstPage)
  expect(pagingParams({ page: 3, size: 50 })).toEqual({ page: '3', size: '50' })
  expect(pagingParams(firstPage)).toEqual({})
})
