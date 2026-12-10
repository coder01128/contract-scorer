import { useMemo } from 'react'
import { formatCurrency, ScoreCell, Verdict, LoadingState } from '../../lib/ui-utils'

export default function VendorsPage({ contracts, loading, onSelectVendor }) {
  const vendors = useMemo(() => {
    const map = {}
    contracts.forEach(c => {
      if (!c.vendor_name) return
      const v = map[c.vendor_name] || (map[c.vendor_name] = { name: c.vendor_name, contracts: 0, scoreSum: 0, scoredCount: 0, monthlySpend: 0, categories: new Set() })
      v.contracts++
      if (c.service_type) v.categories.add(c.service_type)
      if (c.score_deal != null) { v.scoreSum += c.score_deal; v.scoredCount++ }
      if (c.monthly_cost != null) v.monthlySpend += c.monthly_cost
    })
    return Object.values(map)
      .map(v => ({ ...v, avgScore: v.scoredCount > 0 ? Math.round(v.scoreSum / v.scoredCount) : null, categories: [...v.categories].sort().join(', ') }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [contracts])

  const unnamed = contracts.filter(c => !c.vendor_name).length

  if (loading) return <LoadingState />

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Vendors</h1>
          <p className="page-meta">
            {vendors.length} vendor{vendors.length === 1 ? '' : 's'}
            {unnamed > 0 && ` · ${unnamed} contract${unnamed === 1 ? '' : 's'} not yet extracted`}
          </p>
        </div>
      </div>

      <section className="panel">
        {vendors.length === 0 ? (
          <div className="empty-state">
            <h3>No vendors yet</h3>
            <p>Vendors appear here once a contract has been extracted.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Vendor</th>
                  <th className="r">Contracts</th>
                  <th>Average score</th>
                  <th>Verdict</th>
                  <th className="r">Monthly spend</th>
                  <th className="chev" aria-hidden="true"></th>
                </tr>
              </thead>
              <tbody>
                {vendors.map(v => (
                  <tr key={v.name} className="clickable" onClick={() => onSelectVendor(v.name)} title={`Show ${v.name} contracts`}>
                    <td>
                      <span className="cell-strong">{v.name}</span>
                      {v.categories && <span className="cell-sub">{v.categories}</span>}
                    </td>
                    <td className="r">{v.contracts}</td>
                    <td><ScoreCell score={v.avgScore} /></td>
                    <td><Verdict score={v.avgScore} /></td>
                    <td className="r">{v.monthlySpend > 0 ? formatCurrency(v.monthlySpend) : '—'}</td>
                    <td className="chev" aria-hidden="true">›</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}
