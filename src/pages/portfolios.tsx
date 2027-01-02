import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, ArrowRight, Plus } from 'lucide-react'
import { ApiRead as PortfolioRead } from '../components/api-read'
import { Button } from '../components/ui/button'
import { writeApiJson } from '../api/client'
import {
  isPortfolioId,
  pageSize,
  portfolioError,
  portfoliosPath,
  readPortfolio,
  readPortfolioPage,
  type Portfolio,
} from '../api/portfolios'
import { BalanceCard } from './balance-card'
import { PortfolioValueView } from './portfolio-value'

function AllPortfolios() {
  const { t } = useTranslation()
  return (
    <Link className="portfolio-back" to="/portfolios">
      <ArrowLeft size={16} aria-hidden="true" />
      {t('pf.back')}
    </Link>
  )
}

function usePortfolioWrite() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const pending = useRef<AbortController | null>(null)
  useEffect(() => () => pending.current?.abort(), [])
  async function submit(
    method: 'POST' | 'PUT',
    path: string,
    body: unknown,
    done: (portfolio: Portfolio) => void,
  ) {
    if (pending.current) return
    const request = new AbortController()
    pending.current = request
    setBusy(true)
    setError('')
    try {
      const result = readPortfolio(
        await writeApiJson(method, path, body, { signal: request.signal }),
      )
      if (!request.signal.aborted) done(result)
    } catch (failure) {
      if (!request.signal.aborted) setError(portfolioError(failure, true))
    } finally {
      pending.current = null
      if (!request.signal.aborted) setBusy(false)
    }
  }
  return { busy, error, setError, submit }
}

function NameForm({
  initial = '',
  busy,
  action,
  onSave,
  onCancel,
}: {
  initial?: string
  busy: boolean
  action: string
  onSave: (name: string) => void
  onCancel?: () => void
}) {
  const { t } = useTranslation()
  const [name, setName] = useState(initial)
  const [invalid, setInvalid] = useState(false)
  return (
    <form
      className="portfolio-name-form"
      aria-label={t(action)}
      onSubmit={(event) => {
        event.preventDefault()
        if (!name.trim() || name.length > 200) {
          setInvalid(true)
          event.currentTarget.querySelector('input')?.focus()
          return
        }
        onSave(name.trim())
      }}
    >
      <div className="field">
        <label htmlFor="portfolio-name">{t('pf.name')}</label>
        <input
          id="portfolio-name"
          required
          maxLength={200}
          value={name}
          disabled={busy}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? 'name-error' : undefined}
          onChange={(event) => {
            setName(event.target.value)
            setInvalid(false)
          }}
        />
      </div>
      {invalid && (
        <p id="name-error" role="alert">
          {t('pf.invalid')}
        </p>
      )}
      <div className="portfolio-actions">
        <Button type="submit" disabled={busy}>
          {t(busy ? 'pf.busy' : action)}
        </Button>
        {onCancel && (
          <Button variant="secondary" disabled={busy} onClick={onCancel}>
            {t('pf.cancel')}
          </Button>
        )}
      </div>
    </form>
  )
}

