import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../components/ui/button'
import { instrumentPage, type Instrument } from '../../api/trading'
import { Field, Pager, TradeRead } from './controls'

export function InstrumentPicker({
  selected,
  onSelect,
}: {
  selected: Instrument | null
  onSelect: (row: Instrument) => void
}) {
  const { t } = useTranslation()
  const [editing, setEditing] = useState(!selected)
  const [text, setText] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const path =
    '/api/instruments?' +
    new URLSearchParams({ search, page: String(page), pageSize: '20' })
  function select(row: Instrument) {
    onSelect(row)
    setEditing(false)
  }
  return (
    <section className="trade-picker">
      <h2>{t('tr.instrument')}</h2>
      {selected && (
        <div className="portfolio-actions">
          <strong>
            {selected.symbol} · {selected.name}
          </strong>
          {!editing && (
            <Button variant="secondary" onClick={() => setEditing(true)}>
              {t('tr.change')}
            </Button>
          )}
        </div>
      )}
      {editing && (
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
                  <ul className="asset-list">
                    {result.items.map((row) => (
                      <li key={row.id}>
                        <button type="button" onClick={() => select(row)}>
                          <strong>{row.symbol}</strong> <span>{row.name}</span>
                        </button>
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
        </>
      )}
    </section>
  )
}
