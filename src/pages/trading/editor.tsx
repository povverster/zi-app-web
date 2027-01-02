import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Button } from '../../components/ui/button'
import {
  inputDecimal,
  displayDecimal,
  validAmount,
  readTrade,
  type Instrument,
  type Trade,
  type TradeInput,
} from '../../api/trading'
import { readMoment, zoneStart, zones } from '../../api/zone-time'
import { useBalanceFormat } from '../use-balance-format'
import { InstrumentPicker } from './instruments'
import { Field, Message } from './controls'
import { useTradePost } from './use-trade-post'

const momentFields = ['day', 'time', 'zone']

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
  const { zone: zoneName } = useBalanceFormat()
  const navigate = useNavigate()
  const [selected, setSelected] = useState<Instrument | null>(
    instrument ?? null,
  )
  const write = useTradePost()
  const side = useRef<HTMLSelectElement>(null)
  const picker = useRef<HTMLFieldSetElement>(null)
  const [invalid, setInvalid] = useState('')
  const recorded =
    original && (original.executedAtOriginal ?? original.executedAtUtc)
  const moment = (recorded && readMoment(recorded)) || {
    day: '',
    time: '',
    zone: 'Europe/Kyiv',
  }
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
          const { name } = e.target as HTMLInputElement
          if (
            invalid &&
            (name === invalid ||
              (invalid === 'time' && momentFields.includes(name)))
          ) {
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
          // An untouched moment keeps its recorded seconds and offset.
          const executedAt =
            recorded &&
            value('day') === moment.day &&
            value('time') === moment.time &&
            value('zone') === moment.zone
              ? recorded
              : zoneStart(value('zone'), value('day'), value('time'))
          if (!executedAt || Date.parse(executedAt) > Date.now())
            return reject('time', 'tr.timeError')
          const input: TradeInput = {
            instrumentId: selected.id,
            side: value('side') === 'Sell' ? 'Sell' : 'Buy',
            executedAt,
            quantity: inputDecimal(value('quantity'), i18n.resolvedLanguage),
            unitPriceUsd: inputDecimal(value('price'), i18n.resolvedLanguage),
            feeUsd: inputDecimal(value('fee'), i18n.resolvedLanguage),
            brokerTransactionId: value('broker').trim() || null,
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
          <div className="moment-fields">
            <Field
              label="tr.day"
              name="day"
              type="date"
              min="1996-09-02"
              max="9999-12-31"
              defaultValue={moment.day}
              aria-describedby="broker-help"
              required
            />
            <Field
              label="tr.time"
              name="time"
              type="time"
              step={moment.time.length > 5 ? 1 : undefined}
              defaultValue={moment.time}
              required
              {...validation('time')}
            />
            <label className="field">
              <span>{t('tr.zone')}</span>
              <select name="zone" defaultValue={moment.zone}>
                {zones.map((zone) => (
                  <option key={zone} value={zone}>
                    {zoneName(zone)}
                  </option>
                ))}
                {!zones.some((zone) => zone === moment.zone) && (
                  <option value={moment.zone}>{zoneName(moment.zone)}</option>
                )}
              </select>
            </label>
          </div>
          <p id="broker-help" className="form-help">
            {t('tr.brokerHelp')}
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
