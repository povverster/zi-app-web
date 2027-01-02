import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { maximumUploadBytes } from '../api/asset-import'
import {
  cashImportError,
  readCashImport,
  readCashPreview,
  type CashBalance,
  type CashImportResult,
  type CashPreview,
  type ImportedMovement,
  type MovementChange,
} from '../api/cash-import'
import { isPortfolioId, readPortfolio, type Portfolio } from '../api/portfolios'
import { ApiRead } from '../components/api-read'
import { BackLink } from '../components/back-link'
import { CashMovements } from '../components/cash-movements'
import { TypedConfirmation } from '../components/typed-confirmation'
import { Button } from '../components/ui/button'
import { useCashText } from '../components/use-cash-text'
import { Field } from './trading/controls'
import { MissingRates } from './trading/missing-rates'
import { useImportPost } from './trading/use-import-post'

type Files = { cash: File; trades: File }
const form = ({ cash, trades }: Files) => {
  const body = new FormData()
  body.append('file', cash)
  body.append('trades', trades)
  return body
}

function Changes({ rows }: { rows: MovementChange[] }) {
  const { t, date, usd, kind } = useCashText()
  const fields: [string, (row: ImportedMovement) => string][] = [
    ['tr.instrument', (row) => row.symbol ?? '—'],
    ['ti.time', (row) => date(row.effectiveAtUtc, true)],
    ['perf.amount', (row) => usd(row.amountUsd)],
    ['ci.deducted', (row) => usd(row.deductedUsd)],
    [
      'ci.numbers',
      (row) => row.brokerOperationIds?.replaceAll(' ', ', ') ?? '—',
    ],
  ]
  return (
    <ul className="trade-list">
      {rows.map(({ current, file }, index) => (
        <li key={index}>
          <strong>
            {kind(file)} · {date(current.effectiveAtUtc)}
          </strong>
          {fields
            .filter(([, read]) => read(current) !== read(file))
            .map(([label, read]) => (
              <span key={label}>
                {t(label)}: {read(current)} → {read(file)}
              </span>
            ))}
        </li>
      ))}
    </ul>
  )
}
function Balance({
  title,
  balance,
  last,
}: {
  title: string
  balance: CashBalance
  last: string | null
}) {
  const { t, usd, date } = useCashText()
  return (
    <>
      <p>
        <strong>{t(title, { amount: usd(balance.cashUsd) })}</strong>
      </p>
      <p>
        {last && t('ci.compare', { date: date(last) }) + ' '}
        {t('ci.opening', {
          amount: usd(balance.openingUsd),
          date: date(balance.openingAtUtc),
        })}
      </p>
      {balance.negativeOn && (
        <p role="alert">
          {t('ci.negative', { date: date(balance.negativeOn) })}
        </p>
      )}
    </>
  )
}
function Stopped({ preview }: { preview: CashPreview }) {
  const { t } = useTranslation()
  const reasons = [
    ['ti.missing', 'symbols', preview.missingAssets],
    ['ti.unsupported', 'tickers', preview.unsupportedTickers],
    ['ci.unsupported', 'operations', preview.unsupportedOperations],
  ] as const
  return (
    <div className="portfolio-panel">
      <h2 role="status">{t('ci.stopped')}</h2>
      {reasons.map(
        ([text, name, values]) =>
          !!values.length && (
            <p key={text}>{t(text, { [name]: values.join(', ') })}</p>
          ),
      )}
    </div>
  )
}
function Results({
  portfolio,
  files,
  preview,
  onSaved,
}: {
  portfolio: Portfolio
  files: Files
  preview: CashPreview
  onSaved: (result: CashImportResult) => void
}) {
  const { t, usd, date, number } = useCashText()
  const write = useImportPost(cashImportError)
  const [replacing, setReplacing] = useState(false)
  const { added, updated, notInFile, balance, balanceAfterReplacement } =
    preview
  const last = preview.lastOperationAtUtc
  const total = added.length + updated.length
  function save(replace: boolean) {
    const body = form(files)
    body.append('version', preview.version)
    body.append('replace', String(replace))
    void write.post(
      '/api/portfolios/' + portfolio.id + '/performance/cash/import',
      body,
      readCashImport,
      onSaved,
      write.failed,
    )
  }
  if (!balance || !balanceAfterReplacement) return <Stopped preview={preview} />
  return (
    <>
      <div className="portfolio-panel">
        <h2 role="status">
          {total
            ? t('ci.found', { added: added.length, updated: updated.length })
            : t('ci.nothing')}
        </h2>
        <p>
          {t('ci.unchanged', { total: preview.unchanged })}
          {!!preview.beforeOpening &&
            ' ' + t('ci.before', { total: preview.beforeOpening })}
        </p>
        {preview.unconvertedEur !== '0' && (
          <p>
            {t('ci.unconverted', { amount: number(preview.unconvertedEur) })}
          </p>
        )}
        <h3>{t('ci.totals')}</h3>
        <dl className="trade-facts">
          {preview.totals.map(([key, value]) => (
            <div key={key}>
              <dt>{t('ci.' + key)}</dt>
              <dd>{usd(value)}</dd>
            </div>
          ))}
        </dl>
        <Balance title="ci.balance" balance={balance} last={last} />
        {!!added.length && (
          <details>
            <summary>{t('ci.added', { total: added.length })}</summary>
            <CashMovements rows={added} />
          </details>
        )}
        {!!updated.length && (
          <details open>
            <summary>{t('ci.updated', { total: updated.length })}</summary>
            <Changes rows={updated} />
          </details>
        )}
        {preview.canImport && (
          <>
            {preview.knownThroughUtc && (
              <p>
                {t('ci.confirmed', { date: date(preview.knownThroughUtc) })}
              </p>
            )}
            <div className="portfolio-actions">
              <Button
                disabled={write.busy || replacing}
                onClick={() => save(false)}
              >
                {write.busy && !replacing
                  ? t('pf.busy')
                  : total
                    ? t('ci.import', { total })
                    : t('ci.confirm')}
              </Button>
            </div>
          </>
        )}
        {!replacing && write.message}
      </div>
      <section
        className="portfolio-panel danger-zone"
        aria-labelledby="danger-title"
      >
        <h2 id="danger-title">{t('acct.danger')}</h2>
        <h3>{t('ci.replaceTitle')}</h3>
        {!preview.canReplace ? (
          <p>{t('ci.replaceNothing')}</p>
        ) : (
          <>
            <p className="danger-warning">{t('ci.replaceHelp')}</p>
            {!!notInFile.length && (
              <details open>
                <summary>
                  {t('ci.toDelete', { total: notInFile.length })}
                </summary>
                <CashMovements rows={notInFile} />
              </details>
            )}
            <Balance
              title="ci.balanceAfter"
              balance={balanceAfterReplacement}
              last={last}
            />
            {replacing ? (
              <TypedConfirmation
                action={t('ci.replace')}
                prompt={t('acct.typeName', { name: portfolio.name })}
                expected={portfolio.name}
                busy={write.busy}
                onCancel={() => {
                  write.setError('')
                  setReplacing(false)
                }}
                onConfirm={() => save(true)}
              >
                <p>{t('ci.replaceWarning', { deleted: notInFile.length })}</p>
              </TypedConfirmation>
            ) : (
              <Button
                variant="dangerOutline"
                disabled={write.busy}
                onClick={() => {
                  write.setError('')
                  setReplacing(true)
                }}
              >
                {t('ci.replace')}
              </Button>
            )}
            {replacing && write.message}
          </>
        )}
      </section>
    </>
  )
}
export function CashImport({ portfolio }: { portfolio: Portfolio }) {
  const { t, usd } = useCashText()
  const check = useImportPost(cashImportError)
  const [files, setFiles] = useState<Partial<Files>>({})
  const [preview, setPreview] = useState<CashPreview | null>(null)
  const [saved, setSaved] = useState<CashImportResult | null>(null)
  const { cash, trades } = files
  const ready = cash && trades ? { cash, trades } : null
  if (saved)
    return (
      <>
        <div className="portfolio-panel">
          <h2 role="status">{t('ti.saved', saved)}</h2>
          <p>{t('ci.balanceNow', { amount: usd(saved.cashUsd) })}</p>
          <div className="portfolio-actions">
            <Button asChild>
              <Link to={'/portfolios/' + portfolio.id}>{t('ci.done')}</Link>
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setFiles({})
                setPreview(null)
                setSaved(null)
              }}
            >
              {t('ci.again')}
            </Button>
          </div>
        </div>
        <MissingRates kind="dividends" portfolioId={portfolio.id} />
      </>
    )
  return (
    <>
      <p className="intro-copy">{t('ci.intro')}</p>
      <form
        className="portfolio-panel trade-form"
        onSubmit={(event) => {
          event.preventDefault()
          setPreview(null)
          if (!ready) return
          if (ready.cash.size + ready.trades.size > maximumUploadBytes) {
            check.setError('ai.tooLarge')
            return
          }
          void check.post(
            '/api/portfolios/' +
              portfolio.id +
              '/performance/cash/import/preview',
            form(ready),
            readCashPreview,
            setPreview,
            check.failed,
          )
        }}
      >
        <div className="form-fields">
          {(['cash', 'trades'] as const).map((name) => (
            <Field
              key={name}
              label={name === 'cash' ? 'ci.file' : 'ti.file'}
              type="file"
              accept=".xlsx"
              aria-describedby="import-file-help"
              disabled={check.busy}
              onChange={(event) => {
                const file = event.target.files?.[0]
                setFiles((current) => ({ ...current, [name]: file }))
                setPreview(null)
                check.setError('')
              }}
            />
          ))}
        </div>
        <p id="import-file-help" className="form-help">
          {t('ci.fileHelp')}
        </p>
        {check.message}
        <div className="portfolio-actions">
          <Button type="submit" disabled={check.busy || !ready}>
            {t(check.busy ? 'ai.checking' : 'ci.check')}
          </Button>
        </div>
      </form>
      {preview && ready && (
        <Results
          portfolio={portfolio}
          files={ready}
          preview={preview}
          onSaved={setSaved}
        />
      )}
    </>
  )
}
export function CashImportPage() {
  const { id = '' } = useParams()
  const { t } = useTranslation()
  return (
    <section className="page portfolio-page trade-workspace ledger-page">
      {isPortfolioId(id) ? (
        <ApiRead key={id} path={'/api/portfolios/' + id} parse={readPortfolio}>
          {(portfolio) => (
            <>
              <BackLink to={'/portfolios/' + portfolio.id}>
                {portfolio.name}
              </BackLink>
              <h1>{t('ci.title')}</h1>
              {portfolio.isArchived ? (
                <p>{t('tr.archived')}</p>
              ) : (
                <CashImport portfolio={portfolio} />
              )}
            </>
          )}
        </ApiRead>
      ) : (
        <h1>{t('pf.missing')}</h1>
      )}
    </section>
  )
}
