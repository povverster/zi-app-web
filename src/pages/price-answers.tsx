import { useState } from 'react'
import {
  answerKey,
  answersQuery,
  assetName,
  firstAnswers,
  outcomes,
  readPriceAnswers,
  readPriceState,
  type AnswersView,
  type PriceState,
} from '../api/price-answers'
import { firstPage, rowsOf } from '../api/paging'
import { ApiRead } from '../components/api-read'
import { AmountTable } from '../components/ledger-money'
import { Pager } from '../components/pager'
import { PeriodMenu } from '../components/period-menu'
import { SelectField } from '../components/select-field'
import { Tabs } from '../components/tabs'
import { Button } from '../components/ui/button'
import { useBalanceFormat } from './use-balance-format'
import './performance.css'

function Heads({ names }: { names: string[] }) {
  const { t } = useBalanceFormat()
  return (
    <thead>
      <tr>
        {names.map((name) => (
          <th scope="col" key={name}>
            {t('pa.' + name)}
          </th>
        ))}
      </tr>
    </thead>
  )
}

function Result({ failed, label }: { failed: boolean; label: string }) {
  const { t } = useBalanceFormat()
  return <td className={failed ? 'price-failed' : undefined}>{t(label)}</td>
}

function Assets({
  assets,
  onAsset,
}: {
  assets: PriceState['assets']
  onAsset: (symbol: string) => void
}) {
  const { t, day, moment } = useBalanceFormat()
  const [paging, setPaging] = useState(firstPage)
  return (
    <>
      <AmountTable caption={t('pa.assetsHelp')}>
        <Heads names={['asset', 'result', 'newest', 'asked']} />
        <tbody>
          {rowsOf(assets, paging).map((asset) => {
            const failed = asset.isOld || asset.error !== null
            return (
              <tr key={asset.symbol}>
                <th scope="row">
                  <button
                    type="button"
                    aria-label={t('pa.open', {
                      symbol: assetName(asset.symbol),
                    })}
                    onClick={() => onAsset(asset.symbol)}
                  >
                    {assetName(asset.symbol)}
                  </button>
                </th>
                <Result
                  failed={failed}
                  label={
                    'pa.' + (asset.error ?? (asset.isOld ? 'old' : 'current'))
                  }
                />
                <td>{asset.pricesThrough ? day(asset.pricesThrough) : '—'}</td>
                <td>{asset.askedAt ? moment(asset.askedAt) : '—'}</td>
              </tr>
            )
          })}
        </tbody>
      </AmountTable>
      <Pager {...paging} totalCount={assets.length} onPaging={setPaging} />
    </>
  )
}

function Requests({
  view,
  onView,
}: {
  view: AnswersView
  onView: (view: AnswersView) => void
}) {
  const { t, day, moment, quantity } = useBalanceFormat()
  const change = (next: Partial<AnswersView>) =>
    onView({ ...view, page: 1, ...next })
  const filtered = Boolean(view.symbol || view.outcome || view.from)
  return (
    // The filters are not in the key, so they keep the focus while the list loads.
    <ApiRead
      path={'/api/market-prices/answers?' + answersQuery(view)}
      parse={readPriceAnswers}
    >
      {(data) => (
        <>
          <div className="trade-filters">
            <SelectField
              label={t('pa.asset')}
              value={view.symbol}
              onChange={(symbol) => change({ symbol })}
            >
              <option value="">{t('th.all')}</option>
              {[...new Set([...data.symbols, view.symbol].filter(Boolean))].map(
                (symbol) => (
                  <option key={symbol} value={symbol}>
                    {assetName(symbol)}
                  </option>
                ),
              )}
            </SelectField>
            <SelectField
              label={t('pa.result')}
              value={view.outcome}
              onChange={(outcome) => change({ outcome })}
            >
              <option value="">{t('th.all')}</option>
              {outcomes.map((outcome) => (
                <option key={outcome} value={outcome}>
                  {t('pa.' + outcome)}
                </option>
              ))}
            </SelectField>
            <PeriodMenu
              recent
              value={view.from ? { from: view.from, to: view.to } : null}
              periods={data.periods}
              onChange={(period) => change(period ?? { from: '', to: '' })}
            />
          </div>
          {data.items.length ? (
            <AmountTable caption={t('pa.total', { total: data.totalCount })}>
              <Heads
                names={[
                  'asked',
                  'asset',
                  'result',
                  'since',
                  'days',
                  'status',
                  'seconds',
                ]}
              />
              <tbody>
                {data.items.map((row) => (
                  <tr key={row.id}>
                    <th scope="row">{moment(row.askedAt)}</th>
                    <td>{assetName(row.symbol)}</td>
                    <Result
                      failed={row.error !== null}
                      label={answerKey(row)}
                    />
                    <td>{day(row.fromDay)}</td>
                    <td>{row.days}</td>
                    <td>{row.httpStatus ?? '—'}</td>
                    <td>{quantity(String(row.milliseconds / 1000))}</td>
                  </tr>
                ))}
              </tbody>
            </AmountTable>
          ) : (
            <p>{t(filtered ? 'pa.none' : 'pa.empty')}</p>
          )}
          {filtered && (
            <div className="portfolio-actions">
              <Button
                variant="secondary"
                onClick={() => onView({ ...firstAnswers, size: view.size })}
              >
                {t('th.clear')}
              </Button>
            </div>
          )}
          <Pager
            page={view.page}
            size={view.size}
            totalCount={data.totalCount}
            onPaging={(paging) => onView({ ...view, ...paging })}
          />
        </>
      )}
    </ApiRead>
  )
}

function State({ state }: { state: PriceState }) {
  const { t, moment } = useBalanceFormat()
  const [tab, setTab] = useState('')
  const [view, setView] = useState(firstAnswers)
  const metrics = [
    ['pa.currentAssets', [state.current, state.assets.length]],
    ['pa.goodAnswers', [state.requests - state.failed, state.requests]],
  ] as const
  return (
    <>
      <section className="portfolio-panel">
        <dl className="perf-metrics">
          {metrics.map(([label, [good, total]]) => (
            <div key={label}>
              <dt>{t(label)}</dt>
              <dd>{t('pa.of', { good, total })}</dd>
            </div>
          ))}
          <div>
            <dt>{t('pa.checked')}</dt>
            <dd>{state.checkedAt ? moment(state.checkedAt) : '—'}</dd>
          </div>
        </dl>
        <p className="perf-note">{t('pa.help')}</p>
      </section>
      <section className="portfolio-panel trade-table price-answers">
        <Tabs
          label={t('pa.title')}
          open={tab}
          onOpen={setTab}
          tabs={[
            {
              id: 'assets',
              label: t('pa.assets', { total: state.assets.length }),
              content: (
                <Assets
                  assets={state.assets}
                  onAsset={(symbol) => {
                    setView({ ...firstAnswers, symbol })
                    setTab('requests')
                  }}
                />
              ),
            },
            {
              id: 'requests',
              label: t('pa.requests'),
              content: <Requests view={view} onView={setView} />,
            },
          ]}
        />
      </section>
    </>
  )
}

/** For administrators: what the source of the prices answered. */
export function PriceAnswersPage() {
  const { t } = useBalanceFormat()
  return (
    <section className="page portfolio-page performance">
      <h1>{t('pa.title')}</h1>
      <p className="intro-copy">{t('pa.intro')}</p>
      <ApiRead path="/api/market-prices/state" parse={readPriceState}>
        {(state) => <State state={state} />}
      </ApiRead>
    </section>
  )
}
