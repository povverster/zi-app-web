# Authentication UI and continuation

Implemented 2026-10-16. This stage adds account access, not financial screens.
All three working trees were clean before this work. No new dependencies, backend
runtime changes or schema migrations were needed. Personal databases and private
workbooks were not accessed or changed.

## Behavior and boundaries

- `/login` is public; `/` restores a session before showing overview.
- Before sign-in there is no menu. The logo and the language are at the top, with a link to sign in on pages other than `/login`.
  `/account` is for both roles. `/admin/accounts`, `/admin/accounts/new`,
  `/admin/accounts/:id` and `/admin/prices` additionally require `SuperAdmin`. Portfolio, tax settings and
  tax report routes require `User`. `/instruments` is open to both roles, and
  administrators get their own overview. `/connection` and
  unknown-route screens remain public. Only administrators see **Connection** in the menu. Its address
  works without signing in, because nobody can sign in while the API is down. The backend remains the authority:
  hiding links or redirecting is not authorization.
- `AuthProvider` starts the external session store in `src/auth/store.ts`.
  GET `/api/auth/me` distinguishes anonymous 401 from unavailable/invalid data.
  Route guards show initial loading and safe retry states without private content.
  Response validation rejects inactive accounts and unknown role/language values.
- Login calls GET `/api/auth/csrf`, POST `/api/auth/login` with `X-CSRF-TOKEN`,
  then refreshes CSRF for the new identity. The browser holds the HTTP-only cookie;
  no password, account object, session token or CSRF token is persisted in storage.
  If post-login token refresh fails, the issued session remains valid; every later
  mutation must fetch its own token successfully before being sent.
- `postApiJson` fetches a fresh token for every write. Requests are same-origin,
  no-store, redirect-rejecting and cancellable with bounded timeouts. No automatic
  retry of a POST: a lost response does not prove the write failed.
- HTTP 401 on protected requests clears session/private form state. 403 is a
  permission error, not a successful logout. Logout confirms the server response
  (or an already-unauthenticated 401); other failures retain the visible account
  and offer retry. Successful logout clears return navigation to the prior user's
  admin route. Return destinations are a role-aware internal route allowlist.
- Window focus rechecks the session. A BroadcastChannel carries only an invalidation
  hint; receiving tabs re-read the server, never trust identity data in a message.
  Protected outlets remount when account ID or role changes. Aborted/stale session
  responses cannot revive an older identity. There is no continuous expiry timer.
- Login failure uses one localized generic message for incorrect credentials,
  inactive accounts and lockouts. Account creation's server validation uses a
  generic localized rejection rather than exposing database/Identity diagnostics.
  The current CSRF ProblemDetails title is mapped to a local error key; if the API
  adds a stable machine code, update the helper and regression test together.
- Only administrators provision `User` or `SuperAdmin` accounts. The latter requires
  explicit privilege confirmation. Names/emails are trimmed; passwords are not.
  Native field validation and password guidance match current bounds/policy.
  Creating an account and resetting a password ask for the password twice. Only the
  browser compares them, so the API still receives one value.
  Submission is single-flight and canceled on unmount. Password fields clear after
  server attempts; a success shows the created name/email without the password,
  and does not replace the administrator's session.
- **My account** opens from the signed-in name or the menu. The current password is
  asked only when the email changes, and always for a new password. A wrong one is an
  error in the form and does not end the session. This browser stays signed in; other
  sessions end. The same page has the preferred language and the [light, dark and color themes](themes-ui.md).
- **Accounts** lists everyone except the signed-in administrator. A person's page changes
  the name, email, role and language, resets the password, and disables, enables or deletes the account.
  Making someone an administrator needs a confirmation. Disabling and deleting need the
  person's name typed by hand: the red button stays off until it matches, and pasting or
  dropping text is blocked. The API checks the name again before deleting. Deleting also
  removes the person's portfolios and records and cannot be undone.
  Portfolio data is not shown.
- There is no public signup, invitation delivery or password recovery by email. On an
  ambiguous create response, verify through authorized administration before
  retrying; the UI does not invent a success or an account lookup endpoint.

## Language policy

All screens/errors are available in English, Ukrainian and Russian. Creation maps
`en/uk/ru` to `English/Ukrainian/Russian` explicitly. A successful explicit login
applies the account's preferred language. Subsequent selector changes are local
and persist across reloads; session restoration does not override that choice.

The preferred language is saved with the account. Everyone changes their own in **My account**, which also
shows the page in it at once. Administrators change it for other people on the person's page, and the person sees it
after the next sign-in. The selector at the top never changes it.

## Verification and isolated test environment

Run the [README commands](../README.md). Results on 2026-10-16:

- `npm run check`: strict types, lint, formatting, **66 unit/component tests** and
  production build passed. No pinned dependencies were upgraded.
