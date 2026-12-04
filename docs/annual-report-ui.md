# Saved annual portfolio reports

Open **Portfolios → a portfolio → Annual portfolio reports**. Select a year and choose **Save a new draft**. The selector initially shows the last completed UTC year. You can select any supported year from 2000 through the current year. The current year includes activity recorded so far. The backend selects sales by their original broker calendar date and replays earlier FIFO lots where needed.

Each save creates a separate run for that portfolio and year. Archived portfolios support the same workflow. The history lists the selected year, offers all years and preserves the filter and page in the URL. Open a draft to read its saved portfolio name, exact signed USD and UAH results, matched lots, captured trades, exchange rates and splits. Expand the calculation details for the run ID, policies and input digest. A year without sales has zero totals. Older runs without a snapshot remain identifiable in history.

Missing or unverified trade rates block generation. Open each linked trade and follow its rate-resolution or correction workflow, then generate again. **Compare with current inputs** checks the saved draft against today's relevant records. A mismatch, an inconclusive comparison and a changed calculator version are displayed separately. Reviewing the report or running a comparison keeps the original snapshot intact.

**Download CSV** exports the server's match worksheet. Import financial columns as text in Excel to retain every digit. **Download JSON** includes the full saved document, with source provenance. Both exports belong to the selected run. The screen covers realized gains and losses. User-configured tax payable and the taxpayer-wide summary have separate API contracts.

## Implementation and verification

- `src/pages/reports.tsx` owns the protected portfolio history and generation route. `src/pages/report-detail.tsx` renders the snapshot, explicit comparisons and downloads. `src/api/reports.ts` validates the wire values. Report data stays scoped to the active session and portfolio. Decimal formatting preserves every digit. See the [backend report contract](../../zi-app-api/docs/reports/draft-tax-reports.md).
- Run `npm run check`, `npm run test:e2e`, the [production-preview check](../README.md), and `npm run test:api:real`. The real runner starts its own database and seeds two synthetic NBU rates. The annual report browser test confirms that USD −12 and UAH −391 stay in the original snapshot and both downloads after a sale correction. A new draft shows USD 18 and UAH 839. It also exercises missing rates, no-sale years, archived portfolios and owner-only access.
- The API integration test `SavedAnnualReportReconcilesTheIbitSpreadsheetExample` compares the saved UAH result and CSV to the IBIT workbook regression. Private originals stay in sibling `zi-samples`.

On 2026-12-04, 79 frontend unit/component tests, 48 desktop/mobile browser cases on each of development and built preview, and nine browser cases against PostgreSQL passed. The backend Release build and 35 report/export/migration tests passed, including the IBIT regression. Accessibility checks covered history and detail in all three languages; Ukrainian views were inspected on desktop and mobile.

## Next stage

Implement year-specific tax settings and configured tax report screens using the [configured report contract](../../zi-app-api/docs/reports/configured-tax-reports.md). Start from an explicitly selected saved portfolio draft, use rates saved by that account for the same year and display the backend's signed loss and payable taxes. Exercise a loss with zero tax, a gain with nonzero tax, two different years, and reopening an existing run after settings change. Keep the dividend rate available for future payments. Follow this with the [separate taxpayer-year preparation](../../zi-app-api/docs/reports/annual-preparation-drafts.md) screen.
