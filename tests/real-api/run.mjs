// Creates and removes only this run's labelled, disposable PostgreSQL container.
// Never reads .env, user secrets, the personal DB or personal spreadsheet files.
import { spawn, spawnSync } from 'node:child_process'
import { randomUUID, randomBytes } from 'node:crypto'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'node:net'
import { setTimeout as delay } from 'node:timers/promises'

const web = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const api = resolve(web, '../zi-app-api')
const runId = randomUUID()
const containerName = 'ziapp-auth-test-' + runId
const dbPassword = randomBytes(24).toString('hex')
const adminPassword = 'Aa!1' + randomBytes(24).toString('hex')
let containerId
let apiProcess
let browserProcess
let cleaning = false
function command(file, args, options = {}) {
  const result = spawnSync(file, args, {
    cwd: api,
    encoding: 'utf8',
    windowsHide: true,
    ...options,
  })
  if (result.error || result.status !== 0)
    throw new Error(file + ' failed: ' + (result.stderr ?? '').slice(0, 1000))
  return result.stdout?.trim() ?? ''
}
async function requireFreePort(port) {
  await new Promise((accept, reject) => {
    const server = createServer()
    server.once('error', () =>
      reject(new Error('Test port already in use: ' + port)),
    )
    server.listen(port, '127.0.0.1', () => server.close(accept))
  })
}
async function cleanup() {
  if (cleaning) return
  cleaning = true
  browserProcess?.kill()
  if (apiProcess && apiProcess.exitCode === null) {
    const stopped = new Promise((accept) => apiProcess.once('exit', accept))
    apiProcess.kill()
    await Promise.race([stopped, delay(5000)])
  }
  if (containerId) {
    const label = command('docker', [
      'inspect',
      '--format',
      '{{index .Config.Labels "ziapp.auth-test"}}',
      containerId,
    ])
    if (label !== runId || !/^[a-f0-9]{64}$/.test(containerId))
      throw new Error('Refusing cleanup: container ownership mismatch.')
    command('docker', ['rm', '--force', '--volumes', containerId])
    console.log(
      'Removed this run’s disposable test database container and its volumes.',
    )
  }
}
for (const signal of ['SIGINT', 'SIGTERM'])
  process.once(signal, () => {
    void cleanup().finally(() => process.exit(1))
  })
