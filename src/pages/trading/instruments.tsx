import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../auth/context'
import { Button } from '../../components/ui/button'
import {
  instrumentPage,
  readInstrument,
  type Instrument,
} from '../../api/trading'
import { assetError, readAssetForm } from '../../api/assets'
import { AssetFields } from './asset-fields'
import { Field, Message, Pager, TradeRead } from './controls'
import { useTradePost } from './use-trade-post'

function AddInstrument({
  onSelect,
  onCancel,
}: {
  onSelect: (row: Instrument) => void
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
          onSelect,
        )
      }}
    >
      <fieldset disabled={write.busy}>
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
export function InstrumentPicker({
  selected,
  onSelect,
}: {
  selected: Instrument | null
  onSelect: (row: Instrument) => void
}) {
  const { t } = useTranslation()
  const { account } = useAuth()
  const [editing, setEditing] = useState(!selected)
  const [adding, setAdding] = useState(false)
  const [text, setText] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const path =
    '/api/instruments?' +
    new URLSearchParams({ search, page: String(page), pageSize: '20' })
  function select(row: Instrument) {
    onSelect(row)
    setAdding(false)
    setEditing(false)
  }
  return (
    <section className="trade-picker">
      <h2>{t('tr.instrument')}</h2>
      {selected && (
        <div className="portfolio-actions">
          <strong>
            {selected.symbol} · {selected.exchangeCode} · {selected.name}
          </strong>
          {!editing && (
            <Button variant="secondary" onClick={() => setEditing(true)}>
              {t('tr.change')}
            </Button>
          )}
        </div>
      )}
      {editing &&
        (adding ? (
          <AddInstrument onSelect={select} onCancel={() => setAdding(false)} />
        ) : (
          <>
            <form
              className="trade-search"
              onSubmit={(e) => {
                e.preventDefault()
                setSearch(text.trim())
                setPage(1)
              }}
            >
              <Field
                label="tr.searchLabel"
                type="search"
                maxLength={100}
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              <Button type="submit" variant="secondary">
                {t('tr.search')}
              </Button>
            </form>
            <TradeRead path={path} parse={instrumentPage}>
              {(result) => (
                <>
                  {result.items.length ? (
                    <ul className="trade-options">
                      {result.items.map((row) => (
                        <li key={row.id}>
                          <Button
                            variant="secondary"
                            onClick={() => select(row)}
                          >
                            {row.symbol} · {row.exchangeCode} · {row.name}
                          </Button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p>{t('tr.noInstruments')}</p>
                  )}
                  <Pager
                    page={page}
                    totalCount={result.totalCount}
                    onPage={setPage}
                  />
                </>
              )}
            </TradeRead>
            {account?.role === 'SuperAdmin' && (
              <Button variant="secondary" onClick={() => setAdding(true)}>
                {t('tr.addInstrument')}
              </Button>
            )}
          </>
        ))}
    </section>
  )
}
