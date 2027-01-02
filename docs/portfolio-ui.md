# Portfolio workspace

From the signed-in overview, choose **Open portfolios**. The list shows the
current account's portfolios in API order. It starts with active portfolios and
uses pages of 20. The archive filter and page are in the URL, so reload and
browser history preserve the view.

| Route                       | Actions                                                                                                |
| --------------------------- | ------------------------------------------------------------------------------------------------------ |
| `/portfolios`               | Browse portfolios, include archived records, move between pages                                        |
| `/portfolios/new`           | Create a USD portfolio and open its saved details                                                      |
| `/portfolios/:id`           | The value, the shares, the imports and the settings in tabs, and buttons to the other pages            |
| `/portfolios/:id/balances`  | [Record balances](performance-ui.md#compare-with-the-sp-500-by-hand) and compare them with the S&P 500 |
| `/portfolios/:id/cash`      | See or correct [deposits and dividends](performance-ui.md#enter-cash)                                  |
| `/portfolios/:id/dividends` | See [dividends](#dividends) in USD and UAH by year, asset and payment                                  |

The buttons next to the name open **Holdings**, **Trade history**, **Tax report** and **Dividends**. Below them are three tabs:

1. **Value** has the [result and the chart](performance-ui.md#value-and-shares).
2. **What you own** has the share, the value and the profit of every asset.
3. **Import and settings** has:
   - **Update from Freedom24** with both imports and a link to the cash statement.
   - **Record your balance** for people who want to [compare by hand](performance-ui.md#compare-with-the-sp-500-by-hand). Its result is above the form while the portfolio has no chart.
   - The buttons to rename or archive the portfolio.

A new portfolio has no values yet, so it shows the third part without tabs. An archived portfolio has no imports, and its third tab is **Settings**.

## Dividends

Open **Portfolios → a portfolio → Dividends**. The page shows the dividends before tax in dollars and hryvnia, the withheld tax and what the account received:

1. If rates are missing, select **Get NBU rates for all dividends** and keep the page open until it shows **Rates added**. Until then, hryvnia amounts that need a missing rate show "—".
2. The page opens with the current year, or with the newest year that has dividends while the current one has none. Choose another **Period**: all time, the last 7 days, today, yesterday, a month, a quarter, a year or your own dates. The lists have only months, quarters and years with dividends. The choice stays in the address, as `?from=2025-01-01&to=2025-12-31` or `?period=all`.
3. The first block has the totals, a bar for the received amount of each month, and the last day that is covered. Long periods have a bar for each quarter or year. To add later dividends, [import newer files](performance-ui.md#import-deposits-and-dividends-from-freedom24).
4. The second block has tabs. **By asset** splits the same amounts. When the period has dividends of several years, **By year** does too.
5. The tab **Payments** lists every dividend with its NBU rate, the newest first. A cancelled dividend is negative, and a tax refund is marked.

Before tax is the received amount plus the withheld tax. Each payment is multiplied by the NBU rate of its day, and the hryvnia totals add the exact results, so they can differ by a kopiyka from the sum of the rounded rows.

The page only shows dividends. To correct one, select **See or correct deposits and dividends** in the tab **Import and settings** of the portfolio. It calculates no tax and is not a tax report.

The page is in `src/pages/dividends.tsx`. The API calculates every total. See the [dividend contract](../../zi-app-api/docs/portfolios/dividends.md).

## Archive and rename

Archive and restore require confirmation. Archiving retains records, and archived
portfolios still reserve their names. The API permits renaming an archived portfolio.
Names are trimmed, case-sensitive and limited to 200 characters. Different accounts
can use the same name. Administrators have no portfolios and see **Access
restricted** on these pages. The existing [API contract](../../zi-app-api/docs/portfolios/portfolio-management.md)
defines the HTTP responses and persistence rules.

## Implementation and checks

- `src/pages/portfolios.tsx` owns the views. `src/api/portfolios.ts` validates
  responses. The shared client obtains CSRF tokens for POST and PUT. The API
  supplies IDs, USD currency, owner and creation time.
- Reads and writes are scoped to mounted screens and canceled on unmount. Session
  and route keys clear previous-account state. A 401 uses the shared sign-in flow.
  Duplicate names, forbidden access, missing records and network failures show
  localized messages. An uncertain write asks the user to check the list.
- Run `npm run check`, `npm run test:e2e`, then the preview run in [README](../README.md).
  Browser coverage includes English, Ukrainian and Russian list/create/detail/edit
  screens, narrow layouts, accessibility, retry, paging, name validation, session
  expiry and discarding a private edit on account switch.
- With Docker running, use `npm run test:api:real`. The existing disposable
  harness builds the sibling API and applies its migrations inside the test
  database. The portfolio case creates an owner, verifies persistence after
  reload, checks archived-name conflicts, and verifies another account (an
  administrator) gets 403 for create, rename, archive and restore. The five
  authentication scenarios use the same harness. Ports and cleanup are in
  [authentication acceptance](authentication-ui.md).

### Verified on 2026-11-29

The web checks passed with Node 22.23.2 and npm 10.9.8, including 66 unit and
component tests and the production build. All 28 desktop/mobile Chromium cases
passed against both the development server and the built bundle. Automated
accessibility checks passed for the portfolio screens in all three languages.
The Ukrainian desktop list and mobile detail screenshots were inspected.
All six actual-API cases passed using a disposable PostgreSQL database, and
the runner removed its test container and volumes. The API Release build passed.

## Following stage

Portfolio detail now links to [manual trading](trading-ui.md), [holdings and splits](holdings-ui.md) and the [tax report](tax-report-ui.md).
