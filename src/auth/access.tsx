import { Navigate, Outlet, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useAuth } from './context'
import type { AccountRole } from './contracts'
import { Button } from '../components/ui/button'
export function SessionStatus() {
  const { status, store } = useAuth()
  const { t } = useTranslation()
  return (
    <div className="page session-state">
      <h1>{t(status === 'loading' ? 'auth.loading' : 'auth.unavailable')}</h1>
      {status === 'loading' ? (
        <p role="status">{t('auth.loadingBody')}</p>
      ) : (
        <>
          <p role="alert">{t('auth.network')}</p>
          <Button onClick={() => void store.restore()}>
            {t('auth.retry')}
          </Button>
        </>
      )}
    </div>
  )
}
export function RequireSession({ role }: { role?: AccountRole }) {
  const { status, account } = useAuth()
  const location = useLocation()
  const { t } = useTranslation()
  if (status === 'loading' || status === 'unavailable') return <SessionStatus />
  if (!account)
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (role && account.role !== role)
    return (
      <div className="page">
        <h1>{t('auth.forbidden')}</h1>
        <p>{t(role === 'User' ? 'auth.userOnlyBody' : 'auth.forbiddenBody')}</p>
      </div>
    )
  return <Outlet key={account.id + account.role} />
}
