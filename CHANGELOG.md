# Changelog

Notable changes to the ZiApp frontend repository are recorded here, using the
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format.

The initial entries summarize completed development work from Git history.
They remain unreleased until assigned to an actual versioned release.
Planned work and development instructions are in [AGENTS.md](AGENTS.md).

## [Unreleased]

### Security

- Trade entry and correction tests use invented prices. The README preview uses an isolated demo account with synthetic returns. No changes to the application bundle or API contract.
- Added ignore rules and a CI check for common private files. Contributor guidance covers safe examples and fresh clones after the public history cleanup.

### Fixed

- All pages look alike now. They have the same width, titles, distances and blocks. Forms fill their block with two or three equal fields in a row, the buttons of a page are next to its title, and filters are in one row above the blocks. **My account** and **Accounts** were narrower than the other pages.

- The rows of portfolios, accounts, holdings, assets and splits have their own background, so a single row no longer looks like an empty part of its block.

- The page of a portfolio is no longer one long column. It has the tabs **Value**, **What you own** and **Import and settings**, and buttons next to the name open **Holdings**, **Trade history**, **Tax report** and **Dividends**. **Overview** has tabs too. Notices about prices are also next to the shares. When the values cannot be loaded, the imports and settings still work.

- The day and the amounts above a chart keep their places while you move over it. On a computer they always take one line, also for a period: the amounts there have no **USD** any more, and **Starting value and deposits** became **Start + deposits**.

- The lists of accounts and portfolios had rows that were far too high, and the page of a person lost the layout of its first lines. Both came from styles removed with the simpler portfolio page.

- A page now opens at its top. Long pages opened scrolled down to the title, which hid the header.

- **Request staging** no longer turns red when GitHub is slow to show the deployment it has just started. It waits 10 seconds before the first check and tries again if a check fails. A failed deployment is still reported.

- After a session expires, signing in again returns to the dividends, balance and cash import pages too, as it already did for the other portfolio pages.

- Dropdown arrows no longer sit against the border. All dropdowns now use the same arrow with space around it.

### Changed

- The tax reports choose their dates in the same **Period** menu as the other pages. The records of the comparison with the S&P 500 and the imported deposits and dividends can be filtered by period too.

- Every list with several pages has **Rows per page** with 20, 50 or 100 next to the page buttons. In the trade history the choice moved there from the filters. Accounts and portfolios keep it in the address.

- **Overview** shows the value of all portfolios instead of a welcome text. The portfolio page begins with the value and the shares, and **Record your balance** moved to its end. The cash statement is at `/portfolios/:id/cash`, and the old Performance page is gone.

- The **Year** list of Dividends became **Period**, with the same choices as in the trade history. The page still opens with the current year. Deploy the matching API first.

- The lists of years in the tax report and the tax settings start with the first year that has a trade, a dividend or saved tax rates, instead of 2000. Deploy the matching API first.

- Menu items take one line in every language. The menu now says **Tax report**, and its page still says that it covers all portfolios.

- The strip at the top shows the role of the signed-in account after **Your role**, in the same plain text as the name.

- The cards on the overview no longer have the numbers 01 to 03.

- The **Year** filter of the trade history became **Period**: the last 7 days, today, yesterday, a month, a quarter, a year or your own dates. Deploy the matching API first.

- Asset names in Holdings stay on one line. The name column is wider, because the symbols and numbers need less room.

- Deposits and dividends count as complete through the day before the Freedom24 files were exported, and the import page shows that day before you confirm. When only the last days are missing, for up to a month, the portfolio and the tax report show a quiet line instead of a warning. Deploy the matching API first.

- Recording or correcting a trade and the cash statement ask for a date, a time and a time zone instead of a timestamp with an offset. The opening balance and the confirmed periods of the cash statement show Kyiv time instead of UTC. The page of a trade shows them in a readable form.

- Recording or correcting a split needs only its date. The app adds the time, midnight in New York, with the right offset. The splits page and Holdings show a readable date, and the details show the New York time.

- **Import assets from broker files** shows the added, known and deleted assets with symbols and names in columns, like the catalog. So does the list of assets to delete in the catalog.

- The checkbox on the splits page now says **Show old versions of corrected splits**, and such a record is marked **Old version**.

- Everyone can change their preferred language in **My account**, and administrators can change it for other people. The app opens in it after sign-in. Deploy the matching API first.

