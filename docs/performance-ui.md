# Portfolio performance

Open **Portfolios → a portfolio → Performance**. The route `/portfolios/:id/performance?from=2025-02-03&to=2025-02-06` selects the worked example dates. The default is year to date in UTC. Dates follow the [API trading calendar](../../zi-app-api/docs/performance/portfolio-performance.md#calendar-and-maintenance) for 2022–2028. Only completed sessions appear.

## Enter cash

1. Open **Cash statement**. Enter the opening cash in USD, including zero, and the instant it represents. Include seconds and an offset such as `16:00:00-05:00` or `21:00:00Z`.
2. Add positive deposits, withdrawals or net dividend credits after opening. Optionally link a security to a dividend. The ledger already supplies purchases, sales and trading fees. Net credits affect performance only. Dividend tax reporting remains separate.
3. Confirm deposits and withdrawals through the last verified instant, even if there were none. Confirm dividends independently. Leave unknown coverage blank. Opening and coverage reload in UTC. Movement timestamps keep the original broker offset.
4. Save to replace the whole statement and refresh the selected range. The editor sends decimal strings and the revision it read. A stale save retains the draft for comparison with the latest version. Copy any needed edits before explicitly discarding and reloading. Closing the editor loses unsaved edits. Archived portfolios are read-only.

## Explore the results

Move the pointer across the chart, drag the slider, use its arrow keys or select a date in the table. Switch between the common comparison, portfolio return and USD value. Toggle the table for balances and cash movements.

- The common comparison uses both percentages from `comparison` and their shared `since`. The spread is in percentage points. The S&P 500 gross total-return series assumes reinvestment. Portfolio performance includes cash, fees and net dividends.
- Independent portfolio return can start earlier than the common comparison. Missing observations and changes of return baseline interrupt the corresponding line. Read the gap column for the reasons. A dash means unavailable. Zero remains a value.
- The only supported price source is synthetic. A normal development database may have no security or benchmark observations. Cash entry alone cannot supply prices. Keep the fixture warning until a separate approved feed and its usage terms are implemented.

## Verification and handoff

Run `npm run check`, then `npm run test:e2e` on development and again with `PLAYWRIGHT_PREVIEW=1` for the build. The performance spec covers all locales, keyboard selection, accessibility scans, gaps, retries and stale edits on desktop and mobile.

With Docker and the sibling API checkout, run `npm run test:api:real`. The harness seeds synthetic closes in disposable PostgreSQL. The real spec creates trades, a split and cash movements. After reload, February 6 shows USD 1,122.10 (123.10 cash plus 999 securities), 11.1% portfolio return, 7.1% index return and a 4 percentage point difference. It checks archive and owner isolation. See the [worked calculation](../../zi-app-api/docs/performance/portfolio-performance.md).

Next, review responsive layouts and keyboard navigation across the app and exercise the full account-to-report journey before production packaging. No production feed or deployment is part of this screen.
