import { useMemo } from 'react'
import { SCORE_BANDS, getScoreBand } from '../../lib/scoring'
import { formatCurrency, LoadingState } from '../../lib/ui-utils'

const Y_TICKS = [0, ...SCORE_BANDS.map(b => b.min).filter(m => m > 0).sort((a, b) => a - b), 100]

function niceMax(value) {
  if (value <= 0) return 1
  const pow = 10 ** Math.floor(Math.log10(value))
  const step = [1, 2, 2.5, 5, 10].find(s => s * pow >= value)
  return step * pow
}

export default function AnalyticsPage({ contracts, loading }) {
  const scored = useMemo(() => contracts.filter(c => c.status === 'scored' && c.score_deal != null), [contracts])

  const bandCounts = useMemo(() => {
    const counts = Object.fromEntries(SCORE_BANDS.map(b => [b.key, 0]))
    scored.forEach(c => { counts[getScoreBand(c.score_deal).key]++ })
    return [...SCORE_BANDS].reverse().map(b => ({ ...b, count: counts[b.key] }))
  }, [scored])

  const avgCostByCategory = useMemo(() => {
    const map = {}
    scored.forEach(c => {
      if (c.monthly_cost == null) return
      const key = c.service_type || 'Uncategorised'
      if (!map[key]) map[key] = { costSum: 0, n: 0 }
      map[key].costSum += c.monthly_cost
      map[key].n++
    })
    return Object.entries(map)
      .map(([name, { costSum, n }]) => ({ name, value: costSum / n, n }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8)
  }, [scored])

  const avgScoreByVendor = useMemo(() => {
    const map = {}
    scored.forEach(c => {
      const key = c.vendor_name || 'Unknown vendor'
      if (!map[key]) map[key] = { scoreSum: 0, n: 0 }
      map[key].scoreSum += c.score_deal
      map[key].n++
    })
    return Object.entries(map)
      .map(([name, { scoreSum, n }]) => ({ name, value: Math.round(scoreSum / n) }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8)
  }, [scored])

  const points = useMemo(() => scored.filter(c => c.monthly_cost != null), [scored])

  if (loading) return <LoadingState />

  const maxBand = Math.max(...bandCounts.map(b => b.count), 1)
  const maxCost = Math.max(...avgCostByCategory.map(r => r.value), 1)
  const xMax = niceMax(Math.max(...points.map(p => p.monthly_cost), 1))

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Analytics</h1>
          <p className="page-meta">Across {scored.length} scored contract{scored.length === 1 ? '' : 's'}</p>
        </div>
      </div>

      {scored.length === 0 ? (
        <section className="panel">
          <div className="empty-state">
            <h3>No scored contracts yet</h3>
            <p>Charts appear once at least one contract has been scored.</p>
          </div>
        </section>
      ) : (
        <div className="analytics-grid">
          <section className="panel">
            <div className="panel-head"><h2>Contracts by verdict</h2></div>
            <div className="chart-body">
              <div className="histo">
                {bandCounts.map(b => (
                  <div key={b.key} className="histo-col">
                    <span className="histo-count">{b.count}</span>
                    <div className={`histo-bar fill-${b.key}`} style={{ height: `${(b.count / maxBand) * 150}px` }} />
                    <span className="histo-label"><b>{b.label}</b>{b.range}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2>Deal score vs monthly cost</h2>
              <span className="panel-head-meta">{points.length} contract{points.length === 1 ? '' : 's'}</span>
            </div>
            <div className="chart-body">
              {points.length === 0 ? (
                <p className="chart-note">No scored contract has a monthly cost yet.</p>
              ) : (
                <div className="scatter">
                  <div className="scatter-y" aria-hidden="true">
                    {Y_TICKS.map(t => <span key={t} style={{ top: `${100 - t}%` }}>{t}</span>)}
                  </div>
                  <div className="scatter-plot">
                    {Y_TICKS.slice(1, -1).map(t => <div key={t} className="grid-line" style={{ top: `${100 - t}%` }} />)}
                    {points.map(p => {
                      const band = getScoreBand(p.score_deal)
                      return (
                        <span
                          key={p.id}
                          className={`scatter-dot fill-${band.key}`}
                          style={{ left: `${(p.monthly_cost / xMax) * 100}%`, top: `${100 - p.score_deal}%` }}
                          title={`${p.vendor_name}: ${formatCurrency(p.monthly_cost)}/mo, score ${p.score_deal}`}
                        />
                      )
                    })}
                  </div>
                  <div className="scatter-x" aria-hidden="true">
                    <span style={{ left: 0 }}>$0</span>
                    <span style={{ left: '50%' }}>{formatCurrency(xMax / 2)}</span>
                    <span style={{ left: '100%', transform: 'translateX(-100%)' }}>{formatCurrency(xMax)}</span>
                    <span className="axis-title" style={{ transform: 'translateX(-50%)' }}>Monthly cost</span>
                  </div>
                </div>
              )}
            </div>
          </section>

          <section className="panel">
            <div className="panel-head"><h2>Average monthly cost by category</h2></div>
            <div className="chart-body">
              {avgCostByCategory.length === 0 ? (
                <p className="chart-note">No monthly costs extracted yet.</p>
              ) : (
                <BarList rows={avgCostByCategory.map(r => ({
                  key: r.name,
                  label: r.name,
                  pct: (r.value / maxCost) * 100,
                  fill: 'var(--blue)',
                  display: formatCurrency(r.value),
                  title: `${r.n} contract${r.n === 1 ? '' : 's'}`,
                }))} />
              )}
            </div>
          </section>

          <section className="panel">
            <div className="panel-head"><h2>Average deal score by vendor</h2></div>
            <div className="chart-body">
              <BarList rows={avgScoreByVendor.map(r => ({
                key: r.name,
                label: r.name,
                pct: r.value,
                fillClass: `fill-${getScoreBand(r.value).key}`,
                display: r.value,
              }))} />
            </div>
          </section>
        </div>
      )}
    </>
  )
}

function BarList({ rows }) {
  return (
    <ul className="bar-list">
      {rows.map(r => (
        <li key={r.key} className="bar-row" title={r.title}>
          <span className="bar-row-label" title={r.label}>{r.label}</span>
          <span className="bar-track"><i className={r.fillClass} style={{ width: `${Math.max(r.pct, 1)}%`, background: r.fill }} /></span>
          <span className="bar-row-value">{r.display}</span>
        </li>
      ))}
    </ul>
  )
}
