import { useTranslation } from 'react-i18next'
import { isIsin, namePattern, symbolPattern } from '../../api/assets'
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
