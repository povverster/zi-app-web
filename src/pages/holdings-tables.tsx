import { Link } from 'react-router'
import type { CompletePosition, PositionTrade } from '../api/holdings'
import { useAmounts } from '../components/amounts'
import { AmountTable } from '../components/ledger-money'
import { useBalanceFormat } from './use-balance-format'

const currencies = ['Usd', 'Uah'] as const

export function TradeLink({
  base,
  trade,
}: {
  base: string
  trade: PositionTrade
}) {
  const { moment } = useBalanceFormat()
  return (
    <Link to={base + '/trades/' + trade.id}>
      {moment(trade.executedAtOriginal ?? trade.executedAtUtc)}
    </Link>
  )
}

export function LotTable({
  base,
  lots,
}: {
  base: string
  lots: CompletePosition['openLots']
}) {
  const { t, rate } = useBalanceFormat()
  const { money, quantity } = useAmounts()
  return (
    <div className="lot-table">
      <p>{t('hs.lotsNote')}</p>
      <AmountTable caption={t('hs.lots')}>
        <thead>
          <tr>
            <th scope="col">{t('hs.bought')}</th>
            <th scope="col">{t('tr.quantity')}</th>
            <th scope="col">{t('th.Rate')}</th>
            {['hs.colCost', 'hs.buyFee'].flatMap((label) =>
              ['USD', 'UAH'].map((currency) => (
                <th scope="col" key={label + currency}>
                  {t(label)}, {currency}
                </th>
              )),
            )}
          </tr>
        </thead>
        <tbody>
          {lots.map((lot) => (
            <tr key={lot.purchaseTradeId}>
              <th scope="row">
                <TradeLink base={base} trade={lot.purchase} />
              </th>
              <td>{quantity(lot.quantity)}</td>
              <td>
                {lot.purchase.rateToUah ? rate(lot.purchase.rateToUah) : '—'}
              </td>
              <td>{money(lot.purchaseCostUsd)}</td>
              <td>{money(lot.purchaseCostUah)}</td>
              <td>{money(lot.purchaseFeeUsd)}</td>
              <td>{money(lot.purchaseFeeUah)}</td>
            </tr>
          ))}
        </tbody>
      </AmountTable>
    </div>
  )
}

// Ten amounts do not fit in one line, so each sale has a line per currency.
export function SaleTable({
  base,
  sales,
}: {
  base: string
  sales: CompletePosition['realizedMatches']
}) {
  const { t, rate } = useBalanceFormat()
  const { money, quantity } = useAmounts()
  const source = (trade: PositionTrade) => (
    <>
      <TradeLink base={base} trade={trade} />
      {trade.rateToUah && (
        <small>
          {t('th.Rate')} {rate(trade.rateToUah)}
        </small>
      )}
    </>
  )
  return (
    <div className="lot-table sale-table">
      <p>{t('hs.salesNote')}</p>
      <AmountTable caption={t('hs.matches')}>
        <thead>
          <tr>
            <th scope="col">{t('hs.soldOn')}</th>
            <th scope="col">{t('hs.bought')}</th>
            <th scope="col">{t('tr.quantity')}</th>
            <th scope="col">{t('hs.currency')}</th>
            <th scope="col">{t('hs.colCost')}</th>
            <th scope="col">{t('hs.colProceeds')}</th>
            <th scope="col">{t('hs.buyFee')}</th>
            <th scope="col">{t('hs.sellFee')}</th>
            <th scope="col">{t('hs.colResult')}</th>
          </tr>
        </thead>
        {/* The API lists the oldest sale first. */}
        {[...sales].reverse().map((m) => (
          <tbody key={m.purchaseTradeId + '/' + m.saleTradeId}>
            {currencies.map((currency, line) => (
              <tr key={currency}>
                {line === 0 && (
                  <>
                    <th scope="rowgroup" rowSpan={2}>
                      {source(m.sale)}
                    </th>
                    <td rowSpan={2}>{source(m.purchase)}</td>
                    <td rowSpan={2}>{quantity(m.quantity)}</td>
                  </>
                )}
                <td>{currency.toUpperCase()}</td>
                <td>{money(m[`purchaseCost${currency}`])}</td>
                <td>{money(m[`saleProceeds${currency}`])}</td>
                <td>{money(m[`purchaseFee${currency}`])}</td>
                <td>{money(m[`saleFee${currency}`])}</td>
                <td>
                  <strong>{money(m[`profit${currency}`])}</strong>
                </td>
              </tr>
            ))}
          </tbody>
        ))}
      </AmountTable>
    </div>
  )
}
