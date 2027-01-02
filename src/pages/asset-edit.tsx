import { Link, useNavigate, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { assetError, readAssetForm } from '../api/assets'
import { isPortfolioId } from '../api/portfolios'
import { readInstrument, type Instrument } from '../api/trading'
import { ApiRead } from '../components/api-read'
import { BackLink } from '../components/back-link'
import { Button } from '../components/ui/button'
import { AssetFields } from './trading/asset-fields'
import { Message } from './trading/controls'
import { useTradePost } from './trading/use-trade-post'

function EditAsset({ asset, back }: { asset: Instrument; back: string }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const write = useTradePost(assetError, 'PUT')
  return (
    <form
      className="portfolio-panel trade-form"
      onSubmit={(event) => {
        event.preventDefault()
        void write.post(
          '/api/instruments/' + asset.id,
          readAssetForm(new FormData(event.currentTarget)),
          readInstrument,
          () => void navigate(back),
        )
      }}
    >
      <p>{t('tr.editAssetHelp')}</p>
      <fieldset disabled={write.busy} className="form-fields">
        <legend className="sr-only">{t('tr.editAsset')}</legend>
        <AssetFields asset={asset} />
      </fieldset>
      <Message>{write.error}</Message>
      <div className="portfolio-actions">
        <Button type="submit" disabled={write.busy}>
          {t(write.busy ? 'pf.busy' : 'tr.saveAsset')}
        </Button>
        <Button asChild variant="secondary">
          <Link to={back}>{t('pf.cancel')}</Link>
        </Button>
      </div>
    </form>
  )
}
export function AssetEditPage() {
  const { t } = useTranslation()
  const { instrumentId = '' } = useParams()
  const path = '/api/instruments/' + instrumentId
  const back = '/instruments/' + instrumentId + '/splits'
  return (
    <section className="page portfolio-page trade-workspace ledger-page">
      <BackLink to="/instruments">{t('hs.catalog')}</BackLink>
      <h1>{t('tr.editAsset')}</h1>
      {isPortfolioId(instrumentId) ? (
        <ApiRead
          key={path}
          path={path}
          parse={readInstrument}
          errorKey={assetError}
        >
          {(asset) => <EditAsset asset={asset} back={back} />}
        </ApiRead>
      ) : (
        <p role="alert">{t('tr.missing')}</p>
      )}
    </section>
  )
}
