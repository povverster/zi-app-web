# Web changes from branch to staging

**New to GitHub?** Start with the [step-by-step team guide](https://github.com/povverster/zi-app-deploy/blob/main/docs/01-team-workflow.md) for the Git commands, who reviews a change and how to find a failed check. Work in `zi-app-web` on a new branch for each change. Open a pull request (PR) into `main`. Use a separate PR for changes to another repository.

## Before requesting review

Follow the [local setup guide](../README.md#start-locally) for Node.js 26.15.0 and npm 12.2.3. Web CI reads [.nvmrc](../.nvmrc) and the [Docker build](../Dockerfile) uses the same Node.js version. The GitHub actions themselves run on Node.js 24. That version is independent of the one used to build and test the app.

In PowerShell, from this repository's root, run the commands in order. Stop and resolve the first failure. Leave ports 4173 and 5510 free.

```powershell
npm ci
npm run check
npx playwright install chromium
npm run test:e2e
$env:PLAYWRIGHT_PREVIEW = "1"
npm run test:e2e
Remove-Item Env:PLAYWRIGHT_PREVIEW
```

The first browser pass uses the development server. The second uses the built site. Both use a local imitation of the API so GitHub can test the web repo on its own. Follow the [release checklist](release-checks.md) for the additional real API and disposable database tests, especially after changing login, financial workflows or routing.

To check the image, start Docker and run the following in Bash from this repository's root. Docker, Bash and curl must be available in that terminal. The test starts the image on a temporary loopback port and removes its own test container. It retries failed requests to `/portfolios` once per second during a 15-second startup window. Each request has a three-second timeout. The first successful response must contain the expected page title, and `/assets/missing.js` must return 404.

```bash
docker build -t zi-web:check .
bash scripts/smoke-image.sh zi-web:check
```

The [Dockerfile](../Dockerfile) builds static files and serves them with Caddy as a non-root user. The check tests a direct `/portfolios` visit and a missing asset. In isolation the image listens on HTTP port 8080. On the server, nginx handles HTTPS and forwards requests to this port. The [Caddyfile](../Caddyfile) serves the web app and forwards `/api` and `/health` to the private API. `TRUSTED_PROXY` is the address nginx connects from. Caddy passes on the `X-Forwarded-Proto` header only from that address, so the API knows the browser used HTTPS. Keep browser calls on the same origin. `API_PROXY_TARGET` is for local Vite. Never add secrets to the frontend build.

To verify HTTPS, a real login, backup restore and API replacement in the packaged stack, follow the [local rehearsal](https://github.com/povverster/zi-app-deploy/blob/main/docs/03-operations.md#test-locally-without-a-server).

## Which green check means what?

1. **Pull request** — [Web CI](../.github/workflows/ci.yml) runs `check` and then `image`. Check **Files changed**, request review and wait for both. No PR job deploys anything.
2. **After merge** — CI checks the merged commit again. The `publish` job verifies the merged PR, builds and tests the release image, publishes it to `ghcr.io/povverster/zi-app-web` and saves its exact digest in `release.json`. A green build alone does not mean the site has changed.
3. **After staging is enabled** — [Request staging](../.github/workflows/request-staging.yml) asks `zi-app-deploy` to deploy and prints the exact run link for [Deploy staging](https://github.com/povverster/zi-app-deploy/actions/workflows/staging.yml) in its log. It checks that run every 10 seconds. A `404` in the log means GitHub did not show the run yet, and the job keeps trying. The deployment workflow independently checks the latest reviewed, passing builds of the API, web and deployment repositories. It can refuse the deployment if another build is unfinished. Open the newest run before retrying.
4. **Once the deployment passes** — open the staging URL and try the change with fictional data. There is no production release in this workflow.

## App version

The menu shows a version such as `1.2.3` and the day of the release. The version is the `version` field of [package.json](../package.json), and nowhere else. The day is the day of the merge in UTC.

Raise the version once for everything that is merged together, by its biggest change:

| Change                                                                 | Number     | Example         | Command                                  |
| ---------------------------------------------------------------------- | ---------- | --------------- | ---------------------------------------- |
| Very big: the app works in a new way, or people have to learn it again | The first  | `1.2.3 → 2.0.0` | `npm version major --no-git-tag-version` |
| New: a page, a feature, or a clearly better way to do something        | The second | `1.2.3 → 1.3.0` | `npm version minor --no-git-tag-version` |
| Small: a fix, a text, a style, or a change nobody sees in the app      | The third  | `1.2.3 → 1.2.4` | `npm version patch --no-git-tag-version` |

The command also updates `package-lock.json`. Before raising it, compare with `git show origin/main:package.json`: a branch that already has a higher version needs another raise only when a bigger change joins it. Changes of documents or tests alone and the PRs of Dependabot keep the version. The API has [its own version](../../zi-app-api/docs/ci-cd.md#version), so the two numbers can differ. When people notice a change that is only in the API, raise the version here too.

Administrators see both versions on the **Connection** page (`src/pages/app-versions.tsx`). After a deployment, check there that both parts arrived.

[The image build script](../scripts/build-ci-image.sh) passes the day to the build as `APP_DATE`. The smoke check stops a release that does not contain its version and day. A local build shows the version without a day.

## Verify image publication

The PR and merged builds both run [the image build script](../scripts/build-ci-image.sh). It creates a Linux amd64 archive with the runnable image and build provenance, then loads and tests it. Only the merged build uploads its tested archive. Skopeo copies every manifest, including provenance, before assigning the tag. CI reads the tag back and compares its digest with the tested archive. A mismatch stops the release.

To verify a merge, open **Actions → Web CI** for the merged commit. Check that **publish** is green and the run has a `staging-release-<attempt>` artifact. Under **Packages → zi-app-web**, look for the matching `sha-<commit>-<run>-<attempt>` tag. A successful login, uploaded layers or an untagged version alone cannot confirm publication.

If GitHub denies an upload, check **Package settings → Manage Actions access** for this repository and confirm the job shows `Packages: write`. Record the failed step and run link. Keep staging disabled until both application repositories have verified releases. No VM or personal access token is needed for this job.

## Maintainer setup

The repository variable `AUTO_STAGING_ENABLED` controls staging requests. Image publication runs independently after verified merges. Follow the [complete CI/CD setup tutorial](https://github.com/povverster/zi-app-deploy/blob/main/docs/02-ci-cd-setup-step-by-step.md). This repo needs only `DEPLOY_DISPATCH_TOKEN` in its `staging` environment for the deployment request. Keep SSH credentials in `zi-app-deploy` and database passwords on the VM. For a skipped request, expired artifact or unsuccessful deployment, see [troubleshooting](https://github.com/povverster/zi-app-deploy/blob/main/docs/03-operations.md).
