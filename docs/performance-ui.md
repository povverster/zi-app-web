# Portfolio performance

The daily results on the **Performance** page need market prices, which ZiApp does not have yet. [Balance records](#compare-with-the-sp-500-by-hand) work without them.

## Compare with the S&P 500 by hand

1. Open **Portfolios** and then your portfolio.
2. Under **Record your balance**, enter the date, the value of the whole account and the S&P 500 level. Use the index level, such as 6845.50, not the price of an ETF. Select **Save record**.
3. Add another record later, for example once a month. From the second record, **Your result** shows your balance, the same money in the S&P 500 and the difference.
4. Choose a period above the result: all time, a month, a quarter, a year or **Own dates**. See [one period](#one-period).
5. **All records and details** has the full calculation and, in the tab **Records**, every record.

Deposits come from the cash statement, so [import them](#import-deposits-and-dividends-from-freedom24) first. The page says when deposits may be missing, because a missing deposit looks like a gain. It also asks you to check a level that is very different from the nearest record.

Select a date in that tab to change its record. **Danger zone → Delete record** asks for a typed confirmation. Archived portfolios are read-only.

### One period

The list offers only months, quarters and years that have a result. A result needs two records, so the period goes from the record nearest to its first day to the one nearest to its last day. The dates next to the list are the days of these two records. They can be up to 15 days outside the period.

The S&P 500 starts again with your balance at the beginning of the period. The choice stays in the address, as `?from=2025-01-01&to=2025-12-31`, and **All records and details** opens with the same period. The records in its second tab are always complete.

The list is `src/components/period-menu.tsx`, which Trade history and Dividends use too, and `src/api/periods.ts` has its dates.

### Where it is

The form and the result are in `src/pages/balance-card.tsx`, and `/portfolios/:id/balances` is in `src/pages/balances.tsx`. The API calculates everything. See the [balance record contract](../../zi-app-api/docs/portfolios/balance-records.md).

The portfolio page has no link to this screen until real market prices exist, so open its address. The route `/portfolios/:id/performance?from=2025-02-03&to=2025-02-06` selects the worked example dates. The default is year to date in UTC. Dates follow the [API trading calendar](../../zi-app-api/docs/performance/portfolio-performance.md#calendar-and-maintenance) for 2022–2028. Only completed sessions appear.

## Enter cash

1. On the portfolio page, select **See or correct deposits and dividends**, or select **Cash statement** on the Performance page. Enter the opening cash in USD, including zero, and its date, time and time zone: Kyiv, New York or UTC. The app adds the offset of summer or winter time.
2. Add positive deposits, withdrawals or net dividend credits after opening. Optionally link a security to a dividend. The ledger already supplies purchases, sales and trading fees. Net credits affect performance only. Dividend tax reporting remains separate.
3. Confirm deposits and withdrawals through the last verified instant, even if there were none. Confirm dividends independently. Leave unknown coverage blank. The API keeps only the moment of the opening and the coverage, so they return in Kyiv time. Movements keep their own time zone, and a time that nobody changes goes back exactly as it came.
4. Save to replace the whole statement and refresh the selected range. The editor sends decimal strings and the revision it read. A stale save retains the draft for comparison with the latest version. Copy any needed edits before explicitly discarding and reloading. Closing the editor loses unsaved edits. Archived portfolios are read-only.

Movements imported from Freedom24 are in their own list at the top. They cannot be edited, only removed one by one or all together. A removed movement returns with the next import.

### Import old records from Excel (temporary)

**Import old records from Excel** next to **Save record** reads a workbook with the columns Date, Balance and S&P500, shows the rows and adds the missing days. Days that already have a record do not change. The browser reads the file, and only the three values of each day are sent.

It exists to move records from an old workbook. The comment at the top of `src/pages/balance-import.tsx` lists everything to delete when it is no longer needed.

## Import deposits and dividends from Freedom24

1. In Freedom24, export **Cash flow** and **Trades** in English as Excel, both for the whole period from the day the account was opened to today.
2. [Import the trades](trading-ui.md#import-trades-from-freedom24) first. Then open **Portfolios → a portfolio**. Under **Update from Freedom24**, select **Import deposits and dividends**.
3. Choose both files and select **Check files**. Nothing is saved yet. The page lists new and changed operations and the totals in the files.
4. Compare **Cash after the import** with the cash in Freedom24. If it is different, some trades or operations are missing.
5. Select **Import operations**. Your opening balance and the movements you entered by hand stay. Deposits and dividends are marked as complete through the day before the export, and the page shows that day first. If nothing is new except that day, the button says **Mark as complete**.
6. Select **Get NBU rates for all dividends** to see them in hryvnia on the [Dividends](portfolio-ui.md#dividends) page.

The import stops and names the assets when the catalog does not have them yet. An administrator adds them first. It also stops at operations it does not know, such as a transfer out of the account.

**Danger zone → Replace everything with these files** also deletes every deposit, withdrawal, dividend and fee that is not in the files, and sets the opening balance to 0 USD. The page lists them and asks for the portfolio name.

The route is `/portfolios/:id/cash/import`, in `src/pages/cash-import.tsx` and `src/api/cash-import.ts`. The [cash import contract](../../zi-app-api/docs/imports/cash-import.md) explains how fees, euros and dividends are read and matched.

## Explore the results

Move the pointer across the chart, drag the slider, use its arrow keys or select a date in the table. Switch between the common comparison, portfolio return and USD value. Toggle the table for balances and cash movements.

- The common comparison uses both percentages from `comparison` and their shared `since`. The spread is in percentage points. The S&P 500 gross total-return series assumes reinvestment. Portfolio performance includes cash, fees and net dividends.
- Independent portfolio return can start earlier than the common comparison. Missing observations and changes of return baseline interrupt the corresponding line. Read the gap column for the reasons. A dash means unavailable. Zero remains a value.
- The only supported price source is synthetic. A normal development database may have no security or benchmark observations. Cash entry alone cannot supply prices. Keep the fixture warning until a separate approved feed and its usage terms are implemented.

## Verification and handoff

Run `npm run check`, then `npm run test:e2e` on development and again with `PLAYWRIGHT_PREVIEW=1` for the build. The performance spec covers all locales, keyboard selection, accessibility scans, gaps, retries and stale edits on desktop and mobile.

With Docker and the sibling API checkout, run `npm run test:api:real`. The harness seeds synthetic closes in disposable PostgreSQL. The real spec creates trades, a split and cash movements. After reload, February 6 shows USD 1,122.10 (123.10 cash plus 999 securities), 11.1% portfolio return, 7.1% index return and a 4 percentage point difference. It checks archive and owner isolation. See the [worked calculation](../../zi-app-api/docs/performance/portfolio-performance.md).

The [release checks](release-checks.md) cover navigation, keyboard access, reflow and account-to-report testing. Production packaging is the next stage. The price feed remains synthetic.
