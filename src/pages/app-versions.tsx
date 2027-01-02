import { useTranslation } from 'react-i18next'
import { ApiRead } from '../components/api-read'

function readVersion(raw: unknown) {
  const version = (raw as { version?: unknown } | null)?.version
  if (typeof version !== 'string' || !/^\d+\.\d+\.\d+$/.test(version))
    throw new Error('Invalid API version')
  return version
}
const unknown = () => 'system.versionUnknown'

/** The web app and the API are released separately. Administrators see here which versions run together. */
export function AppVersions() {
  const { t } = useTranslation()
  return (
    <section
      className="portfolio-panel app-versions"
      aria-labelledby="versions-title"
    >
      <h2 id="versions-title">{t('system.versions')}</h2>
      <dl>
        <div>
          <dt>{t('system.web')}</dt>
          <dd>{__APP_RELEASE__.version}</dd>
        </div>
        <div>
          <dt>{t('system.api')}</dt>
          <dd>
            <ApiRead
              path="/api/admin/version"
              parse={readVersion}
              errorKey={unknown}
              loadingKey=""
            >
              {(version) => version}
            </ApiRead>
          </dd>
        </div>
      </dl>
      <p>{t('system.versionsBody')}</p>
    </section>
  )
}
