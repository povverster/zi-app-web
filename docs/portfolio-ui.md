# Portfolio workspace

From the signed-in overview, choose **Open portfolios**. The list shows the
current account's portfolios in API order. It starts with active portfolios and
uses pages of 20. The archive filter and page are in the URL, so reload and
browser history preserve the view.

| Route                      | Actions                                                                                                             |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `/portfolios`              | Browse portfolios, include archived records, move between pages                                                     |
| `/portfolios/new`          | Create a USD portfolio and open its saved details                                                                   |
| `/portfolios/:id`          | Your result and the balance form, links to holdings, trades and reports, broker imports, rename, archive or restore |
| `/portfolios/:id/balances` | [Record balances](performance-ui.md#compare-with-the-sp-500-by-hand) and compare them with the S&P 500              |

The portfolio page has four parts, from top to bottom:

1. **Your result** compares the last recorded balance with the same money in the S&P 500. It appears after the first record.
2. **Record your balance** is the form for a new record. It holds the page's only green button.
3. **Holdings**, **Trade history** and **Reports**. Reports opens the annual reports, which link to the tax reports.
4. **Update from Freedom24** has both imports and a link to the cash statement.

The Performance page stays at `/portfolios/:id/performance` but has no link here until real market prices exist.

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

Portfolio detail now links to [manual trading](trading-ui.md), [holdings and splits](holdings-ui.md) and [annual portfolio reports](annual-report-ui.md).
