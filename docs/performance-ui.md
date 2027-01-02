# Value, profit and the S&P 500

**Overview** shows all portfolios together, and the page of a portfolio shows that one. Both have the same tabs, **Value** and **What you own**.

## Value and shares

1. Import the trades and then the [deposits and dividends](#import-deposits-and-dividends-from-freedom24). The closing prices come from Freedom24 by themselves, which takes a few minutes the first time.
2. **Value** has the value now, the profit and the difference from the S&P 500. The chart opens with all time. Choose a month, a quarter, a year or your own dates in the list above it.
3. Move the mouse over the chart, touch it, or select it and use the arrow keys to see the amounts of another day. The solid line is your portfolio, the dashed one is the same money in the S&P 500 and the dotted one is what you put in.
4. **What you own** lists every asset with its share, value and profit, the largest first, and the cash.
5. With more than one portfolio, **Overview** also has the tab **Portfolios** with the share of each.

Profit in the first tab includes sales, dividends and fees. Profit of an asset in **What you own** is only its value less the cost of the units that are still there.

### Notices about prices

| Notice                                   | Meaning                                                                 |
| ---------------------------------------- | ----------------------------------------------------------------------- |
| Prices are being loaded                  | Wait. The page updates itself                                           |
| Newer prices could not be loaded         | The values use the last known prices, with their day. They can be wrong |
| Prices could not be loaded for …         | Values that need these prices are not shown, and the chart has gaps     |
| The prices of … do not match your trades | Most often a split is missing in the catalog                            |

Administrators see on their **Overview** which prices could not be loaded and why. The [price source guide](../../zi-app-api/docs/market-prices/freedom24-prices.md#when-it-does-not-work) explains what to do.

### What Freedom24 answered

Administrators open **Freedom24 prices** in the menu, or **Show all answers of Freedom24** in the notice on their **Overview**.

1. The first block shows how many assets have current prices, how many requests of the last 30 days had no error and when ZiApp checked last. Expected: all assets are current, and a few refused requests are normal.
2. The tab **Assets** has the newest price of each asset, with problems first. Select an asset to see its requests.
3. The tab **Requests** has every request of the last 90 days, the newest first. Filter it by **Asset**, **Result** and **Period**. Times and days are in Kyiv time.

The [price source guide](../../zi-app-api/docs/market-prices/freedom24-prices.md#see-every-answer) explains each result. The page is `src/pages/price-answers.tsx`, and `src/api/price-answers.ts` reads the answers and names the results.

### Where it is

`src/pages/portfolio-value.tsx` has the tabs of both pages, `src/pages/price-problems.tsx` the notice for administrators, and `src/components/value-chart.tsx`, `period-bars.tsx` and `share-table.tsx` the charts. The charts are plain SVG and HTML without a library. A text above a chart that changes with the cursor belongs in `SteadyText`, which keeps the room of the widest one, so nothing moves. `expectSteady` in `tests/e2e/steady.ts` checks that. The line colors are `--series-0` and `--series-1` in `src/theme/theme.css`. The API calculates every amount. See the [value contract](../../zi-app-api/docs/performance/portfolio-performance.md).

## Compare with the S&P 500 by hand

1. Open **Portfolios** and then your portfolio.
2. Open the tab **Import and settings**. Under **Record your balance**, enter the date, the value of the whole account and the S&P 500 level. Use the index level, such as 6845.50, not the price of an ETF. Select **Save record**.
3. Add another record later, for example once a month. From the second record, **All records and details** shows your balance, the same money in the S&P 500 and the difference. While the portfolio has no chart, its page shows them too.
4. Choose a period above the result: all time, a month, a quarter, a year or **Own dates**. See [one period](#one-period).
5. The same page has the full calculation and, in the tab **Records**, every record of the period.

Deposits come from the cash statement, so [import them](#import-deposits-and-dividends-from-freedom24) first. The page says when deposits may be missing, because a missing deposit looks like a gain. It also asks you to check a level that is very different from the nearest record.

Select a date in that tab to change its record. **Danger zone → Delete record** asks for a typed confirmation. Archived portfolios are read-only.

### One period

The list offers only months, quarters and years that have a result. A result needs two records, so the period goes from the record nearest to its first day to the one nearest to its last day. The dates next to the list are the days of these two records. They can be up to 15 days outside the period.

The S&P 500 starts again with your balance at the beginning of the period. The choice stays in the address, as `?from=2025-01-01&to=2025-12-31`, and **All records and details** opens with the same period. The tab **Records** has the records of the same period.

The list is `src/components/period-menu.tsx`, which every page with a period uses, and `src/api/periods.ts` has its dates.

### Where it is

The form and the result are in `src/pages/balance-card.tsx`, and `/portfolios/:id/balances` is in `src/pages/balances.tsx`. The API calculates everything. See the [balance record contract](../../zi-app-api/docs/portfolios/balance-records.md).

## Enter cash

1. On the portfolio page, open the tab **Import and settings** and select **See or correct deposits and dividends**. Enter the opening cash in USD, including zero, and its date, time and time zone: Kyiv, New York or UTC. The app adds the offset of summer or winter time.
2. Add positive deposits, withdrawals or net dividend credits after opening. Optionally link a security to a dividend. The ledger already supplies purchases, sales and trading fees. Dividends also appear on the Dividends page and in the tax report.
3. Confirm deposits and withdrawals through the last verified instant, even if there were none. Confirm dividends independently. Leave unknown coverage blank. The API keeps only the moment of the opening and the coverage, so they return in Kyiv time. Movements keep their own time zone, and a time that nobody changes goes back exactly as it came.
4. Save to replace the whole statement. The editor sends decimal strings and the revision it read. A stale save retains the draft for comparison with the latest version. Copy any needed edits before explicitly discarding and reloading. Closing the editor loses unsaved edits. Archived portfolios are read-only.

Movements imported from Freedom24 are in their own list at the top. They cannot be edited, only removed one by one or all together. A removed movement returns with the next import.

The page is `/portfolios/:id/cash`, in `src/pages/cash.tsx` and `src/pages/performance-cash.tsx`.

### Import old records from Excel (temporary)

**Import old records from Excel** next to **Save record** reads a workbook with the columns Date, Balance and S&P500, shows the rows and adds the missing days. Days that already have a record do not change. The browser reads the file, and only the three values of each day are sent.

It exists to move records from an old workbook. The comment at the top of `src/pages/balance-import.tsx` lists everything to delete when it is no longer needed.

## Import deposits and dividends from Freedom24

1. In Freedom24, export **Cash flow** and **Trades** in English as Excel, both for the whole period from the day the account was opened to today.
2. [Import the trades](trading-ui.md#import-trades-from-freedom24) first. Then open **Portfolios → a portfolio → Import and settings**. Under **Update from Freedom24**, select **Import deposits and dividends**.
3. Choose both files and select **Check files**. Nothing is saved yet. The page lists new and changed operations and the totals in the files.
4. Compare **Cash after the import** with the cash in Freedom24. If it is different, some trades or operations are missing.
5. Select **Import operations**. Your opening balance and the movements you entered by hand stay. Deposits and dividends are marked as complete through the day before the export, and the page shows that day first. If nothing is new except that day, the button says **Mark as complete**.
6. Select **Get NBU rates for all dividends** to see them in hryvnia on the [Dividends](portfolio-ui.md#dividends) page.

The import stops and names the assets when the catalog does not have them yet. An administrator adds them first. It also stops at operations it does not know, such as a transfer out of the account.

**Danger zone → Replace everything with these files** also deletes every deposit, withdrawal, dividend and fee that is not in the files, and sets the opening balance to 0 USD. The page lists them and asks for the portfolio name.

The route is `/portfolios/:id/cash/import`, in `src/pages/cash-import.tsx` and `src/api/cash-import.ts`. The [cash import contract](../../zi-app-api/docs/imports/cash-import.md) explains how fees, euros and dividends are read and matched.

## Checks

Run `npm run check`, then `npm run test:e2e`, and again with `PLAYWRIGHT_PREVIEW=1` for the build. `portfolio-value.spec.ts` covers the charts, the shares and every notice in three languages, in light and dark colors and on a phone. All prices there are invented.

With Docker and the API next to this repository, run `npm run test:api:real`. To run only one file, add its name: `npm run test:api:real -- portfolio-value.real`. This test makes trades, a split and a cash statement, and compares the value, the profit, the index and the shares with amounts calculated by hand.
