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
- The opt-in real suite needs Docker, the sibling [API checkout](../../zi-app-api/README.md), its .NET 11 SDK, ASP.NET Core 10 runtime and EF tool, and free ports 4174 and 5511. Each run creates a fresh PostgreSQL container on a random loopback port. The runner applies migrations, seeds synthetic reference data and generates temporary credentials. It removes its own container and volumes on exit. See [test isolation](authentication-ui.md).
- Use the runner for real checks. Keep traces and video off. Never supply personal credentials, broker records, a development database or a production URL. Preview serves built static files locally through Vite. Production image, proxy and TLS acceptance are separate.

## Account-to-report scenarios

[The browser spec](../tests/e2e/account-to-report.real.spec.ts) walks through the visible UI. A super admin creates a regular investor, signs out and signs in as that investor. The investor creates a USD portfolio, selects the synthetic ZPERF instrument, records a purchase and sale, and resolves both rates from the seeded cache. The test saves a 2025 FIFO draft, follows its link to year settings, saves a rate revision, returns to the draft and creates a configured report. It checks the reloaded report in all three languages, CSV and JSON amounts, and the annual summary JSON reference to the original FIFO draft.

Both examples buy three units at USD 100 with a USD 3 fee on January 1 and sell one unit with a USD 1 fee on January 3. The fixture rates are 40 and 41 UAH per USD. The configured test rates are 18%, 5% and 9%. Only the first two enter the sales calculation.

| Chromium viewport  | Sale price | Net USD | Net UAH | Income tax UAH | Levy UAH | Payable UAH |
| ------------------ | ---------: | ------: | ------: | -------------: | -------: | ----------: |
| Desktop 1440 × 800 |        120 |      18 |     839 |         151.02 |    41.95 |      192.97 |
| Mobile 320 × 800   |         90 |     -12 |    -391 |           0.00 |     0.00 |        0.00 |

The loss stays signed. The annual preparation subtotal comes from the selected FIFO draft. These examples use synthetic data and user-configurable rates. They do not validate statutory filing rules.

## Keyboard, layout and accessibility

- [Release browser cases](../tests/e2e/release.spec.ts) check English, Ukrainian and Russian, reduced motion, long account names, menu disclosure, Escape, tab order, route focus and page overflow. Check 320, 760, 761, 980 and 1024 CSS pixels, especially the switch from **Menu** to the sidebar.
- Long amounts stay on one line. When columns overflow, the table has a named focusable region with translated instructions. Arrow keys scroll it. Tab leaves it for the next action. A wider viewport removes the extra stop.
- Related screen tests cover skip navigation, invalid fields, loading and retry, permissions, expired sessions, archive restrictions and keyboard chart selection. The menu and populated configured report and annual summary checks include axe rules tagged WCAG 2.0 A/AA, 2.1 A/AA and 2.2 AA. The real journey uses English controls and switches the saved tax report to Ukrainian and Russian before restoring English.

Before publishing, repeat keyboard-only use with a screen reader, at browser zoom and on actual touch devices. Check that validation descriptions, selected portfolio, table headers, signs, decimals and save confirmations are announced in context. Test other supported browser engines and the packaged app through the same-origin proxy. Automated Chromium checks alone cannot establish accessibility conformance.

The [web image and staging guide](ci-cd.md) covers isolated image checks and the packaged HTTPS rehearsal. On the first Ubuntu deployment, repeat the manual scenario through the staging URL using only fictional data. Keep the automated real browser suite isolated from all deployed databases.
