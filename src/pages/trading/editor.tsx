import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Button } from '../../components/ui/button'
import {
  brokerInstant,
  inputDecimal,
  displayDecimal,
  validAmount,
  readTrade,
  type Instrument,
  type Trade,
  type TradeInput,
} from '../../api/trading'
import { InstrumentPicker } from './instruments'
import { Field, Message } from './controls'
import { useTradePost } from './use-trade-post'

export function TradeEditor({
  base,
  original,
  instrument,
}: {
  base: string
  original?: Trade
  instrument?: Instrument
}) {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const [selected, setSelected] = useState<Instrument | null>(
    instrument ?? null,
  )
  const write = useTradePost()
  return (
    <div className="portfolio-panel">
      <fieldset disabled={write.busy} className="trade-fields">
        <InstrumentPicker selected={selected} onSelect={setSelected} />
      </fieldset>
      <form
        className="trade-form"
        onSubmit={(e) => {
          e.preventDefault()
          const form = new FormData(e.currentTarget)
          const value = (key: string) => String(form.get(key) ?? '')
          if (!selected) {
            write.setError('tr.choose')
            return
          }
          const input: TradeInput = {
            instrumentId: selected.id,
            side: value('side') === 'Sell' ? 'Sell' : 'Buy',
            executedAt: value('executedAt'),
            quantity: inputDecimal(value('quantity'), i18n.resolvedLanguage),
            unitPriceUsd: inputDecimal(value('price'), i18n.resolvedLanguage),
            feeUsd: inputDecimal(value('fee'), i18n.resolvedLanguage),
            brokerTransactionId: value('broker').trim() || null,
          }
          if (!brokerInstant.test(input.executedAt)) {
            write.setError('tr.timestampError')
            return
          }
          if (
            !validAmount(input.quantity) ||
            !validAmount(input.unitPriceUsd) ||
            !validAmount(input.feeUsd, true)
          ) {
            write.setError('tr.amountError')
            return
          }
          const reason = value('reason').trim()
          if (original && !reason) {
            write.setError('tr.reasonRequired')
            return
          }
          const path =
            '/api' + base + (original ? '/' + original.id + '/corrections' : '')
          void write.post(
            path,
            original ? { replacement: input, reason } : input,
            readTrade,
            (row) => void navigate(base + '/' + row.id, { replace: true }),
          )
        }}
      >
        <fieldset disabled={write.busy}>
          <legend>{t('tr.execution')}</legend>
          <label className="field">
            <span>{t('tr.side')}</span>
            <select name="side" defaultValue={original?.side ?? 'Buy'}>
              <option value="Buy">{t('tr.Buy')}</option>
              <option value="Sell">{t('tr.Sell')}</option>
            </select>
          </label>
          <Field
            label="tr.brokerTime"
            name="executedAt"
            placeholder="2025-12-31T23:45:00-05:00"
            defaultValue={original?.executedAtOriginal ?? ''}
            required
            maxLength={32}
            aria-describedby="broker-help"
          />
          <p id="broker-help">
            {t('tr.brokerHelp')}
            {original?.executedAtOriginal === null &&
              ' ' + t('tr.legacyTime') + ' ' + original.executedAtUtc}
          </p>
          <Field
            label="tr.quantity"
            name="quantity"
            inputMode="decimal"
            defaultValue={displayDecimal(
              original?.quantity ?? '',
              i18n.resolvedLanguage,
            )}
            maxLength={29}
            required
          />
          <Field
            label="tr.price"
            name="price"
            inputMode="decimal"
            defaultValue={displayDecimal(
              original?.unitPriceUsd ?? '',
              i18n.resolvedLanguage,
            )}
            maxLength={29}
            required
          />
          <Field
            label="tr.fee"
            name="fee"
            inputMode="decimal"
            defaultValue={displayDecimal(
              original?.feeUsd ?? '0',
              i18n.resolvedLanguage,
            )}
            maxLength={29}
            required
          />
          <Field
            label="tr.brokerId"
            name="broker"
            maxLength={200}
            defaultValue={original?.brokerTransactionId ?? ''}
          />
          {original && (
            <label className="field">
              <span>{t('tr.reason')}</span>
              <textarea name="reason" maxLength={1000} required />
            </label>
          )}
          <div className="portfolio-actions">
            <Button type="submit">
              {t(
                write.busy
                  ? 'pf.busy'
                  : original
                    ? 'tr.saveCorrection'
                    : 'tr.saveTrade',
              )}
            </Button>
            <Link to={base + (original ? '/' + original.id : '')}>
              {t('pf.cancel')}
            </Link>
          </div>
        </fieldset>
        <Message>{write.error}</Message>
      </form>
    </div>
  )
}
