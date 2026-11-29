# Portfolio workspace

From the signed-in overview, choose **Open portfolios**. The list shows the
current account's portfolios in API order. It starts with active portfolios and
uses pages of 20. The archive filter and page are in the URL, so reload and
browser history preserve the view.

| Route             | Actions                                                                   |
| ----------------- | ------------------------------------------------------------------------- |
| `/portfolios`     | Browse portfolios, include archived records, move between pages           |
| `/portfolios/new` | Create a USD portfolio and open its saved details                         |
| `/portfolios/:id` | View name, status, currency and creation date, rename, archive or restore |

Archive and restore require confirmation. Archiving retains records, and archived
portfolios still reserve their names. The API permits renaming an archived portfolio.
Names are trimmed, case-sensitive and limited to 200 characters. Different accounts
can use the same name. Super administrators have the same portfolio ownership rules
as ordinary users. The existing [API contract](../../zi-app-api/docs/portfolios/portfolio-management.md)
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
  reload, checks archived-name conflicts, and verifies another account (a super
  administrator) gets 404 for detail, rename, archive and restore. The five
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

## Next stage

Start **instrument selection and manual trades** from the portfolio detail page.
Read the [manual trade contract](../../zi-app-api/docs/trading/manual-trade-entry.md)
and [NBU contract](../../zi-app-api/docs/exchange-rates/nbu-exchange-rates.md).
Use the searchable catalog and existing owner-scoped trade endpoints. Cover
buy/sell entry, fees, trade history, correction reason/audit and rate status.
Allow reading archived portfolios and require restoration before trade changes.
Keep quantity, price and fee as exact decimal strings. Preserve the broker's
original timestamp, offset and calendar date. Test duplicate broker IDs,
archived writes and two-account isolation against the disposable API.
