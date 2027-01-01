import { createContext, useContext } from 'react'
import { useTranslation } from 'react-i18next'
import { displayDecimal } from '../api/trading'

// The API sends exact decimals. Pages round them for reading only.
type Amounts = { exact: boolean; setExact: (value: boolean) => void }
export const AmountsContext = createContext<Amounts>({
  exact: false,
  setExact: () => {},
})
function reader(
  language: string | undefined,
  options: Intl.NumberFormatOptions,
) {
  const format = new Intl.NumberFormat(language, options)
  return (value: string) => format.format(value as Intl.StringNumericLiteral)
}
export const moneyReader = (language: string | undefined) =>
  reader(language, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    // No minus before an amount that rounds to zero.
    signDisplay: 'negative',
  })
const quantityReader = (language: string | undefined) =>
  reader(language, {
    maximumFractionDigits: 8,
    // A very small quantity must not look like zero.
    maximumSignificantDigits: 4,
    roundingPriority: 'morePrecision',
  })
export function useAmounts() {
  const { i18n } = useTranslation()
  const { exact } = useContext(AmountsContext)
  const language = i18n.resolvedLanguage
  const unrounded = (value: string) => displayDecimal(value, language)
  return {
    money: exact ? unrounded : moneyReader(language),
    quantity: exact ? unrounded : quantityReader(language),
  }
}
