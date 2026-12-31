# Manual trading workspace

Open **Portfolios → a portfolio → Trade history** to review trades. Choose **Record a trade** to search by symbol, exchange or name, select a stock or ETF, and record a USD buy or sell. If it is missing, an administrator can add it under **Stock and ETF splits → Add catalog instrument**, or add several at once with [**Add assets from broker files**](../../zi-app-api/docs/imports/asset-import.md). Each symbol is one asset, even if it trades on several exchanges. To correct a symbol, name, exchange, type or ISIN, an administrator selects the asset there and chooses **Edit asset**. The [asset rules](../../zi-app-api/docs/trading/manual-trade-entry.md#instrument-rules-and-corrections) are the same for adding, importing and editing.

## Records, corrections and rates

- Enter the broker's original date and time, seconds, and explicit offset, for example `2025-12-31T23:50:00.123456-05:00`. The broker date for this example is December 31 even though its UTC date is January 1. Legacy rows display the stored UTC value under its own label. To correct a legacy row, enter the timestamp from the broker record.
- Quantity and unit price must be positive. Fees can be zero. The API accepts up to 16 whole digits and 12 fractional digits. Amounts travel as decimal strings, including values outside JavaScript's safe integer range. Ukrainian and Russian allow a decimal comma; the request always uses a period. Grouping separators are unsupported.
- A broker transaction ID is optional. A duplicate or an oversold position produces a visible error and keeps the form open. If a response is interrupted, check history before resubmitting.
- **Correct trade** requires a reason and creates a replacement. The API preserves the original, its rate and the FIFO ordering key. The replacement starts with a pending rate. **Correction history** links both records and shows the reason, actor and time. **Include superseded trades** reveals prior versions in the ledger.
- Opening a trade reads its rate status. **Resolve rate for broker date** explicitly requests the exact-date USD/UAH rate for a current trade. An unavailable date stays pending. The detail shows verified source information supplied by the API, including NBU links when available. Older unverified links remain labeled as such. Resolution alone does not certify a tax report.
- Archived portfolios support history, details and audit reads. Restore the portfolio to create or correct trades or resolve rates. Trades are visible only to the portfolio's owner. Administrators cannot open them.

## Code and verification

The protected route is `/portfolios/:id/trades` with `new`, `audit`, `:tradeId` and `:tradeId/correct` children. The UI is in `src/pages/trading`; `src/api/trading.ts` validates API data, handles exact decimals and maps error codes. The shared request client gets a fresh CSRF token per write. History requests resolve each distinct instrument once per page and cancel on navigation. State is discarded when the signed-in account changes.

See the [trade contract](../../zi-app-api/docs/trading/manual-trade-entry.md) and [NBU contract](../../zi-app-api/docs/exchange-rates/nbu-exchange-rates.md). Run `npm run check`, `npm run test:e2e` and the built-preview suite described in the [README](../README.md). With Docker and the sibling API checkout, run `npm run test:api:real`. The real trade test creates synthetic accounts and an instrument in its own disposable PostgreSQL database. Successful NBU resolution and missing-rate behavior use deterministic browser fixtures; the suite needs no live NBU call or personal workbooks.

On 2026-11-30, 72 unit/component tests, 36 desktop/mobile browser cases on each of dev and built preview, and seven real-API browser cases passed. The API Release build and 79 existing trade, NBU client and exchange-rate integration tests passed. Ukrainian desktop entry and mobile detail screenshots were visually inspected, and the automated accessibility checks passed in all three languages.

## Following stage — holdings and splits

The [holdings guide](holdings-ui.md) covers splits and positions. The [annual preparation guide](annual-preparation-ui.md) links the reporting workflow and current stage brief.

1. Start at portfolio detail and trade history. Use the existing [split and holdings API](../../zi-app-api/docs/holdings/splits-and-holdings.md) for owner-scoped positions, open FIFO lots, realized matches and an optional as-of cutoff with explicit offset. Include archived portfolios.
2. Display the calculation version and exact decimal strings, preserve source trade and rate references, and keep incomplete totals visibly pending. The API performs the FIFO calculations.
3. Show shared instrument splits, source, actor, effective time and correction history. Restrict split writes to administrators. Explain their effect across portfolios before submission.
4. Verify split-adjusted quantities, partial sales, historical cutoffs and pending-rate blockers against the existing backend fixtures. Exercise owner isolation and role checks in the disposable browser suite. Use synthetic fixtures in Git.
