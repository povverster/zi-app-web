import AxeBuilder from '@axe-core/playwright'
import {
  expect,
  test,
  type Locator,
  type Page,
  type TestInfo,
} from '@playwright/test'
import { testAdmin, testAccount } from '../../src/test/accounts'
import { expectAlternatingRows } from './rows'

// Invented assets with short and long symbols and names.
const assets = [
  ['O', 'Invented Income'],
  ['DEMO', 'Invented International Artificial Intelligence & Technology ETF'],
  ['LONGSYMBOL.PR-A', 'Invented Preferred Shares'],
  ['ABC', 'Invented Bond Market ETF'],
].map(([symbol, name], i) => ({
  id: '00000000-0000-4000-8000-00000000000' + (i + 1),
  symbol: symbol!,
  name: name!,
  type: 'Etf',
  currencyCode: 'USD',
  isin: null,
  isUsed: i % 2 === 0,
  splits: 0,
}))

async function open(page: Page, info: TestInfo, path: string) {
  if (info.project.name.includes('mobile'))
    await page.setViewportSize({ width: 320, height: 800 })
  await page.goto(path)
}

async function verifyColumns(
  page: Page,
  info: TestInfo,
  name: string,
  area: Page | Locator = page,
) {
  const narrow = info.project.name.includes('mobile')
  const list = area.getByRole('list').filter({ hasText: 'LONGSYMBOL' })
  await expect(list.getByRole('listitem')).toHaveCount(assets.length)
  // All symbols start at one place, and all names at another.
  const starts = async (column: string) => {
    const all = await list
      .locator(column)
      .evaluateAll((cells) =>
        cells.map((cell) => Math.round(cell.getBoundingClientRect().x)),
      )
    expect(all).toHaveLength(assets.length)
    expect(new Set(all).size).toBe(1)
    return all[0]!
  }
  // The row under the pointer has another color.
  await page.mouse.move(0, 0)
  await expectAlternatingRows(list.getByRole('listitem'))
  const symbols = await starts('strong')
  const names = await starts('span')
  // A phone has no room for columns, so a name is under its symbol.
  if (narrow) expect(names).toBe(symbols)
  else expect(names).toBeGreaterThan(symbols + 100)
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true)
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations,
  ).toEqual([])
  await page.screenshot({ path: info.outputPath(name + '.png') })
  return list
}

test('a user sees symbols and names in columns and opens an asset anywhere in its row', async ({
  page,
}, info) => {
  await page.route('**/api/auth/me', (r) => r.fulfill({ json: testAccount }))
  await page.route('**/api/instruments?*', (r) =>
    r.fulfill({
      json: {
        items: assets,
        page: 1,
        pageSize: 20,
        totalCount: assets.length,
      },
    }),
  )
  await open(page, info, '/instruments')
  const list = await verifyColumns(page, info, 'user')
  const row = list.getByRole('button', { name: 'ABC Invented Bond Market ETF' })
  const box = (await row.boundingBox())!
  await row.click({ position: { x: box.width - 5, y: box.height / 2 } })
  await expect(page).toHaveURL('/instruments/' + assets[3]!.id + '/splits')
})

test('an administrator sees the same columns next to the checkboxes', async ({
  page,
}, info) => {
  await page.route('**/api/auth/me', (r) => r.fulfill({ json: testAdmin }))
  await page.route('**/api/instruments/usage', (r) =>
    r.fulfill({ json: assets }),
  )
  await open(page, info, '/instruments')
  const list = await verifyColumns(page, info, 'admin')
  await expect(list.getByText('In use', { exact: true })).toHaveCount(2)
  await list.getByLabel('Select ABC').check()
  const row = list.getByRole('link', { name: 'ABC Invented Bond Market ETF' })
  const box = (await row.boundingBox())!
  await row.click({ position: { x: box.width - 5, y: box.height / 2 } })
  await expect(page).toHaveURL('/instruments/' + assets[3]!.id + '/splits')
})

test('the import shows known, deleted and added assets in the same columns', async ({
  page,
}, info) => {
  await page.route('**/api/auth/me', (r) => r.fulfill({ json: testAdmin }))
  await page.route('**/api/auth/csrf', (r) =>
    r.fulfill({ json: { token: 'test-csrf' } }),
  )
  await page.route('**/api/instruments/import/preview', (r) =>
    r.fulfill({
      json: {
        missing: [{ symbol: 'NEW', name: 'Invented New Company' }],
        existing: assets,
        unsupportedTickers: [],
        renamed: [],
        notInFiles: assets.map((asset, i) => ({
          ...asset,
          isUsed: false,
          splits: i,
        })),
      },
    }),
  )
  await page.route('**/api/instruments/import', (r) =>
    r.fulfill({ json: { added: assets, renamed: 0, deleted: 0 } }),
  )
  await open(page, info, '/instruments/import')
  await page.getByLabel('Excel files (.xlsx)').setInputFiles({
    name: 'Trades.xlsx',
    mimeType: 'application/octet-stream',
    buffer: Buffer.from('stub'),
  })
  await page.getByRole('button', { name: 'Check files' }).click()
  const zone = page.getByRole('region', { name: 'Danger zone' })
  await verifyColumns(page, info, 'deleted', zone)
  await page.getByText('Already in the catalog: 4').click()
  await verifyColumns(page, info, 'known', page.locator('details').first())
  await page.getByLabel('Instrument type').selectOption('Stock')
  await page.getByRole('button', { name: 'Save selected assets: 1' }).click()
  await expect(page.getByRole('status')).toContainText('Added: 4.')
  const added = await verifyColumns(page, info, 'added')
  await added.getByRole('link', { name: 'ABC Invented Bond Market' }).click()
  await expect(page).toHaveURL('/instruments/' + assets[3]!.id + '/splits')
})
