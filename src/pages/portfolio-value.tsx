import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { gapClass, unknownDays } from '../api/coverage'
import {
  readPortfolioValue,
  valueError,
  type OwnedAsset,
  type PortfolioValue,
} from '../api/portfolio-value'
import type { Portfolio } from '../api/portfolios'
import { ApiRead } from '../components/api-read'
import { PeriodMenu } from '../components/period-menu'
import { ShareTable, type ShareRow } from '../components/share-table'
import { ValueChart } from '../components/value-chart'
import { useBalanceFormat } from './use-balance-format'
import { useNames } from './use-names'
import { usePeriodChoice, type PeriodChoice } from './use-period-choice'
import './performance.css'
import './portfolio-value.css'

/** What people must know before they trust the amounts. */
function PriceNotices({ data }: { data: PortfolioValue }) {
  const { t, day } = useBalanceFormat()
  const names = useNames()
  const dates = [...new Set(data.oldPrices.map((item) => item.date))]
  const old = dates
    .sort()
    .reverse()
    .map(
      (date) =>
        names(
          data.oldPrices
            .filter((item) => item.date === date)
            .map((item) => item.symbol),
        ) +
        ' – ' +
        day(date),
    )
    .join('; ')
  return (
    <>
      {data.updating && (
        <p role="status" className="perf-note">
          {t('vl.updating')}
        </p>
      )}
      {old && (
        <p className="perf-warning">{t('vl.oldPrices', { list: old })}</p>
      )}
      {!data.updating && data.missingPrices.length > 0 && (
        <p className="perf-warning">
          {t('vl.missingPrices', { list: names(data.missingPrices) })}
        </p>
      )}
      {data.unusualPrices.length > 0 && (
        <p className="perf-warning">
          {t('vl.unusualPrices', { list: names(data.unusualPrices) })}
        </p>
      )}
    </>
  )
}

function CashNotices({
  data,
  importLink,
}: {
  data: PortfolioValue
  importLink: ReactNode
}) {
  const { t, day } = useBalanceFormat()
  const names = useNames()
  const { knownThrough, summary, now } = data
  const gap =
    summary && knownThrough ? unknownDays(knownThrough, summary.to) : 0
  return (
    <>
      {summary && !knownThrough && (
        <p className="perf-warning">
          {t('vl.unconfirmed')} {importLink}
        </p>
      )}
      {gap > 0 && (
        <p className={gapClass(gap)}>
          {t('vl.knownThrough', { date: day(knownThrough!) })} {importLink}
        </p>
      )}
      {now.cashUsd?.startsWith('-') && (
        <p className="perf-warning">
          {t('vl.negativeCash')} {importLink}
        </p>
      )}
      {data.points.length > 0 && data.withoutCash.length > 0 && (
        <p className="perf-warning">
          {t('vl.withoutCash', { list: names(data.withoutCash) })}
        </p>
      )}
    </>
  )
}

