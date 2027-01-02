import { useTranslation } from 'react-i18next'

export function AppVersion({ release = __APP_RELEASE__ }) {
  const { t, i18n } = useTranslation()
  return (
    <div className="app-version">
      <p>
        <span>{t('app.version', { version: release.version })}</span>
        {release.date && (
          <time dateTime={release.date}>
            {new Intl.DateTimeFormat(i18n.resolvedLanguage, {
              dateStyle: 'long',
              timeZone: 'UTC',
            }).format(new Date(release.date))}
          </time>
        )}
      </p>
    </div>
  )
}
