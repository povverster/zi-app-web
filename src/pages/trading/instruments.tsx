import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../auth/context'
import { Button } from '../../components/ui/button'
import {
  instrumentPage,
  readInstrument,
  type Instrument,
} from '../../api/trading'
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
  const write = useTradePost()
  return (
    <form
      className="trade-form"
      onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        const field = (key: string) => String(data.get(key) ?? '').trim()
        void write.post(
          '/api/instruments',
          {
            symbol: field('symbol'),
            exchangeCode: field('exchange'),
            name: field('name'),
            type: field('type'),
            isin: field('isin') || null,
          },
          readInstrument,
          onSelect,
        )
      }}
    >
      <fieldset disabled={write.busy}>
        <legend>{t('tr.addInstrument')}</legend>
        <Field label="tr.symbol" name="symbol" maxLength={32} required />
        <Field label="tr.exchange" name="exchange" maxLength={32} required />
        <Field label="tr.instrumentName" name="name" maxLength={300} required />
        <label className="field">
          <span>{t('tr.type')}</span>
          <select name="type">
            <option value="Stock">{t('tr.Stock')}</option>
            <option value="Etf">ETF</option>
          </select>
        </label>
        <Field
          label="tr.isin"
          name="isin"
          pattern="[a-zA-Z0-9]{12}"
          maxLength={12}
        />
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
