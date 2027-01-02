import { expect, test, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { request } from 'node:http'
import {
  createAccount,
  expectRestricted,
  followNavigation,
  signIn,
} from '../real-api/accounts'
import { post, switchTo } from '../real-api/portfolio-fixture'
import {
  cashWorkbook,
  tradesWorkbook,
  workbook,
} from '../real-api/broker-workbook'

// Declare the size without sending it all. The API answers and closes the connection
// at once, so a browser that is still uploading may see only a network error.
async function declareUpload(page: Page, size: number) {
  const { token } = await (await page.request.get('/api/auth/csrf')).json()
  const cookies = await page.context().cookies()
  const url = new URL('/api/instruments/import/preview', page.url())
  return new Promise<string>((accept, reject) => {
    const upload = request(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'multipart/form-data; boundary=test',
        'Content-Length': size,
        Cookie: cookies.map((c) => c.name + '=' + c.value).join('; '),
        'X-CSRF-TOKEN': token,
      },
    })
    upload.on('error', reject)
    upload.on('response', (response) => {
      let body = ''
      response.on('data', (part) => (body += part))
      response.on('error', reject)
      response.on('end', () => {
        accept(response.statusCode + ' ' + body)
        upload.destroy()
      })
    })
    upload.write('--test\r\n')
  })
}

const type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
test('an administrator adds assets from broker files and corrects one, and users cannot', async ({
  page,
}) => {
  test.slow()
  const id = randomUUID().slice(0, 8).toUpperCase()
  const fund = 'F' + id,
    company = 'S' + id
  const files = [
    {
      name: 'Trades.xlsx',
      mimeType: type,
      buffer: tradesWorkbook(company + '.US', 'EUR/USD', fund + '.US'),
    },
    {
      name: 'cash_flow.xlsx',
      mimeType: type,
      buffer: cashWorkbook(
        `Dividends on security (Invented Fund ETF (${fund}.US)), record date 2025-01-02.`,
      ),
    },
  ]
  await signIn(page)
  const email = await createAccount(page)
  await followNavigation(page, 'Stock and ETF splits')
  await page
    .getByRole('link', { name: 'Import assets from broker files' })
    .click()
  const input = page.getByLabel('Excel files (.xlsx)')
  const check = page.getByRole('button', { name: 'Check files' })
  await input.setInputFiles([
    files[0]!,
    {
      name: 'balance.xlsx',
      mimeType: type,
      buffer: workbook([['Date', 'Balance']]),
    },
  ])
  await check.click()
  await expect(page.getByRole('alert')).toContainText('“balance.xlsx” is not')

  // The page stops oversized files itself. Make sure the API does too.
  expect(await declareUpload(page, 3 * 1024 * 1024)).toMatch(
    /^400 .*Request body too large/s,
  )

  await input.setInputFiles(files)
  await check.click()
  await expect(page.getByRole('status')).toHaveText(
    'Missing from the catalog: 2',
  )
  const first = page.getByRole('group', { name: fund })
  await expect(first.getByLabel('Instrument name')).toHaveValue(
    'Invented Fund ETF',
  )
  await first.getByLabel('Instrument type').selectOption('Etf')
  const second = page.getByRole('group', { name: company })
  await second.getByLabel('Instrument name').fill('Invented Company')
  await second.getByLabel('Instrument type').selectOption('Stock')
  await page.getByRole('button', { name: 'Save selected assets: 2' }).click()
  await expect(page.getByRole('status')).toHaveText(
    'Added: 2. Renamed: 0. Deleted: 0.',
  )

  await page.getByRole('button', { name: 'Check other files' }).click()
  await input.setInputFiles(files)
  await check.click()
  await expect(page.getByRole('status')).toHaveText(
    'The catalog already has every US asset from these files.',
  )
  await page.getByText('Already in the catalog: 2').click()
  await expect(
    page.getByRole('listitem').filter({ hasText: `${fund} Invented Fund ETF` }),
  ).toBeVisible()

  // Replacing deletes only the assets that the files leave out.
  const spare = 'X' + id
  const replace = page.getByRole('button', { name: 'Replace the catalog' })
  const added = await post(page, '/instruments', {
    symbol: spare,
    name: 'Unused asset',
    type: 'Etf',
  })
  expect(added.status).toBe(201)
  const { items } = await (
    await page.request.get('/api/instruments?pageSize=100')
  ).json()
  const symbols = items.map((item: { symbol: string }) => item.symbol + '.US')
  await input.setInputFiles({
    name: 'Trades.xlsx',
    mimeType: type,
    buffer: tradesWorkbook(
      ...symbols.filter((ticker: string) => ticker !== spare + '.US'),
    ),
  })
  await check.click()
  await expect(page.getByText('Assets that will be deleted: 1')).toBeVisible()
  await expect(
    page.getByRole('listitem').filter({ hasText: spare + ' Unused asset' }),
  ).toBeVisible()
  await replace.click()
  await page.getByLabel('Type “delete assets” to confirm').fill('delete assets')
  await replace.click()
  await expect(page.getByRole('status')).toHaveText(
    'Added: 0. Renamed: 0. Deleted: 1.',
  )
  expect(
    (await page.request.get('/api/instruments/' + added.data.id)).status(),
  ).toBe(404)

  await followNavigation(page, 'Stock and ETF splits')
  // Several assets can be deleted at once, but only when all of them are unused.
  const unwanted = ['Y' + id, 'Z' + id]
  for (const symbol of unwanted)
    expect(
      (
        await post(page, '/instruments', {
          symbol,
          name: 'Unwanted asset',
          type: 'Etf',
        })
      ).status,
    ).toBe(201)
  await page.reload()
  await page.getByLabel('Symbol or name').fill(id)
  for (const symbol of unwanted)
    await page.getByLabel('Select ' + symbol).check()
  const remove = page.getByRole('button', { name: 'Delete selected assets: 2' })
  await remove.click()
  await page.getByLabel('Type “delete assets” to confirm').fill('delete assets')
  await remove.click()
  // The list reloads at the same moment and shows its own loading status.
  await expect(page.getByText('Assets deleted: 2.')).toBeVisible()
  await expect(page.getByLabel(/^Select [FSYZ]/)).toHaveCount(2)
  await page.getByRole('link', { name: new RegExp(company) }).click()
  await page.getByRole('link', { name: 'Edit asset' }).click()
  const edit = new URL(page.url()).pathname
  const save = page.getByRole('button', { name: 'Save asset' })
  await page.getByLabel('Symbol').fill(fund.toLowerCase())
  await save.click()
  await expect(page.getByRole('alert')).toHaveText(
    'Another asset already has this symbol or ISIN. Nothing was saved.',
  )
  await page.getByLabel('Symbol').fill(company.toLowerCase() + '.b')
  await page.getByLabel('Instrument name').fill('Corrected   Company')
  await save.click()
  await expect(page.getByText(`${company}.B · Corrected Company`)).toBeVisible()

  await switchTo(page, email)
  await page.goto(edit)
  await expectRestricted(page)
  await page.goto(edit.replace(/edit$/, 'splits'))
  await expect(page.getByText('Corrected Company')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Edit asset' })).toHaveCount(0)
  await followNavigation(page, 'Stock and ETF splits')
  await expect(
    page.getByRole('heading', { name: 'Instrument', exact: true }),
  ).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'Import assets from broker files' }),
  ).toHaveCount(0)
  await page.goto('/instruments/import')
  await expectRestricted(page)
})
