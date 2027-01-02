import { useState } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import {
  assetDeleteError,
  readAssetImport,
  readAssetUsage,
} from '../../api/asset-import'
import { assetError, readAssetForm } from '../../api/assets'
import {
  readInstrument,
  tradingError,
  type Instrument,
} from '../../api/trading'
import { ApiRead } from '../../components/api-read'
import { TypedConfirmation } from '../../components/typed-confirmation'
import { Button } from '../../components/ui/button'
import { AssetFields } from './asset-fields'
import { AssetsToDelete } from './assets-to-delete'
import { Field, Message } from './controls'
import { useImportPost } from './use-import-post'
import { useTradePost } from './use-trade-post'

function AddInstrument({
  onAdded,
  onCancel,
}: {
  onAdded: (row: Instrument) => void
  onCancel: () => void
}) {
  const { t } = useTranslation()
  const write = useTradePost(assetError)
  return (
    <form
      className="trade-form"
      onSubmit={(event) => {
        event.preventDefault()
        void write.post(
          '/api/instruments',
          readAssetForm(new FormData(event.currentTarget)),
          readInstrument,
          onAdded,
        )
      }}
    >
      <fieldset disabled={write.busy} className="form-fields">
        <legend>{t('tr.addInstrument')}</legend>
        <AssetFields />
        <div className="portfolio-actions">
          <Button type="submit">
            {t(write.busy ? 'pf.busy' : 'tr.saveInstrument')}
          </Button>
          <Button variant="secondary" onClick={onCancel}>
            {t('pf.cancel')}
          </Button>
        </div>
      </fieldset>
      <Message>{write.error}</Message>
    </form>
  )
}
// The list reloads after a deletion, so move to the message about it.
const focus = (element: HTMLElement | null) => element?.focus()

/** The administrator's list: open an asset, add one, or delete the selected ones. */
export function AssetCatalog({
  onAdded,
}: {
  onAdded: (row: Instrument) => void
}) {
  const { t } = useTranslation()
  const write = useImportPost(assetDeleteError)
  const [adding, setAdding] = useState(false)
  const [text, setText] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [confirming, setConfirming] = useState(false)
  const [deleted, setDeleted] = useState(0)
  const [version, setVersion] = useState(0)
  function reload() {
    setConfirming(false)
    setVersion((n) => n + 1)
  }
  function remove(ids: string[]) {
    void write.post(
      '/api/instruments/delete',
      { ids },
      readAssetImport,
      (result) => {
        setDeleted(result.deleted)
        setSelected([])
        reload()
      },
      (error) => {
        write.failed(error)
        reload()
      },
    )
  }
  if (adding)
    return (
      <div className="portfolio-panel">
        <AddInstrument onAdded={onAdded} onCancel={() => setAdding(false)} />
      </div>
    )
  return (
    <>
      {(!!deleted || write.message) && (
        <div key={'result' + version} ref={focus} tabIndex={-1}>
          {write.message || (
            <p role="status">{t('ac.deleted', { total: deleted })}</p>
          )}
        </div>
      )}
      <ApiRead
        key={'list' + version}
        path="/api/instruments/usage"
        parse={readAssetUsage}
        errorKey={tradingError}
      >
        {(rows) => {
          const search = text.trim().toLowerCase()
          const shown = rows.filter((row) =>
            [row.symbol, row.name].some((value) =>
              value.toLowerCase().includes(search),
            ),
          )
          const unused = shown.filter((row) => !row.isUsed)
          const chosen = rows.filter(
            (row) => !row.isUsed && selected.includes(row.id),
          )
          const all = unused.every((row) => selected.includes(row.id))
          return (
            <>
              <div className="portfolio-panel">
                <h2>{t('ac.title', { total: rows.length })}</h2>
                <Field
                  label="tr.searchLabel"
                  type="search"
                  maxLength={100}
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                />
                {!!unused.length && (
                  <label className="portfolio-filter asset-all">
                    <input
                      type="checkbox"
                      checked={all}
                      disabled={confirming}
                      onChange={() => {
                        const ids = unused.map((row) => row.id)
                        const others = selected.filter(
                          (id) => !ids.includes(id),
                        )
                        setSelected(all ? others : [...others, ...ids])
                      }}
                    />
                    {t('ac.selectAll')}
                  </label>
                )}
                {!shown.length && <p>{t('tr.noInstruments')}</p>}
                <ul className="asset-list asset-choices">
                  {shown.map((row) => (
                    <li key={row.id}>
                      <label>
                        <input
                          type="checkbox"
                          aria-label={t('ac.select', { symbol: row.symbol })}
                          checked={!row.isUsed && selected.includes(row.id)}
                          disabled={row.isUsed || confirming}
                          onChange={() =>
                            setSelected(
                              selected.includes(row.id)
                                ? selected.filter((id) => id !== row.id)
                                : [...selected, row.id],
                            )
                          }
                        />
                      </label>
                      <Link to={'/instruments/' + row.id + '/splits'}>
                        <strong>{row.symbol}</strong> <span>{row.name}</span>
                      </Link>
                      {row.isUsed && <small>{t('ac.used')}</small>}
                    </li>
                  ))}
                </ul>
                <Button variant="secondary" onClick={() => setAdding(true)}>
                  {t('tr.addInstrument')}
                </Button>
              </div>
              {!!rows.length && (
                <section
                  className="portfolio-panel danger-zone"
                  aria-labelledby="danger-title"
                >
                  <h2 id="danger-title">{t('acct.danger')}</h2>
                  <h3>{t('ac.delete')}</h3>
                  <p>{t('ac.deleteHelp')}</p>
                  {confirming ? (
                    <TypedConfirmation
                      action={t('ac.deleteSelected', { total: chosen.length })}
                      prompt={t('acct.typeName', {
                        name: t('ai.replacePhrase'),
                      })}
                      expected={t('ai.replacePhrase')}
                      busy={write.busy}
                      onCancel={() => setConfirming(false)}
                      onConfirm={() => remove(chosen.map((row) => row.id))}
                    >
                      <p className="danger-warning">{t('ac.deleteWarning')}</p>
                      <AssetsToDelete rows={chosen} />
                    </TypedConfirmation>
                  ) : (
                    <Button
                      variant="dangerOutline"
                      disabled={!chosen.length}
                      onClick={() => {
                        write.setError('')
                        setDeleted(0)
                        setConfirming(true)
                      }}
                    >
                      {t('ac.deleteSelected', { total: chosen.length })}
                    </Button>
                  )}
                </section>
              )}
            </>
          )
        }}
      </ApiRead>
    </>
  )
}
