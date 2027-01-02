# Holdings and stock splits

Open **Portfolios → a portfolio → Holdings**, or open **Holdings** from its trade history. Archived portfolios use the same read-only projection. A signed-in user can also open **Stock and ETF splits** from the sidebar or from an instrument in a position or trade.

## Reading a portfolio

The page opens with the assets you hold, one line each, with the symbol, name, quantity and the net result of what was already sold. **Sold** lists the assets with zero quantity. **Realized results** adds up all sales of the portfolio. The address keeps the open tab, so you return to it from a trade.

Amounts have two decimals. **Show exact amounts without rounding** displays every digit the API returned. The choice also applies to the tax report, which has the same option, until you reload the app. Rounding is only for reading. The database, calculations and downloaded files keep the exact values.

The default view shows the current holdings. To see an earlier day, choose a **Date** and select **Show holdings**. It includes the whole day in UTC. The URL keeps the date. Today is the same as the current view. Selecting **Show current holdings** clears the date. Historical views use the latest trade and split revisions. A correction recorded today can therefore change an earlier view.

Click an asset to open its details. **Open FIFO lots** and **Realized FIFO matches** are tables with quantities, purchase costs, proceeds, fees and gains in USD and UAH. Splits follow below them. Open lots have one line each, in the order they will be sold. Sales start with the newest and have one line for USD and one for UAH. Trades are named by the broker's date and time and link to their details. Each has its NBU rate. Cost and fee columns are separate.

A missing or unverified exchange rate leaves the instrument quantity visible and links to the affected trades. [Get NBU rates for all trades](trading-ui.md#get-nbu-rates-for-all-trades) adds the missing ones together. The portfolio total stays pending until all positions are complete. Other instruments can still show their own results. A closed position retains its realized matches. These figures are cumulative through the cutoff. A tax-year report is generated separately.

## Recording a shared split

Choose the instrument, then select **Record a split**. For a two-for-one split enter **2 new units for 1 old unit**. For a one-for-three reverse split enter **1 for 3**. Choose the first day the asset trades at the new price and enter a source reference. The app adds the time: midnight in New York, because US splits take effect before the market opens, with the offset of summer or winter time. Administrators review the instrument, ratio and time before confirming. The change applies to every affected portfolio, including archived portfolios and those owned by other users.

To correct a current split, open it, choose **Correct split**, enter a reason, and review the replacement. A correction also starts at midnight in New York. **Show old versions of corrected splits** shows both records. The replacement links back to its predecessor. Legacy records show which provenance fields were unrecorded. Source references display as text. The API checks for duplicate effective times and rejects changes that would invalidate later sales.

## Implementation and checks

- `src/api/split-day.ts` turns a day into a New York timestamp and back, with the time zones of `src/api/zone-time.ts`. A record from after the market closed shows the next day.
- `src/components/amounts.ts` rounds the API's decimal strings for display without converting them to JavaScript numbers.
- `src/pages/holdings.tsx` reads `/api/portfolios/{id}/holdings`. `src/pages/holdings-tables.tsx` has the tables of lots and sales. `src/pages/splits.tsx` reads the shared catalog and uses the existing CSRF-protected split endpoints. `src/api/holdings.ts` validates the response, including precision and null financials. The [API contract](../../zi-app-api/docs/holdings/splits-and-holdings.md) documents the calculations and visibility rules.
- The page needs an API that sends `trades` and `splits` with each position. The response also contains trade, rate and split IDs and the calculation version, which the page does not display.
- Use `npm run check`, `npm run test:e2e`, the built-preview check in the [README](../README.md), and `npm run test:api:real`. The real suite seeds two synthetic USD/UAH rates inside its own newly created PostgreSQL container. It verifies the backend's 3-unit purchase and 1-unit sale example, partial lot costs, revised ratios, historical cutoffs, archive behavior and owner/role enforcement. It requires Docker, the [project Node.js version](../README.md#start-locally) and a .NET 11 SDK compatible with the API's `global.json`.
- Verified with 76 frontend unit/component tests, 42 desktop/mobile browser cases each on the development server and built preview, eight browser cases against the real API, and 48 targeted backend tests (12 unit and 36 PostgreSQL integration). The production frontend and Release API builds passed. The real browser fixture buys three units, sells one and initially shows two remaining. Applying a two-for-one split between those trades gives five remaining. Correcting the split to three-for-one gives eight. A historical cutoff before the split still shows three.
- Use synthetic records for testing. Both the browser fixtures and the backend FIFO regression cases are repeatable on another PC.

## Tax report

The [tax report](tax-report-ui.md) shows the sales of a period with their tax.