- Every list and table has alternating row colors instead of lines between the rows. In the sales, the USD and UAH lines of one sale share a color. The selected day in Performance has a mark at its start, and an open asset in Holdings stays highlighted.

- **Accounts** and **Portfolios** are compact lists with named columns and alternating row colors. The page of a person shows the status and the creation date in one line.

- The ZiApp home link and browser tab now share a dinosaur holding a sprouting coin. The sidebar follows your theme and the tab is green.

- The sign-in page has no menu, because nothing opens before sign-in. The logo moved to the top.

- Long pages have tabs. The [tax report](docs/tax-report-ui.md#read-the-report) has Summary, Sales by asset, Sales, Dividends by asset and Dividends. Dividends, the comparison with the S&P 500 and Tax settings have tabs for their lists.

- [Holdings](docs/holdings-ui.md#reading-a-portfolio) is a list with one line for each asset, which opens with a click. Symbols and names have their own columns. Sold assets and the realized results have their own tabs, which replace the option for assets with zero quantity.

- Saved versions of tax rates are a table without IDs.

- One [tax report](docs/tax-report-ui.md) replaces the saved drafts, the separate tax reports and the annual preparation summary. Choose a year, a quarter or your own dates and press **Generate tax report**. It shows every sale and dividend and the tax on them in UAH. **Tax report for all portfolios** in the menu adds all portfolios up. Nothing is saved, and **Download Excel file** keeps a copy. Deploy the matching API first.

- Lists of assets show symbols and names in columns, for users and administrators, and a click anywhere in a row opens or selects the asset. On a phone the name is under the symbol.

- [Dividends](docs/portfolio-ui.md#dividends) opens with the current year instead of all years. While it has no dividends, the newest year that has some is shown.

- Only administrators see **Connection** in the menu. The page still opens at `/connection` without signing in, for the time when the API is down.

- Holdings has a date picker instead of a field for a timestamp. Trades and splits are named by their date, with the NBU rate, instead of an ID. Open lots and sales are compact tables. Deploy the matching API first.

- Holdings, the tax report and Performance show amounts with two decimals and thousands separators. Except on Performance, an option shows the exact values. Calculations and downloaded files are unchanged.

- The [trade history](docs/trading-ui.md#find-a-trade) is a table with one line per trade, the newest first. It can be sorted by any column and filtered by asset, type and year, and shows 20, 50 or 100 trades per page. The amount and the NBU rate are new. Deploy the matching API first.

- The [portfolio page](docs/portfolio-ui.md) is much shorter. Your result and the balance form are at the top, followed by Holdings, Trade history, Tax report and Dividends, and one **Update from Freedom24** section with both imports. Performance has no link there until real market prices exist.

- Amounts in the S&P 500 comparison use thousands separators and two decimals.

- The trade history now says **Replaced or deleted** instead of **Superseded**.

- The **Super administrator** role is now called **Administrator** in English, Ukrainian and Russian. Its permissions are unchanged, and the API still uses `SuperAdmin`.

- The web image accepts a `TRUSTED_PROXY` address and keeps the HTTPS header from that proxy. This lets nginx handle HTTPS on a server shared with other sites. Without the setting, the image ignores forwarded headers as before.

- Administrators now have their own start page and see only Overview, Stock and ETF splits, Connection and Create account. Portfolio, tax settings and tax report pages show **Access restricted** to them. They add stocks and ETFs under **Stock and ETF splits**. This needs the matching API change.

- The real API browser tests create their administrator with the API's `create-user` command. They need an API checkout that includes it.

### Removed

- The pages and CSV and JSON files of saved drafts, tax reports and annual preparation summaries.

- The "Development preview" footer, the "foundation is ready" label and the list of development steps on the overview, the note and the "ZI / 01" line in the sidebar, and the developer notes on the connection page.

- Stocks and ETFs no longer have an exchange. The symbol identifies an asset, so there is one less field to fill in when adding, importing or editing it. Deploy the matching API first, then this release right away: until then the catalog, trades and holdings pages show an error.

### Added

- Administrators have the page [**Freedom24 prices**](docs/performance-ui.md#what-freedom24-answered). It shows which assets have current prices and how Freedom24 answered every request of the last 90 days, by asset, result and period. Deploy the matching API first.

- A [chart of the value](docs/performance-ui.md#value-and-shares) for each portfolio and for all of them together, with the profit, the same money in the S&P 500 and a choice of periods. **What you own** shows the share, the value and the profit of each asset. Deploy the matching API first.
- Notices when prices are still loading, old, missing or do not match the trades. Administrators see on their overview which prices could not be loaded and why.
- **Dividends** has a bar for each month, quarter or year.

- **Your result** can show one month, quarter or year or your own dates instead of all time. The comparison with the S&P 500 then starts again with the balance at the beginning of the period. Deploy the matching API first.

- The menu shows the app version, now 1.2.0, and the day of its release. Administrators also see the version of the API on the **Connection** page. [How it works](docs/ci-cd.md#app-version). Deploy the matching API first.

- Everyone can choose [light, dark and color themes](docs/themes-ui.md) under **My account**: 13 ready themes or an own color. The choice is saved with the account, and the browser keeps it for the sign-in page. The default is green, light or dark like the device. Deploy the matching API first.

- The [tax report](docs/tax-report-ui.md#read-the-report) and its Excel file have the dividends by asset, for one portfolio and for all portfolios together. Deploy the matching API first.

- The [tax report](docs/tax-report-ui.md#read-the-report) and its Excel file have the sales by asset, as appendix Ф1 of the tax return needs them: sold for, bought for with fees, and profit or loss in UAH. Deploy the matching API first.

- A portfolio has a [Dividends](docs/portfolio-ui.md#dividends) page with the received amounts and the withheld tax, in total, by year, by asset and for each payment.

- The [Dividends](docs/portfolio-ui.md#dividends) page also shows the amounts before tax in dollars and in hryvnia, with the NBU rate of each payment. A year can be chosen, and one button gets all missing rates. The button is also shown after a cash import. Deploy the matching API first.

- A temporary page [imports old balance records](docs/performance-ui.md#import-old-records-from-excel-temporary) from an Excel workbook. The browser reads the file, and days that already have a record do not change. It will be removed later.

- A portfolio can be [compared with the S&P 500](docs/performance-ui.md#compare-with-the-sp-500-by-hand) without market prices. Record the date, the account balance and the S&P 500 level. The page shows what the same money would be worth in the index, using the imported deposits. The Performance page links to it. Deploy the matching API first.

- Deposits and dividends can be [imported from Freedom24 files](docs/performance-ui.md#import-deposits-and-dividends-from-freedom24) on the portfolio page. Every change, the totals and the calculated cash are shown before anything is saved. The cash statement lists the imported movements separately. The danger zone replacement also deletes movements that are not in the files, and asks for the portfolio name first. Deploy the matching API first.

- **Get NBU rates for all trades** adds the [missing USD to UAH rates](docs/trading-ui.md#get-nbu-rates-for-all-trades) of a whole portfolio at once. The button is on the trade history and holdings pages, and on the result page of a trade import. It shows its progress and names any dates without a rate. Deploy the matching API first.

- Administrators can [delete one or several assets](docs/trading-ui.md#delete-assets-as-an-administrator) under **Stock and ETF splits**. Assets with trades or dividends are marked **In use** and cannot be selected. The page lists the chosen assets and their splits and asks for a typed confirmation. Deploy the matching API first.

- Trades can be [imported from a Freedom24 file](docs/trading-ui.md#import-trades-from-freedom24) on the portfolio page. Every change is shown before it is saved. The normal import adds and updates trades. The danger zone replacement also deletes trades that are not in the file, and asks for the portfolio name first. Deploy the matching API first.

- The administrator's [asset import](docs/trading-ui.md#import-assets-as-an-administrator) can also correct names. Its danger zone replaces the catalog and deletes assets that are not in the files. It is unavailable while trades or dividends use any of them. Deploy the matching API first.

- Administrators can correct a stock or ETF. Open **Stock and ETF splits**, select it, then **Edit asset**. The page explains wrong characters and ISIN typing mistakes, and refuses a symbol or ISIN that another asset has. Deploy the matching API first.

- Creating an account and resetting someone's password now ask for the password twice. A typing mistake no longer leaves the person unable to sign in.

- Administrators can add missing stocks and ETFs from Freedom24 Excel files. Open **Stock and ETF splits**, then **Add assets from broker files**. Check the files, fill in the type, and add the selected assets together. Trades and payments in the files are not saved. Deploy the matching API first.

- Added **My account** in English, Ukrainian and Russian. Select your name at the top to change your name, email address or password. Changing the email or password signs out your other devices. This needs the matching API change.

- Administrators have an **Accounts** page. It lists the other accounts and lets them change a person's name, email or role, reset a password, and disable, enable or permanently delete the account. Disabling and deleting are in a red **Danger zone** and need the person's name typed by hand; pasting is blocked. It replaces **Create account** in the menu, which is now a button on that page. Deploy the matching API first.

- Added a pull request template for review steps, test results and related changes across repositories.

- Added the non-root Caddy web image with deep links, same-origin API routing and HTTPS support. Pull requests test the image. Reviewed merges publish a digest to GitHub Container Registry and can request a verified [staging deployment](docs/ci-cd.md) once enabled.

- Added desktop and narrow mobile browser journeys from creating accounts as an administrator through manual trade entry, exchange rates, FIFO drafts, tax reports and annual summary downloads. The disposable API suite can also exercise a production build with `PLAYWRIGHT_PREVIEW=1`.

- Added the English, Ukrainian and Russian portfolio cash editor, interactive daily valuation and return charts, and S&P 500 comparison and cash tables. Missing data breaks the lines. Concurrent edits can be reviewed before discarding a draft.

- Documented the performance API response, including independent portfolio and benchmark dates, missing observations and synthetic data labeling.

- Documented the performance cash API, including decimal-string amounts, separate flow and dividend coverage, and revision handling for a future cash editor.

- Documented the backend daily-close lookup and the remaining inputs for portfolio comparison screens.

- Documented the portfolio comparison inputs and display expectations, including common dates, USD returns, percentage-point differences and missing data.

- Added the 2025 annual preparation summary in English, Ukrainian and Russian. Owners can combine selected portfolio drafts, review omissions, record outside activity and prior losses separately, compare source changes and download the saved JSON.

- Year-specific tax settings and portfolio tax reports in English, Ukrainian and Russian. Owners can apply a saved rate revision to an annual draft, review signed losses and taxes payable, compare later changes and download the saved CSV or JSON. The dividend rate is recorded for future use.

- Added annual portfolio report screens in English, Ukrainian and Russian. Owners can save a yearly FIFO draft, inspect signed USD/UAH results and source records, compare later changes and download the original CSV and JSON, including for archived portfolios.

- Current and historical portfolio holdings with open lots, realized FIFO matches, USD/UAH results, and links to missing exchange rates. All users can browse shared split history. Administrators can review and record splits and corrections for an instrument across portfolios.

- Portfolio trade history and manual USD stock/ETF buys and sells in three languages. Administrators can add catalog instruments. Users can inspect corrections, preserve the original broker timestamp and exact decimals, and resolve an NBU rate for the broker date.

- Private USD portfolio management in English, Ukrainian and Russian. Users can
  create multiple portfolios, page through their list, rename a portfolio and
  archive or restore it with confirmation. The URL retains the page and archive filter.
- Desktop/mobile tests for portfolio access, validation, errors and accessibility,
  plus an actual API lifecycle and privacy test using two disposable accounts.
  The shared write helper now supports CSRF-protected PUT for renames.

- English/Ukrainian/Russian login, cookie-session restoration, logout, protected
  routes and administrator account creation with explicit elevated-role confirmation.
- Loading/retry, failed-login, session-expiry and forbidden states; language mapping,
  password clearing, duplicate-submit protection and focus/cross-tab revalidation.
- Same-origin CSRF-protected writes with fresh tokens and no automatic replay.
  Failed logout preserves the visible session; private forms clear on identity change.
- Unit/UI, responsive/accessibility and isolated real-API browser authentication
  tests, including role enforcement, cookie flags, CSRF, account creation, duplicate
  email, wrong credentials, lockout/inactive accounts and multi-tab logout.
- Authentication continuation guide and runnable disposable-DB acceptance harness.
  No new dependencies, API code, schema migration or investment-data screens.

- Runnable React/TypeScript/Vite foundation with pinned npm tooling, routing,
  responsive overview, read-only connection checks and an explicit preview state.
- English/Ukrainian/Russian translations, persistent browser language choice,
  API language mapping, keyboard navigation, reduced motion and accessible UI primitives.
- Same-origin API/health proxy to port 5050, validated environment example and
  decimal-preserving read helper. Authentication was added in the later stage above.
- Type/lint/format/build checks, unit/component and desktop/mobile browser tests,
  isolated proxy test API, automated accessibility checks and GitHub Actions CI.
- Setup and continuation documentation identifying authentication UI as the next
  bounded stage at foundation handoff; the completed authentication stage is above.

- Separate frontend repository with a placeholder README.
- An `AGENTS.md` guide documenting the planned React/TypeScript/Vite stack,
  English/Ukrainian/Russian support, existing backend authentication contract,
  development milestones, and changelog maintenance rules.

### Changed

- Updated local PostgreSQL instructions for `zi-app-db`. Staging requests now target `povverster/zi-app-deploy`. The local database repository has no deployment role.

- Upgraded the web toolchain to Node.js 26.15.0 LTS and npm 12.2.3. Run `npm ci` after switching. Updated React and React DOM to 19.3.1, React Router to 8.5.4, translation libraries, Tailwind, Vite, Playwright and Caddy. The React runtime now has its own cacheable bundle.
- Updated real browser tests for .NET 11 and PostgreSQL 19. Updated dependencies resolved the previously reported npm audit findings.
- The home link now exposes its visible translated text to assistive technologies.
- Added weekly Dependabot proposals for npm, Docker and GitHub Actions.
- Reserved major upgrades of TypeScript, React, React DOM, the React type packages, ESLint, Vite, Vitest and Node.js types for manual review. Dependabot still proposes minor and patch updates.
- Pinned the checkout, Node.js setup and artifact upload actions to releases that run on Node.js 24.

- Compact navigation with keyboard controls now leaves more room for portfolio screens on phones. Tablet layouts and long account names reflow. Full-precision figures stay together in locally scrollable tables with translated instructions.
- Keyboard focus follows account creation, instrument selection, exchange-rate resolution, tax settings and draft configuration. Invalid portfolio names, trade fields and rates point to their errors.

- Updated all three repository handoffs: portfolio management UI is the next
  bounded stage. Existing configured-tax rules, sample files and database are unchanged.

- Added the year-specific configured tax/settings API handoff, preserved negative
  loss display with zero taxes, immutable rate/report history and explicit deferred
  dividend behavior. Updated the next-stage direction to frontend foundation;
  specialist review no longer blocks user-configured reporting. No UI/tooling added.

- Documented the implemented 2025 annual preparation API: explicit source-report
  selection, reviewed coverage, unverified external inputs/loss claims, signed
  decimal-string subtotals, JSON exports and separate current-source comparisons.
  Preserved portfolio-report and non-filing-ready boundaries. No UI/tooling added.

- Recorded the agreed 2025 filing scope and separate annual-summary design,
  preserving one-portfolio drafts and distinguishing planned preparation summaries
  from existing APIs. Documented unresolved legal/form gates and sample provenance;
  no frontend code, endpoints or tooling were added.

- Documented the saved draft report API: one portfolio/year, immutable full-precision
  snapshots, private history/details, rate blockers, current-input comparison and
  CSV/JSON downloads. Includes draft labeling, legacy-run handling and spreadsheet
  precision/formula-safety guidance. No frontend code or tooling was added.

- Documented admin-only shared splits and audited corrections, private holdings/
  FIFO results, historical cutoff semantics, exact decimal-string results and
  incomplete-rate/null-total handling. No frontend screens or tooling were added.

- Documented the available NBU fetch/cache and trade-rate resolution APIs,
  decimal-string rates, source attribution, audit/status displays, and unchanged
  broker calendar dates for both new and legacy trades. No frontend code was added.

- Documented the available instrument/manual-trade API, precise decimal-string
  inputs, timestamp offsets, audited corrections, and pending-rate states for the
  future trade UI. Frontend implementation remains pending.
- Documented the available portfolio API contract and archive/restore behavior
  for the upcoming portfolio UI stage. Frontend implementation remains pending.

- Standardized text files on LF line endings through Git and editor settings.

### Fixed

- CI now publishes the tested container archive and its build provenance together. It verifies the tagged image in GitHub Container Registry before recording a staging release.

- Fixed intermittent Docker image check failures when a connection resets or returns an empty response while the web server starts.
