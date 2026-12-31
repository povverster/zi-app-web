import { useState } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ApiError } from '../api/client'
import {
  assetImportError,
  maximumUploadBytes,
  readAddedAssets,
  readAssetPreview,
  type AssetPreview,
} from '../api/asset-import'
import type { Instrument } from '../api/trading'
import { Button } from '../components/ui/button'
import { Field } from './trading/controls'
import { useTradePost } from './trading/use-trade-post'

function useImportPost() {
  const { t } = useTranslation()
  const write = useTradePost(assetImportError)
  const [subject, setSubject] = useState('')
  return {
    ...write,
    failed: (error: unknown) =>
      setSubject((error instanceof ApiError && error.subject) || ''),
    message: write.error && <p role="alert">{t(write.error, { subject })}</p>,
  }
}
function MissingAssets({
  assets,
  onAdded,
}: {
  assets: AssetPreview['missing']
  onAdded: (rows: Instrument[]) => void
}) {
  const { t } = useTranslation()
  const write = useImportPost()
  const [skipped, setSkipped] = useState<string[]>([])
  const selected = assets.filter((row) => !skipped.includes(row.symbol))
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        const value = (key: string, symbol: string) =>
          String(data.get(key + ':' + symbol) ?? '').trim()
        void write.post(
          '/api/instruments/import',
          {
            instruments: selected.map(({ symbol }) => ({
              symbol,
              exchangeCode: value('exchange', symbol),
              name: value('name', symbol),
              type: value('type', symbol),
              isin: value('isin', symbol) || null,
            })),
          },
          readAddedAssets,
          onAdded,
          write.failed,
        )
      }}
    >
      <p>{t('ai.fillIn')}</p>
      <datalist id="exchange-codes">
        {['NASDAQ', 'NYSE', 'ARCA', 'BATS'].map((code) => (
          <option key={code} value={code} />
        ))}
      </datalist>
      {assets.map(({ symbol, name }) => {
        const included = !skipped.includes(symbol)
        return (
          <div
            className="import-asset"
            key={symbol}
            role="group"
            aria-label={symbol}
          >
            <label className="portfolio-filter">
              <input
                type="checkbox"
                checked={included}
                disabled={write.busy}
                onChange={() =>
                  setSkipped(
                    included
                      ? [...skipped, symbol]
                      : skipped.filter((item) => item !== symbol),
                  )
                }
              />
              <strong>{t('ai.include', { symbol })}</strong>
            </label>
            {/* Hidden, not removed: an accidental click must not lose typed details. */}
            <fieldset hidden={!included} disabled={!included || write.busy}>
              <Field
                label="tr.instrumentName"
                name={'name:' + symbol}
                defaultValue={name ?? ''}
                maxLength={300}
                required
              />
              <Field
                label="tr.exchange"
                name={'exchange:' + symbol}
                list="exchange-codes"
                maxLength={32}
                autoComplete="off"
                required
              />
              <label className="field">
                <span>{t('tr.type')}</span>
                <select name={'type:' + symbol} defaultValue="" required>
                  <option value="" disabled>
                    {t('ai.chooseType')}
                  </option>
                  <option value="Stock">{t('tr.Stock')}</option>
                  <option value="Etf">ETF</option>
                </select>
              </label>
              <Field
                label="tr.isin"
                name={'isin:' + symbol}
                pattern="[a-zA-Z0-9]{12}"
                maxLength={12}
                autoComplete="off"
              />
            </fieldset>
          </div>
        )
      })}
      {write.message}
      <div className="portfolio-actions">
        <Button type="submit" disabled={write.busy || !selected.length}>
          {write.busy ? t('pf.busy') : t('ai.save', { total: selected.length })}
        </Button>
      </div>
    </form>
  )
}
function Results({
  preview,
  onAdded,
}: {
  preview: AssetPreview
  onAdded: (rows: Instrument[]) => void
}) {
  const { t } = useTranslation()
  const { missing, existing, unsupportedTickers } = preview
  const summary = missing.length
    ? t('ai.missing', { total: missing.length })
    : t(existing.length ? 'ai.complete' : 'ai.empty')
  return (
    <div className="portfolio-panel">
      <h2 role="status">{summary}</h2>
      {!!unsupportedTickers.length && (
        <p>{t('ai.unsupported', { tickers: unsupportedTickers.join(', ') })}</p>
      )}
      {!!existing.length && (
        <details>
          <summary>{t('ai.existing', { total: existing.length })}</summary>
          <ul className="trade-list">
            {existing.map((row) => (
              <li key={row.id}>
                {row.symbol} · {row.exchangeCode} · {row.name}
              </li>
            ))}
          </ul>
        </details>
      )}
      {!!missing.length && <MissingAssets assets={missing} onAdded={onAdded} />}
    </div>
  )
}
export function AssetImportPage() {
  const { t } = useTranslation()
  const check = useImportPost()
  const [files, setFiles] = useState<File[]>([])
  const [preview, setPreview] = useState<AssetPreview | null>(null)
  const [added, setAdded] = useState<Instrument[] | null>(null)
  return (
    <section className="page portfolio-page trade-workspace ledger-page">
      <Link className="portfolio-back" to="/instruments">
        {t('hs.catalog')}
      </Link>
      <h1>{t('ai.title')}</h1>
      {added ? (
        <div className="portfolio-panel">
          <h2 role="status">{t('ai.saved', { total: added.length })}</h2>
          <p>{t('ai.splitHelp')}</p>
          <ul className="trade-list">
            {added.map((row) => (
              <li key={row.id}>
                <Link to={'/instruments/' + row.id + '/splits'}>
                  {row.symbol} · {row.exchangeCode} · {row.name}
                </Link>
              </li>
            ))}
          </ul>
          <Button
            variant="secondary"
            onClick={() => {
              setFiles([])
              setPreview(null)
              setAdded(null)
            }}
          >
            {t('ai.again')}
          </Button>
        </div>
      ) : (
        <>
          <p className="intro-copy">{t('ai.intro')}</p>
          <form
            className="portfolio-panel trade-form"
            onSubmit={(event) => {
              event.preventDefault()
              setPreview(null)
              if (
                files.reduce((sum, file) => sum + file.size, 0) >
                maximumUploadBytes
              ) {
                check.setError('ai.tooLarge')
                return
              }
              const body = new FormData()
              files.forEach((file) => body.append('files', file))
              void check.post(
                '/api/instruments/import/preview',
                body,
                readAssetPreview,
                setPreview,
                check.failed,
              )
            }}
          >
            <Field
              label="ai.files"
              type="file"
              accept=".xlsx"
              aria-describedby="import-files-help"
              multiple
              disabled={check.busy}
              onChange={(event) => {
                setFiles([...(event.target.files ?? [])])
                setPreview(null)
                check.setError('')
              }}
            />
            <p id="import-files-help" className="form-help">
              {t('ai.filesHelp')}
            </p>
            {check.message}
            <div className="portfolio-actions">
              <Button type="submit" disabled={check.busy || !files.length}>
                {t(check.busy ? 'ai.checking' : 'ai.check')}
              </Button>
            </div>
          </form>
          {preview && <Results preview={preview} onAdded={setAdded} />}
        </>
      )}
    </section>
  )
}
