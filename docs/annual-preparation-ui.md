# Annual preparation summary

## Prepare a draft

1. Sign in and open **Annual preparation summary → Prepare a summary**. Choose the **Report year**, which starts with last year. Changing it empties the form, because every entry belongs to one year. The portfolio selector includes active and archived portfolios owned by the signed-in account.
2. Choose a portfolio, then select one saved FIFO draft of that year. Repeat for each portfolio to include. Use the optional broker account reference to identify trades from the same account. If a draft is missing, open its portfolio drafts in the new tab, save one, then use **Refresh draft list**. Review the included and omitted portfolios.
3. For outside investments and prior-year losses, choose **Unknown**, **Confirmed none** or **Entries provided** independently. Enter outside results in UAH with their signs and supporting references. For a prior loss, enter its origin year, claimed and previously used amounts and a supporting reference. Claims are recorded for later review.
4. Confirm that you reviewed coverage and checked for overlapping activity. Choose **Save preparation draft**. Any edit to the selection or declared financial inputs clears both confirmations.
5. Reopen drafts from **Saved annual summaries**. The selected subtotal includes gains and losses across the chosen portfolios. Outside amounts and unverified prior losses are displayed separately. **Download JSON** returns the original saved document. **Compare with current inputs** checks the portfolio inventory and each selected FIFO source. A new draft gets its own ID.

For example, combining a 10,000 UAH portfolio gain and a 4,000 UAH loss gives a **6,000 UAH selected subtotal**. An outside loss and a prior-year claim each appear in their own section. Unknown outside coverage has no numeric subtotal. Confirmed none has a zero subtotal. A provided zero retains its entry and evidence. For payable taxes, use the per-portfolio [configured tax reports](configured-tax-ui.md).

## Implementation and verification

The protected routes are `/annual-summaries`, `/annual-summaries/new?year=2026` and `/annual-summaries/{id}`. The year can be from 2000 to the current one. The source list reads saved annual FIFO drafts, including older revisions and archived portfolios. The page never selects a source automatically. The API records the portfolio inventory at save time and supplies the signed USD and UAH subtotals, coverage issues and comparison outcomes. [Annual API contract](../../zi-app-api/docs/reports/annual-preparation-drafts.md)

- `src/api/annual-summary.ts` reads the paginated inventory, validates the summary and handles exact decimal strings. `src/pages/annual-create.tsx` and `annual-sources.tsx` handle selection and declarations. `src/pages/annual-summaries.tsx` provides history, saved results and comparison. Account changes clear private screens through the existing session guard.
- Run `npm run check`, `npm run test:e2e`, the production-preview suite and `npm run test:api:real` from the web root. See the [test commands](../README.md). The real test creates two selected portfolios (one archived) and an omission, captures an external result of −0.123456789012 UAH and a prior loss claim, corrects a source trade, then verifies that the saved JSON is byte-identical. It also checks another account's access and empty-selection behavior.
- From the API root, the targeted command is `dotnet test ZiApp.sln --configuration Release --no-build --filter FullyQualifiedName~AnnualSummary` after a Release build. The synthetic three-portfolio case checks a signed loss of −1330.580861 UAH.
- Existing migration `20261003152645_AddAnnualPreparationDrafts` provides the storage. The real suite uses a disposable PostgreSQL container.

Verified on 2026-12-11. All 86 web unit/component tests, 58 desktop/mobile cases on each of the development server and built preview, 11 real-API browser cases, and 53 targeted API tests passed. The summary history, form and detail passed automated accessibility checks in English, Ukrainian and Russian, including a 320-pixel viewport.

## Related screens and acceptance

The [performance methodology](../../zi-app-api/docs/performance/portfolio-performance.md) contains the worked return example and market-data assessment. Daily security closes and benchmark levels now have a backend store. The performance cash API stores net dividend credits separately from the sales reporting workflow. See the [performance screens](performance-ui.md) for the cash editor, daily valuations and synthetic comparison. The [release checks](release-checks.md) exercise the path from account creation through an annual summary export.
