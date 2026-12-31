import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import {
  assetImportError,
  maximumUploadBytes,
  readAssetImport,
  readAssetPreview,
  type AssetImportResult,
  type AssetPreview,
} from '../api/asset-import'
import { readAssetForm } from '../api/assets'
import { TypedConfirmation } from '../components/typed-confirmation'
import { Button } from '../components/ui/button'
import { AssetFields } from './trading/asset-fields'
import { Field } from './trading/controls'
import { useImportPost } from './trading/use-import-post'

function Results({
  preview,
  onSaved,
}: {
  preview: AssetPreview
  onSaved: (result: AssetImportResult) => void
}) {
  const { t } = useTranslation()
  const write = useImportPost(assetImportError)
  const form = useRef<HTMLFormElement>(null)
  const [skipped, setSkipped] = useState<string[]>([])
  const [replacing, setReplacing] = useState(false)
  const { missing, existing, unsupportedTickers, notInFiles } = preview
  const added = missing.filter((row) => !skipped.includes(row.symbol))
  const renamed = preview.renamed.filter((row) => !skipped.includes(row.symbol))
  const total = added.length + renamed.length
  const used = notInFiles.filter((row) => row.isUsed)
  function save(replace: boolean) {
    if (!form.current?.reportValidity()) return
    const data = new FormData(form.current)
    void write.post(
      '/api/instruments/import',
      {
        instruments: added.map(({ symbol }) => ({
          ...readAssetForm(data, ':' + symbol),
          symbol,
        })),
        names: renamed.map((row) => ({ id: row.id, name: row.fileName })),
        delete: replace ? notInFiles.map((row) => row.id) : [],
      },
      readAssetImport,
      onSaved,
      write.failed,
    )
  }
  const include = (symbol: string, label: string) => (
    <label className="portfolio-filter">
      <input
        type="checkbox"
        checked={!skipped.includes(symbol)}
        disabled={write.busy}
        onChange={() =>
          setSkipped(
            skipped.includes(symbol)
              ? skipped.filter((item) => item !== symbol)
              : [...skipped, symbol],
          )
        }
      />
      <strong>{label}</strong>
    </label>
  )
  const summary = missing.length
    ? t('ai.missing', { total: missing.length })
    : t(existing.length ? 'ai.complete' : 'ai.empty')
  return (
    <>
      <div className="portfolio-panel">
        <h2 role="status">{summary}</h2>
        {!!unsupportedTickers.length && (
          <p>
            {t('ai.unsupported', { tickers: unsupportedTickers.join(', ') })}
          </p>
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
        <form
          ref={form}
          onSubmit={(event) => {
            event.preventDefault()
            save(false)
          }}
        >
          {!!missing.length && <p>{t('ai.fillIn')}</p>}
          {missing.map(({ symbol, name }) => {
            const included = !skipped.includes(symbol)
            return (
              <div
                className="import-asset"
                key={symbol}
                role="group"
                aria-label={symbol}
              >
                {include(symbol, t('ai.include', { symbol }))}
                {/* Hidden, not removed: an accidental click must not lose typed details. */}
                <fieldset hidden={!included} disabled={!included || write.busy}>
                  <AssetFields
                    asset={{ name: name ?? '' }}
                    suffix={':' + symbol}
                    fixedSymbol
                  />
                </fieldset>
              </div>
            )
          })}
          {!!preview.renamed.length && (
            <>
              <h3>{t('ai.renamed', { total: preview.renamed.length })}</h3>
              <p>{t('ai.renamedHelp')}</p>
              {preview.renamed.map((row) => (
                <div className="import-asset" key={row.id}>
                  {include(row.symbol, t('ai.rename', { symbol: row.symbol }))}
                  <p>
                    {row.name} → {row.fileName}
                  </p>
                </div>
              ))}
            </>
          )}
          {!replacing && write.message}
          {!!(missing.length + preview.renamed.length) && (
            <div className="portfolio-actions">
              <Button
                type="submit"
                disabled={write.busy || replacing || !total}
              >
                {write.busy && !replacing
                  ? t('pf.busy')
                  : t('ai.save', { total })}
              </Button>
            </div>
          )}
        </form>
      </div>
      {/* Files without a single asset would delete the whole catalog. */}
      {!!(missing.length + existing.length) && (
        <section
          className="portfolio-panel danger-zone"
          aria-labelledby="danger-title"
        >
          <h2 id="danger-title">{t('acct.danger')}</h2>
          <h3>{t('ai.replaceTitle')}</h3>
          <p className={notInFiles.length ? 'danger-warning' : undefined}>
            {t(notInFiles.length ? 'ai.replaceHelp' : 'ai.replaceNothing')}
          </p>
          {used.length ? (
            <p role="alert">
              {t('ai.used', {
                symbols: used.map((row) => row.symbol).join(', '),
              })}
            </p>
          ) : (
            !!notInFiles.length && (
              <>
                <details open>
                  <summary>
                    {t('ai.toDelete', { total: notInFiles.length })}
                  </summary>
                  <ul className="trade-list">
                    {notInFiles.map((row) => (
                      <li key={row.id}>
                        <strong>
                          {row.symbol} · {row.name}
                        </strong>
                        {!!row.splits && (
                          <span>{t('ai.splits', { total: row.splits })}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </details>
                {replacing ? (
                  <TypedConfirmation
                    action={t('ai.replace')}
                    prompt={t('acct.typeName', { name: t('ai.replacePhrase') })}
                    expected={t('ai.replacePhrase')}
                    busy={write.busy}
                    onCancel={() => {
                      write.setError('')
                      setReplacing(false)
                    }}
                    onConfirm={() => save(true)}
                  >
                    <p>
                      {t('ai.replaceWarning', { total: notInFiles.length })}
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
                    {t('ai.replace')}
                  </Button>
                )}
                {replacing && write.message}
              </>
            )
          )}
        </section>
      )}
    </>
  )
}
export function AssetImportPage() {
  const { t } = useTranslation()
  const check = useImportPost(assetImportError)
  const [files, setFiles] = useState<File[]>([])
  const [preview, setPreview] = useState<AssetPreview | null>(null)
  const [saved, setSaved] = useState<AssetImportResult | null>(null)
  return (
    <section className="page portfolio-page trade-workspace ledger-page">
      <Link className="portfolio-back" to="/instruments">
        {t('hs.catalog')}
      </Link>
      <h1>{t('ai.title')}</h1>
      {saved ? (
        <div className="portfolio-panel">
          <h2 role="status">
            {t('ai.saved', { ...saved, added: saved.added.length })}
          </h2>
          {!!saved.added.length && (
            <>
              <p>{t('ai.splitHelp')}</p>
              <ul className="trade-list">
                {saved.added.map((row) => (
                  <li key={row.id}>
                    <Link to={'/instruments/' + row.id + '/splits'}>
                      {row.symbol} · {row.exchangeCode} · {row.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
          <Button
            variant="secondary"
            onClick={() => {
              setFiles([])
              setPreview(null)
              setSaved(null)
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
          {preview && <Results preview={preview} onSaved={setSaved} />}
        </>
      )}
    </section>
  )
}
