import { Link } from 'react-router'
import { readPriceProblems, type PriceProblem } from '../api/portfolio-value'
import { ApiRead } from '../components/api-read'
import { Button } from '../components/ui/button'
import { useBalanceFormat } from './use-balance-format'
import { useNames } from './use-names'
import './performance.css'

function Problems({ problems }: { problems: PriceProblem[] }) {
  const { t, day } = useBalanceFormat()
  const names = useNames()
  const reasons = [...new Set(problems.map((item) => item.reason))]
  return (
    <section
      className="portfolio-panel performance price-problems"
      aria-labelledby="price-problems"
    >
      <h2 id="price-problems">{t('vl.problems')}</h2>
      {reasons.map((reason) => (
        <p className="perf-warning" key={reason}>
          {t('vl.' + reason, {
            list: names(
              problems
                .filter((item) => item.reason === reason)
                .map((item) =>
                  item.pricesThrough
                    ? t('vl.lastPrice', {
                        symbol: item.symbol,
                        date: day(item.pricesThrough),
                      })
                    : item.symbol,
                ),
            ),
          })}
        </p>
      ))}
      <p>{t('vl.problemsHelp')}</p>
      <div className="portfolio-actions">
        <Button asChild variant="secondary">
          <Link to="/admin/prices">{t('vl.answers')}</Link>
        </Button>
      </div>
    </section>
  )
}

/** Only for administrators. Nothing while all prices are current. */
export function PriceProblems() {
  return (
    <ApiRead
      path="/api/market-prices/problems"
      parse={readPriceProblems}
      loadingKey=""
    >
      {(problems) => problems.length > 0 && <Problems problems={problems} />}
    </ApiRead>
  )
}
