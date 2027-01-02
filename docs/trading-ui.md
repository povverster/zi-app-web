# Manual trading workspace

Open **Portfolios → a portfolio → Trade history** to [review trades](#find-a-trade). Choose **Record a trade** to search by symbol or name, select a stock or ETF, and record a USD buy or sell. If it is missing, an administrator can add it under **Stock and ETF splits → Add catalog instrument**, or add several at once with [**Import assets from broker files**](#import-assets-as-an-administrator). See the [asset import contract](../../zi-app-api/docs/imports/asset-import.md). Each symbol is one asset. To correct a symbol, name, type or ISIN, an administrator selects the asset there and chooses **Edit asset**. The [asset rules](../../zi-app-api/docs/trading/manual-trade-entry.md#instrument-rules-and-corrections) are the same for adding, importing and editing.

## Find a trade

The newest trades come first. Each one takes one line: date and time as the broker recorded them, asset, type, quantity, price, amount without the fee, fee and NBU rate.

- Select a column heading to sort by it. Select it again to turn the order around.
- **Asset**, **Type** and **Period** filter the list. **Clear filters** removes them.
- **Period** offers the last 7 days, today, yesterday, the previous and the current month, every month, quarter and year with trades, and **Own dates**. It uses the date that the broker recorded.
- **Rows per page** under the list shows 20, 50 or 100.
- Select a date to open the trade. Your filters are still set when you come back. They start again when you leave the trade history.

Sorting and filters cover all pages. On a phone, the columns move sideways and the date stays in view. The page is in `src/pages/trading/history.tsx` and `src/api/trade-history.ts`. See the [API parameters](../../zi-app-api/docs/trading/manual-trade-entry.md#trade-history).

## Records, corrections and rates

- Enter the date and time as your broker shows them and choose their time zone: Kyiv, New York or UTC. The form starts with Kyiv. The app adds the offset of summer or winter time (`src/api/zone-time.ts`, with the fields in `src/pages/moment-fields.tsx`) and refuses a time that does not exist or is in the future. The NBU rate uses the entered date: a trade at 23:50 on December 31 in New York gets the rate of December 31, although it is already January 1 in UTC.
- A correction starts with the recorded date, time and zone. If you leave them, the app sends the recorded time unchanged, with its seconds and offset. A record with another offset, such as `+01:00`, keeps it in the list of zones. A trade without an original time shows its stored UTC time.
- Quantity and unit price must be positive. Fees can be zero. The API accepts up to 16 whole digits and 12 fractional digits. Amounts travel as decimal strings, including values outside JavaScript's safe integer range. Ukrainian and Russian allow a decimal comma; the request always uses a period. Grouping separators are unsupported.
- A broker transaction ID is optional. A duplicate or an oversold position produces a visible error and keeps the form open. If a response is interrupted, check history before resubmitting.
- **Correct trade** requires a reason and creates a replacement. The API preserves the original, its rate and the FIFO ordering key. The replacement starts with a pending rate. **Correction history** links both records and shows the reason, actor and time. **Include replaced and deleted trades** reveals prior versions in the ledger.
- Opening a trade reads its rate status. **Resolve rate for broker date** explicitly requests the exact-date USD/UAH rate for a current trade. An unavailable date stays pending. The detail shows verified source information supplied by the API, including NBU links when available. Older unverified links remain labeled as such. Resolution alone does not certify a tax report.
- Archived portfolios support history, details and audit reads. Restore the portfolio to create or correct trades or resolve rates. Trades are visible only to the portfolio's owner. Administrators cannot open them.

## Get NBU rates for all trades

Trades need an NBU rate before ZiApp can calculate profit and tax reports. When some have none, the trade history page, the holdings page and the result page of a trade import show how many.

1. Select **Get NBU rates for all trades** and keep the page open. It shows **Rates added** while it works. Expect about half a minute for 100 different dates.
2. When it is done, the page lists any dates for which NBU has no usable rate. Open those trades and check their dates.

If NBU is unavailable, the rates added so far stay. Select the button again later to continue. Trades that already have a rate never change. Archived portfolios do not show the button.

## Import trades from Freedom24

1. In Freedom24, export **Trades** in English as Excel, for the whole period since the account was opened.
2. Open **Portfolios → a portfolio → Import and settings**. A new portfolio shows this part at once. Under **Update from Freedom24**, select **Import trades**. The trade history page has the same import.
3. Choose the file and select **Check file**. Nothing is saved yet. The page lists new trades, changed trades with their old and new values, and trades you corrected yourself.
4. Select **Import trades**. New trades are added and changed ones updated. Your corrections and all other trades stay.

The import stops and names the assets when the catalog does not have them yet. An administrator adds them first. It also stops when more units would be sold than bought before, which usually means that a split is not recorded.

**Danger zone → Replace all trades** also deletes every trade that is not in the file, including trades entered by hand, and overwrites your own corrections. Deleted trades cannot be restored. The page lists them, warns when some are outside the period of the file, and asks for the portfolio name.

[Import deposits and dividends](performance-ui.md#import-deposits-and-dividends-from-freedom24) after the trades. An imported or updated trade starts with a pending NBU rate. [Get the rates together](#get-nbu-rates-for-all-trades) after the import. The [trade import contract](../../zi-app-api/docs/imports/trade-import.md) explains how trades are matched.

## Import assets as an administrator

Open **Stock and ETF splits → Import assets from broker files** and choose the Trades and cash_flow files. Complete the missing assets, clear the box next to any new name you do not want, then select **Save selected assets**.

**Danger zone → Replace the catalog** also deletes every asset that is not in the files, with its splits and stored prices, for all users. It asks you to type a confirmation. If trades or dividends use any of these assets, the page lists them and offers no replacement. The API enforces the same rule.

## Delete assets as an administrator

Open **Stock and ETF splits**, tick one or more assets and select **Danger zone → Delete selected assets**. **Select all unused assets in this list** ticks everything the search shows. The page lists what will be deleted, with recorded splits, and asks you to type a confirmation. Assets marked **In use** have trades or dividends and cannot be ticked. If someone starts to use a chosen asset in the meantime, the API deletes nothing and the page says which one.

## Code and verification

The protected route is `/portfolios/:id/trades` with `new`, `import`, `audit`, `:tradeId` and `:tradeId/correct` children. The UI is in `src/pages/trading`; `src/api/trading.ts` validates API data, handles exact decimals and maps error codes. The shared request client gets a fresh CSRF token per write. History requests resolve each distinct instrument once per page and cancel on navigation. State is discarded when the signed-in account changes.

See the [trade contract](../../zi-app-api/docs/trading/manual-trade-entry.md) and [NBU contract](../../zi-app-api/docs/exchange-rates/nbu-exchange-rates.md). Run `npm run check`, `npm run test:e2e` and the built-preview suite described in the [README](../README.md). With Docker and the sibling API checkout, run `npm run test:api:real`. The real trade test creates synthetic accounts and an instrument in its own disposable PostgreSQL database. Successful NBU resolution and missing-rate behavior use deterministic browser fixtures; the suite needs no live NBU call or personal workbooks.

On 2026-11-30, 72 unit/component tests, 36 desktop/mobile browser cases on each of dev and built preview, and seven real-API browser cases passed. The API Release build and 79 existing trade, NBU client and exchange-rate integration tests passed. Ukrainian desktop entry and mobile detail screenshots were visually inspected, and the automated accessibility checks passed in all three languages.

## Following stage — holdings and splits

The [holdings guide](holdings-ui.md) covers splits and positions. The [tax report guide](tax-report-ui.md) covers the tax on sales.

1. Start at portfolio detail and trade history. Use the existing [split and holdings API](../../zi-app-api/docs/holdings/splits-and-holdings.md) for owner-scoped positions, open FIFO lots, realized matches and an optional as-of cutoff with explicit offset. Include archived portfolios.
2. Display the calculation version and keep exact amounts [one click away](holdings-ui.md#reading-a-portfolio), preserve source trade and rate references, and keep incomplete totals visibly pending. The API performs the FIFO calculations.
3. Show shared instrument splits, source, actor, effective time and correction history. Restrict split writes to administrators. Explain their effect across portfolios before submission.
4. Verify split-adjusted quantities, partial sales, historical cutoffs and pending-rate blockers against the existing backend fixtures. Exercise owner isolation and role checks in the disposable browser suite. Use synthetic fixtures in Git.
