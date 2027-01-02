# ZiApp Web: agent guide

## Public repository handoff, 2026-12-20

- Trade entry and correction tests use invented prices. The README preview uses an isolated demo account with synthetic returns. No changes to the application bundle or API contract.
- All 90 web tests, the production build and 14 browser cases against a disposable database passed.
- Use fictional examples throughout. Keep private data, derived figures, machine paths and file hashes out of Git, PRs, logs and screenshots. Never add private records to a blocklist.
- Check the staged diff and run `python -B scripts/check_public_files.py` before pushing. The check covers common file paths only. Review JSON, text and images manually.
- Use GitHub noreply attribution. The shared history was rewritten for privacy. Keep older clones offline and start from the current main branch. [Contributor instructions](https://github.com/povverster/zi-app-deploy/blob/main/docs/08-public-repositories.md).
- Staging remains off pending VM setup and release verification. Preserve public visibility and protected main rules.

## Staging handoff

- The four checkouts are siblings. [zi-app-db](../zi-app-db/README.md) runs local PostgreSQL. Keep schema and EF migrations in zi-app-api. [zi-app-deploy](../zi-app-deploy/README.md) owns staging and the [backup and recovery guide](../zi-app-deploy/docs/06-backup-and-restore.md). A database-only merge never dispatches staging. Verify the deployment workflow on main before enabling either app's staging switch.

- Start new tasks on a separate short-lived branch from an up-to-date `main`. Keep one PR per affected repo. Commit, push, open a PR or change remote settings only when requested. Never push to `main` directly.
- See [Web CI and staging](docs/ci-cd.md) and the [CI/CD installation tutorial](../zi-app-deploy/docs/02-ci-cd-setup-step-by-step.md). `check` and `image` run on PRs. App CI publishes tested GHCR digests after a verified PR merge. The separate request workflow requires the repository variable `AUTO_STAGING_ENABLED=true`. The deployment repo owns deployment and the server credentials. Keep secrets out of the repo.
- Verified locally with 90 unit/component tests, build, 68 desktop/mobile cases each on development and preview, and non-root web image checks. All 14 built-preview browser cases also passed against the real API and isolated PostgreSQL. The disposable three-repo rehearsal tested HTTPS, login, repeated migrations, backup restore and cookie continuity across API replacement. These tests used synthetic data.
- Image checks retry failed startup requests for 15 seconds. Local checks passed with normal and delayed starts, plus a simulated curl exit 56. An offline service, incorrect response body and incorrect 404 result all failed as expected. Both image checks passed on GitHub after merge.
- Publication update on 2026-12-12. Both image jobs use `scripts/build-ci-image.sh` to export and smoke-test a Linux amd64 OCI archive. Preserve the provenance, merged-PR gate and release JSON contract. Hosted CI passed, verified the published digest and uploaded `staging-release-1`. Staging was skipped as intended.
- The web build uses Node.js 26 LTS. Keep `.nvmrc`, the Docker build image, `package.json` engines, `packageManager` and `@types/node` aligned. CI reads `.nvmrc` and logs both versions before `npm ci`. The pinned GitHub actions run on Node.js 24 internally. Keep release comments and pinned action commits in sync. Check the next hosted run for the web tool versions and any deprecation warnings.
- Stable updates on 2026-12-12. React and React DOM 19.3.1, React Router 8.5.4, Vite 8.4.2, Playwright 1.66, Caddy 2.11.9. The real runner now targets the sibling .NET 11 API and PostgreSQL 19.0. The new axe rules caught the brand link masking its translated subtitle. Preserve its text-based accessible name.
- After updating, `npm audit` reported zero findings. All 90 unit/component tests passed. Each of development and preview passed 68 stub cases and 14 real browser cases. Image smoke checks and isolated staging also passed. Review weekly Dependabot proposals with the [update checklist](../zi-app-deploy/docs/05-dependency-updates.md), including the npm lockfile workaround for bundled Tailwind dependencies.
- **Next release step** — confirm branch protection using the deployment setup guide, then commission the dedicated Ubuntu VM when available. Verify the real Actions runs, public HTTPS and an account-to-report journey on staging. Public staging and production remain unverified.

## Purpose and repository boundaries

This repository owns the browser UI for ZiApp, a multi-user USD stock/ETF tracker
with multiple portfolios per account, mandatory FIFO results, UAH tax reports,
and portfolio statistics with S&P 500 comparison.

Keep the frontend, [API](../zi-app-api/AGENTS.md), and
[deployment](../zi-app-deploy/AGENTS.md) in their separate Git repositories.
The API owns authentication enforcement, persistence, FIFO, and tax calculations.
This repository owns screens, forms, API integration, localization, accessibility,
UI tests, the web Dockerfile and Caddy configuration.

## Working agreement and stack

- When creating a branch, use `<type>/pvr-YYYYMMDD-<short-description>` with the local date of branch creation and a lowercase, hyphenated description. For example, `feat/pvr-20261212-staging-ci-cd`.
- Read this guide and inspect current files/Git status before changes. Preserve
  unrelated work and develop one testable stage at a time.
- Implemented stack: React 19, TypeScript 6, Vite 8, React Router, Tailwind CSS 4,
  i18next/react-i18next, Lucide icons and a local Radix Slot/CVA button primitive.
  Dependencies are free/open-source. No shadcn CLI/generated components, table
  library or chart library is installed. Add components deliberately when needed.
- Keep LF line endings and follow `.editorconfig` and `.gitattributes`.
- Use Node.js 26.15.0 (`.nvmrc`), npm 12.2.3 and the committed `package-lock.json`.
  Use npm ci; do not create competing lock files. TypeScript 6.0.3 is intentional:
  typescript-eslint 8.75 requires TypeScript below 6.1. Follow the [major upgrade guide](README.md#dependency-updates)
  for packages with coordinated versions. Keep Dependabot ignores scoped to
  individual npm major updates and review them after each manual upgrade.
- Support English (`en`), Ukrainian (`uk`), and Russian (`ru`) from the first
  real screens. API language values are `English`, `Ukrainian`, and `Russian`;
  map them explicitly. Use translation keys and locale-aware display formatting.
- Treat API UUIDs as opaque strings. The backend generates entity UUIDv7 IDs;
  the UI must not infer ownership or trade execution order from them.
- Data from an outside source needs its own guide with all details, see the rule in the [API guide](../zi-app-api/AGENTS.md). The browser never
  calls such a service itself.
- Display authoritative financial results from the API. Avoid JavaScript floating
  point recalculation of tax values; preserve decimal input precision and define
  the serialization contract with the API before submitting financial forms.
- Keep real secrets out of source and client environment variables. Values bundled
  into a browser application are public.
- Commit or push only when requested. Update this guide and README when completing
  a stage, including real commands and checks that future contributors can run.
- The roadmap guides later work; adding this guide does not start all those stages.

## Changelog maintenance

- Update [CHANGELOG.md](CHANGELOG.md) under `Unreleased` in the same task as each
  notable completed feature, behavior change, fix, or security improvement.
- Use the relevant Keep a Changelog categories: `Added`, `Changed`, `Deprecated`,
  `Removed`, `Fixed`, and `Security`. Omit empty categories and describe the
  effect for users or developers rather than copying commit messages.
- Document breaking changes and any required configuration or migration steps.
  Minor formatting edits do not need separate entries.
- Keep future work in this guide's development checklist, not in the changelog.
  For changes spanning repositories, update each affected repository's changelog.
- Move unreleased entries into a version/date section when an actual release is
  made. Do not invent historical releases or treat a commit as a release.
  A changelog update alone does not authorize tagging, publishing, or deployment.

## Existing backend contract

Read the [authentication guide](../zi-app-api/docs/security/authentication.md)
and inspect current Swagger/API contracts before implementing clients.

- `GET /api/auth/csrf`: obtain a CSRF token.
- `POST /api/auth/login`: send the token in `X-CSRF-TOKEN`.
- `GET /api/auth/me`: restore the signed-in account.
- Fetch a fresh CSRF token after login; send it on state-changing requests.
- `POST /api/auth/logout`: end the session with CSRF protection.
- `POST /api/admin/accounts`: administrator account creation with CSRF protection.
- `PUT /api/account` and `POST /api/account/password`: change your own account.
- `GET /api/admin/accounts` and `/{id}`, `PUT /{id}`, `POST /{id}/password`,
  `/{id}/disable`, `/{id}/enable` and `/{id}/delete`: manage other accounts. Deleting sends
  the typed name as `confirmName` and returns 204. A wrong current password
  is `400 WrongPassword`, not 401, so it must not end the session.
- There is no public registration. Navigation visibility supplements server-side
  authorization; hiding a button is not access control.
- Authentication uses HTTP-only cookies. Preserve this flow and handle `401`
  and `403` responses explicitly.
- Vite now proxies /api and /health boundaries to `http://localhost:5050`.
  API_PROXY_TARGET is a server-only origin setting; no browser VITE_* secrets.
  Stub tests verify cookie/header forwarding; `npm run test:auth:real` additionally
  verifies real Identity/CSRF with a disposable database. The staging image uses Caddy
  for same-origin proxying. Keep Vite preview for local checks.

Portfolio endpoints are available as of 2026-09-07:
`GET/POST /api/portfolios`, `GET/PUT /api/portfolios/{id}`, and
`POST /api/portfolios/{id}/archive` or `/restore`.
See the [portfolio contract](../zi-app-api/docs/portfolios/portfolio-management.md)
for payloads, pagination, and status codes. Names are trimmed and case-sensitive;
new portfolios use USD. Archived portfolios retain their data and reserve their
names. Hard deletion is unavailable. Scope is always the signed-in account.

The screens call the `SuperAdmin` role **Administrator**, because there is only one kind. Keep the
`SuperAdmin` value in code, the API and the database.

Administrators have no portfolios. The API returns 403 to them for portfolio,
trade, rate, holdings, performance, cash and tax features. Put new pages of
that kind under `<RequireSession role="User" />` and show their links only to users.

Instrument and manual trade APIs are available as of 2026-09-20. Read the
[trade contract](../zi-app-api/docs/trading/manual-trade-entry.md): searchable catalog,
admin-only instrument creation, owner-scoped trade list/create/get, paginated
correction audit, and replacement corrections with a required reason.
Quantity/price/fee values are exact invariant decimal JSON strings, not numbers.
Execution timestamps require an explicit offset. The form asks for a date, a time and
a time zone with `src/pages/moment-fields.tsx`, which adds the offset; never ask people to type one.
An untouched time keeps its original text in a correction. Show times with `recorded` of
`useBalanceFormat`. New trades have pending rates and are not
tax-ready. Duplicate broker IDs return `409`, not a successful retry. Current
lists exclude superseded originals; corrections keep the original FIFO ordering
key. Archived portfolios reject both creation and correction until restored.

Users import trades at `/portfolios/:id/trades/import`. Read the
[trade import contract](../zi-app-api/docs/imports/trade-import.md). Send the same file again with the
`version` of its preview. Every action that deletes data belongs in a `danger-zone` panel, lists what
will be deleted and uses `TypedConfirmation`.

They import deposits and dividends at `/portfolios/:id/cash/import`. Read the
[cash import contract](../zi-app-api/docs/imports/cash-import.md). `CashMovements` shows imported movements there and
in the cash editor. The editor sends `brokerOperationIds` back unchanged and never lets the user edit such a movement.

The portfolio page has the tabs **Value**, **What you own** and **Import and settings**. Put a new block into one of them, never below all of them.
They record their balance in the last tab and compare it with the S&P 500 there and at
`/portfolios/:id/balances`. `/portfolios/:id/balances/import` is temporary: when the owner asks to remove it, follow
the comment at the top of `src/pages/balance-import.tsx`. Read the
[balance record contract](../zi-app-api/docs/portfolios/balance-records.md). The API calculates every figure.
They see their dividends in USD and UAH at `/portfolios/:id/dividends`, with totals by year and by asset. It opens with the current year. Read the
[dividend contract](../zi-app-api/docs/portfolios/dividends.md). It is not a tax report.

Administrators see `AssetCatalog` at `/instruments`, where they can also delete unused assets. Users get the search only. Both lists use the `.asset-list` columns. Show other lists of assets with `AssetRows`.
Administrators import catalog assets from broker files at `/instruments/import`. Read the
[asset import contract](../zi-app-api/docs/imports/asset-import.md). `writeApiJson` sends a `FormData`
body as an upload. `ApiError.subject` names the file or symbol an import error is about. Show it as text only.
Never put a real broker file in a test. Use `tests/real-api/broker-workbook.ts`.

NBU rate APIs are available as of 2026-09-20. Read the
[rate contract](../zi-app-api/docs/exchange-rates/nbu-exchange-rates.md):

- `GET /api/exchange-rates/usd/{date}` reads cache only.
- `POST /api/exchange-rates/usd/{date}/fetch` fetches/caches a public USD rate.
- `GET /api/portfolios/{portfolioId}/trades/{tradeId}/exchange-rate` reads status.
- `POST /api/portfolios/{portfolioId}/trades/{tradeId}/exchange-rate/resolve`
  selects and attaches a rate with an audit trail.
- `GET /api/portfolios/{portfolioId}/trades/exchange-rates/pending` counts trades without a rate.
- `POST /api/portfolios/{portfolioId}/trades/exchange-rates/resolve-pending` resolves a few dates
  per call. Repeat it with the returned `nextAfter` until that is null. `MissingRates` does this.

All require an active session; POST requires CSRF. Let the backend choose the
trade date/rate; only `resolve-pending` has a body, `{ after }`. The user confirmed all broker dates,
including old ones, are correct: never shift their rate dates to browser/UTC/Kyiv
time. Keep original broker date visible even if another display timezone is offered.
Rates are decimal strings. Show Pending, LinkedUnverified, and Resolved distinctly;
none means filing-ready (`isTaxReady` remains false). Display NBU attribution/source
links and provenance. Missing exact-date rates stay pending, without weekend fallback.
Corrections retain the original's rate history and start replacements pending.
No scheduler is available; the user starts each resolution.

Split and holdings APIs are available as of 2026-10-02. Read the
[split/holdings contract](../zi-app-api/docs/holdings/splits-and-holdings.md):

- Active users can read shared instrument splits; only administrators create or
  correct them (CSRF required). Changes affect all owners, not just one portfolio.
  Ask only for the day and convert it with `src/api/split-day.ts`. Show the New York time, source/actor/time and correction history. Render
  source references safely as text; they are not fetched/verified by the API.
- `GET /api/portfolios/{portfolioId}/holdings?asOf=...` is owner-only, including
  archived portfolios, and exposes positions/open lots/realized FIFO matches.
  URL-encode timestamp offsets. Cutoffs replay current revisions, not what was
  known on that date. There is no tax-year filter yet.
- Preserve decimal result strings (possibly up to 28 fractional digits), source
  trade/rate IDs and the calculation version `fifo-uah-v2-remaining-cost`.
  Show two decimals with `useAmounts` and keep the exact value behind `ExactAmounts`.
- The sidebar and browser tab share `public/favicon.svg`. Keep the `#brand` reference, the small icon and the translated home link in sync.
- **Raise the [app version](docs/ci-cd.md#app-version) in every task that changes the app**, once for everything merged together. You decide which number: the first for a very big change, the second for something new, the third for a fix. Say which version it became and why. The API has its own version and the same rule.
- Every color is a variable of `src/theme/theme.css`. Never write a fixed one, because people use [light, dark and color themes](docs/themes-ui.md).
- Use `src/components/period-menu.tsx` wherever people choose a period, also in new lists with dates. The user chose its options. Holdings has one date and Tax settings one year, because they need nothing else.
- Every list with pages uses `src/components/pager.tsx`, which also has the rows per page, and `src/api/paging.ts`.
- All pages must look alike. A page is `.page` with an `h1` and an `.intro-copy`, and its content is in `.portfolio-panel` blocks. Buttons of the page stand next to the title in `.portfolio-toolbar`. `BackLink` goes above the title, `.page-filter` above the blocks and `.form-fields` around the fields of a form, with `.three-fields` for short ones. Never give one page its own width, title size or distances.
- The user dislikes long pages. Split them with `src/components/tabs.tsx`, which renders only the open tab, and
  show lists as lines with columns that open for details.
- Put a text that changes while the cursor moves into `src/components/steady-text.tsx`, so that nothing around it moves.
- GitHub's Linux has no Segoe UI and shows the wider Arial. A browser test that measures rows or widths must set Arial, as `trade-history.spec.ts` does.
- Show quantities and PendingRates blockers while an instrument's financials
  are null. Complete instruments can display their results, but portfolio totals
  remain null if any instrument is pending. Never substitute zero for null.
- `isComplete` means the calculation has rates, not filing readiness;
  `isTaxReady` stays false. GET never resolves rates or saves a tax report.
- Split corrections preserve FIFO keys/originals. No deletion/cancellation or
  automatic cash-in-lieu workflow exists. New entries reject duplicate active
  effective instants. Only current revisions are listed by default.

### Tax report, 2027-01-01

Read the [tax report guide](docs/tax-report-ui.md) and the [API contract](../zi-app-api/docs/reports/period-tax-report.md). The user decided:

- One button generates the report. It is never saved, and the user can download it as an Excel file.
- One portfolio has its own report. A separate page covers all portfolios.
- A period is anything that the period menu offers.
- Dividends are taxed with the dividend rate and the military levy, also those of ETFs. Tax withheld abroad never reduces the tax.
- A loss reduces the sales of later years, but only in whole years. A part of a year is an estimate, and the page says so.
- The API owns all arithmetic. Show its decimal strings, and never add up or round money in the browser.

These pages replaced the saved drafts, tax reports and annual preparation summaries. On 2027-01-02 the API removed
their endpoints and tables.

Use [synthetic examples](../zi-app-api/docs/domain/synthetic-examples.md) for report checks. Never transcribe personal records into UI fixtures.

The [value, chart and shares](docs/performance-ui.md) use `/api/portfolios/{id}/value`. Never fill a missing price in the browser:
the API returns null, and the chart shows a gap. People must always see a notice when prices are old or missing.

## Development progress

### Yearly tax settings

Private `GET/POST /api/tax-settings/{year}` and `/{year}/history` save and read immutable revisions. Percentages are decimal strings in
[0, 100] with up to four places. Each year keeps its own rates. Never use the rates of another year and never fill in a default.

The cash statement is in `src/pages/cash.tsx` and `performance-cash.tsx`. Keep exact decimal strings, revision conflicts, both confirmed days and the original time zones of movements.

Current/historical holdings, exact FIFO results, rate blockers, shared splits and
administrator correction history are available through portfolio detail and the catalog.
Stage verification passed with 76 frontend unit/component tests, 42 browser cases each on the development server and production preview, eight real-API browser cases and 48 targeted backend tests. See the holdings UI handoff for the regression example.
Trade history, catalog selection, buy/sell entry, correction audit and per-trade
NBU rate details/resolution are available in English, Ukrainian and Russian.
Preserve the existing shell, owner scope and HTTP-only cookie/CSRF flow.

Implemented: en/uk/ru login, session restoration, logout, route protection,
administrator account creation, safe error/retry states, focus/cross-tab session
revalidation, and real browser/API acceptance using a disposable PostgreSQL DB.
The portfolio screens load owner-scoped metadata, allow multiple USD portfolios,
and support rename, archive and restore. Portfolio detail links to the cash editor and comparison charts. No public signup,
email delivery or profile-language update exists.
Only explicit login applies the account's preferred language; reload retains the
browser's choice. Creation maps UI locale codes to API enum names.

Use `src/auth` for session state and guards, and `src/api/client.ts` for requests.
Never persist credentials/session/CSRF tokens in localStorage. Mutations fetch a
fresh CSRF token and are not automatically replayed. A failed logout keeps the
session visible; a 401 expires protected content, while 403 is a permission error.
Identity changes unmount protected forms. Future private queries must be canceled
and cleared across account switches; a query cache must not leak prior-user data.

- [x] Separate Git repository and placeholder README.
- [x] Shared LF line-ending conventions.
- [x] Runnable React/Vite foundation, lock file, three locales, proxy and checks.
- [x] Authentication and administrator account creation in all three languages.
- [x] Owner-scoped portfolio list, detail, create, rename and archive/restore.
- [x] Manual trades, instrument catalog, correction history and rate resolution.
- [x] Current/historical holdings, FIFO matches, shared split history and administrator corrections.
- [x] Year-specific tax settings, and a tax report for one or all portfolios and any dates with an Excel file.
- [x] Portfolio value, profit, shares and comparison with the S&P 500.
- [x] Responsive navigation, accessible amount tables, validation focus and account-to-report acceptance.
- [x] Web Dockerfile and local same-origin HTTPS rehearsal. Public staging and production verification remain open.

## Remaining development steps

1. [x] Frontend foundation: React/TypeScript/Vite, npm/lock file, routing,
   Radix/Tailwind component foundation, en/uk/ru, API proxy, environment example,
   setup docs, type/lint/format/build checks, UI/browser tests and CI.
2. [x] Authentication UI: login, session restoration, logout, protected navigation,
   and administrator account creation. Test cookies/CSRF against the real API,
   failed login, expired sessions, forbidden access, and all three languages.
3. [x] Portfolio UI using the existing API: list/create/rename and reversible
   archive/restore. Include loading, empty, validation, and error states;
   verify persistence after reload and isolation with two accounts.
4. [x] Instrument and trade workflows: manual buys/sells, fees, broker timestamps,
   rate provenance, transaction history, and audited corrections. Test decimal
   entry, localized display, duplicates, and API validation errors.
5. [x] Holdings and splits: show positions and realized results, add the permitted
   split-management workflow, and verify results against the backend FIFO cases.
6. [x] Tax settings for each year and the [tax report](docs/tax-report-ui.md), which replaced the saved annual reports.
7. [x] [Portfolio value, profit, shares and comparison with the S&P 500](docs/performance-ui.md), with closing prices from Freedom24.
8. [ ] Release preparation.
   - [x] [Accessibility, responsive layouts and full account-to-report browser checks](docs/release-checks.md). Keep the isolated real suite alongside stub coverage. Automated checks still need manual screen reader and device review.
   - [x] Build the Caddy image and test it independently and with the API on disposable PostgreSQL.
   - [ ] Verify the first real merged deployment on Ubuntu and repeat the release checklist through public HTTPS.

The [asset](../zi-app-api/docs/imports/asset-import.md), [trade](../zi-app-api/docs/imports/trade-import.md) and [deposit and dividend](../zi-app-api/docs/imports/cash-import.md) imports are done. The API guide lists the next stages.
Transfers and account recovery screens follow
their backend contracts and the product priorities agreed for those stages.

## Verification

On 2027-01-02 all pages got the same width, titles, forms and filters, every list with several pages got **Rows per page**, every choice of a period got the period menu, list rows got their own background, the role became plain text, and administrators got the page [Freedom24 prices](docs/performance-ui.md#what-freedom24-answered). `tests/e2e/layout.spec.ts` compares the width and the titles. `npm run check` passed with 428 unit/component tests. 125 stub browser cases passed on development and on the built preview, and all 23 real API cases passed on development. Needs the matching API and its migration first. The version became `1.3.0`.

On 2027-01-02 the portfolio page and Overview got tabs instead of one long column, and the links to the other pages became buttons next to the name. `npm run check` passed with 416 unit/component tests. 121 stub browser cases passed on development and on the built preview, and all 23 real API cases passed on development. No API change. The version stays `1.2.1`, because this round is not merged yet.

On 2027-01-02 the day and the amounts above a chart got fixed places (`src/components/steady-text.tsx`) and one line on a computer. `npm run check` passed with 416 unit/component tests. 121 stub browser cases passed on development and on the built preview, and all 23 real API cases passed on development. No API change. The version became `1.2.1`.

On 2027-01-02 the portfolio page and Overview got the [value, chart and shares](docs/performance-ui.md), Dividends got bars, and people and administrators get notices when prices are old, missing or wrong. They replaced the hidden Performance page. `npm run check` passed with 416 unit/component tests. 119 stub browser cases passed on development and on the built preview, and all 23 real API cases passed on development. Needs the matching API and its migration first. The version became `1.2.0`.

On 2027-01-02 Dividends got the period menu of the trade history instead of a year list. `npm run check` passed with 412 unit/component tests. 109 stub browser cases passed on development and on the built preview, and all 23 real API cases passed on development. Needs the matching API first.

On 2027-01-02 the year lists of the tax report and the tax settings began to start with the first year that has records, menu items got one line in every language, the role became a badge, and the numbers on the overview cards were removed. `npm run check` passed with 409 unit/component tests. 109 stub browser cases passed on development and on the built preview, and all 23 real API cases passed on development. Needs the matching API first.

On 2027-01-02 **Your result** and the trade history got one period menu (`src/components/period-menu.tsx`) with months, quarters, years and own dates. `npm run check` passed with 406 unit/component tests. 109 stub browser cases passed on development and on the built preview, and all 23 real API cases passed on development. Needs the matching API first.

On 2027-01-02 asset names in Holdings got enough room to stay on one line from a window of 1280 pixels. `npm run check` passed with 391 unit/component tests. 109 stub browser cases passed on development and on the built preview, and all 23 real API cases passed on development. No API change.

On 2027-01-02 the import of deposits and dividends began to show through which day the files are complete, and short gaps became a quiet line on the portfolio page and in the tax report (`src/api/coverage.ts`). `npm run check` passed with 391 unit/component tests. 109 stub browser cases passed on development and on the built preview, and all 23 real API cases passed on development. The API needs `knownThroughUtc` in the cash import preview.

On 2027-01-02 the cash statement got the same date, time and time zone fields as the trade form, from `src/pages/moment-fields.tsx`. `npm run check` passed with 375 unit/component tests. 109 stub browser cases passed on development and on the built preview, and all 23 real API cases passed on development. No API change. The version stays `1.1.0`, because this round is not merged yet.

On 2027-01-02 the trade form began to ask for a date, a time and a time zone, the app version became `1.1.0`, set by hand, and administrators got both versions on the Connection page. `npm run check` passed with 370 unit/component tests. 107 stub browser cases passed on development and on the built preview, and all 23 real API cases passed on development. The image check passed with the right day and failed with a wrong one. The API needs `GET /api/admin/version`.

On 2027-01-02 recording a split began to ask only for the day, which the app turns into midnight in New York, and split dates became readable. `npm run check` passed with 355 unit/component tests. 103 stub browser cases passed on development and on the built preview, and all 22 real API cases passed on development. One development run failed with `ERR_NETWORK_CHANGED`, because Windows changed a network connection during the test. The repeated run passed. No API change.

On 2027-01-02 the asset import and the lists of assets to delete got columns for symbol and name. `npm run check` passed with 334 unit/component tests. 103 stub browser cases passed on development and on the built preview, and all 22 real API cases passed on development. No API change.

On 2027-01-02 the menu got the [app version](docs/ci-cd.md#app-version), and the splits page got a clearer checkbox for old versions. `npm run check` passed with 334 unit/component tests. 101 stub browser cases passed on development and on the built preview, and all 22 real API cases passed on development. The image check passed with the right build number and failed with a wrong one. No API change.

On 2027-01-02 every list and table got [alternating row colors](docs/themes-ui.md). `npm run check` passed with 322 unit/component tests. 99 stub browser cases passed on development and on the built preview, and all 22 real API cases passed on development. No API change.

On 2027-01-02 the lists of accounts and portfolios became compact, and the preferred language can be changed after an account is created. A style can have several users: search all of `src` for a class before removing its rule. `npm run check` passed with 322 unit/component tests. 99 stub browser cases passed on development and on the built preview, and all 22 real API cases passed on development. It needs the matching API and no migration.

On 2027-01-02 the browser began to keep the last [colors](docs/themes-ui.md) after sign-out, small texts on dark pages became brighter and the menu left the sign-in page. Green stays the default theme. `npm run check` passed with 318 unit/component tests. 99 stub browser cases passed on development and on the built preview, and all 21 real API cases passed on development. It needs no API change.

On 2027-01-02 Holdings and the sales by asset got separate columns for symbol and name, and the [tax report](docs/tax-report-ui.md) got the dividends by asset. Holdings chooses its layout by the width of the list, not of the window, because the sidebar takes room too. `npm run check` passed with 318 unit/component tests. 97 stub browser cases passed on development and on the built preview, and all 21 real API cases passed on development. It needs the matching API and no migration.

On 2027-01-02 [light, dark and color themes](docs/themes-ui.md) were added. The browser tests now use dark colors on the phone project. `npm run check` passed with 318 unit/component tests. 97 stub browser cases passed on development and on the built preview, and all 21 real API cases passed on development. The contrast test covers 13 themes and 36 own colors in both modes and runs once, on the desktop. It needs the matching API and its migration.

On 2027-01-02 the [tax report](docs/tax-report-ui.md) got the sales by asset, and the tax report, Holdings, Dividends, the comparison with the S&P 500 and Tax settings got tabs. Holdings became a list that opens for details. `npm run check` passed with 315 unit/component tests. All 86 stub browser cases passed on development and on the built preview, and all 20 real API cases passed on development. Tests use invented figures. The tax report needs the matching API.

On 2027-01-01 the [tax report](docs/tax-report-ui.md) replaced the saved drafts, tax reports and annual preparation summaries. `npm run check` passed with 309 unit/component tests. All 86 stub browser cases passed on development and on the built preview, and all 20 real API cases passed on development. There are fewer browser cases because the old pages are gone. Tests use invented figures. The tax report needs the matching API.

On 2027-01-01 the dividends page began to open with the current year, the annual preparation summary got a year choice, and the asset lists got columns. `npm run check` passed with 287 unit/component tests. All 98 stub browser cases passed on the built preview, and all 22 real API cases passed on development. Tests use invented figures. The annual summary needs the matching API.

On 2027-01-01 the dividends page got hryvnia amounts, a year choice and a button for the missing NBU rates. `npm run check` passed with 267 unit/component tests. All 88 stub browser cases passed on development and on the built preview, and all 22 real API cases passed on development. Tests use invented figures and rates.

On 2027-01-01 the trade history became a sortable table with filters, Holdings began to hide assets with zero quantity and got a date picker, dates instead of IDs and compact tables of lots and sales, calculated amounts were rounded for display, pages began to open at their top, and leftovers of the development plan were removed. `npm run check` passed with 284 unit/component tests. All 92 stub browser cases passed on development and on the built preview, and all 22 real API cases passed on development. Tests use invented figures. The trade history and Holdings need the matching API.

On 2027-01-01 the dividends page was added. `npm run check` passed with 263 unit/component tests. All 88 stub browser cases passed on development and on the built preview, and all 22 real API cases passed on development. Tests use invented figures.

On 2027-01-01 the deposit and dividend import page was added, and the cash editor got a separate list of imported movements. `npm run check` passed with 218 unit/component tests. All 82 stub browser cases passed on development and on the built preview, and all 20 real API cases passed on development. Tests use invented workbooks.

On 2027-01-01 the trade history, holdings and trade import pages got one button for all missing NBU rates, shared as `src/pages/trading/missing-rates.tsx`. `npm run check` passed with 198 unit/component tests. All 80 stub browser cases passed on development and on the built preview, and all 19 real API cases passed on development. No changes to the development database.

On 2026-12-31 the exchange of an asset was removed and administrators got a list that deletes one or several unused assets. `npm run check` passed with 192 unit/component tests. All 80 stub browser cases passed on development and on the built preview, and all 19 real API cases passed on development. Older saved reports still contain an exchange, which the screens ignore. No changes to the development database.

On 2026-12-31 the portfolio page buttons were grouped. Use one primary button per page and `variant="secondary"` for the others. `npm run check` passed with 185 unit/component tests. All 80 stub browser cases passed on development and on the built preview, and all 19 real API cases passed on development. No changes to the development database.

On 2026-12-31 the trade import page was added, and both imports got a danger zone replacement. `npm run check` passed with 184 unit/component tests. All 80 stub browser cases passed on development and on the built preview, and all 19 real API cases passed on development. Tests use invented workbooks. No changes to the development database.

On 2026-12-31 administrators got an **Edit asset** page at `/instruments/:instrumentId/edit`. Adding, importing and editing share `AssetFields` and the rules in `src/api/assets.ts`, which mirror the API. `npm run check` passed with 167 unit/component tests. All 78 stub browser cases passed on development and on the built preview, and all 18 real API cases passed on development. No changes to the development database.

On 2026-12-31 the screens began to call the `SuperAdmin` role **Administrator**. `npm run check` passed with 134 unit/component tests. All 78 stub browser cases passed on development and on the built preview, and all 18 real API cases passed on development. No changes to the development database.

On 2026-12-31 dropdowns got one shared arrow with space around it, and creating an account or resetting a password now asks for the password twice. The arrow is set for every `select` in the base layer of `src/styles.css`. Use `background-color` on a select, because the `background` shorthand removes the arrow. `npm run check` passed with 134 unit/component tests. All 78 stub browser cases passed on development and on the built preview, and all 18 real API cases passed on development. No changes to the development database.

On 2026-12-31 the admin page for adding assets from broker files was added. `npm run check` passed with 134 unit/component tests. All 76 stub browser cases passed on development and on the built preview, and all 18 real API cases passed on development. Tests use invented workbooks. No changes to the development database.

On 2026-12-31 the **My account** and **Accounts** pages were added. `npm run check` passed with 123 unit/component tests. All 74 stub browser cases passed on development and on the built preview, and all 17 real API cases passed on development. No changes to the development database.

On 2026-12-28 administrators became administration-only. `npm run check` passed with 105 unit/component tests. All 70 stub browser cases passed on development and on the built preview, and all 14 real API cases passed on development. No changes to the development database.

Release preparation verified locally on 2026-12-12. `npm run check` passed with 90 unit/component tests. Development and built preview each passed all 68 stub browser cases and all 14 real API cases with disposable PostgreSQL. Run both suites again with `PLAYWRIGHT_PREVIEW=1` after the build. Keep the checkout unchanged during the dev run to avoid Vite reloads. See [release checks](docs/release-checks.md) for test inputs, ports and remaining manual checks. No deployment or development database change.

On 2026-12-12, npm run check passed including 90 unit/component tests. All 64 browser cases passed on both development and production preview. All 12 real API browser cases passed with an isolated PostgreSQL container, including the [performance example](docs/performance-ui.md). No changes to the development database.

On 2026-12-11, all 86 web unit/component tests, 58 browser cases on each of development and production preview, and 11 real-API browser cases passed. The API Release build and 53 annual-summary unit, integration and migration tests passed, including the synthetic loss regression.

Run from this repository root:

```powershell
npm ci
npm run check
npx playwright install chromium
npm run test:e2e
npm run test:api:real
git diff --check
```

`npm run check` runs typecheck, lint, formatting, unit/UI tests and the production
build. Stub browser tests use isolated loopback servers (4173/5510), not the user's
API/database. `test:auth:real` also needs Docker, the sibling API, its .NET SDK/EF
tools and free ports 4174/5511. It builds the API, migrates/seeds only a newly
labelled disposable DB on a random loopback port, and cleans up its own resources.
Never redirect these tests at personal data. See README for preview-build checks.
Screenshots stay in ignored test-results folders; real-auth network tracing is off
to avoid retaining passwords/tokens. CI currently runs stub tests, not this real suite.
The real suite includes portfolio and trade lifecycles, corrections, archive restrictions, account isolation and the tax report. Its former command,
`npm run test:auth:real`, remains an alias.

Manual trading verified on 2026-11-30. All 72 unit/component tests passed,
the production build passed, and all 36 desktop/mobile browser cases passed
against both dev and built preview. All seven real-API browser cases passed.
Trade entry and detail passed automated accessibility checks in en/uk/ru.
See the [trading](docs/trading-ui.md) and [holdings](docs/holdings-ui.md) guides.

Portfolio stage verified locally on 2026-11-29: 66 unit/component tests, 28
desktop/mobile Chromium cases on each of dev and built preview, and six
actual-API cases including persistence and two-account isolation. See the
[portfolio handoff](docs/portfolio-ui.md) for that stage.

Previously verified locally on 2026-10-16: all `npm run check` stages, 66 unit/component
tests, 20 desktop/mobile browser cases against dev and the built preview, and
5 real-API browser cases. Automated accessibility checks passed in all three
locales; desktop/mobile screenshots were inspected. API locked restore/Release
build passed with zero warnings/errors. The full backend suite and remote CI
were not rerun; see the authentication handoff for exact scope and limitations.
LF, local Markdown links and diff checks passed across all three repositories.
No user DB migration/reset, spreadsheet edit, commit, push or deployment was made.

For UI changes, run the relevant checks and exercise the affected
flow in a browser, including loading/error/empty states and all required locales.
Report which checks ran and any missing API or environment dependency.
For documentation-only changes, check links, accuracy, LF endings, and
`git diff --check`.
