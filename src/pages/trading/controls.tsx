import { useTranslation } from 'react-i18next'
import type { InputHTMLAttributes, ReactNode } from 'react'
import { ApiRead } from '../../components/api-read'
import { tradingError } from '../../api/trading'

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
export function Message({ children }: { children: string }) {
  const { t } = useTranslation()
  return children ? <p role="alert">{t(children)}</p> : null
}
