import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../components/ui/button'
import {
  displayDecimal,
  nbuLink,
  readRate,
  type TradeRate,
} from '../../api/trading'
import { Message, TradeRead } from './controls'
import { useTradePost } from './use-trade-post'

function RateDetails({
  path,
  initial,
  readOnly,
}: {
  path: string
  initial: TradeRate
  readOnly: boolean
}) {
  const { t, i18n } = useTranslation()
  const [data, setData] = useState(initial)
  const write = useTradePost()
  const confirmation = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    if (initial.status === 'Pending' && data.status === 'Resolved')
      confirmation.current?.focus()
  }, [initial.status, data.status])
  const rate = data.rate
  const details = [
    ['tr.selectedDate', data.selectedDate],
    ['tr.policy', data.policyVersion],
    ['tr.resolvedAt', data.resolvedAtUtc],
    ['tr.actor', data.resolvedByAccountId],
    ['tr.effectiveDate', rate?.effectiveDate],
    ['tr.calculated', rate?.calculationDate],
    ['tr.source', rate?.source],
    ['tr.retrieved', rate?.retrievedAtUtc],
    ['tr.hash', rate?.responseSha256],
  ]
  return (
    <>
      <p role="status" tabIndex={-1} ref={confirmation}>
        {t('tr.' + data.status)}
      </p>
      {rate && (
        <strong>
          1 USD = {displayDecimal(rate.rateToUah, i18n.resolvedLanguage)} UAH
        </strong>
      )}
      <dl className="trade-facts">
        {details.map(
          ([key, value]) =>
            value && (
              <div key={key}>
                <dt>{t(key!)}</dt>
                <dd>{value}</dd>
              </div>
            ),
        )}
      </dl>
      {rate && (
        <div className="portfolio-actions">
          {[
            ['tr.sourceLink', rate.sourceUrl],
            ['tr.attribution', rate.attributionUrl],
          ].map(([key, url]) => {
            const href = nbuLink(url ?? null)
            return (
              href && (
                <a key={key} href={href}>
                  {t(key!)}
                </a>
              )
            )
          })}
        </div>
      )}
      {!readOnly && data.status === 'Pending' && (
        <Button
          variant="secondary"
          disabled={write.busy}
          onClick={() =>
            void write.post(path + '/resolve', undefined, readRate, setData)
          }
        >
          {t(write.busy ? 'pf.busy' : 'tr.resolve')}
        </Button>
      )}
      <Message>{write.error}</Message>
    </>
  )
}
export function ExchangeRate({
  tradePath,
  readOnly,
}: {
  tradePath: string
  readOnly: boolean
}) {
  const { t } = useTranslation()
  const path = tradePath + '/exchange-rate'
  return (
    <section className="portfolio-panel">
      <h2>{t('tr.rate')}</h2>
      <TradeRead path={path} parse={readRate}>
        {(data) => (
          <RateDetails path={path} initial={data} readOnly={readOnly} />
        )}
      </TradeRead>
    </section>
  )
}
