# Year-specific tax settings and portfolio tax reports

## Generate a report

1. Open **Tax settings**, select the report year and enter your investment income, military levy and dividend percentages. A new year starts with empty fields. Saving adds a dated revision for your account. An explicit zero is valid.
2. Open **Portfolios → your portfolio → Annual portfolio reports**. Select the year and save or open the FIFO draft you want to use. You can also use an archived portfolio.
3. Choose **Calculate tax from this draft**, select a saved rate revision for the same year, review the rates and source result, then choose **Save tax report**. If rates are missing, follow **Manage rates** and return to the source draft.
4. Open **Tax reports** on the portfolio to revisit a saved report, download its CSV or JSON, or choose **Check source and rates**. This compares the ledger inputs and the latest rate revision separately. Save a new draft to pick up ledger corrections and a new tax report to apply another revision.

The report shows one portfolio's signed annual FIFO result in UAH. At 18% investment income tax and a 5% military levy, a net gain of 10,000 UAH produces 1,800.00 UAH and 500.00 UAH respectively. A loss of 10,000 UAH appears as **−10,000 UAH** with **0.00 UAH** payable. Only stock and ETF sales enter these calculations. The dividend percentage is stored for future dividend reporting.

## Implementation and regression checks

- `src/api/configured-tax.ts` validates settings, reports and comparisons. Keep percentages and financial values as decimal strings. The API owns calculation and rounding. [Backend contract](../../zi-app-api/docs/reports/configured-tax-reports.md)
- `src/pages/tax-settings.tsx` reads and appends private year-specific settings. `src/pages/configure-draft.tsx` creates a report from the two explicitly chosen IDs. `src/pages/configured-reports.tsx` handles history, saved detail, downloads and current-status checks. The saved annual draft remains available through its own route. [Annual draft guide](annual-report-ui.md)
- Run `npm run check`, the development and preview Playwright suites and `npm run test:api:real` as described in the [README](../README.md). The real browser test creates accounts, trades and drafts in a disposable PostgreSQL database. It checks both signs, year and owner boundaries, archived portfolios and byte-identical CSV/JSON after a rate change. A new 10%/1% revision applied to the same gain gives 1,100.00 UAH.
- Verified on 2026-12-10 with 82 unit/component tests, 54 desktop/mobile cases on each of development and built preview, and ten real-API browser cases. Settings, rate selection and report detail passed automated accessibility checks in English, Ukrainian and Russian. The patched API passed all 348 tests. The spreadsheet-based regression cases run from committed fixtures. Private originals remain in the sibling `zi-samples` folder.

## Next stage for another developer

Build the separate **2025 annual preparation summary** using the existing [annual preparation API](../../zi-app-api/docs/reports/annual-preparation-drafts.md). Select at most one saved **annual FIFO draft** per included portfolio. Show omitted portfolios and let the owner declare outside investments and prior-year loss claims with the contract's coverage states. Preserve the distinction between missing data, confirmed none and a declared zero.

Require the two explicit coverage and overlap confirmations. Save the preparation draft, expose history, download the saved JSON and compare its sources with current records. Display the server's signed subtotals and label prior losses as unverified claims. Test two portfolios, an omission, a later source change, a different owner and archived records against disposable PostgreSQL. Individual portfolio taxes belong to their own saved reports.
