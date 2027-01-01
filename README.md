# ZiApp Web

[![CI](https://github.com/povverster/zi-app-web/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/povverster/zi-app-web/actions/workflows/ci.yml)

Track trades, compare portfolio returns and review yearly reports in English, Ukrainian or Russian. The React client uses the [ZiApp API](https://github.com/povverster/zi-app-api) for ownership checks, FIFO calculations and exports.

![ZiApp showing a fictional portfolio and S&P 500 comparison](docs/performance-demo.png)

_The demo account, holdings and benchmark series are synthetic._

**Public repository.** Use synthetic data for examples, tests and screenshots. See [how to keep your data private](https://github.com/povverster/zi-app-deploy/blob/main/docs/08-public-repositories.md) before pushing changes.

**Making a change?** Follow the [Web CI and staging guide](docs/ci-cd.md). Use a new branch and a pull request into `main`. After review and merge, a successful build publishes the tested image. Follow the [CI/CD tutorial](https://github.com/povverster/zi-app-deploy/blob/main/docs/02-ci-cd-setup-step-by-step.md) to configure automatic delivery to the Ubuntu test site. Production is separate.

The `image` check runs in Docker on the CI runner and needs no staging VM. See [local image checks](docs/ci-cd.md#before-requesting-review) to reproduce a failure.

A multilingual investment workspace built with React and TypeScript. The frontend
includes a responsive overview, English/Ukrainian/Russian selection, login,
session restoration, logout, own-account changes, administrator account management and a read-only
API/database connection check.

On screens up to 760 CSS pixels wide, use **Menu** to open navigation. Escape closes it and returns keyboard focus to the button. When a financial table is wider than its card, swipe within it or focus it and use the arrow keys to see all columns.

Select your name at the top, or **My account**, to change your name, email address or password. Administrators open **Accounts** to create an account, change a person's details or role, reset a password, or disable or delete an account. To disable or delete, type the person's name. Deleting also removes their portfolios and records and cannot be undone.

After signing in, open **Portfolios → Create portfolio**, enter a name and save.
The detail page shows currency, creation date and status. Rename, archive and
restore are available there. Select **Include archived portfolios** to find an
archived portfolio. Its records and name are preserved.

Open **Trade history** on a portfolio to record a buy or sell, correct a trade, or resolve its USD/UAH exchange rate. See the [trading guide](docs/trading-ui.md).

Open **Holdings** on a portfolio to see positions, open lots and realized FIFO matches. Open **Stock and ETF splits** in navigation for the shared catalog and correction history. See the [holdings and splits guide](docs/holdings-ui.md).

Open **Reports** on a portfolio to save a [yearly FIFO draft](docs/annual-report-ui.md). Under **Tax settings**, save the rates for that year. Open a draft and select **Calculate tax from this draft** to save amounts payable and the signed loss for declaration preparation. [Tax report guide](docs/configured-tax-ui.md)

Open **Annual preparation summary** to bring the selected portfolio drafts of one year together and record omissions, outside investments and prior-year loss claims. [Annual summary guide](docs/annual-preparation-ui.md)

## Start locally

Use **Node.js 26.15.0 LTS** from [.nvmrc](.nvmrc) with **npm 12.2.3**.
Check `node --version` and `npm --version` in PowerShell. If they already match,
skip the installation step.

If you use nvm-windows, run these commands to install and select the project
version. On a shared PC, coordinate first because `nvm use` affects other shells.

```powershell
nvm install 26.15.0
nvm use 26.15.0
npm install --global npm@12.2.3
node --version
npm --version
```

On a shared PC you can leave the bundled npm 11.21.3 in place. Use `npx --yes npm@12.2.3 ci` for a clean install matching CI without changing npm globally.

From `zi-app-web`, reinstall the locked dependencies after switching Node.js
versions and start the development server.

```powershell
npm ci
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).
The shell runs without Docker or the API, but signing in requires the backend.
An unavailable backend shows a session retry state. The page at `/connection` works
without signing in; its checks stay “Not checked” until requested.

For real sign-in:

1. Start PostgreSQL using the [local database guide](https://github.com/povverster/zi-app-db#readme).
2. Follow the [API setup](../zi-app-api/README.md), confirming the database target
   before applying pending migrations. From `zi-app-api` run
   `dotnet run --project src/ZiApp.Api --launch-profile http` (port **5050**).
3. If no administrator exists, follow the API's
   [create-user guide](../zi-app-api/docs/security/authentication.md) against the
   intended database. Never store passwords in Git or browser variables.
4. Leave both running, open the web UI and sign in with your existing account.
   Administrators only administer: they see **Accounts** and **Stock and ETF
   splits**, without portfolios. Use a separate user account for your own portfolios.
   There is no public registration or automated email invitation.
5. Optionally open `/connection` and select **Check connection** for API/database health.
   Administrators also have it in the menu.

Readiness does **not** establish that migrations are current or that login works.
This frontend stage never applies migrations or changes investment records.

## Environment and API boundary

The default development/preview proxy sends only `/api` and `/health` paths to
`http://localhost:5050`, preserving paths and cookie flags. Browser requests remain
same-origin. No cross-origin permission changes are required.

An environment file is optional. To customize the origin without overwriting one:

```powershell
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
```

Edit `API_PROXY_TARGET` in that ignored file and restart Vite. It must be an HTTP(S)
origin without credentials, path, query or fragment. Keep certificate validation
enabled when using HTTPS. All `VITE_*` values would be public in a browser bundle:
never put secrets there. The packaged staging site uses Caddy for routing.

The request helper preserves decimal strings, uses same-origin HTTP-only cookies
and fetches fresh CSRF tokens before mutations. It does not automatically replay
writes or expose raw server diagnostics. Only language preference is stored in
localStorage. A failed logout remains signed in with an error, rather than claiming
the session ended. See [authentication decisions](docs/authentication-ui.md).

## Commands and verification

| Command                                   | Purpose                                                     |
| ----------------------------------------- | ----------------------------------------------------------- |
| `npm ci`                                  | Reproduce dependencies from package-lock.json               |
| `npm run dev`                             | Local Vite development server, port 5173                    |
| `npm run typecheck`                       | Strict TypeScript checks                                    |
| `npm run lint`                            | ESLint, React hooks and refresh rules                       |
| `npm run format` / `npm run format:check` | Apply/check Prettier formatting                             |
| `npm test` / `npm run test:watch`         | Vitest unit and component tests                             |
| `npm run build`                           | Typecheck and build static assets in dist                   |
| `npm run check`                           | Typecheck, lint, formatting, tests and build                |
| `npm run preview`                         | Locally serve the built assets on port 4173                 |
| `npm run test:e2e`                        | Desktop/mobile Chromium browser tests                       |
| `npm run test:api:real`                   | Real API account-to-report tests with a disposable database |

Install the test browser once, then run checks:

```powershell
npm run check
npx playwright install chromium
npm run test:e2e
```

Linux CI uses `npx playwright install --with-deps chromium`. Browser tests start
their own loopback-only API stub on **5510** and Vite on **4173**. These ports must
be free; existing servers are never reused. No Docker, credentials, real API,
personal spreadsheet, database or live financial service is used.

To verify the built bundle with the same browser suite after `npm run build`:

```powershell
$env:PLAYWRIGHT_PREVIEW = "1"
npm run test:e2e
Remove-Item Env:PLAYWRIGHT_PREVIEW
```

The suite covers all locales and persistence, route reloads, keyboard navigation,
320px layout overflow, read-only connection states/retry, automated accessibility,
and real Vite proxy forwarding to the isolated stub. Login and provisioning are
checked in all three locales, with role protection and expired/failed-write states.
These tests alone do not prove the real API's Identity/CSRF flow.
Screenshots/traces are ignored under `test-results` and `playwright-report`.
The browser job uses only the stub. Image publication and optional staging run separately after merge.

### Real API and account-to-report acceptance

With Docker Desktop running, the sibling `zi-app-api` checkout and its pinned
.NET SDK available, run:

```powershell
npm run test:api:real
```

The runner restores/builds the API, creates a uniquely labelled PostgreSQL
container on a random loopback port, applies migrations and provisions generated
test accounts **only there**. It starts a temporary API on **5511** and Vite on
**4174**, refusing occupied ports. Neither the personal DB on 5432 nor the API on
5050 is reused. It removes its own test container and anonymous volumes afterward.
The runner seeds two synthetic USD/UAH rate dates, a catalog instrument and synthetic performance closes in that disposable container. There are no source-workbook dependencies. The first run may download the test image.

The suite includes a two-account portfolio lifecycle test for persistence, name
conflicts, reversible archive and administrator denial. A trading case verifies instrument creation, exact decimals and broker dates, buys/sells, conflicts, correction history, archived writes and owner isolation. The previous
`npm run test:auth:real` command remains an alias. Five authentication cases cover real login/logout/reload, cookie flags, missing/invalid
CSRF, wrong credentials, inactive/locked accounts, regular-user denial, administrator
provisioning, duplicate email, language mapping, simulated cookie expiry and
cross-tab sign-out. Test credentials are generated at runtime; no saved auth state
or real-auth network traces are retained. See [test isolation and cleanup](docs/authentication-ui.md).
This opt-in suite is separate from remote CI. It also covers a desktop gain and a mobile loss from account creation to saved FIFO, configured tax and annual preparation reports. Run `npm run check` first, then set `PLAYWRIGHT_PREVIEW=1` for a second pass against the built frontend. See [release checks](docs/release-checks.md) for commands, expected results and manual review.

## Structure and dependencies

- `src/app`: routes, shell and error boundary.
- `src/pages`: login, own account, account management, overview, portfolios, connection and unknown routes.
- `src/auth`: session store/provider, response validation, route guards and errors.
- `src/components/ui`: local reusable UI primitives.
- `src/i18n`: translation resources, language persistence and explicit API mapping.
- `src/api`: bounded health checks and same-origin JSON/CSRF request helpers.
- `src/config`: validated server-side proxy configuration.
- `tests/e2e`: browser acceptance tests and isolated test API.
- `tests/real-api`: disposable actual-backend acceptance runner.

The component foundation uses Tailwind CSS 4, Radix Slot, class-variance-authority,
clsx and tailwind-merge; icons are Lucide. This is not a generated shadcn app.
Tables and charts will be added when their screens exist. React Router owns
navigation; i18next/react-i18next owns translations. No paid UI dependency or
remote font service is required.

Direct packages use free/open-source licenses (principally MIT; TypeScript,
Playwright and CVA use Apache-2.0, Lucide uses ISC, axe uses MPL-2.0).
Retain upstream notices when distributing. Exact versions are pinned in
[package.json](package.json) and the lock file. Use TypeScript 6.0.3 while
typescript-eslint 8.75 requires TypeScript below 6.1. See the
[update checklist](https://github.com/povverster/zi-app-deploy/blob/main/docs/05-dependency-updates.md)
for version checks and the TypeScript 7 upgrade condition.

## Dependency updates

[Dependabot](.github/dependabot.yml) proposes weekly npm minor and patch updates.
Review major upgrades for the following packages manually in a separate PR.

| Package                                       | Compatibility checks                                                                                 |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| TypeScript                                    | Check the supported compiler range in typescript-eslint. Even a minor release can exceed that range. |
| React, React DOM and both React type packages | Keep React and React DOM at the same version. Check the matching types, Radix and Testing Library.   |
| ESLint                                        | Check @eslint/js, typescript-eslint and both React lint plugins.                                     |
| Vite and Vitest                               | Check the React and Tailwind Vite plugins, Vitest's Vite range and jest-dom's Vitest range.          |
| @types/node                                   | Match the Node.js major in .nvmrc, package.json, Docker and CI.                                      |

Review the affected packages together, update the lockfile with npm and run
`npm ci`, `npm run check` and `npm run test:e2e`. Resolve peer dependency
conflicts before merging. Review the ignore rules after upgrading, since
they apply to future major releases as well.

## Handoff

Read [AGENTS.md](AGENTS.md) for the roadmap, the [annual summary guide](docs/annual-preparation-ui.md) for the latest reporting screens and the [performance contract](../zi-app-api/docs/performance/portfolio-performance.md) for the daily-close store and backend cash statement API.

Open `/portfolios/:id/performance` for USD cash entry, daily charts and S&P 500 comparison tables in English, Ukrainian or Russian. Prices and benchmark levels are synthetic. Without observations you will see gaps. See the [performance screen guide](docs/performance-ui.md) for the example, date controls and test instructions.