- **20 desktop/mobile Chromium cases** passed against dev and built preview.
  en/uk/ru login and provisioning passed automated WCAG A/AA checks. 320px overflow,
  failed logout, forbidden access and expired-write form clearing are covered.
  Desktop/mobile screenshots were inspected. Automated checks are not accessibility
  certification; Firefox/WebKit and real mobile devices were not tested.
- `npm run test:auth:real`: **5 actual-API Chromium cases** passed. Covered cookie
  HttpOnly/SameSite flags, correct/wrong login, reload, logout, missing/invalid
  CSRF, admin and regular-user permissions, creation of both roles, duplicate email,
  preferred languages, inactive/locked users, cookie removal simulating expiry,
  and cross-tab logout. Eight-hour server-clock expiration was not simulated.
- The runner performed a locked API restore and Release build with zero warnings
  or errors, and applied existing migrations only in its new test database.
  The full backend 348-test suite was not rerun; that historical result remains
  recorded in the API guide. No remote CI run or production TLS acceptance is claimed.
- Changed-file LF, local Markdown targets and all three repository diff checks passed.

`tests/real-api/run.mjs` requires the sibling API checkout, its selected .NET SDK,
Docker and the installed Playwright Chromium browser. It reserves loopback ports
5511 (temporary API) and 4174 (Vite), refusing to reuse existing servers. It creates
a `postgres:19.0-alpine` container with a random host port, unique
`ziapp.auth-test` label and generated test credentials. The explicit database
connection and `Testing` environment avoid the user's DB and development secrets.
Only this disposable DB receives migrations, the test administrator and inactive/lockout fixtures.

Normal completion/failure stops owned processes and removes the container and its
anonymous volumes only after matching the exact ID/label. Personal Compose volumes,
API port 5050 and PostgreSQL port 5432 are never targets. A forced host/process kill
can prevent cleanup: inspect containers with `docker ps -a --filter label=ziapp.auth-test`,
verify the ID/label belong to the interrupted run, and remove only that fixture.
Never use a blanket prune/reset or delete the personal database volume.

Stub outputs are in ignored `test-results/e2e`; real results are in
`test-results/real-api`. Real-auth traces/videos and saved authentication state are
disabled. Treat local test artifacts as private; do not commit credentials or
capture network traces when testing real accounts. Existing CI runs the isolated
stub browser suite; the actual-API suite is opt-in, not claimed as remotely run.

Primary references used when implementing:
[ASP.NET antiforgery](https://learn.microsoft.com/en-us/aspnet/core/security/anti-request-forgery?view=aspnetcore-10.0),
[React external stores](https://react.dev/reference/react/useSyncExternalStore) and
[Playwright authentication isolation](https://playwright.dev/docs/auth).
The repository's [API authentication contract](../../zi-app-api/docs/security/authentication.md)
and actual controllers remain authoritative for this application.

## Portfolio UI brief at authentication handoff

Completed 2026-11-29. Read the [portfolio UI handoff](portfolio-ui.md) for
implementation. The [tax report guide](tax-report-ui.md) covers the reporting pages.

1. Read all three AGENTS files and inspect Git status; preserve uncommitted work.
   Read the full [portfolio API contract](../../zi-app-api/docs/portfolios/portfolio-management.md)
   and current DTO/controllers before implementing. Do not restart scaffolding/auth.
2. Add localized protected list/detail/create/rename screens, pagination and an
   include-archived filter. API pagination is 20 by default, max 100; archived are
   omitted by default. New portfolios are USD; never send an owner or invent balances.
3. Add reversible archive/restore with explicit explanatory confirmation.
   Archived portfolios keep data and reserve their names; archived rename is allowed.
   Names trim surrounding whitespace, are case-sensitive and at most 200 submitted
   characters. Surface 409 conflicts and 404 ownership/missing results safely.
   No hard delete, bulk operations or trade/report screens in this bounded stage.
4. Extend the shared request helper for CSRF-protected PUT rename, with the same
   timeout/cancellation/no-auto-replay behavior. Clear/cancel private list/detail
   data on session/identity changes; never reuse another account's cached records.
5. Cover loading, empty, retry, validation, conflict, 401/403/404 and busy states
   in all three locales. Verify create/rename/archive/restore persistence after
   reload with the actual API and isolated DB. Use two accounts to prove isolation,
   including an administrator, who cannot open portfolios at all.
6. Extend/reuse the disposable harness, not personal fixtures. Preserve default
   ports 5050/5051 and existing migrations. Run check/dev/preview browser suites
   and real acceptance; update all affected docs/changelogs with actual results.
   Commit/push only when asked.

Trade entry, NBU resolution, holdings, report/settings screens and statistics follow
later in AGENTS order. Backend calculations remain authoritative: original broker
dates, mandatory FIFO, exact decimal strings, immutable report/settings snapshots,
one-portfolio/year reporting, deferred dividends and negative losses with zero tax
must stay intact. The superseded specialist-review request is not a blocker.
