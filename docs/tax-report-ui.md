# Tax report

The app shows every sale, every dividend and the tax on them for the dates you choose. Nothing is saved. Generate the report again
whenever you need it, and download the Excel file if you want to keep it.

- **Portfolios → your portfolio → Tax report** covers one portfolio.
- **Tax report** in the menu covers all of them together, also archived ones, with the totals of each portfolio.
  A tax return needs this one, because a loss in one portfolio reduces the profit of another.

## Generate a report

1. Open **Tax settings**, select the year and enter the three percentages: investment income, military levy and dividends. A new year
   starts with empty fields. An explicit zero is valid.
2. Open a tax report and choose the **Period**: a year, a quarter, a month, the last days or your own dates. It starts with last year, and **All time** covers all years. The years go back to the first one with a trade, a dividend or saved tax rates.
3. Press **Generate tax report**.
4. Press **Download Excel file** to keep the report.

If something is missing, the page says what to do instead of showing a report:

| Message                    | What to do                                                                         |
| -------------------------- | ---------------------------------------------------------------------------------- |
| Some NBU rates are missing | Press the button that gets them. The report then appears by itself.                |
| This portfolio is archived | Restore the portfolio to add the rates of its trades.                              |
| Your tax rates are missing | Follow the link to **Tax settings**, save the rates and generate the report again. |

## Read the report

The report has tabs. The download button, the notes and **Show exact amounts without rounding** apply to all of them, and the next report
opens on the same tab.

**Summary** has the totals and the tax:

- **Tax** has a line for sales and a line for dividends in each year. The percentage stands under each tax.
- **Loss from earlier years** appears when earlier sales ended with a loss that is not used up yet. It reduces the taxed amount.
- **Totals** adds up the period in USD and UAH.

The other tabs appear when the period has sales or dividends:

- **Sales by asset** has one line for each asset in a year, over all portfolios in the report. Appendix Ф1 of the tax return needs these
  amounts: sold for, bought for with fees, and profit or loss. They are rounded to 0.01 UAH like in the form, so the total can differ a
  little from the tax calculation.
- **Sales** lists the sold units of each purchase, with both dates and NBU rates. One sale can use several purchases.
- **Dividends by asset** has one line for each asset in a year, with the amounts before tax in USD and UAH and the tax withheld abroad. The
  total is the income from dividends in the tax calculation.
- **Dividends** lists every payment. Tax withheld abroad is shown but does not reduce the tax.

Yellow notes say when the amounts are not final:

- The period covers only a part of a year. The tax is then an estimate without losses from earlier years.
- The period has not ended yet.
- The cash statement does not cover the whole period, so dividends may be missing. If only the last days are missing, for up to a month, this is a quiet line. To cover a whole year, [import files](performance-ui.md#import-deposits-and-dividends-from-freedom24) that were exported after December 31.

The API calculates everything. The [report guide](../../zi-app-api/docs/reports/period-tax-report.md) has the rules and their limits.

## The Excel file

The browser makes the file from the report on the page, in the current language. It has the sheets **Summary**, **Sales by asset**,
**Sales**, **Dividends by asset** and **Dividends**. Cells show two decimals, but each cell holds the full amount that the API sent. The file has no formulas.

## For developers

- `src/api/tax-report.ts` reads the response and keeps amounts as strings. A wrong response shows an error, never a partial report.
- `src/pages/tax-report.tsx` has both pages, and `src/components/period-menu.tsx` the period. `tax-report-tables.tsx` has the tables, `tax-report-text.ts` the notes
  that the page and the file share, and `tax-report-file.ts` the sheets.
- `src/lib/xlsx.ts` writes an Excel file without a package. Text is always written as text, so a name cannot become a formula.
- Never add up or round money in the browser. Add the figure to the API instead.
- `src/test/tax-report.ts` is an invented report whose totals match its rows. `src/test/read-workbook.ts` reads a downloaded file and
  checks its structure.
- `tests/e2e/tax-report.spec.ts` checks the layout in three languages. `tests/e2e/account-to-report.real.spec.ts` compares the
  figures with the real API. See the [release checks](release-checks.md#account-to-report-scenarios).