function Value({
  data,
  portfolio,
  period,
  onPeriod,
}: PeriodChoice & { data: PortfolioValue; portfolio?: Portfolio }) {
  const { t, day, usd, change } = useBalanceFormat()
  const { points, summary } = data
  const importLink = portfolio && !portfolio.isArchived && (
    <Link to={'/portfolios/' + portfolio.id + '/cash/import'}>
      {t('ci.title')}
    </Link>
  )
  const difference = summary?.differenceUsd
  const metrics = summary && [
    [
      summary.to === data.now.date
        ? t('vl.now')
        : t('vl.at', { date: day(summary.to) }),
      usd(summary.valueUsd) + ' USD',
    ],
    [
      t('vl.gain'),
      change(summary.gainUsd) + ' USD',
      summary.gainPercent && change(summary.gainPercent) + '%',
    ],
    ...(difference
      ? [
          [
            t(difference.startsWith('-') ? 'vl.worse' : 'vl.better'),
            usd(difference.replace('-', '')) + ' USD',
          ],
        ]
      : []),
  ]
  return (
    <section className="portfolio-panel" aria-labelledby="value-title">
      <h2 id="value-title">{t(portfolio ? 'vl.title' : 'vl.all')}</h2>
      {data.periods.length > 0 && (
        <div className="balance-period">
          <PeriodMenu
            value={period}
            periods={data.periods}
            onChange={onPeriod}
          />
          {summary && (
            <p className="perf-note">
              {day(summary.from)} – {day(summary.to)}
            </p>
          )}
        </div>
      )}
      {metrics && (
        <dl className="perf-metrics">
          {metrics.map(([label, value, detail]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>
                {value} {detail && <small>{detail}</small>}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {points.length > 0 ? (
        <ValueChart
          key={points[0]!.date + points.at(-1)!.date}
          label={t('vl.day')}
          days={points.map((point) => point.date)}
          lines={[
            {
              label: t(portfolio ? 'vl.portfolio' : 'vl.portfolios'),
              values: points.map((point) => point.valueUsd),
            },
            {
              label: t('vl.index'),
              values: points.map((point) => point.indexUsd),
            },
            {
              label: t(period ? 'vl.startAndContributed' : 'vl.contributed'),
              values: points.map((point) => point.contributedUsd),
            },
          ]}
        />
      ) : data.periods.length > 0 ? (
        <p>{t('vl.none')}</p>
      ) : (
        data.withoutCash.length > 0 && (
          <p>
            {t('vl.needsCash')} {importLink}
          </p>
        )
      )}
      <PriceNotices data={data} />
      <CashNotices data={data} importLink={importLink} />
      {points.length > 0 && <p className="perf-note">{t('vl.source')}</p>}
    </section>
  )
}

function Owned({ data }: { data: PortfolioValue }) {
  const { t, day, usd, change, share } = useBalanceFormat()
  const { assets, cashUsd, cashPercent, totalUsd, date } = data.now
  const amount = (value: string | null) => (value === null ? '—' : usd(value))
  const row = (item: OwnedAsset): ShareRow => ({
    key: item.symbol,
    title: item.symbol,
    name: item.name,
    share: item.sharePercent,
    cells: [
      amount(item.valueUsd),
      item.gainUsd === null ? (
        '—'
      ) : (
        <>
          {change(item.gainUsd)}{' '}
          <small>{item.gainPercent && change(item.gainPercent) + '%'}</small>
        </>
      ),
    ],
  })
  return (
    <section className="portfolio-panel" aria-labelledby="owned-title">
      <h2 id="owned-title">{t('vl.owned')}</h2>
      {date && <p>{t('vl.close', { date: day(date) })}</p>}
      <ShareTable
        label={t('vl.owned')}
        columns={{
          title: t('vl.asset'),
          name: t('vl.name'),
          share: t('vl.share'),
          cells: [t('vl.value'), t('vl.gain')],
        }}
        rows={assets.map(row)}
        total={
          <tfoot>
            {cashUsd && (
              <tr className="share-plain" style={{ ['--bar' as string]: 0 }}>
                <th scope="row">{t('vl.cash')}</th>
                <td className="share-name" />
                <td className="share-bar" />
                <td>{share(cashPercent)}</td>
                <td>{usd(cashUsd)}</td>
                <td />
              </tr>
            )}
            <tr>
              <th scope="row">{t('vl.total')}</th>
              <td className="share-name" />
              <td className="share-bar" />
              <td />
              <td>{amount(totalUsd)}</td>
              <td />
            </tr>
          </tfoot>
        }
      />
      <p className="perf-note">{t('vl.ownedHelp')}</p>
    </section>
  )
}

function Portfolios({ data }: { data: PortfolioValue }) {
  const { t, day, usd } = useBalanceFormat()
  return (
    <section className="portfolio-panel" aria-labelledby="portfolios-title">
      <h2 id="portfolios-title">{t('nav.portfolios')}</h2>
      {data.now.date && <p>{t('vl.close', { date: day(data.now.date) })}</p>}
      <ShareTable
        label={t('nav.portfolios')}
        columns={{
          title: t('vl.name'),
          share: t('vl.share'),
          cells: [t('vl.value')],
        }}
        rows={data.now.portfolios.map((item) => ({
          key: item.id,
          title: <Link to={'/portfolios/' + item.id}>{item.name}</Link>,
          share: item.sharePercent,
          cells: [item.valueUsd === null ? '—' : usd(item.valueUsd)],
        }))}
      />
    </section>
  )
}

function Loaded({
  data,
  portfolio,
  onShown,
  onRefresh,
  ...choice
}: PeriodChoice & {
  data: PortfolioValue
  portfolio?: Portfolio
  onShown?: (chart: boolean) => void
  onRefresh: () => void
}) {
  const chart = data.periods.length > 0
  useEffect(() => onShown?.(chart), [onShown, chart])
  useEffect(() => {
    if (!data.updating) return
    const timer = setTimeout(onRefresh, 5000)
    return () => clearTimeout(timer)
  }, [data, onRefresh])
  const { assets, portfolios } = data.now
  return (
    <>
      {(chart || assets.length > 0 || data.updating) && (
        <Value {...choice} data={data} portfolio={portfolio} />
      )}
      {portfolios.length > 1 && <Portfolios data={data} />}
      {assets.length > 0 && <Owned data={data} />}
    </>
  )
}

/** The chart and the shares of one portfolio, or of all portfolios together. */
export function PortfolioValueView({
  portfolio,
  onShown,
  empty,
}: {
  portfolio?: Portfolio
  /** Tells whether there is a chart. */
  onShown?: (chart: boolean) => void
  /** Instead of everything when nothing was ever bought or paid in. */
  empty?: ReactNode
}) {
  const { query, period, onPeriod } = usePeriodChoice()
  const [refresh, setRefresh] = useState(0)
  const [onRefresh] = useState(() => () => setRefresh((count) => count + 1))
  const scope = portfolio ? portfolio.id + '/value' : 'value'
  return (
    <ApiRead
      path={'/api/portfolios/' + scope + query}
      parse={readPortfolioValue}
      errorKey={valueError}
      loadingKey="vl.loading"
      refresh={refresh}
    >
      {(data) =>
        empty &&
        !data.periods.length &&
        !data.now.portfolios.length &&
        !data.updating ? (
          empty
        ) : (
          <Loaded
            data={data}
            portfolio={portfolio}
            period={period}
            onPeriod={onPeriod}
            onShown={onShown}
            onRefresh={onRefresh}
          />
        )
      }
    </ApiRead>
  )
}