export function PortfoliosPage() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const raw = Number(params.get('page'))
  const page =
    Number.isSafeInteger(raw) &&
    raw >= 1 &&
    (raw - 1) * pageSize <= 2_147_483_647
      ? raw
      : 1
  const archived = params.get('includeArchived') === 'true'
  function show(next: number, include = archived) {
    const query = new URLSearchParams()
    if (next > 1) query.set('page', String(next))
    if (include) query.set('includeArchived', 'true')
    setParams(query)
  }
  const path =
    portfoliosPath +
    '?' +
    new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
      includeArchived: String(archived),
    })
  return (
    <section className="page portfolio-page">
      <div className="portfolio-toolbar">
        <h1>{t('nav.portfolios')}</h1>
        <Button asChild>
          <Link to="/portfolios/new">
            <Plus size={17} aria-hidden="true" />
            {t('pf.create')}
          </Link>
        </Button>
      </div>
      <div className="portfolio-panel">
        <label className="portfolio-filter">
          <input
            type="checkbox"
            checked={archived}
            onChange={(event) => show(1, event.target.checked)}
          />
          {t('pf.include')}
        </label>
        <PortfolioRead
          loadingKey="pf.loading"
          key={path}
          path={path}
          parse={readPortfolioPage}
        >
          {(data) => {
            const pages = Math.max(1, Math.ceil(data.totalCount / pageSize))
            return (
              <>
                {!data.items.length ? (
                  <p className="portfolio-empty">
                    {t(
                      page > 1
                        ? 'pf.emptyPage'
                        : archived
                          ? 'pf.none'
                          : 'pf.empty',
                    )}
                  </p>
                ) : (
                  <div className="line-list">
                    {/* A link already says everything, so the names of the columns are only for the eyes. */}
                    <div className="line-columns" aria-hidden="true">
                      <span>{t('pf.name')}</span>
                      <span>{t('pf.currency')}</span>
                      <span>{t('acct.status')}</span>
                    </div>
                    <ul className="portfolio-list">
                      {data.items.map((row) => (
                        <li key={row.id}>
                          <Link to={'/portfolios/' + row.id}>
                            <strong>{row.name}</strong>
                            <span>{row.baseCurrencyCode}</span>
                            <span>
                              {t(row.isArchived ? 'pf.archived' : 'pf.active')}
                            </span>
                            <ArrowRight size={16} aria-hidden="true" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {page > pages ? (
                  <Button variant="secondary" onClick={() => show(1)}>
                    {t('pf.first')}
                  </Button>
                ) : (
                  pages > 1 && (
                    <div className="portfolio-actions portfolio-pagination">
                      <Button
                        variant="secondary"
                        disabled={page === 1}
                        onClick={() => show(page - 1)}
                      >
                        {t('pf.previous')}
                      </Button>
                      <span>{t('pf.page', { page, total: pages })}</span>
                      <Button
                        variant="secondary"
                        disabled={page >= pages}
                        onClick={() => show(page + 1)}
                      >
                        {t('pf.next')}
                      </Button>
                    </div>
                  )
                )}
              </>
            )
          }}
        </PortfolioRead>
      </div>
    </section>
  )
}

export function PortfolioCreatePage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const write = usePortfolioWrite()
  return (
    <section className="page portfolio-page">
      <AllPortfolios />
      <h1>{t('pf.create')}</h1>
      <div className="portfolio-panel">
        <p>{t('pf.currency')} · USD</p>
        <NameForm
          busy={write.busy}
          action="pf.create"
          onSave={(name) =>
            void write.submit('POST', portfoliosPath, { name }, (row) => {
              void navigate('/portfolios/' + row.id, { replace: true })
            })
          }
        />
        {write.error && <p role="alert">{t(write.error)}</p>}
      </div>
    </section>
  )
}

export function PortfolioDetailPage() {
  const { t } = useTranslation()
  const { id = '' } = useParams()
  const path = portfoliosPath + '/' + id
  return (
    <section className="page portfolio-page performance">
      <AllPortfolios />
      {isPortfolioId(id) ? (
        <PortfolioRead
          loadingKey="pf.loading"
          key={id}
          path={path}
          parse={readPortfolio}
        >
          {(row) => <PortfolioEditor initial={row} />}
        </PortfolioRead>
      ) : (
        <h1>{t('pf.missing')}</h1>
      )}
    </section>
  )
}

const links = [
  ['/holdings', 'hs.holdings'],
  ['/trades', 'nav.trades'],
  ['/tax-report', 'rp.title'],
  ['/dividends', 'dv.title'],
] as const

function PortfolioLinks({ base }: { base: string }) {
  const { t } = useTranslation()
  return (
    <nav className="portfolio-links" aria-label={t('pf.pages')}>
      {links.map(([page, label]) => (
        <Button key={page} variant="secondary" asChild>
          <Link to={base + page}>{t(label)}</Link>
        </Button>
      ))}
    </nav>
  )
}

function BrokerFiles({ base }: { base: string }) {
  const { t } = useTranslation()
  return (
    <section className="portfolio-panel" aria-labelledby="broker-files">
      <h2 id="broker-files">{t('pf.update')}</h2>
      <p>{t('pf.updateHelp')}</p>
      <div className="portfolio-actions">
        <Button variant="secondary" asChild>
          <Link to={base + '/trades/import'}>{t('pf.importTrades')}</Link>
        </Button>
        <Button variant="secondary" asChild>
          <Link to={base + '/cash/import'}>{t('pf.importCash')}</Link>
        </Button>
        <span className="perf-note">
          <Link to={base + '/cash'}>{t('pf.cash')}</Link>
        </span>
      </div>
    </section>
  )
}

function PortfolioEditor({ initial }: { initial: Portfolio }) {
  const { t } = useTranslation()
  const [portfolio, setPortfolio] = useState(initial)
  const [mode, setMode] = useState<'view' | 'rename' | 'confirm'>('view')
  const [saved, setSaved] = useState(false)
  const [tab, setTab] = useState('')
  const write = usePortfolioWrite()
  const path = portfoliosPath + '/' + portfolio.id
  const base = '/portfolios/' + portfolio.id
  const action = portfolio.isArchived ? 'pf.restore' : 'pf.archive'
  function edit(next: typeof mode) {
    setMode(next)
    write.setError('')
    setSaved(false)
  }
  function done(row: Portfolio) {
    setPortfolio(row)
    setMode('view')
    setSaved(true)
  }
  if (write.error === 'pf.missing' || write.error === 'auth.forbiddenBody')
    return <h1 role="alert">{t(write.error)}</h1>
  return (
    <>
      <div className="portfolio-toolbar">
        <h1>{portfolio.name}</h1>
        {mode === 'view' && <PortfolioLinks base={base} />}
      </div>
      {portfolio.isArchived && <p>{t('pf.archived')}</p>}
      {saved && <p role="status">{t('pf.saved')}</p>}
      {mode === 'view' ? (
        <PortfolioValueView
          portfolio={portfolio}
          tab={tab}
          onTab={setTab}
          manage={{
            label: t(portfolio.isArchived ? 'pf.settings' : 'pf.manage'),
            content: (chart) => (
              <>
                {!portfolio.isArchived && <BrokerFiles base={base} />}
                <BalanceCard portfolio={portfolio} result={!chart} />
                <div className="portfolio-actions portfolio-settings">
                  <Button variant="secondary" onClick={() => edit('rename')}>
                    {t('pf.rename')}
                  </Button>
                  <Button variant="secondary" onClick={() => edit('confirm')}>
                    {t(action)}
                  </Button>
                </div>
              </>
            ),
          }}
        />
      ) : (
        <div className="portfolio-panel">
          {mode === 'rename' && (
            <NameForm
              initial={portfolio.name}
              busy={write.busy}
              action="pf.save"
              onCancel={() => edit('view')}
              onSave={(name) => void write.submit('PUT', path, { name }, done)}
            />
          )}
          {mode === 'confirm' && (
            <section className="portfolio-confirm">
              <h2>{t(action)}</h2>
              <p>
                {t(
                  portfolio.isArchived
                    ? 'pf.confirmRestore'
                    : 'pf.confirmArchive',
                )}
              </p>
              <div className="portfolio-actions">
                <Button
                  disabled={write.busy}
                  onClick={() =>
                    void write.submit(
                      'POST',
                      path + (portfolio.isArchived ? '/restore' : '/archive'),
                      undefined,
                      done,
                    )
                  }
                >
                  {t(write.busy ? 'pf.busy' : 'pf.confirm')}
                </Button>
                <Button
                  variant="secondary"
                  disabled={write.busy}
                  onClick={() => edit('view')}
                >
                  {t('pf.cancel')}
                </Button>
              </div>
            </section>
          )}
          {write.error && <p role="alert">{t(write.error)}</p>}
        </div>
      )}
    </>
  )
}
