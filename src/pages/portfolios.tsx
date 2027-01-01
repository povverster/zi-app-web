import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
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
    <section className="page portfolio-page">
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

const views = [
  ['/holdings', 'hs.holdings'],
  ['/performance', 'perf.title'],
  ['/balances', 'bl.title'],
  ['/trades', 'nav.trades'],
  ['/tax-reports', 'rp.title'],
  ['/configured-tax-reports', 'tx.title'],
] as const

function ButtonGroup({
  title,
  help,
  children,
}: {
  title: string
  help?: string
  children: ReactNode
}) {
  const id = useId()
  return (
    <section className="portfolio-group" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      <div className="portfolio-actions">{children}</div>
      {help && <p>{help}</p>}
    </section>
  )
}

function PortfolioEditor({ initial }: { initial: Portfolio }) {
  const { t, i18n } = useTranslation()
  const [portfolio, setPortfolio] = useState(initial)
  const [mode, setMode] = useState<'view' | 'rename' | 'confirm'>('view')
  const [saved, setSaved] = useState(false)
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
      <h1>{portfolio.name}</h1>
      <div className="portfolio-panel">
        <dl className="portfolio-metadata">
          <div>
            <dt>{t('pf.status')}</dt>
            <dd>{t(portfolio.isArchived ? 'pf.archived' : 'pf.active')}</dd>
          </div>
          <div>
            <dt>{t('pf.currency')}</dt>
            <dd>{portfolio.baseCurrencyCode}</dd>
          </div>
          <div>
            <dt>{t('pf.created')}</dt>
            <dd>
              <time dateTime={portfolio.createdAtUtc}>
                {new Intl.DateTimeFormat(i18n.resolvedLanguage, {
                  dateStyle: 'medium',
                }).format(new Date(portfolio.createdAtUtc))}
              </time>
            </dd>
          </div>
        </dl>
        {saved && <p role="status">{t('pf.saved')}</p>}
        {mode === 'view' && (
          <>
            <ButtonGroup title={t('pf.view')}>
              {views.map(([page, label]) => (
                <Button key={page} variant="secondary" asChild>
                  <Link to={base + page}>{t(label)}</Link>
                </Button>
              ))}
            </ButtonGroup>
            {!portfolio.isArchived && (
              <ButtonGroup title={t('pf.addTrades')} help={t('ti.unknown')}>
                <Button asChild>
                  <Link to={base + '/trades/import'}>{t('ti.title')}</Link>
                </Button>
                <Button variant="secondary" asChild>
                  <Link to={base + '/trades/new'}>{t('tr.new')}</Link>
                </Button>
              </ButtonGroup>
            )}
            {!portfolio.isArchived && (
              <ButtonGroup title={t('pf.addCash')} help={t('pf.addCashHelp')}>
                <Button variant="secondary" asChild>
                  <Link to={base + '/cash/import'}>{t('ci.title')}</Link>
                </Button>
              </ButtonGroup>
            )}
            <ButtonGroup title={t('pf.manage')}>
              <Button variant="secondary" onClick={() => edit('rename')}>
                {t('pf.rename')}
              </Button>
              <Button variant="secondary" onClick={() => edit('confirm')}>
                {t(action)}
              </Button>
            </ButtonGroup>
          </>
        )}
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
    </>
  )
}