try {
  await requireFreePort(5511)
  await requireFreePort(4174)
  command('docker', ['info', '--format', '{{.ServerVersion}}'])
  console.log('Preparing isolated API authentication acceptance environment.')
  command('dotnet', ['tool', 'restore'], { stdio: 'inherit' })
  command('dotnet', ['restore', 'ZiApp.sln', '--locked-mode'], {
    stdio: 'inherit',
  })
  command(
    'dotnet',
    ['build', 'ZiApp.sln', '--configuration', 'Release', '--no-restore'],
    { stdio: 'inherit' },
  )
  containerId = command('docker', [
    'run',
    '--detach',
    '--name',
    containerName,
    '--label',
    'ziapp.auth-test=' + runId,
    '--publish',
    '127.0.0.1::5432',
    '--env',
    'POSTGRES_DB=ziapp_auth_tests',
    '--env',
    'POSTGRES_USER=ziapp_test',
    '--env',
    'POSTGRES_PASSWORD=' + dbPassword,
    'postgres:19.0-alpine',
  ])
  const port = command('docker', ['port', containerId, '5432/tcp'])
    .split(':')
    .at(-1)
  if (!/^\d+$/.test(port ?? ''))
    throw new Error('Invalid disposable database port.')
  let ready = false
  for (let attempt = 0; attempt < 60; attempt++) {
    const result = spawnSync(
      'docker',
      [
        'exec',
        containerId,
        'pg_isready',
        '-U',
        'ziapp_test',
        '-d',
        'ziapp_auth_tests',
      ],
      { windowsHide: true, stdio: 'ignore' },
    )
    if (result.status === 0) {
      ready = true
      break
    }
    await delay(500)
  }
  if (!ready) throw new Error('Disposable database did not become ready.')
  const env = {
    ...process.env,
    ASPNETCORE_ENVIRONMENT: 'Testing',
    DOTNET_ENVIRONMENT: 'Testing',
    ConnectionStrings__Database:
      'Host=127.0.0.1;Port=' +
      port +
      ';Database=ziapp_auth_tests;Username=ziapp_test;Password=' +
      dbPassword,
    Logging__LogLevel__Default: 'Warning',
  }
  command(
    'dotnet',
    [
      'ef',
      'database',
      'update',
      '--no-build',
      '--configuration',
      'Release',
      '--project',
      'src/ZiApp.Infrastructure',
      '--startup-project',
      'src/ZiApp.Api',
    ],
    { env, stdio: 'ignore' },
  )
  const apiAssembly = resolve(
    api,
    'src/ZiApp.Api/bin/Release/net10.0/ZiApp.Api.dll',
  )
  command(
    'dotnet',
    [
      apiAssembly,
      'create-user',
      'admin@ziapp-ui.test',
      'UI Test Administrator',
      '--admin',
    ],
    {
      cwd: resolve(api, 'src/ZiApp.Api'),
      env,
      input: adminPassword + '\n',
    },
  )
  // Synthetic cached FX for the FIFO fixture. The container was created above for this run.
  command(
    'docker',
    [
      'exec',
      '-i',
      containerId,
      'psql',
      '-X',
      '-v',
      'ON_ERROR_STOP=1',
      '-U',
      'ziapp_test',
      '-d',
      'ziapp_auth_tests',
    ],
    {
      input: `
      WITH fixture(day, rate) AS (VALUES (DATE '2025-01-01', 40), (DATE '2025-01-03', 41)),
      inputs AS (SELECT day, rate, json_build_object('fixture', 'holdings-browser', 'date', day, 'rate', rate)::text AS payload FROM fixture)
      INSERT INTO exchange_rates (id, currency_code, effective_date, rate_to_uah, source, retrieved_at_utc, calculation_date, source_url, response_sha256, raw_response_json)
      SELECT uuidv7(), 'USD', day, rate, 'NBU-ExchangeSite-v1', now(), day, 'https://bank.gov.ua/test', encode(sha256(convert_to(payload, 'UTF8')), 'hex'), payload FROM inputs;
      INSERT INTO instruments (id,symbol,exchange_code,name,type,currency_code)
      VALUES ('01900000-0000-7000-8000-000000000001','ZPERF','XNYS','Synthetic comparison','Stock','USD');
      WITH sessions(day,price,level) AS (VALUES
        ('2025-02-03'::date,100,1000),('2025-02-04',111,1050),('2025-02-05',55.50,1050),('2025-02-06',55.50,1071))
      INSERT INTO daily_closes (id,series,instrument_id,venue,currency,source,source_symbol,session_date,closed_at_utc,revision,level)
      SELECT uuidv7(),'RawSecurity','01900000-0000-7000-8000-000000000001'::uuid,'XNYS','USD','fixture','ZPERF',day,day+TIME WITH TIME ZONE '21:00:00+00',1,price FROM sessions
      UNION ALL
      SELECT uuidv7(),'Sp500GrossTotalReturn',NULL,'US','USD','fixture','INDEX',day,day+TIME WITH TIME ZONE '21:00:00+00',1,level FROM sessions;`,
    },
  )
  apiProcess = spawn(
    'dotnet',
    [apiAssembly, '--urls', 'http://127.0.0.1:5511'],
    {
      cwd: resolve(api, 'src/ZiApp.Api'),
      env,
      windowsHide: true,
      stdio: 'ignore',
    },
  )
  let apiReady = false
  for (let attempt = 0; attempt < 90; attempt++) {
    if (apiProcess.exitCode !== null)
      throw new Error('The isolated API exited before readiness.')
    try {
      const response = await fetch('http://127.0.0.1:5511/health', {
        signal: AbortSignal.timeout(1000),
      })
      if (response.ok && (await response.text()) === 'Healthy') {
        apiReady = true
        break
      }
    } catch {
      /* Wait for this owned test process only. */
    }
    await delay(500)
  }
  if (!apiReady) throw new Error('The isolated API did not become ready.')
  browserProcess = spawn(
    process.execPath,
    [
      resolve(web, 'node_modules/@playwright/test/cli.js'),
      'test',
      '--config',
      'playwright.real.config.ts',
    ],
    {
      cwd: web,
      windowsHide: true,
      stdio: 'inherit',
      env: {
        ...process.env,
        ZIAPP_DISPOSABLE_AUTH_TEST: '1',
        ZIAPP_TEST_PASSWORD: adminPassword,
        ZIAPP_TEST_CONTAINER: containerId,
      },
    },
  )
  const code = await new Promise((accept, reject) => {
    browserProcess.once('error', reject)
    browserProcess.once('exit', accept)
  })
  if (code !== 0) throw new Error('Real API browser acceptance failed.')
} finally {
  await cleanup()
}
