import { useState } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { maximumUploadBytes } from '../../api/asset-import'
import type { Portfolio } from '../../api/portfolios'
import {
  readTradeImport,
  readTradePreview,
  tradeImportError,
  type ImportedTrade,
  type TradeChange,
  type TradeImportResult,
  type TradePreview,
} from '../../api/trade-import'
import { displayDecimal } from '../../api/trading'
import { TypedConfirmation } from '../../components/typed-confirmation'
import { Button } from '../../components/ui/button'
import { Field } from './controls'
import { MissingRates } from './missing-rates'
import { useImportPost } from './use-import-post'

function useTradeText() {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage
  // Broker times are UTC and US trading hours never cross midnight there.
  const date = (value: string, time = false) =>
    new Intl.DateTimeFormat(language, {
      dateStyle: 'medium',
      timeStyle: time ? 'medium' : undefined,
      timeZone: 'UTC',
    }).format(new Date(value))
  const number = (row: ImportedTrade) =>
    row.brokerTransactionId
      ? ' · ' + t('ti.number', { number: row.brokerTransactionId })
      : ''
  return {
    t,
    date,
    number,
    amount: (value: string) => displayDecimal(value, language),
  }
}
function Trades({ rows }: { rows: ImportedTrade[] }) {
  const { t, date, number, amount } = useTradeText()
  return (
    <ul className="trade-list">
      {rows.map((row, index) => (
        <li key={row.id ?? index}>
          <strong>
            {row.symbol} · {t('tr.' + row.side)} · {amount(row.quantity)} ×{' '}
            {amount(row.unitPriceUsd)} USD
          </strong>
          <span>
            {date(row.executedAtUtc)}
            {number(row)}
          </span>
        </li>
      ))}
    </ul>
  )
}
function Changes({ rows }: { rows: TradeChange[] }) {
  const { t, date, number, amount } = useTradeText()
  const fields: [string, (row: ImportedTrade) => string][] = [
    ['tr.instrument', (row) => row.symbol],
    ['tr.side', (row) => t('tr.' + row.side)],
    ['ti.time', (row) => date(row.executedAtUtc, true)],
    ['tr.quantity', (row) => amount(row.quantity)],
    ['tr.price', (row) => amount(row.unitPriceUsd)],
    ['tr.fee', (row) => amount(row.feeUsd)],
    ['tr.brokerId', (row) => row.brokerTransactionId ?? '—'],
  ]
  return (
    <ul className="trade-list">
      {rows.map(({ current, file }) => (
        <li key={current.id}>
          <strong>
            {current.symbol} · {date(current.executedAtUtc)}
            {number(current)}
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
function Results({
  base,
  portfolio,
  file,
  preview,
  onSaved,
}: {
  base: string
  portfolio: Portfolio
  file: File
  preview: TradePreview
  onSaved: (result: TradeImportResult) => void
}) {
  const { t, date } = useTradeText()
  const write = useImportPost(tradeImportError)
  const [replacing, setReplacing] = useState(false)
  const { added, updated, keptCorrections, notInFile } = preview
  const first = preview.firstTradeAtUtc ?? ''
  const last = preview.lastTradeAtUtc ?? ''
  const outside = notInFile.filter(
    (row) =>
      Date.parse(row.executedAtUtc) < Date.parse(first) ||
      Date.parse(row.executedAtUtc) > Date.parse(last),
  )
  function save(replace: boolean) {
    const body = new FormData()
    body.append('file', file)
    body.append('version', preview.version)
    body.append('replace', String(replace))
    void write.post(
      '/api' + base + '/import',
      body,
      readTradeImport,
      onSaved,
      write.failed,
    )
  }
  if (preview.missingAssets.length || preview.unsupportedTickers.length)
    return (
      <div className="portfolio-panel">
        <h2 role="status">{t('ti.stopped')}</h2>
        {!!preview.missingAssets.length && (
          <p>
            {t('ti.missing', { symbols: preview.missingAssets.join(', ') })}
          </p>
        )}
        {!!preview.unsupportedTickers.length && (
          <p>
            {t('ti.unsupported', {
              tickers: preview.unsupportedTickers.join(', '),
            })}
          </p>
        )}
      </div>
    )
  const total = added.length + updated.length
  return (
    <>
      <div className="portfolio-panel">
        <h2 role="status">
          {total
            ? t('ti.found', { added: added.length, updated: updated.length })
            : t('ti.nothing')}
        </h2>
        <p>
          {t('ti.unchanged', { total: preview.unchanged })}
          {!!preview.currencyExchanges &&
            ' ' + t('ti.exchanges', { total: preview.currencyExchanges })}
        </p>
        {!!added.length && (
          <details>
            <summary>{t('ti.added', { total: added.length })}</summary>
            <Trades rows={added} />
          </details>
        )}
        {!!updated.length && (
          <details open>
            <summary>{t('ti.updated', { total: updated.length })}</summary>
            <p>{t('ti.updatedHelp')}</p>
            <Changes rows={updated} />
          </details>
        )}
        {!!keptCorrections.length && (
          <details>
            <summary>{t('ti.kept', { total: keptCorrections.length })}</summary>
            <p>{t('ti.keptHelp')}</p>
            <Changes rows={keptCorrections} />
          </details>
        )}
        {preview.oversold.length ? (
          <p role="alert">
            {t('ti.oversold', { symbols: preview.oversold.join(', ') })}
          </p>
        ) : (
          !!total && (
            <div className="portfolio-actions">
              <Button
                disabled={write.busy || replacing}
                onClick={() => save(false)}
              >
                {write.busy && !replacing
                  ? t('pf.busy')
                  : t('ti.import', { total })}
              </Button>
            </div>
          )
        )}
        {!replacing && write.message}
      </div>
      <section
        className="portfolio-panel danger-zone"
        aria-labelledby="danger-title"
      >
        <h2 id="danger-title">{t('acct.danger')}</h2>
        <h3>{t('ti.replaceTitle')}</h3>
        {!notInFile.length && !keptCorrections.length ? (
          <p>{t('ti.replaceNothing')}</p>
        ) : (
          <>
            <p className="danger-warning">{t('ti.replaceHelp')}</p>
            {!!outside.length && (
              <p>
                <strong>
                  {t('ti.outside', {
                    total: outside.length,
                    first: date(first),
                    last: date(last),
                  })}
                </strong>
              </p>
            )}
            {!!notInFile.length && (
              <details open>
                <summary>
                  {t('ti.toDelete', { total: notInFile.length })}
                </summary>
                <Trades rows={notInFile} />
              </details>
            )}
            {preview.oversoldAfterReplacement.length ? (
              <p role="alert">
                {t('ti.oversold', {
                  symbols: preview.oversoldAfterReplacement.join(', '),
                })}
              </p>
            ) : replacing ? (
              <TypedConfirmation
                action={t('ti.replace')}
                prompt={t('acct.typeName', { name: portfolio.name })}
                expected={portfolio.name}
                busy={write.busy}
                onCancel={() => {
                  write.setError('')
                  setReplacing(false)
                }}
                onConfirm={() => save(true)}
              >
                <p>
                  {t('ti.replaceWarning', {
                    deleted: notInFile.length,
                    overwritten: keptCorrections.length,
                  })}
                </p>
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
                {t('ti.replace')}
              </Button>
            )}
            {replacing && write.message}
          </>
        )}
      </section>
    </>
  )
}
export function TradeImport({
  base,
  portfolio,
}: {
  base: string
  portfolio: Portfolio
}) {
  const { t } = useTranslation()
  const check = useImportPost(tradeImportError)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<TradePreview | null>(null)
  const [saved, setSaved] = useState<TradeImportResult | null>(null)
  if (saved)
    return (
      <>
        <div className="portfolio-panel">
          <h2 role="status">{t('ti.saved', saved)}</h2>
          <div className="portfolio-actions">
            <Button asChild variant="secondary">
              <Link to={base}>{t('tr.back')}</Link>
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setFile(null)
                setPreview(null)
                setSaved(null)
              }}
            >
              {t('ti.again')}
            </Button>
          </div>
        </div>
        <MissingRates portfolioId={portfolio.id} primary />
      </>
    )
  return (
    <>
      <p className="intro-copy">{t('ti.intro')}</p>
      <form
        className="portfolio-panel trade-form"
        onSubmit={(event) => {
          event.preventDefault()
          setPreview(null)
          if (!file) return
          if (file.size > maximumUploadBytes) {
            check.setError('ai.tooLarge')
            return
          }
          const body = new FormData()
          body.append('file', file)
          void check.post(
            '/api' + base + '/import/preview',
            body,
            readTradePreview,
            setPreview,
            check.failed,
          )
        }}
      >
        <div className="form-fields">
          <Field
            label="ti.file"
            type="file"
            accept=".xlsx"
            aria-describedby="import-file-help"
            disabled={check.busy}
            onChange={(event) => {
              setFile(event.target.files?.[0] ?? null)
              setPreview(null)
              check.setError('')
            }}
          />
        </div>
        <p id="import-file-help" className="form-help">
          {t('ti.fileHelp')}
        </p>
        {check.message}
        <div className="portfolio-actions">
          <Button type="submit" disabled={check.busy || !file}>
            {t(check.busy ? 'ai.checking' : 'ti.check')}
          </Button>
        </div>
      </form>
      {preview && file && (
        <Results
          base={base}
          portfolio={portfolio}
          file={file}
          preview={preview}
          onSaved={setSaved}
        />
      )}
    </>
  )
}
