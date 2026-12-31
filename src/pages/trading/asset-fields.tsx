import { useTranslation } from 'react-i18next'
import {
  exchangeCodes,
  isIsin,
  namePattern,
  symbolPattern,
} from '../../api/assets'
import type { Instrument } from '../../api/trading'
import { Field } from './controls'

export function AssetFields({
  asset = {},
  suffix = '',
  fixedSymbol = false,
}: {
  asset?: Partial<Instrument>
  suffix?: string
  fixedSymbol?: boolean
}) {
  const { t } = useTranslation()
  const current = asset.exchangeCode
  return (
    <>
      {!fixedSymbol && (
        <Field
          label="tr.symbol"
          name={'symbol' + suffix}
          defaultValue={asset.symbol}
          pattern={symbolPattern}
          title={t('tr.symbolHelp')}
          maxLength={32}
          autoComplete="off"
          required
        />
      )}
      <Field
        label="tr.instrumentName"
        name={'name' + suffix}
        defaultValue={asset.name}
        pattern={namePattern}
        title={t('tr.nameHelp')}
        maxLength={300}
        autoComplete="off"
        required
      />
      <label className="field">
        <span>{t('tr.exchange')}</span>
        <select
          name={'exchange' + suffix}
          defaultValue={current ?? ''}
          required
        >
          <option value="" disabled>
            {t('tr.chooseExchange')}
          </option>
          {/* An older asset can have a code outside the list. Do not change it silently. */}
          {current && !exchangeCodes.includes(current) && (
            <option value={current}>{current}</option>
          )}
          {exchangeCodes.map((code) => (
            <option key={code} value={code}>
              {code}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>{t('tr.type')}</span>
        <select name={'type' + suffix} defaultValue={asset.type ?? ''} required>
          <option value="" disabled>
            {t('tr.chooseType')}
          </option>
          <option value="Stock">{t('tr.Stock')}</option>
          <option value="Etf">ETF</option>
        </select>
      </label>
      <Field
        label="tr.isin"
        name={'isin' + suffix}
        defaultValue={asset.isin ?? ''}
        maxLength={12}
        autoComplete="off"
        onChange={({ target }) =>
          target.setCustomValidity(
            !target.value.trim() || isIsin(target.value)
              ? ''
              : t('tr.isinHelp'),
          )
        }
      />
    </>
  )
}
