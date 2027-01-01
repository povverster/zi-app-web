import { useTranslation } from 'react-i18next'
import type { InputHTMLAttributes, ReactNode } from 'react'
import { ApiRead } from '../../components/api-read'
import { Button } from '../../components/ui/button'
import { tradingError } from '../../api/trading'
import { pageSize } from '../../api/portfolios'

export function TradeRead<T>({
  path,
  parse,
  children,
}: {
  path: string
  parse: (value: unknown, signal: AbortSignal) => T | Promise<T>
  children: (value: T) => ReactNode
}) {
  return (
    <ApiRead
      key={path}
      path={path}
      parse={parse}
      errorKey={tradingError}
      loadingKey="tr.loading"
    >
      {children}
    </ApiRead>
  )
}
export function Field({
  label,
  ...input
}: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  const { t } = useTranslation()
  return (
    <label className="field">
      <span>{t(label)}</span>
      <input {...input} />
    </label>
  )
}
export function Pager({
  page,
  size = pageSize,
  totalCount,
  onPage,
}: {
  page: number
  size?: number
  totalCount: number
  onPage: (page: number) => void
}) {
  const { t } = useTranslation()
  const total = Math.max(1, Math.ceil(totalCount / size))
  if (page === 1 && total === 1) return null
  return (
    <div className="portfolio-actions">
      <Button
        variant="secondary"
        onClick={() => onPage(page - 1)}
        disabled={page === 1}
      >
        {t('pf.previous')}
      </Button>
      <span>{t('pf.page', { page, total })}</span>
      <Button
        variant="secondary"
        onClick={() => onPage(page + 1)}
        disabled={page >= total}
      >
        {t('pf.next')}
      </Button>
    </div>
  )
}
export function Message({ children }: { children: string }) {
  const { t } = useTranslation()
  return children ? <p role="alert">{t(children)}</p> : null
}
