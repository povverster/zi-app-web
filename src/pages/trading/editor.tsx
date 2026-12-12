import { useRef, useState } from 'react'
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
  const side = useRef<HTMLSelectElement>(null)
  const picker = useRef<HTMLFieldSetElement>(null)
  const [invalid, setInvalid] = useState('')
  function validation(name: string) {
    return {
      'aria-invalid': invalid === name || undefined,
      'aria-describedby': invalid === name ? 'trade-error' : undefined,
    }
  }
  return (
    <div className="portfolio-panel">
      <fieldset ref={picker} disabled={write.busy} className="trade-fields">
        <InstrumentPicker
          selected={selected}
          onSelect={(row) => {
            setSelected(row)
            side.current?.focus()
            if (write.error === 'tr.choose') write.setError('')
          }}
        />
      </fieldset>
      <form
        className="trade-form"
        onInput={(e) => {
          if (invalid && (e.target as HTMLInputElement).name === invalid) {
            setInvalid('')
            write.setError('')
          }
        }}
        onSubmit={(e) => {
          e.preventDefault()
          const form = new FormData(e.currentTarget)
          const reject = (field: string, message: string) => {
            setInvalid(field)
            write.setError(message)
            const item = e.currentTarget.elements.namedItem(field)
            if (item instanceof HTMLElement) item.focus()
          }
          const value = (key: string) => String(form.get(key) ?? '')
          if (!selected) {
            write.setError('tr.choose')
            picker.current?.querySelector<HTMLInputElement>('input')?.focus()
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
            reject('executedAt', 'tr.timestampError')
            return
          }
          if (!validAmount(input.quantity))
            return reject('quantity', 'tr.amountError')
          if (!validAmount(input.unitPriceUsd))
            return reject('price', 'tr.amountError')
          if (!validAmount(input.feeUsd, true))
            return reject('fee', 'tr.amountError')
          const reason = value('reason').trim()
          if (original && !reason) {
            reject('reason', 'tr.reasonRequired')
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
            <select
              ref={side}
              name="side"
              defaultValue={original?.side ?? 'Buy'}
            >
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
            {...validation('executedAt')}
            aria-describedby={
              invalid === 'executedAt'
                ? 'trade-error broker-help'
                : 'broker-help'
            }
          />
          <p id="broker-help">
            {t('tr.brokerHelp')}
            {original?.executedAtOriginal === null &&
              ' ' + t('tr.legacyTime') + ' ' + original.executedAtUtc}
          </p>
          <Field
            label="tr.quantity"
            name="quantity"
            {...validation('quantity')}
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
            {...validation('price')}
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
            {...validation('fee')}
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
              <textarea
                name="reason"
                {...validation('reason')}
                maxLength={1000}
                required
              />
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
        <div id="trade-error">
          <Message>{write.error}</Message>
        </div>
      </form>
    </div>
  )
}
