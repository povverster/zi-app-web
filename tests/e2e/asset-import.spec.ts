import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { testAdmin } from '../../src/test/accounts'
import { resources } from '../../src/i18n/resources'

const asset = {
  id: '00000000-0000-4000-8000-000000000001',
  symbol: 'DEMO',
  name: 'Invented company with a rather long name for a narrow screen',
  type: 'Stock',
  isin: null,
  currencyCode: 'USD',
}
test('asset import and editing fit every language and screen and stay accessible', async ({
  page,
}, info) => {
  test.slow()
  let inUse = false
  if (info.project.name.includes('mobile'))
    await page.setViewportSize({ width: 320, height: 800 })
  await page.route('**/api/auth/me', (r) => r.fulfill({ json: testAdmin }))
  await page.route('**/api/auth/csrf', (r) =>
    r.fulfill({ json: { token: 'test-csrf' } }),
  )
  await page.route('**/api/instruments/import/preview', (r) =>
    r.fulfill({
      json: {
        missing: [
          { symbol: 'AAA', name: 'Invented Total Market Index Fund ETF' },
          { symbol: 'BRK.B', name: null },
        ],
        existing: [asset],
        unsupportedTickers: ['FAKE.EU', 'OTHER.DE'],
        renamed: [
          {
            id: asset.id,
            symbol: asset.symbol,
            name: asset.name,
            fileName: 'Invented company after a merger with a longer name',
          },
        ],
        notInFiles: [
          {
            id: '00000000-0000-4000-8000-000000000002',
            symbol: 'EXTRA',
            name: 'Invented bond fund that nobody holds any more',
            isUsed: inUse,
            splits: 2,
          },
        ],
      },
    }),
  )
  await page.route('**/api/instruments/import', (r) =>
    r.fulfill({ json: { added: [asset], renamed: 1, deleted: 0 } }),
  )
  await page.route('**/api/instruments/usage', (r) =>
    r.fulfill({
      json: [
        { ...asset, isUsed: true, splits: 0 },
        {
          id: '00000000-0000-4000-8000-000000000002',
          symbol: 'EXTRA',
          name: 'Invented bond fund that nobody holds any more',
          isUsed: false,
          splits: 2,
        },
        {
          id: '00000000-0000-4000-8000-000000000003',
          symbol: 'SPARE',
          name: 'Invented fund',
          isUsed: false,
          splits: 0,
        },
      ],
    }),
  )
  await page.route('**/api/instruments/delete', (r) =>
    r.fulfill({ status: 409, json: { code: 'InUse', subject: 'EXTRA' } }),
  )
  await page.route('**/api/instruments/' + asset.id, (r) =>
    r.request().method() === 'PUT'
      ? r.fulfill({ status: 409, json: { code: 'Duplicate' } })
      : r.fulfill({ json: asset }),
  )
  async function verify(name: string) {
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true)
    expect(
      (
        await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
          .analyze()
      ).violations,
    ).toEqual([])
    await page.screenshot({
      path: info.outputPath(name + '.png'),
      fullPage: true,
    })
  }
  for (const language of ['en', 'uk', 'ru'] as const) {
    const t = resources[language].translation
    await page.goto('/instruments/import')
    await page.locator('#language').selectOption(language)
    await expect(
      page.getByRole('heading', { name: t['ai.title'] }),
    ).toBeVisible()
    await expect(page).toHaveTitle(t['ai.title'] + ' · ZiApp')
    await page.getByLabel(t['ai.files']).setInputFiles({
      name: 'Trades.xlsx',
      mimeType: 'application/octet-stream',
      buffer: Buffer.from('stub'),
    })
    await page.getByRole('button', { name: t['ai.check'] }).click()
    await expect(page.getByRole('status')).toHaveText(
      t['ai.missing'].replace('{{total}}', '2'),
    )
    await verify(language + '-missing')
    const zone = page.getByRole('region', { name: t['acct.danger'] })
    await zone.getByRole('button', { name: t['ai.replace'] }).click()
    const typed = zone.getByLabel(
      t['acct.typeName'].replace('{{name}}', t['ai.replacePhrase']),
    )
    const submit = zone.getByRole('button', { name: t['ai.replace'] })
    await expect(submit).toBeDisabled()
    await typed.fill(t['ai.replacePhrase'])
    await expect(submit).toBeEnabled()
    await verify(language + '-replace')
    await zone.getByRole('button', { name: t['acct.cancel'] }).click()
    await page.getByRole('checkbox').first().uncheck()
    const group = page.getByRole('group', { name: 'BRK.B' })
    await group.getByLabel(t['tr.instrumentName']).fill('Invented Holdings')
    await group.getByLabel(t['tr.type']).selectOption('Stock')
    await page
      .getByRole('button', { name: t['ai.save'].replace('{{total}}', '2') })
      .click()
    await expect(page.getByRole('status')).toHaveText(
      t['ai.saved']
        .replace('{{added}}', '1')
        .replace('{{renamed}}', '1')
        .replace('{{deleted}}', '0'),
    )
    await verify(language + '-added')

    inUse = true
    await page.getByRole('button', { name: t['ai.again'] }).click()
    await page.getByLabel(t['ai.files']).setInputFiles({
      name: 'Trades.xlsx',
      mimeType: 'application/octet-stream',
      buffer: Buffer.from('stub'),
    })
    await page.getByRole('button', { name: t['ai.check'] }).click()
    await expect(zone.getByRole('alert')).toContainText('EXTRA')
    await expect(zone.getByRole('button')).toHaveCount(0)
    await verify(language + '-in-use')
    inUse = false

    await page.goto('/instruments')
    await expect(
      page.getByLabel(t['ac.select'].replace('{{symbol}}', 'DEMO')),
    ).toBeDisabled()
    await page.getByLabel(t['ac.selectAll']).check()
    await verify(language + '-list')
    const remove = page.getByRole('button', {
      name: t['ac.deleteSelected'].replace('{{total}}', '2'),
    })
    await remove.click()
    await typed.fill(t['ai.replacePhrase'])
    await verify(language + '-delete')
    await remove.click()
    await expect(page.getByRole('alert')).toHaveText(
      t['ai.inUse'].replace('{{subject}}', 'EXTRA'),
    )
    await verify(language + '-refused')

    await page.goto('/instruments/' + asset.id + '/edit')
    await expect(
      page.getByRole('heading', { name: t['tr.editAsset'] }),
    ).toBeVisible()
    await expect(page).toHaveTitle(t['tr.editAsset'] + ' · ZiApp')
    const isin = page.getByLabel(t['tr.isin'])
    await isin.fill('US0378331006')
    expect(
      await isin.evaluate((input: HTMLInputElement) => input.validationMessage),
    ).toBe(t['tr.isinHelp'])
    await isin.fill('')
    await page.getByRole('button', { name: t['tr.saveAsset'] }).click()
    await expect(page.getByRole('alert')).toHaveText(t['tr.assetDuplicate'])
    await verify(language + '-edit')
  }
})
