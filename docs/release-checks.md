# Web release checks

## Reproduce locally

Use [Node.js 26.15.0 with npm 12.2.3](../README.md#start-locally) and the committed lock file. From the web repository, start in a fresh PowerShell session with `PLAYWRIGHT_PREVIEW` unset. Stop if a command fails.

```powershell
npm ci
npx playwright install chromium
npm run check
npm run test:e2e -- --workers=4
npm run test:api:real
$env:PLAYWRIGHT_PREVIEW = '1'
npm run test:e2e -- --workers=4
npm run test:api:real
Remove-Item Env:PLAYWRIGHT_PREVIEW
```

- The stub suite uses loopback ports 4173 and 5510. It runs in web CI with both Vite development and preview. The preview uses the current `dist`, so rebuild after code changes.
- The opt-in real suite needs Docker, the sibling [API checkout](../../zi-app-api/README.md), its .NET 11 SDK and EF tool, and free ports 4174 and 5511. Each run creates a fresh PostgreSQL container on a random loopback port. The runner applies migrations, seeds synthetic reference data and generates temporary credentials. It removes its own container and volumes on exit. See [test isolation](authentication-ui.md).
- Use the runner for real checks. Keep traces and video off. Never supply personal credentials, broker records, a development database or a production URL. Preview serves built static files locally through Vite. Production image, proxy and TLS acceptance are separate.

## Account-to-report scenarios

[The browser spec](../tests/e2e/account-to-report.real.spec.ts) walks through the visible UI. An administrator creates a regular investor, signs out and signs in as that investor. The investor creates a USD portfolio, selects the synthetic ZPERF instrument, records a purchase and a sale, and imports an invented dividend. The tax report for 2025 first asks for the missing NBU rate of the sale and then for the tax rates. The test adds both, checks the report in all three languages and compares the downloaded Excel file. It then generates the first quarter, own dates and the report for all portfolios with changed tax rates.

Both examples buy three units at USD 100 with a USD 3 fee on January 1 and sell one unit with a USD 1 fee on January 3. The dividend is USD 10 before tax on July 2. The fixture rates are 40, 41 and 42 UAH per USD. The test tax rates are 18%, 5% and 9%.

| Chromium viewport  | Sale price | Net USD | Net UAH | Tax on sales UAH | Tax on dividends UAH | Total UAH |
| ------------------ | ---------: | ------: | ------: | ---------------: | -------------------: | --------: |
| Desktop 1440 × 800 |        120 |      18 |     839 |           192.97 |                58.80 |    251.77 |
| Mobile 320 × 800   |         90 |     -12 |    -391 |             0.00 |                58.80 |     58.80 |

A second test adds a profit of 2,150 UAH and a loss of 720 UAH in two portfolios. The tax on both is 328.90 UAH, also after one of them is archived. Another user and an administrator cannot read the report. These examples use synthetic data. They do not validate statutory filing rules.

## Keyboard, layout and accessibility

- [Release browser cases](../tests/e2e/release.spec.ts) check English, Ukrainian and Russian, reduced motion, long account names, menu disclosure, Escape, tab order, route focus and page overflow. Check 320, 760, 761, 980 and 1024 CSS pixels, especially the switch from **Menu** to the sidebar.
- Long amounts stay on one line. When columns overflow, the table has a named focusable region with translated instructions. Arrow keys scroll it. Tab leaves it for the next action. A wider viewport removes the extra stop.
- Related screen tests cover skip navigation, invalid fields, loading and retry, permissions, expired sessions, archive restrictions and keyboard chart selection. The menu and tax report checks include axe rules tagged WCAG 2.0 A/AA, 2.1 A/AA and 2.2 AA. The real journey uses English controls and switches the tax report to Ukrainian and Russian before restoring English.

Before publishing, repeat keyboard-only use with a screen reader, at browser zoom and on actual touch devices. Check that validation descriptions, selected portfolio, table headers, signs, decimals and save confirmations are announced in context. Test other supported browser engines and the packaged app through the same-origin proxy. Automated Chromium checks alone cannot establish accessibility conformance.

The [web image and staging guide](ci-cd.md) covers isolated image checks and the packaged HTTPS rehearsal. On the first Ubuntu deployment, repeat the manual scenario through the staging URL using only fictional data. Keep the automated real browser suite isolated from all deployed databases.
